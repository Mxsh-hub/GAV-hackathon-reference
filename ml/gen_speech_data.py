from __future__ import annotations
import argparse, csv, json, random
from pathlib import Path
from common import extract_numbers

CONFUSABLE = [(14, 40), (15, 50), (16, 60), (17, 70), (18, 80), (19, 90)]
POOL = [10, 12, 15, 20, 22, 25, 30, 35, 40, 50, 60, 79, 100, 150, 200, 250, 300, 500, 800, 1000, 2150, 11880, 19500, 27000, 39500]
HI_T = ["दीदी, {a} में से सिर्फ {b} बैग बने हैं।", "प्रति बैग {a} रुपये के हिसाब से कुल {b} रुपये बनते हैं।", "कपड़े का कच्चा बिल {a} रुपये का है।",
        "खरीदार {a} बैग के {b} रुपये दे रहा है।", "मुझे {a} मीटर कपड़ा और चाहिए।", "मैं {a} बैग और बना लूँगी, ₹{b} प्रति बैग पर।",
        "मेरा हिसाब {a} रुपये बनता है, एक दबा रही हूँ।", "कुल {a} बैग में से {b} पास हुए हैं।"]
HI_FIXED = ["मुझे डेढ़ मीटर कपड़ा चाहिए।", "ढाई मीटर कपड़ा बचा है।", "साढ़े तीन सौ बैग पूरे हो गए हैं।", "हाँ दीदी, मेरा हिसाब सही है।", "दीदी, मेरा हिसाब ठीक नहीं लग रहा, रोकिए।"]
KN_T = ["ಅಕ್ಕ, {a} ರಲ್ಲಿ {b} ಬ್ಯಾಗ್ ಮಾತ್ರ ಆಗಿದೆ.", "ಒಂದು ಬ್ಯಾಗ್‌ಗೆ {a} ರೂಪಾಯಿ, ಒಟ್ಟು {b} ರೂಪಾಯಿ.", "ಬಟ್ಟೆಯ ಬಿಲ್ {a} ರೂಪಾಯಿ.",
        "ಖರೀದಿದಾರರು {a} ಬ್ಯಾಗ್‌ಗೆ {b} ರೂಪಾಯಿ ಕೇಳುತ್ತಿದ್ದಾರೆ.", "ನಾನು {a} ಬ್ಯಾಗ್ ಹೆಚ್ಚು ಮಾಡುತ್ತೇನೆ."]
KN_FIXED = ["ಹೌದು ಅಕ್ಕ, ನನ್ನ ಲೆಕ್ಕ ಸರಿಯಾಗಿದೆ.", "ಅಕ್ಕ, ನನ್ನ ಲೆಕ್ಕ ಸರಿಯಿಲ್ಲ, ನಿಲ್ಲಿಸಿ."]

def pairs(n, rng):
    ps = [p for c in CONFUSABLE for p in (c, c[::-1])]
    while len(ps) < n:
        ps.append((rng.choice(POOL), rng.choice(POOL)))
    rng.shuffle(ps); return ps[:n]

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", choices=["hi", "kn"], default="hi"); ap.add_argument("--n", type=int, default=200)
    ap.add_argument("--out", default="data/eval_stt/script_hi.csv")
    a = ap.parse_args()
    rng = random.Random(7); T, F = (HI_T, HI_FIXED) if a.lang == "hi" else (KN_T, KN_FIXED)
    out = [{"id": f"{a.lang}_{i:03d}", "lang": a.lang, "text": t, "numbers": json.dumps(extract_numbers(t))} for i, t in enumerate(F)]
    for i, (x, y) in enumerate(pairs(a.n - len(out), rng), start=len(out)):
        t = rng.choice(T).format(a=x, b=y)
        out.append({"id": f"{a.lang}_{i:03d}", "lang": a.lang, "text": t, "numbers": json.dumps(extract_numbers(t))})
    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    with open(a.out, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["id", "lang", "text", "numbers"]); w.writeheader(); w.writerows(out)
    print(f"wrote {len(out)} sentences -> {a.out}")
