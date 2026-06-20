import { ClassifiedTrigger, FCAFirm, OutboundSequence, PersonaType, SequenceStep } from '../types';
import { buildSequencePrompt } from '../prompts/sequence';
import { EMDASH_PATTERN } from '../prompts/lightfern-style';
import { randomUUID } from 'crypto';
import { llmService } from './LLMService';
import { unifyService } from './UnifyEnrichmentService';

const FORBIDDEN_PHRASES = [
  'in today\'s regulatory environment',
  'ever-changing regulatory landscape',
  'compliance is more important than ever',
  'help you stay compliant',
  'reach out if you have questions',
  'i\'d love to',
  'excited to connect',
];

export class SequenceGenerationService {
  async generate(
    trigger: ClassifiedTrigger,
    vendorDescription: string,
    persona: PersonaType,
    firm: FCAFirm
  ): Promise<OutboundSequence> {
    const firmWithDomain = {
      ...firm,
      domain: firm.domain ?? unifyService.resolveDomain(firm) ?? undefined,
    };

    const enrichment = await unifyService.enrichFirm(firmWithDomain);
    const score = unifyService.computeIntentScore(firmWithDomain, trigger, enrichment);
    const intelBrief = unifyService.formatIntelBrief(
      firmWithDomain,
      trigger,
      persona,
      enrichment,
      score
    );

    const prompt = buildSequencePrompt(
      trigger.trigger_name,
      trigger.regulatory_basis,
      trigger.affected_firm_types,
      trigger.urgency,
      vendorDescription,
      persona,
      firmWithDomain.name,
      firmWithDomain.frn,
      firmWithDomain.firm_type,
      intelBrief
    );

    const raw = await llmService.complete(prompt, 2000);
    const parsed = this.parseJSON<{ steps: SequenceStep[] }>(raw);
    this.validateSteps(parsed.steps);

    const demoEmail =
      process.env.ZERO_DEMO_CONTACT_EMAIL?.trim() || 'demo@example.com';
    const unifySync = await unifyService.syncRegulatoryPlay({
      firm: firmWithDomain,
      trigger,
      persona,
      enrichment,
      contactEmail: demoEmail,
    });

    return {
      id: randomUUID(),
      trigger_id: trigger.trigger_id,
      trigger_name: trigger.trigger_name,
      regulatory_basis: trigger.regulatory_basis,
      firm: firmWithDomain,
      persona,
      vendor_description: vendorDescription,
      generated_at: new Date().toISOString(),
      steps: parsed.steps,
      enrichment,
      intel_brief: intelBrief,
      intent_score: score.total,
      intent_priority: score.priority,
      unify_sync: unifySync,
    };
  }

  private validateSteps(steps: SequenceStep[]): void {
    for (const step of steps) {
      const text = `${step.subject} ${step.body}`;
      if (EMDASH_PATTERN.test(text)) {
        console.warn(`[SequenceGenerationService] Em-dash detected in step ${step.step}`);
      }
      for (const phrase of FORBIDDEN_PHRASES) {
        if (step.body.toLowerCase().includes(phrase)) {
          console.warn(`[SequenceGenerationService] Forbidden phrase: "${phrase}" in step ${step.step}`);
        }
      }
    }
  }

  private parseJSON<T>(raw: string): T {
    const cleaned = raw.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  }
}
