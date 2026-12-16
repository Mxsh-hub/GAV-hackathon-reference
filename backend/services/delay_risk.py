def delay_risk(promised_qty: int, completed_qty: int, days_elapsed: int, days_left: int) -> dict:
    velocity = completed_qty/max(1,days_elapsed)
    required = max(0,promised_qty-completed_qty)/max(1,days_left)
    return {'pieces_per_day':velocity,'required_pieces_per_day':required,'risk':'HIGH' if velocity<required else 'LOW'}
