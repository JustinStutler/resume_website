"""Hybrid search over the knowledge base: keyword matching plus meaning matching.

Each page is cut into sections (at its "## " headings), plus one short card
per page with its title, summary and tags. A question is scored two ways:

- Keywords (BM25): good at exact names such as "Connect 4", "CLIP" or "MagMutual".
- Meaning (embeddings from a small model run by Ollama on the processor): finds
  sections worded differently from the question.

The two rankings are merged (reciprocal rank fusion), and the best sections, up
to a size budget, become the context for the answer. Until the embeddings are
ready, or if the embedding model is unavailable, keyword matching works alone.
"""
from __future__ import annotations

import hashlib
import json
import math
import re
import threading
from collections import Counter
from dataclasses import dataclass
from pathlib import Path
from urllib.request import Request, urlopen

from config import Config

# --- tuning ---------------------------------------------------------------
MAX_CHUNK_CHARS = 2400       # longer sections are split at blank lines
CONTEXT_CHAR_BUDGET = 9000   # about 2,300 tokens of context per answer
MAX_CHUNKS = 8
RRF_K = 60                   # standard reciprocal-rank-fusion constant
FOLLOW_UP_WEIGHT = 0.5       # weight of "previous question + this one" against this one alone
BM25_K1, BM25_B = 1.5, 0.75
EMBED_BATCH = 32
EMBED_TIMEOUT_SECONDS = 60
QUERY_TIMEOUT_SECONDS = 5
# nomic-embed-text expects these task prefixes
DOC_PREFIX, QUERY_PREFIX = "search_document: ", "search_query: "

STOPWORDS = frozenset("""a an and are as at be by did do does for from had has have he her his how i if in
into is it its me my of on or our she so than that the their them then there these they this to was
were what when where which who why will with you your about can could would should tell justin justin's""".split())


@dataclass(frozen=True)
class Chunk:
    page_id: str
    title: str
    heading: str
    text: str

    @property
    def label(self) -> str:
        return f"{self.title} > {self.heading}" if self.heading else self.title


def tokens(text: str) -> list[str]:
    return [t for t in re.findall(r"[a-z0-9]+", text.lower()) if t not in STOPWORDS]


def _split_long(text: str) -> list[str]:
    if len(text) <= MAX_CHUNK_CHARS:
        return [text]
    parts, current = [], ""
    for block in text.split("\n\n"):
        if current and len(current) + len(block) > MAX_CHUNK_CHARS:
            parts.append(current)
            current = ""
        current = f"{current}\n\n{block}" if current else block
    return parts + ([current] if current else [])


def page_chunks(page: dict) -> list[Chunk]:
    """A summary card, then one chunk per "## " section (the text before the first heading too)."""
    title = page["title"]
    card = "\n".join(filter(None, [page.get("summary", ""), "Tags: " + ", ".join(page.get("tags", []))]))
    chunks = [Chunk(page["id"], title, "", card)] if card.strip() else []
    sections = re.split(r"(?m)^## +", page["content"])
    for number, section in enumerate(sections):
        heading, _, body = section.partition("\n") if number else ("", "", section)
        body = re.sub(r"(?m)^# .*\n?", "", body).strip()
        for part in _split_long(body):
            if len(part) > 40:
                chunks.append(Chunk(page["id"], title, heading.strip(), part))
    return chunks


class Bm25:
    def __init__(self, documents: list[list[str]]):
        self.docs = [Counter(d) for d in documents]
        self.lengths = [len(d) for d in documents]
        self.average = sum(self.lengths) / max(len(documents), 1)
        frequency = Counter(term for d in self.docs for term in d)
        n = len(documents)
        self.idf = {t: math.log(1 + (n - f + 0.5) / (f + 0.5)) for t, f in frequency.items()}

    def scores(self, query: list[str]) -> list[float]:
        result = []
        for doc, length in zip(self.docs, self.lengths):
            score = 0.0
            for term in query:
                if term in doc:
                    tf = doc[term]
                    score += self.idf[term] * tf * (BM25_K1 + 1) / (tf + BM25_K1 * (1 - BM25_B + BM25_B * length / self.average))
            result.append(score)
        return result


def _ollama_root() -> str:
    root = Config.LLM_BASE_URL.rstrip("/")
    return root[: -len("/v1")] if root.endswith("/v1") else root


def embed(texts: list[str], timeout: float = EMBED_TIMEOUT_SECONDS) -> list[list[float]]:
    """Vectors from the embedding model, run on the processor (num_gpu 0) so it never takes
    GPU memory from the chat model."""
    body = json.dumps({"model": Config.EMBED_MODEL, "input": texts, "keep_alive": "24h", "options": {"num_gpu": 0}}).encode()
    request = Request(f"{_ollama_root()}/api/embed", body, {"Content-Type": "application/json"})
    with urlopen(request, timeout=timeout) as reply:
        return json.load(reply)["embeddings"]


