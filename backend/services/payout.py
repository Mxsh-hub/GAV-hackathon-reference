import csv, io
def rework_split(piece_wage_paise: int) -> tuple[int,int]:
    maker = piece_wage_paise*70//100
    return maker, piece_wage_paise-maker
def net_payout(gross_paise: int, advance_paise: int=0) -> int: return max(0,gross_paise-advance_paise)
def export_is_unlocked(status: str) -> bool: return status == 'UNLOCKED'
def upi_csv(rows: list[dict]) -> str:
    out=io.StringIO(); w=csv.writer(out); w.writerow(['member_id','name','upi_id','amount_paise'])
    for r in rows: w.writerow([r.get('member_id'),r.get('name'),r.get('upi_id',''),r['amount_paise']])
    return out.getvalue()
def lokos_voucher(order_id: str, rows: list[dict], ledger_root: str) -> dict:
    return {'order_id':order_id,'transaction_type':'SHG_ORDER_PROFIT_DISTRIBUTION','members':rows,'ledger_root_sha256':ledger_root}
