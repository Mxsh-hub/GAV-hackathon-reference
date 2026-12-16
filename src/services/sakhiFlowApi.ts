import { API_ENV_BASE_URLS } from './endpoints.ts';
import { type ApiResult, requestFormData, requestJson, requestText } from './apiClient.ts';

export interface BackendHealthStatus {
  status: string;
  database: 'connected' | 'disconnected' | string;
  ollama_model: string;
  ollama_reachable: boolean;
  openrouter_configured: boolean;
  gemini_configured: boolean;
  mock_mode: boolean;
  public_base_url: string;
}

export interface BackendOrderSummary {
  order_id: string;
  product_type: string;
  quantity: number;
  buyer_offer_paise: number;
  true_floor_paise: number;
  unit_wage_paise: number;
  status: string;
  created_at?: string;
}

export interface BackendOrderDetail extends BackendOrderSummary {
  spec?: Record<string, unknown>;
  allocations?: {
    member_id: string;
    quantity: number;
    piece_rate_paise: number;
    cloth_meters: number;
  }[];
}

export interface BackendOrderIntakeResponse {
  order_id: string;
  buyer_offer_paise: number;
  true_floor_paise: number;
  loss_at_buyer_offer_paise: number;
  breakdown: Record<string, unknown>;
  counter_offers: unknown[];
  whatsapp_quote: string;
  extracted_spec: Record<string, unknown>;
  llm: Record<string, unknown>;
}

export interface BackendRescueItem {
  id: number;
  order_id: string;
  source_member_id?: string;
  state: string;
  deficit_qty: number;
  spare_cloth_meters?: number;
  offers?: Record<string, number>;
}

export interface BackendQaQueueItem {
  id: number;
  order_id: string;
  member_id: string;
  photo_url: string;
  raw_url?: string | null;
  normalized_url?: string | null;
  similarity: number;
  comparison_url?: string | null;
  hindi_feedback?: string | null;
  quantity?: number;
  status?: string;
}

export interface BackendQaSubmitResponse {
  qa_id: number;
  raw_url?: string | null;
  normalized_url?: string | null;
  comparison_url?: string | null;
  similarity_score: number;
  status: string;
  hindi_feedback: string;
}

export interface BackendLedgerEntry {
  id: number;
  member_id: string | null;
  entry_type: string;
  amount_paise: number;
  description?: string;
  variance_status: string;
  variance_pct: number | null;
  voice_note_url?: string | null;
  voice_transcript?: string | null;
  receipt_raw_url?: string | null;
  receipt_normalized_url?: string | null;
  prev_hash: string;
  entry_hash: string;
  parent_entry_id: number | null;
  created_at?: string;
}

export interface BackendExpenseResponse {
  id: number;
  amount_paise: number;
  receipt_raw_url?: string | null;
  receipt_normalized_url?: string | null;
  variance_pct: number | null;
  variance_status: string;
}

export interface BackendQuorumState {
  batch_id: string | null;
  order_id: string;
  status: 'LOCKED' | 'PAUSED_DISPUTE' | 'UNLOCKED' | string;
  votes: Record<string, { decision: 'approved' | 'disputed'; voice_note_url?: string | null }>;
  approved_count: number;
  dispute_count: number;
  total_members: number;
}

const backendBase = () => API_ENV_BASE_URLS.backend;

