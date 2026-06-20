import type { EnrichedFirm, OutboundSequence, PersonaType } from '../types';
import { PERSONA_LABELS } from '../types';

export interface SequenceStaleInfo {
  stale: boolean;
  reasons: string[];
}

export function getSequenceStaleInfo(
  sequence: OutboundSequence | null,
  persona: PersonaType | null,
  firms: EnrichedFirm[],
  selectedFirmIndex: number,
  vendorDescription: string
): SequenceStaleInfo {
  if (!sequence || !persona) return { stale: false, reasons: [] };

  const reasons: string[] = [];
  const firm = firms[selectedFirmIndex];

  if (sequence.persona !== persona) {
    reasons.push(
      `Persona changed (${PERSONA_LABELS[sequence.persona]} → ${PERSONA_LABELS[persona]})`
    );
  }

  if (firm && sequence.firm.frn !== firm.frn) {
    reasons.push(`Target firm changed (${sequence.firm.name} → ${firm.name})`);
  }

  if (
    firm &&
    sequence.intent_score !== undefined &&
    firm.intent_score !== sequence.intent_score
  ) {
    reasons.push(
      `Unify intent score changed (${sequence.intent_score} → ${firm.intent_score})`
    );
  }

  if (sequence.vendor_description.trim() !== vendorDescription.trim()) {
    reasons.push('Vendor description changed');
  }

  return { stale: reasons.length > 0, reasons };
}