def _normalized(vector: list[float]) -> list[float]:
    size = math.sqrt(sum(v * v for v in vector)) or 1.0
    return [v / size for v in vector]


def _dot(a: list[float], b: list[float]) -> float:
    return sum(x * y for x, y in zip(a, b))


def _ranks(scores: list[float]) -> list[int]:
    """Indexes of the scores from best to worst, leaving out zeros."""
    return [i for i in sorted(range(len(scores)), key=lambda i: -scores[i]) if scores[i] > 0]


def fuse(rankings: list[tuple[list[int], float]]) -> list[int]:
    """Reciprocal rank fusion of several best-first index lists, each with a weight."""
    total: Counter = Counter()
    for ranking, weight in rankings:
        for rank, index in enumerate(ranking):
            total[index] += weight / (RRF_K + rank + 1)
    return [index for index, _ in total.most_common()]


class SearchIndex:
    def __init__(self, vault: dict, cache_path: Path | None = None):
        self.chunks = [chunk for page in vault.values() for chunk in page_chunks(page)]
        self.bm25 = Bm25([tokens(f"{c.title} {c.heading} {c.title} {c.heading} {c.text}") for c in self.chunks])
        self.cache_path = cache_path
        self.vectors: list[list[float]] | None = None
        self._lock = threading.Lock()

    # --- embeddings, built once in the background and cached on disk ---
    def _key(self, chunk: Chunk) -> str:
        return hashlib.sha1(f"{Config.EMBED_MODEL}\n{chunk.label}\n{chunk.text}".encode()).hexdigest()

    def _load_cache(self) -> dict:
        try:
            return json.loads(self.cache_path.read_text(encoding="utf-8")) if self.cache_path else {}
        except (OSError, ValueError):
            return {}

    def build_vectors(self) -> None:
        cache = self._load_cache()
        missing = [c for c in self.chunks if self._key(c) not in cache]
        for start in range(0, len(missing), EMBED_BATCH):
            batch = missing[start:start + EMBED_BATCH]
            vectors = embed([DOC_PREFIX + f"{c.label}\n{c.text}" for c in batch])
            cache.update({self._key(c): _normalized(v) for c, v in zip(batch, vectors)})
        vectors = [cache[self._key(c)] for c in self.chunks]
        if self.cache_path and missing:
            self.cache_path.parent.mkdir(parents=True, exist_ok=True)
            keep = {self._key(c) for c in self.chunks}
            self.cache_path.write_text(json.dumps({k: v for k, v in cache.items() if k in keep}), encoding="utf-8")
        with self._lock:
            self.vectors = vectors
        print(f"Search: meaning matching ready for {len(vectors)} sections ({len(missing)} newly embedded)")

    def start_building(self) -> None:
        def run():
            try:
                self.build_vectors()
            except Exception as e:
                print(f"Search: embeddings unavailable, using keywords only: {type(e).__name__}: {e}")
        threading.Thread(target=run, name="search-embeddings", daemon=True).start()

    # --- searching ---
    def _meaning_ranks(self, texts: list[str]) -> list[list[int]] | None:
        with self._lock:
            vectors = self.vectors
        if vectors is None:
            return None
        try:
            queries = [_normalized(v) for v in embed([QUERY_PREFIX + t for t in texts], QUERY_TIMEOUT_SECONDS)]
        except Exception as e:
            print(f"Search: query embedding failed, keywords only: {type(e).__name__}: {e}")
            return None
        return [_ranks([_dot(q, v) for v in vectors]) for q in queries]

    def query_vector(self, text: str) -> list[float] | None:
        """The meaning vector of a question, or None when embeddings are unavailable."""
        try:
            return _normalized(embed([QUERY_PREFIX + text], QUERY_TIMEOUT_SECONDS)[0])
        except Exception as e:
            print(f"Search: query embedding failed: {type(e).__name__}: {e}")
            return None

    def search(self, query: str, previous_question: str = "") -> list[Chunk]:
        """The best sections for the question, best first, within the size budget."""
        rankings = [(_ranks(self.bm25.scores(tokens(query))), 1.0)]
        texts = [query] + ([f"{previous_question} {query}"] if previous_question else [])
        meaning = self._meaning_ranks(texts)
        if meaning:
            rankings.append((meaning[0], 1.0))
            if previous_question:
                rankings.append((meaning[1], FOLLOW_UP_WEIGHT))
        if previous_question:
            rankings.append((_ranks(self.bm25.scores(tokens(f"{previous_question} {query}"))), FOLLOW_UP_WEIGHT))
        chosen, size = [], 0
        for index in fuse(rankings):
            chunk = self.chunks[index]
            if size + len(chunk.text) > CONTEXT_CHAR_BUDGET and chosen:
                continue
            chosen.append(chunk)
            size += len(chunk.text)
            if len(chosen) >= MAX_CHUNKS:
                break
        return chosen


def page_ids(chunks: list[Chunk]) -> list[str]:
    """The pages the chunks come from, in order of first appearance."""
    return list(dict.fromkeys(c.page_id for c in chunks))
