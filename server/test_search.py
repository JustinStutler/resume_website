"""Tests for hybrid search and prepared answers. No Ollama needed: meaning matching is faked."""
import pytest

import prepared
import search
from vault_loader import VAULT

PAGE = {"id": "p", "title": "Page", "summary": "A short card.", "tags": ["one", "two"],
        "content": "# Page\n\nIntro text that is long enough to keep as a section.\n\n## Results\n\nThe agent won with 1282.2 Elo in the final tournament."}


def test_a_page_becomes_a_card_and_one_section_per_heading():
    chunks = search.page_chunks(PAGE)
    assert [c.heading for c in chunks] == ["", "", "Results"]
    assert "Tags: one, two" in chunks[0].text
    assert chunks[2].label == "Page > Results"


def test_long_sections_are_split_at_blank_lines():
    long = "\n\n".join(["word " * 100] * 10)
    parts = search._split_long(long)
    assert len(parts) > 1 and all(len(p) <= search.MAX_CHUNK_CHARS + 600 for p in parts)


def test_keywords_rank_the_section_with_the_rare_word_first():
    bm25 = search.Bm25([["connect", "agents"], ["house", "prices", "kaggle"], ["agents", "agents"]])
    scores = bm25.scores(["kaggle"])
    assert scores.index(max(scores)) == 1 and scores[0] == 0


def test_fusion_favors_what_both_rankings_agree_on():
    assert search.fuse([([2, 0, 1], 1.0), ([2, 1, 0], 1.0)])[0] == 2


@pytest.fixture
def index(monkeypatch):
    monkeypatch.setattr(search, "embed", lambda *a, **k: (_ for _ in ()).throw(OSError("no model")))
    return search.SearchIndex(VAULT)


def test_keyword_search_alone_finds_the_right_project(index):
    pages = search.page_ids(index.search("What was the RMSLE on the Kaggle house prices competition?"))
    assert pages[0] == "house-prices"


def test_a_follow_up_is_searched_with_the_question_before_it(index):
    pages = search.page_ids(index.search("What were the results?", "Tell me about his Connect 4 project"))
    assert "transformer-rl-agent" in pages[:2]


def test_search_stays_within_the_size_budget(index):
    chunks = index.search("projects skills education work experience")
    assert sum(len(c.text) for c in chunks) <= search.CONTEXT_CHAR_BUDGET + search.MAX_CHUNK_CHARS
    assert len(chunks) <= search.MAX_CHUNKS


def test_meaning_matching_joins_the_ranking_when_vectors_exist(index, monkeypatch):
    target = next(i for i, c in enumerate(index.chunks) if c.page_id == "robot-localization")
    index.vectors = [[1.0, 0.0] if i == target else [0.0, 1.0] for i in range(len(index.chunks))]
    monkeypatch.setattr(search, "embed", lambda texts, timeout=0: [[1.0, 0.0] for _ in texts])
    assert index.search("zzzq qqxv")[0].page_id == "robot-localization"


# --- prepared answers ---

def test_tidy_treats_justin_and_he_alike():
    assert prepared.tidy("What is Justin's education?") == prepared.tidy("what is his education")
    assert prepared.tidy("Is Justin open to remote work?") == "is he open to remote work"


def test_every_prepared_answer_has_an_answer_and_a_next_question():
    answers = prepared.load().answers
    assert len(answers) >= 10
    for answer in answers:
        assert answer.answer and answer.next_question, answer.question
        assert "## " not in answer.answer.replace("### ", "")


def test_a_prepared_answer_matches_its_wordings_exactly():
    answers = prepared.load()
    found, how = answers.match("what is his work experience")
    assert found.question == "What is his work experience?" and how == "exact"
    assert answers.match("Where has he worked?")[0] is found
    assert answers.match("What did he do at PieHole?") == (None, "")


def test_meaning_matches_only_when_very_close():
    vectors = {"close": (1.0, 0.0), "far": (0.85, 0.53)}
    answers = prepared.PreparedAnswers(prepared.load().answers, embed_one=lambda t: vectors.get(t, (1.0, 0.0)))
    assert answers.match("close")[1].startswith("meaning")
    assert answers.match("far") == (None, "")
