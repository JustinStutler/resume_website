"""Ask the running chat every question in questions.json and score speed and accuracy.

Each question lists facts its answer must contain ("all": every one; "any":
at least one from each group) and must not contain ("none"). Checks ignore
case. Results are printed and saved to private/evals/.

Run from the repository root while a chat server is running:
    python server/evals/run_eval.py                          against http://127.0.0.1:5002/ask
    python server/evals/run_eval.py --url http://127.0.0.1:5001/ask --only 3
"""
from __future__ import annotations

import argparse
import json
import time
from datetime import datetime
from pathlib import Path
from urllib.request import Request, urlopen

HERE = Path(__file__).resolve().parent
OUT_DIR = HERE.parent.parent / "private" / "evals"
TIMEOUT_SECONDS = 180


def ask(url: str, question: str, history: list) -> dict:
    """Stream one question; returns the final event plus first-text and total times."""
    body = json.dumps({"query": question, "history": history, "stream": True, "session": "eval-run"}).encode()
    started = time.perf_counter()
    first_text = None
    last = {}
    with urlopen(Request(url, body, {"Content-Type": "application/json"}), timeout=TIMEOUT_SECONDS) as reply:
        for line in reply:
            if not line.strip():
                continue
            event = json.loads(line)
            if event["type"] == "delta" and first_text is None:
                first_text = time.perf_counter() - started
            last = event
    total = time.perf_counter() - started
    return {"event": last, "first_text_s": round(first_text if first_text is not None else total, 2), "total_s": round(total, 2)}


def check(case: dict, text: str) -> list[str]:
    """What the answer got wrong, or [] when it passes."""
    low = text.lower()
    problems = [f"missing {w!r}" for w in case.get("all", []) if w.lower() not in low]
    problems += [f"missing one of {g}" for g in case.get("any", []) if not any(w.lower() in low for w in g)]
    problems += [f"should not say {w!r}" for w in case.get("none", []) if w.lower() in low]
    return problems


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--url", default="http://127.0.0.1:5002/ask")
    parser.add_argument("--only", type=int, help="run just the first N questions")
    parser.add_argument("--label", default="", help="name for the saved results file")
    args = parser.parse_args()

    cases = json.loads((HERE / "questions.json").read_text(encoding="utf-8"))[: args.only]
    rows = []
    for number, case in enumerate(cases, 1):
        try:
            result = ask(args.url, case["q"], case.get("history", []))
            event = result["event"]
            text = event.get("response", "") + "\n" + event.get("next_question", "")
            problems = check(case, text) if event.get("type") == "answer" else [f"error: {event}"]
        except Exception as e:  # one broken question should not stop the run
            result, event, problems = {"first_text_s": 0, "total_s": 0}, {}, [f"{type(e).__name__}: {e}"]
        rows.append({"q": case["q"], "pass": not problems, "problems": problems, **{k: result[k] for k in ("first_text_s", "total_s")},
                     "source": event.get("source", ""), "tokens": event.get("stats", {}).get("total_tokens"), "answer": event.get("response", "")})
        mark = "PASS" if not problems else "FAIL"
        print(f"{number:2} {mark} {result['first_text_s']:5.1f}s first {result['total_s']:5.1f}s total  {case['q']}" + (f"\n      {problems}" if problems else ""), flush=True)

    passed = sum(r["pass"] for r in rows)
    model_rows = [r for r in rows if r["total_s"]]
    average = sum(r["total_s"] for r in model_rows) / max(len(model_rows), 1)
    first = sum(r["first_text_s"] for r in model_rows) / max(len(model_rows), 1)
    print(f"\n{passed}/{len(rows)} passed, average {first:.1f}s to first words, {average:.1f}s total")
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    name = f"{datetime.now():%Y-%m-%d-%H%M}{'-' + args.label if args.label else ''}.json"
    (OUT_DIR / name).write_text(json.dumps({"passed": passed, "total": len(rows), "avg_total_s": round(average, 2),
                                            "avg_first_text_s": round(first, 2), "rows": rows}, indent=2), encoding="utf-8")
    print(f"saved {OUT_DIR / name}")


if __name__ == "__main__":
    main()
