"""Turn the saved chat logs into one training file.

Each line of the output is one answered question in chat format, with its
rating when the visitor gave one:
    {"id", "time", "session", "kind", "rating", "stats", "messages": [{"role", "content"}, ...]}

Ratings come from anonymous visitors, who can rate their own questions: read
through the rows before training on them.

Run from the repository root:
    python server/export_chat_logs.py                    every answer
    python server/export_chat_logs.py --min-rating 4     only answers rated 4 or 5
    python server/export_chat_logs.py --out data.jsonl
"""
from __future__ import annotations

import argparse
import json
from datetime import date
from pathlib import Path

from chat_log import INTERACTIONS, RATINGS
from config import Config

ROLES = {"user": "user", "model": "assistant"}


def _read_lines(folder: Path):
    for path in sorted(folder.glob("*.jsonl")):
        with path.open(encoding="utf-8") as f:
            for number, line in enumerate(f, 1):
                if not line.strip():
                    continue
                try:
                    yield json.loads(line)
                except json.JSONDecodeError:
                    print(f"skipped a broken line: {path.name}:{number}")


def latest_ratings(log_dir: Path) -> dict[str, int]:
    """The last rating given to each answer."""
    return {r["id"]: r["rating"] for r in _read_lines(log_dir / RATINGS) if "id" in r and "rating" in r}


def to_messages(record: dict) -> list[dict]:
    messages = [
        {"role": ROLES[turn["role"]], "content": turn["parts"][0]["text"]}
        for turn in record.get("history", [])
        if turn.get("role") in ROLES
    ]
    return messages + [
        {"role": "user", "content": record["query"]},
        {"role": "assistant", "content": record["answer"]},
    ]


def export(log_dir: Path, min_rating: int | None = None, kinds: tuple[str, ...] = ("answer",)) -> list[dict]:
    ratings = latest_ratings(log_dir)
    rows = []
    for record in _read_lines(log_dir / INTERACTIONS):
        if record.get("kind") not in kinds or "answer" not in record:
            continue
        rating = ratings.get(record.get("id"))
        if min_rating is not None and (rating is None or rating < min_rating):
            continue
        rows.append({
            "id": record["id"],
            "time": record.get("time"),
            "session": record.get("session", ""),
            "kind": record["kind"],
            "rating": rating,
            "stats": record.get("stats", {}),
            "messages": to_messages(record),
        })
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--logs", default=Config.CHAT_LOG_DIR, help="chat log folder")
    parser.add_argument("--out", help="output file (default: <logs>/exports/dataset-<date>.jsonl)")
    parser.add_argument("--min-rating", type=int, choices=range(1, 6), help="keep only answers rated at least this")
    parser.add_argument("--all-kinds", action="store_true", help="also keep quick replies and off-topic refusals")
    args = parser.parse_args()

    log_dir = Path(args.logs)
    kinds = ("answer", "small_talk", "off_topic") if args.all_kinds else ("answer",)
    rows = export(log_dir, args.min_rating, kinds)
    out = Path(args.out) if args.out else log_dir / "exports" / f"dataset-{date.today():%Y-%m-%d}.jsonl"
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", encoding="utf-8") as f:
        for row in rows:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(f"wrote {len(rows)} conversations to {out}")


if __name__ == "__main__":
    main()
