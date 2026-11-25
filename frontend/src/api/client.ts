import type { Campaign, ListEnvelope, Message, InboundMessageCreate, ApproveRequest, ApproveResult } from './types'

const API_URL = import.meta.env.VITE_API_URL;

interface ValidationDetail {
  loc: (string | number)[];
  msg: string;
}

// Flask sends `detail` as a string for domain errors (404, 409) and as a list of
// field errors when Pydantic rejects the input (422).
function errorMessage(body: { error?: string; detail?: string | ValidationDetail[] | null }, status: number) {
  if (Array.isArray(body.detail)) {
    return body.detail.map(({ loc, msg }) => `${loc.join(".").replaceAll("_", " ")}: ${msg}`).join("; ");
  }
  return body.detail ?? body.error ?? `HTTP ${status}`;
}

async function apiFetch<T> (path: string, init: RequestInit = {}): Promise<T> {

    const resp = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {"Content-Type": "application/json", ...init.headers}, 
    });
    if(!resp.ok) {
        const body = await resp.json().catch(() => ({}));
        throw new Error(errorMessage(body, resp.status));
    }
    return resp.json();

}

export function listCampaigns() {
  return apiFetch<ListEnvelope<Campaign>>("/campaigns");
}

export function getReviewQueue(campaignId: number) {
    
    return apiFetch<ListEnvelope<Message>>(`/campaigns/${campaignId}/review-queue`);

}

export function submitInbound(campaignId: number, body: InboundMessageCreate) {
  return apiFetch<Message>(`/campaigns/${campaignId}/messages/inbound`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function approveMessage(messageId: number, body: ApproveRequest = {}) {
    return apiFetch<ApproveResult>(`/messages/${messageId}/approve`, {
    method: "POST",
    body: JSON.stringify(body),
  });

}

export function rejectMessage(messageId: number) {
    return apiFetch<Message>(`/messages/${messageId}/reject`, {
    method: "POST",
  });

}