export const sakhiFlowApi = {
  checkHealth(): Promise<ApiResult<BackendHealthStatus>> {
    return requestJson<BackendHealthStatus>(backendBase(), '/health', { timeoutMs: 4000 });
  },

  resetDemo(): Promise<ApiResult<{ status: string; order_id: string; quantity: number; members: number }>> {
    return requestJson(backendBase(), '/api/demo/reset', { method: 'POST' });
  },

  listOrders(): Promise<ApiResult<BackendOrderSummary[]>> {
    return requestJson<BackendOrderSummary[]>(backendBase(), '/api/orders');
  },

  getOrder(orderId: string): Promise<ApiResult<BackendOrderDetail>> {
    return requestJson<BackendOrderDetail>(
      backendBase(),
      `/api/orders/${encodeURIComponent(orderId)}`
    );
  },

  intakeOrder(payload: {
    text: string;
    preset?: string | null;
    quantity: number;
    buyer_offer_inr: number;
    product_type: string;
  }): Promise<ApiResult<BackendOrderIntakeResponse>> {
    return requestJson<BackendOrderIntakeResponse>(backendBase(), '/api/orders/intake', {
      method: 'POST',
      body: payload,
      timeoutMs: 12000,
    });
  },

  allocateOrder(
    orderId: string
  ): Promise<ApiResult<{ allocations: { member_id: string; quantity: number; cloth_meters: number }[] }>> {
    return requestJson(backendBase(), `/api/orders/${encodeURIComponent(orderId)}/allocate`, {
      method: 'POST',
    });
  },

  listActiveRescues(): Promise<ApiResult<BackendRescueItem[]>> {
    return requestJson<BackendRescueItem[]>(backendBase(), '/api/rescue/active');
  },

  reportShortfall(payload: {
    order_id: string;
    member_id: string;
    new_promised_qty: number;
    spare_cloth_meters: number;
    reason: string;
  }): Promise<ApiResult<BackendRescueItem>> {
    return requestJson<BackendRescueItem>(
      backendBase(),
      `/api/rescue/report-shortfall?order_id=${encodeURIComponent(payload.order_id)}`,
      {
        method: 'POST',
        body: {
          member_id: payload.member_id,
          new_promised_qty: payload.new_promised_qty,
          spare_cloth_meters: payload.spare_cloth_meters,
          reason: payload.reason,
        },
      }
    );
  },

  submitPeerResponse(
    rescueId: number,
    payload: { member_id: string; accepted_qty: number }
  ): Promise<ApiResult<{ id: number; deficit_qty: number; state: string; handoff_instruction: string }>> {
    return requestJson(backendBase(), `/api/rescue/${rescueId}/peer-response`, {
      method: 'POST',
      body: payload,
    });
  },

  approveRescue(
    rescueId: number
  ): Promise<ApiResult<{ id?: number; state: string; offers?: Record<string, number> }>> {
    return requestJson(backendBase(), `/api/rescue/${rescueId}/leader-approve`, {
      method: 'POST',
    });
  },

  uploadGoldenSample(orderId: string, file: Blob, filename = 'golden.jpg'): Promise<ApiResult<{
    order_id: string;
    raw_url: string;
    normalized_url: string;
    status: string;
  }>> {
    const form = new FormData();
    form.append('order_id', orderId);
    form.append('file', file, filename);
    return requestFormData(backendBase(), '/api/qa/golden-sample', form);
  },

  getQaQueue(): Promise<ApiResult<BackendQaQueueItem[]>> {
    return requestJson<BackendQaQueueItem[]>(backendBase(), '/api/qa/queue');
  },

  submitQaSample(params: {
    orderId: string;
    memberId: string;
    quantity?: number;
    file: File | Blob;
    filename?: string;
  }): Promise<ApiResult<BackendQaSubmitResponse>> {
    const form = new FormData();
    form.append('order_id', params.orderId);
    form.append('member_id', params.memberId);
    form.append('quantity', String(params.quantity ?? 1));
    form.append('file', params.file, params.filename ?? 'day2_sample.jpg');
    return requestFormData<BackendQaSubmitResponse>(backendBase(), '/api/qa/submit-sample', form);
  },

  submitQaVerdict(
    qaId: number,
    payload: { verdict: 'APPROVE' | 'REQUEST_REWORK'; rework_fixer_id?: string }
  ): Promise<ApiResult<{ qa_id: number; status: string; maker_paise?: number; fixer_paise?: number }>> {
    return requestJson(backendBase(), `/api/qa/${qaId}/verdict`, {
      method: 'POST',
      body: payload,
    });
  },

  submitLedgerExpense(params: {
    orderId: string;
    category?: string;
    amountInr?: number;
    preset?: string;
    file?: File;
  }): Promise<ApiResult<BackendExpenseResponse>> {
    const form = new FormData();
    form.append('order_id', params.orderId);
    form.append('category', params.category ?? 'material');
    form.append('amount_inr', String(params.amountInr ?? 0));
    if (params.preset) form.append('preset', params.preset);
    if (params.file) form.append('file', params.file, params.file.name);
    return requestFormData<BackendExpenseResponse>(backendBase(), '/api/ledger/expense', form);
  },

  attachLedgerVoiceNote(
    entryId: number,
    params: { file?: File; preset?: 'demo' }
  ): Promise<ApiResult<{ id: number; parent_entry_id: number; voice_note_url?: string; voice_transcript?: string }>> {
    const form = new FormData();
    if (params.file) form.append('file', params.file, params.file.name);
    else form.append('preset', params.preset ?? 'demo');
    return requestFormData(backendBase(), `/api/ledger/${entryId}/voice-note`, form);
  },

  addLedgerAdjustment(
    entryId: number,
    payload: {
      parent_entry_id: number;
      amount_paise: number;
      description: string;
      voice_note_url?: string;
      voice_transcript?: string;
    }
  ): Promise<ApiResult<{ id: number; entry_hash: string }>> {
    return requestJson(backendBase(), `/api/ledger/${entryId}/adjustment`, {
      method: 'POST',
      body: payload,
    });
  },

  getLedger(orderId: string): Promise<ApiResult<BackendLedgerEntry[]>> {
    return requestJson<BackendLedgerEntry[]>(
      backendBase(),
      `/api/ledger/${encodeURIComponent(orderId)}`
    );
  },

  verifyLedger(orderId: string): Promise<ApiResult<{ order_id: string; valid: boolean; count: number; root_hash: string }>> {
    return requestJson(backendBase(), `/api/ledger/${encodeURIComponent(orderId)}/verify`);
  },

  getQuorum(orderId: string): Promise<ApiResult<BackendQuorumState>> {
    return requestJson<BackendQuorumState>(
      backendBase(),
      `/api/payouts/${encodeURIComponent(orderId)}/quorum`
    );
  },

  castQuorumVote(
    orderId: string,
    payload: {
      member_id: string;
      decision: 'approved' | 'disputed';
      voice_note_url?: string;
      batch_id?: string;
    }
  ): Promise<ApiResult<{ batch_id: string; status: string; votes: number }>> {
    return requestJson(backendBase(), `/api/payouts/${encodeURIComponent(orderId)}/quorum`, {
      method: 'POST',
      body: payload,
    });
  },

  exportUpiCsv(orderId: string): Promise<ApiResult<string>> {
    return requestText(
      backendBase(),
      `/api/payouts/${encodeURIComponent(orderId)}/export?format=upi_csv`
    );
  },

  exportLokOsVoucher(orderId: string): Promise<ApiResult<Record<string, unknown>>> {
    return requestJson<Record<string, unknown>>(
      backendBase(),
      `/api/payouts/${encodeURIComponent(orderId)}/export?format=lokos_voucher`
    );
  },
};
