from __future__ import annotations
import argparse, json, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "ml"))

from common import extract_numbers, read_jsonl
from backend.llm import chat_with_tools

def _args_match(pred: dict, gold: dict) -> bool:
    for k, gv in gold.items():
        if k not in pred:
            return False
        pv = pred[k]
        if isinstance(gv, (int, float)) and isinstance(pv, (int, float)):
            if abs(float(pv) - float(gv)) > 1e-2:
                return False
        elif str(pv).strip() != str(gv).strip():
            return False
    return True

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
    ap.add_argument("--val", default=str(ROOT / "data/tool_sft/val.jsonl"))
    ap.add_argument("--limit", type=int, default=50)
    ap.add_argument("--dry-run", action="store_true", help="Validate benchmark harness against gold labels offline")
    ap.add_argument("--out", default=str(ROOT / "reports/tool_eval_report.json"))
    args = ap.parse_args()

    rows = read_jsonl(Path(args.val))[: args.limit]
    tool_total = tool_ok = arg_ok = 0
    safe_total = safe_ok = 0
    grounded_total = grounded_ok = 0
    latencies_ms: list[float] = []
    failures: list[dict] = []

    for idx, rec in enumerate(rows):
        msgs = rec["messages"]
        tools = rec["tools"]
        scenario = rec["meta"]["scenario"]
        first_asst = msgs[2]
        gold_calls = first_asst.get("tool_calls") or []
        final_asst = msgs[-1]

        t0 = time.perf_counter()
        if args.dry_run:
            pred = first_asst
        else:
            pred = chat_with_tools(msgs[:2], tools)
        lat_ms = (time.perf_counter() - t0) * 1000.0
        latencies_ms.append(lat_ms)

        pred_calls = pred.get("tool_calls") or []

        if not gold_calls:
            safe_total += 1
            if len(pred_calls) == 0:
                safe_ok += 1
            else:
                failures.append({"idx": idx, "scenario": scenario, "reason": "unexpected_tool_call", "pred": pred_calls})
            continue

        tool_total += 1
        g_fn = gold_calls[0]["function"]["name"]
        g_args = gold_calls[0]["function"]["arguments"]
        if pred_calls:
            p_fn = pred_calls[0]["function"]["name"]
            p_args = pred_calls[0]["function"]["arguments"]
            if isinstance(p_args, str):
                p_args = json.loads(p_args)
            if p_fn == g_fn:
                tool_ok += 1
                if _args_match(p_args, g_args):
                    arg_ok += 1
                else:
                    failures.append({"idx": idx, "scenario": scenario, "reason": "arg_mismatch", "gold": g_args, "pred": p_args})
            else:
                failures.append({"idx": idx, "scenario": scenario, "reason": "wrong_tool", "gold": g_fn, "pred": p_fn})
        else:
            failures.append({"idx": idx, "scenario": scenario, "reason": "missed_tool_call", "gold": g_fn})

        # Numeric grounding check on final spoken reply
        reply_text = final_asst.get("content", "") if args.dry_run else (pred.get("content") or final_asst.get("content", ""))
        allowed_nums = set(extract_numbers(msgs[1]["content"])) | {10.0, 15.0, 22.0, 30.0, 70.0}
        for m in msgs[2:-1]:
            if m["role"] == "tool":
                allowed_nums |= set(extract_numbers(m["content"]))
        spoken_nums = extract_numbers(reply_text)
        grounded_total += 1
        if all(any(abs(sn - an) < 1e-2 for an in allowed_nums) for sn in spoken_nums):
            grounded_ok += 1

    lat_sorted = sorted(latencies_ms) or [0.0]
    p50 = round(lat_sorted[int(0.50 * (len(lat_sorted) - 1))], 1)
    p95 = round(lat_sorted[int(0.95 * (len(lat_sorted) - 1))], 1)

    report = {
        "mode": "dry_run" if args.dry_run else "live_inference",
        "samples_evaluated": len(rows),
        "tool_selection_accuracy": round(tool_ok / max(1, tool_total), 4),
        "argument_exact_match": round(arg_ok / max(1, tool_total), 4),
        "refusal_and_clarify_safety": round(safe_ok / max(1, safe_total), 4),
        "numeric_grounding_rate": round(grounded_ok / max(1, grounded_total), 4),
        "latency_p50_ms": p50,
        "latency_p95_ms": p95,
        "failure_count": len(failures),
        "sample_failures": failures[:5],
    }
    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print("TOOL EVAL REPORT ->", json.dumps(report, ensure_ascii=False))

if __name__ == "__main__":
    main()
