from __future__ import annotations
import json, math, re
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"

_HI = ("शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस "
       "बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस "
       "छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस "
       "उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ "
       "छाछठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी "
       "अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे "
       "चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे").split()
assert len(_HI) == 100

def hi_words(n: int) -> str:
    if n < 0 or n > 99999:
        raise ValueError(n)
    if n == 0:
        return _HI[0]
    parts = []
    th, rest = divmod(n, 1000)
    if th:
        parts.append(f"{_HI[th]} हज़ार")
    h, t = divmod(rest, 100)
    if h:
        parts.append(f"{_HI[h]} सौ")
    if t:
        parts.append(_HI[t])
    return " ".join(parts)

def _canon(tok: str) -> str:
    return tok.replace("\u093c", "").replace("\u0901", "\u0902")

_W2N = {_canon(w): i for i, w in enumerate(_HI) if i > 0}
_SPECIAL = {_canon(k): v for k, v in {"डेढ़": 1.5, "डेढ": 1.5, "ढाई": 2.5, "अढ़ाई": 2.5}.items()}
_HUNDRED, _THOUSAND, _SADHE = {_canon("सौ")}, {_canon("हज़ार"), _canon("हजार")}, {_canon("साढ़े"), _canon("साढे")}
_NUMWORDS = set(_W2N) | set(_SPECIAL) | _HUNDRED | _THOUSAND | _SADHE
_DIGIT_MAP = str.maketrans("०१२३४५६७८९೦೧೨೩೪೫೬೭೮೯", "01234567890123456789")
_PUNCT = re.compile(r"[।॥,.!?;:\"'()\[\]{}\-–—₹/]")

def _parse_run(toks: list[str]) -> float:
    total = cur = 0.0
    i = 0
    while i < len(toks):
        t = toks[i]
        if t in _SPECIAL:
            cur += _SPECIAL[t]
        elif t in _SADHE and i + 1 < len(toks) and toks[i + 1] in _W2N:
            cur += _W2N[toks[i + 1]] + 0.5
            i += 1
        elif t in _HUNDRED:
            cur = (cur or 1) * 100
        elif t in _THOUSAND:
            total += (cur or 1) * 1000
            cur = 0
        elif t in _W2N:
            cur += _W2N[t]
        i += 1
    return total + cur

def _fmt(x: float) -> str:
    return str(int(x)) if float(x).is_integer() else str(x)

def normalize_numbers(text: str) -> str:
    t = text.translate(_DIGIT_MAP)
    t = re.sub(r"(?<=\d),(?=\d{3})", "", t)
    t = _PUNCT.sub(" ", t)
    out, run = [], []
    def flush():
        nonlocal run
        if run:
            out.append(_fmt(_parse_run(run)))
            run = []
    for tok in t.split():
        c = _canon(tok)
        if c in _NUMWORDS:
            run.append(c)
        else:
            flush()
            out.append(tok)
    flush()
    return " ".join(out)

def extract_numbers(text: str) -> list[float]:
    t = text.translate(_DIGIT_MAP)
    t = re.sub(r"(?<=\d),(?=\d{3})", "", t)
    vals: list[float] = []
    keep = re.sub(r"(?<!\d)\.|\.(?!\d)", " ", t)
    for tok in normalize_numbers(keep).split():
        if re.fullmatch(r"\d+(\.\d+)?", tok):
            vals.append(float(tok))
    return sorted(vals)

def _paise(x: Fraction) -> int:
    return int((x * 100 + Fraction(1, 2)).__floor__())

def calculate_true_cost(qty: int, material_per_unit: float, stitch_mins_per_unit: float,
                        hourly_wage_floor: float, waste_pct: float, overhead_per_unit: float,
                        transport_inr: float, leader_fee_pct: float, target_margin_pct: float,
                        buyer_offer_inr: float, quote_round_to: int = 500) -> dict:
    F = lambda v: Fraction(str(v))
    mat = qty * F(material_per_unit) * (1 + F(waste_pct) / 100)
    lab = qty * F(stitch_mins_per_unit) / 60 * F(hourly_wage_floor)
    oh = qty * F(overhead_per_unit) + F(transport_inr)
    total = mat + lab + oh
    share = F(leader_fee_pct) / 100 + F(target_margin_pct) / 100
    floor = total / (1 - share)
    floor_inr = int(floor + Fraction(1, 2))
    quote = math.ceil(floor / quote_round_to) * quote_round_to
    offer = F(buyer_offer_inr)
    return {
        "material_with_waste_inr": int(mat + Fraction(1, 2)),
        "labour_inr": int(lab + Fraction(1, 2)),
        "overhead_and_transport_inr": int(oh + Fraction(1, 2)),
        "total_cost_inr": int(total + Fraction(1, 2)),
        "leader_fee_inr": int(floor * F(leader_fee_pct) / 100 + Fraction(1, 2)),
        "true_floor_price_inr": floor_inr,
        "recommended_quote_inr": int(quote),
        "recommended_piece_rate_inr": int(lab / qty + Fraction(1, 2)),
        "buyer_offer_inr": int(offer),
        "loss_at_buyer_offer_inr": int(offer - quote),
        "offer_below_floor_pct": round(float((floor - offer) / floor * 100), 1),
        "underpricing_flag": bool(offer < floor),
        "floor_paise": _paise(floor),
    }

def bom_variance_pct(amount_inr: float, qty: int, norm_per_unit: float) -> float:
    norm = qty * Fraction(str(norm_per_unit))
    return round(float((Fraction(str(amount_inr)) - norm) / norm * 100), 1)

DEMO_COSTING = dict(qty=500, material_per_unit=22.0, stitch_mins_per_unit=17.6, hourly_wage_floor=75.0,
                    waste_pct=8.0, overhead_per_unit=15.0, transport_inr=800.0, leader_fee_pct=6.0,
                    target_margin_pct=15.0, buyer_offer_inr=27000.0)

def read_jsonl(p: Path) -> list[dict]:
    return [json.loads(l) for l in Path(p).read_text(encoding="utf-8").splitlines() if l.strip()]

def write_jsonl(p: Path, rows) -> None:
    Path(p).parent.mkdir(parents=True, exist_ok=True)
    with Path(p).open("w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
