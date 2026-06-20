import type { ClassifiedTrigger, FCAFirm, OutboundSequence, PersonaType } from '../types';

export type PushStatus = 'idle' | 'pushing' | 'success' | 'preview';

export interface TriggerPlayState {
  sequence: OutboundSequence | null;
  pushStatus: PushStatus;
  pushHint: string | null;
  demoContactEmail: string | null;
  zeroAppUrl: string | null;
  persona: PersonaType | null;
  vendorDescription: string;
  selectedFirmIndex: number;
}

export function defaultPlayState(
  trigger: ClassifiedTrigger,
  defaultVendor: string
): TriggerPlayState {
  return {
    sequence: null,
    pushStatus: 'idle',
    pushHint: null,
    demoContactEmail: null,
    zeroAppUrl: null,
    persona: trigger.buyer_personas[0] ?? 'CCO',
    vendorDescription: defaultVendor,
    selectedFirmIndex: 0,
  };
}

export function snapshotPlayState(state: {
  sequence: OutboundSequence | null;
  pushStatus: PushStatus;
  pushHint: string | null;
  demoContactEmail: string | null;
  zeroAppUrl: string | null;
  persona: PersonaType | null;
  vendorDescription: string;
  selectedFirmIndex: number;
}): TriggerPlayState {
  return { ...state };
}

export function hasGeneratedPlay(state: TriggerPlayState | undefined): boolean {
  return Boolean(state?.sequence);
}

export interface FirmsCache {
  firms: FCAFirm[];
  loaded: boolean;
}
