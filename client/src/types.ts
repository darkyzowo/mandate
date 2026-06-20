export interface RegulatoryItem {
  id: string;
  title: string;
  date: string;
  url: string;
  summary: string;
  source: 'BOE_PRA' | 'FCA' | 'SEED';
}

export type TriggerId =
  | 'CONSUMER_DUTY'
  | 'OP_RES'
  | 'DORA'
  | 'APP_FRAUD'
  | 'BASEL_31'
  | 'UNCLASSIFIED';

export type Urgency = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type PersonaType =
  | 'CCO'
  | 'CRO'
  | 'CISO'
  | 'COO'
  | 'CFO'
  | 'HEAD_OF_COMPLIANCE'
  | 'HEAD_OF_FRAUD';

export interface ClassifiedTrigger extends RegulatoryItem {
  trigger_id: TriggerId;
  trigger_name: string;
  confidence: number;
  affected_firm_types: string[];
  buyer_personas: PersonaType[];
  urgency: Urgency;
  regulatory_basis: string;
}

export interface FCAFirm {
  frn: string;
  name: string;
  firm_type: string;
  status: 'Authorised';
  registered_address?: string;
  domain?: string;
}

export interface UnifyEnrichment {
  domain: string;
  name?: string;
  industry?: string;
  employee_count?: number;
  description?: string;
  linkedin_url?: string;
  last_website_activity_at?: string;
  unify_record_id?: string;
  source: 'found' | 'upserted' | 'skipped';
}

export interface UnifySyncResult {
  company_id?: string;
  person_id?: string;
  synced: boolean;
  message?: string;
}

export interface EnrichedFirm extends FCAFirm {
  enrichment: UnifyEnrichment | null;
  intent_score: number;
  score_breakdown: string[];
  intent_priority: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface SequenceStep {
  step: number;
  delay_days: number;
  subject: string;
  body: string;
}

export interface OutboundSequence {
  id: string;
  trigger_id: string;
  trigger_name: string;
  regulatory_basis: string;
  firm: FCAFirm;
  persona: PersonaType;
  vendor_description: string;
  generated_at: string;
  steps: SequenceStep[];
  enrichment?: UnifyEnrichment | null;
  intel_brief?: string;
  intent_score?: number;
  intent_priority?: 'HIGH' | 'MEDIUM' | 'LOW';
  unify_sync?: UnifySyncResult;
}

export const URGENCY_ORDER: Record<Urgency, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export const URGENCY_COLORS: Record<Urgency, string> = {
  CRITICAL: '#DC2626',
  HIGH: '#D97706',
  MEDIUM: '#CA8A04',
  LOW: '#6B7280',
};

export const PERSONA_LABELS: Record<PersonaType, string> = {
  CCO: 'CCO',
  CRO: 'CRO',
  CISO: 'CISO',
  COO: 'COO',
  CFO: 'CFO',
  HEAD_OF_COMPLIANCE: 'Head of Compliance',
  HEAD_OF_FRAUD: 'Head of Fraud',
};
