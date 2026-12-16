from datetime import datetime, timezone
from sqlalchemy import String, BigInteger, Integer, Float, Boolean, DateTime, ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

class Base(DeclarativeBase): pass

def utcnow(): return datetime.now(timezone.utc)

class Member(Base):
    __tablename__ = 'members'
    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    capacity_qty: Mapped[int] = mapped_column(Integer, default=100)
    wage_floor_paise_hour: Mapped[int] = mapped_column(BigInteger, default=6000)
    active: Mapped[bool] = mapped_column(Boolean, default=True)

class Order(Base):
    __tablename__ = 'orders'
    id: Mapped[str] = mapped_column(String, primary_key=True)
    product_type: Mapped[str] = mapped_column(String(100), default='tote bag')
    quantity: Mapped[int] = mapped_column(Integer, default=500)
    buyer_offer_paise: Mapped[int] = mapped_column(BigInteger, default=2700000)
    true_floor_paise: Mapped[int] = mapped_column(BigInteger, default=3950000)
    unit_wage_paise: Mapped[int] = mapped_column(BigInteger, default=3200)
    status: Mapped[str] = mapped_column(String(40), default='INTAKE')
    spec_json: Mapped[str] = mapped_column(Text, default='{}')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

class Assignment(Base):
    __tablename__ = 'assignments'
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    order_id: Mapped[str] = mapped_column(ForeignKey('orders.id'))
    member_id: Mapped[str] = mapped_column(ForeignKey('members.id'))
    quantity: Mapped[int] = mapped_column(Integer)
    piece_rate_paise: Mapped[int] = mapped_column(BigInteger, default=0)
    cloth_meters: Mapped[int] = mapped_column(Integer, default=0)

class LedgerEntry(Base):
    __tablename__ = 'ledger_entries'
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    order_id: Mapped[str] = mapped_column(ForeignKey('orders.id'))
    member_id: Mapped[str | None] = mapped_column(ForeignKey('members.id'), nullable=True)
    entry_type: Mapped[str] = mapped_column(String(30))
    amount_paise: Mapped[int] = mapped_column(BigInteger)
    description: Mapped[str] = mapped_column(Text, default='')
    variance_status: Mapped[str] = mapped_column(String(30), default='OK')
    variance_pct: Mapped[float | None] = mapped_column(Float, nullable=True)
    voice_note_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    voice_transcript: Mapped[str | None] = mapped_column(Text, nullable=True)
    receipt_raw_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    receipt_normalized_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    parent_entry_id: Mapped[int | None] = mapped_column(ForeignKey('ledger_entries.id'), nullable=True)
    prev_hash: Mapped[str] = mapped_column(String(64), default='0'*64)
    entry_hash: Mapped[str] = mapped_column(String(64), default='')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

class Rescue(Base):
    __tablename__ = 'rescues'
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    order_id: Mapped[str] = mapped_column(String, index=True)
    source_member_id: Mapped[str] = mapped_column(String)
    deficit_qty: Mapped[int] = mapped_column(Integer)
    spare_cloth_meters: Mapped[float] = mapped_column(Float, default=0)
    state: Mapped[str] = mapped_column(String(40), default='ACTIVE')
    offers_json: Mapped[str] = mapped_column(Text, default='{}')

class QASample(Base):
    __tablename__ = 'qa_samples'
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    order_id: Mapped[str] = mapped_column(String)
    member_id: Mapped[str] = mapped_column(String)
    photo_url: Mapped[str] = mapped_column(Text)
    raw_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    normalized_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    comparison_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    hindi_feedback: Mapped[str | None] = mapped_column(Text, nullable=True)
    quantity: Mapped[int] = mapped_column(Integer, default=1)
    similarity: Mapped[float] = mapped_column(Float, default=0.9)
    status: Mapped[str] = mapped_column(String(30), default='PENDING')

class PayoutBatch(Base):
    __tablename__ = 'payout_batches'
    id: Mapped[str] = mapped_column(String, primary_key=True)
    order_id: Mapped[str] = mapped_column(String, index=True)
    status: Mapped[str] = mapped_column(String(30), default='LOCKED')
    votes_json: Mapped[str] = mapped_column(Text, default='{}')

class CraftRecord(Base):
    __tablename__ = 'craft_records'
    id: Mapped[str] = mapped_column(String, primary_key=True)
    craft_name: Mapped[str] = mapped_column(String(160), nullable=False)
    short_name: Mapped[str] = mapped_column(String(80), nullable=False)
    category: Mapped[str] = mapped_column(String(60), default='Handloom')
    gi_code: Mapped[str] = mapped_column(String(40), default='')
    origin_city: Mapped[str] = mapped_column(String(80), default='')
    cluster_location: Mapped[str] = mapped_column(String(160), default='')
    unit_label: Mapped[str] = mapped_column(String(40), default='unit')
    moq: Mapped[int] = mapped_column(Integer, default=10)
    default_order_qty: Mapped[int] = mapped_column(Integer, default=30)
    lead_time_days: Mapped[int] = mapped_column(Integer, default=14)
    walk_away_floor_inr: Mapped[int] = mapped_column(Integer, default=0)
    recommended_wholesale_inr: Mapped[int] = mapped_column(Integer, default=0)
    recommended_retail_inr: Mapped[int] = mapped_column(Integer, default=0)
    profile_json: Mapped[str] = mapped_column(Text, default='{}')

class OrderEscrow(Base):
    __tablename__ = 'order_escrows'
    order_id: Mapped[str] = mapped_column(String, primary_key=True)
    escrow_status: Mapped[str] = mapped_column(String(40), default='PENDING')
    advance_amount_inr: Mapped[int] = mapped_column(BigInteger, default=0)
    maker_qr_count: Mapped[int] = mapped_column(Integer, default=0)
    variance_accepted: Mapped[bool] = mapped_column(Boolean, default=False)
    indiapost_lot_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    payload_json: Mapped[str] = mapped_column(Text, default='{}')
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

class InboundEvent(Base):
    __tablename__ = 'inbound_events'
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    channel: Mapped[str] = mapped_column(String(30), index=True)
    sender_role: Mapped[str] = mapped_column(String(30), default='member')
    craft_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    order_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    member_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    event_type: Mapped[str] = mapped_column(String(60), default='MESSAGE')
    payload_json: Mapped[str] = mapped_column(Text, default='{}')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

LEDGER_TRIGGER_DDL = """
CREATE OR REPLACE FUNCTION reject_ledger_mutation() RETURNS trigger AS $$
BEGIN RAISE EXCEPTION 'ledger_entries is append-only; insert a linked ADJUSTMENT row instead'; END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS ledger_entries_immutable ON ledger_entries;
CREATE TRIGGER ledger_entries_immutable BEFORE UPDATE OR DELETE ON ledger_entries
FOR EACH ROW EXECUTE FUNCTION reject_ledger_mutation();
"""
