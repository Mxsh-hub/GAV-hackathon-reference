from pydantic import BaseModel, ConfigDict, Field
from typing import Literal

class StrictModel(BaseModel):
    model_config = ConfigDict(extra='forbid')
class IntakeRequest(StrictModel):
    text: str = ''
    preset: str | None = None
    quantity: int = Field(default=500, ge=1)
    buyer_offer_inr: float = Field(default=27000, ge=0)
    product_type: str = 'tote bag'
class RescueShortfall(StrictModel):
    order_id: str | None = None
    member_id: str
    new_promised_qty: int = Field(ge=0)
    spare_cloth_meters: float = Field(default=0, ge=0)
    reason: str = ''
class PeerResponse(StrictModel):
    member_id: str
    accepted_qty: int = Field(ge=0)
class LedgerExpense(StrictModel):
    order_id: str
    category: str = 'material'
    amount_inr: float = Field(ge=0)
    receipt_photo_url: str | None = None
    preset: str | None = None
class AdjustmentRequest(StrictModel):
    parent_entry_id: int
    amount_paise: int
    description: str = ''
    voice_note_url: str | None = None
    voice_transcript: str | None = None
class QuorumVote(StrictModel):
    member_id: str
    decision: Literal['approved','disputed']
    voice_note_url: str | None = None
    batch_id: str | None = None
class QAVerdict(StrictModel):
    verdict: Literal['APPROVE','REQUEST_REWORK']
    rework_fixer_id: str | None = None

