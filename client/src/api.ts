import type {
  ClassifiedTrigger,
  EnrichedFirm,
  FCAFirm,
  OutboundSequence,
  PersonaType,
  RegulatoryItem,
} from './types';

const BASE = '/api';

export async function fetchFeed(): Promise<RegulatoryItem[]> {
  const res = await fetch(`${BASE}/feed`);
  if (!res.ok) throw new Error(`Feed error: ${res.status}`);
  return res.json();
}

export async function classifyItems(items: RegulatoryItem[]): Promise<ClassifiedTrigger[]> {
  const res = await fetch(`${BASE}/classify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(items),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Classify error: ${res.status}`);
  }
  return res.json();
}

export async function fetchFirms(triggerId: string): Promise<FCAFirm[]> {
  const res = await fetch(`${BASE}/firms?trigger_id=${encodeURIComponent(triggerId)}`);
  if (!res.ok) throw new Error(`Firms error: ${res.status}`);
  return res.json();
}

export async function enrichCohort(payload: {
  trigger: ClassifiedTrigger;
  firms: FCAFirm[];
}): Promise<{ firms: EnrichedFirm[] }> {
  const res = await fetch(`${BASE}/enrich/cohort`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Enrich error: ${res.status}`);
  return res.json();
}

export async function generateSequence(payload: {
  trigger: ClassifiedTrigger;
  vendorDescription: string;
  persona: PersonaType;
  firm: FCAFirm;
}): Promise<OutboundSequence> {
  const res = await fetch(`${BASE}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Generate error: ${res.status}`);
  return res.json();
}

export async function pushToCRM(sequence: OutboundSequence): Promise<{
  success: boolean;
  play_id?: string;
  company_id?: string;
  company_name?: string;
  contact_id?: string;
  contact_email?: string;
  task_ids?: string[];
  zero_app_url?: string;
  message?: string;
  error?: string;
}> {
  const res = await fetch(`${BASE}/push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sequence),
  });
  if (!res.ok) throw new Error(`Push error: ${res.status}`);
  return res.json();
}
