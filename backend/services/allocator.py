def distribute_capacity(quantity: int, members: list[dict]) -> list[dict]:
    if not members: return []
    capacity = sum(max(0, int(m['capacity_qty'])) for m in members)
    if capacity < quantity: raise ValueError('member capacity is below order quantity')
    remaining, out = quantity, []
    for i,m in enumerate(members):
        share = remaining if i == len(members)-1 else min(m['capacity_qty'], quantity* m['capacity_qty']//capacity)
        share = min(share, remaining); remaining -= share
        out.append({'member_id':m['id'],'quantity':share,'cloth_meters':share})
    if remaining:
        for a in out:
            room = next(m['capacity_qty']-a['quantity'] for m in members if m['id']==a['member_id'])
            take=min(room,remaining); a['quantity']+=take;a['cloth_meters']+=take;remaining-=take
            if not remaining: break
    return [x for x in out if x['quantity']]

def route_deficit(deficit: int, peers: list[dict], accepted: dict[str,int]) -> dict:
    remaining=deficit; routing={}
    for peer in peers:
        amount=min(remaining, accepted.get(peer['id'],0), peer.get('spare_capacity',0))
        if amount: routing[peer['id']]=amount; remaining-=amount
    return {'routing':routing,'deficit_qty':remaining,'state':'READY_FOR_LEADER' if remaining==0 else 'AWAITING_PEER_CONSENT'}
