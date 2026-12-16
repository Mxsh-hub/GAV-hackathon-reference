from __future__ import annotations
import argparse, csv, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "ml"))

from common import extract_numbers, normalize_numbers

def _cer(ref: str, hyp: str) -> float:
    if not ref:
        return 0.0 if not hyp else 1.0
    dp = list(range(len(hyp) + 1))
    for i, rc in enumerate(ref, 1):
        prev, dp[0] = dp[0], i
        for j, hc in enumerate(hyp, 1):
            cur = dp[j]
            dp[j] = prev if rc == hc else 1 + min(prev, dp[j], dp[j - 1])
            prev = cur
    return dp[-1] / len(ref)

def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default=str(ROOT / "data/eval_stt/script_hi.csv"))
    ap.add_argument("--limit", type=int, default=20)
    ap.add_argument("--mode", choices=["dataset-check", "tts-roundtrip"], default="dataset-check")
    ap.add_argument("--out", default=str(ROOT / "reports/stt_eval_report.json"))
    args = ap.parse_args()

    rows = list(csv.DictReader(open(args.csv, encoding="utf-8")))[: args.limit]
    num_ok = 0
    cers: list[float] = []

    if args.mode == "tts-roundtrip":
        from backend.voice import synthesize, transcribe

    for r in rows:
        expected_nums = json.loads(r["numbers"])
        ref_text = r["text"]
        lang_tag = "kn-IN" if r["lang"] == "kn" else "hi-IN"
        if args.mode == "dataset-check":
            hyp_text = ref_text
        else:
            mp3_path = synthesize(ref_text, lang=lang_tag, speaker="eval")
            stt_res = transcribe(mp3_path, lang_hint=lang_tag)
            hyp_text = stt_res["raw_text"]
        pred_nums = extract_numbers(hyp_text)
        if pred_nums == expected_nums:
            num_ok += 1
        cers.append(_cer(normalize_numbers(ref_text), normalize_numbers(hyp_text)))

    report = {
        "mode": args.mode,
        "csv": Path(args.csv).name,
        "samples_evaluated": len(rows),
        "exact_number_accuracy": round(num_ok / max(1, len(rows)), 4),
        "mean_cer": round(sum(cers) / max(1, len(cers)), 4),
    }
    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print("STT EVAL REPORT ->", json.dumps(report, ensure_ascii=False))

if __name__ == "__main__":
    main()
