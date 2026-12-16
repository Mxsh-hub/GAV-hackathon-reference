def variance(actual_paise: int, norm_paise: int) -> dict:
    pct = 0.0 if norm_paise == 0 else (actual_paise-norm_paise)*100/norm_paise
    return {'variance_pct':pct,'variance_status':'VARIANCE_REVIEW' if pct>20 else 'OK'}
