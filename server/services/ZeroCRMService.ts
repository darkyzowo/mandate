import { OutboundSequence, PersonaType, SequenceStep } from '../types';

const ZERO_API_BASE = 'https://api.zero.inc';
const ZERO_APP_BASE = 'https://app.zero.inc';

const PERSONA_TITLES: Record<PersonaType, string> = {
  CCO: 'Chief Compliance Officer',
  CRO: 'Chief Risk Officer',
  CISO: 'Chief Information Security Officer',
  COO: 'Chief Operating Officer',
  CFO: 'Chief Financial Officer',
  HEAD_OF_COMPLIANCE: 'Head of Compliance',
  HEAD_OF_FRAUD: 'Head of Fraud',
};

export interface ZeroPushResult {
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
}

export class ZeroCRMService {
  async pushPlay(sequence: OutboundSequence): Promise<ZeroPushResult> {
    const key = process.env.ZERO_API_KEY;
    const workspaceId = process.env.ZERO_WORKSPACE_ID;

    if (!key || key === 'tbc' || !workspaceId || workspaceId === 'tbc') {
      console.warn('[ZeroCRMService] Zero API not configured — preview mode');
      return { success: false, error: 'Zero API not configured' };
    }

    const demoEmail =
      process.env.ZERO_DEMO_CONTACT_EMAIL?.trim() || 'demo@example.com';

    try {
      const company = await this.findOrCreateCompany(
        key,
        workspaceId,
        sequence.firm.name,
        sequence.firm.frn
      );

      const contact = await this.findOrCreateContact(
        key,
        workspaceId,
        company.id,
        demoEmail,
        sequence.persona,
        sequence.firm.name
      );

      const baseDate = new Date(sequence.generated_at || Date.now());
      const taskIds: string[] = [];

      const intelTaskId = await this.createIntelBriefTask(
        key,
        workspaceId,
        sequence,
        company.id,
        contact.id,
        baseDate
      );
      taskIds.push(intelTaskId);

      for (const step of sequence.steps) {
        const taskId = await this.createScheduledEmailTask(
          key,
          workspaceId,
          step,
          sequence,
          company.id,
          contact.id,
          baseDate
        );
        taskIds.push(taskId);
      }

      const noteId = await this.createSummaryNote(
        key,
        workspaceId,
        company.id,
        contact.id,
        sequence
      );

      console.log(
        `[ZeroCRMService] Play ${sequence.id}: company=${company.id}, contact=${contact.id}, tasks=${taskIds.join(',')}, note=${noteId}`
      );

      return {
        success: true,
        play_id: noteId,
        company_id: company.id,
        company_name: company.name,
        contact_id: contact.id,
        contact_email: demoEmail,
        task_ids: taskIds,
        zero_app_url: `${ZERO_APP_BASE}/`,
        message:
          `Rep war room ready in Zero: 1 Unify intel brief + ${taskIds.length - 1} scheduled email tasks + play note for ${company.name}. ` +
          `Open Tasks on the company record or Zero sidebar → Tasks. ` +
          `Copy emails into Gmail/Lightfern when due — Zero Sequences not required.`,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('[ZeroCRMService] Push failed:', msg);
      return { success: false, error: msg };
    }
  }

  private async findOrCreateContact(
    key: string,
    workspaceId: string,
    companyId: string,
    email: string,
    persona: PersonaType,
    firmName: string
  ): Promise<{ id: string; email: string }> {
    const where = encodeURIComponent(
      JSON.stringify({ workspaceId, email: { $eq: email } })
    );
    const search = await this.get<{ data?: { id: string; email: string; companyId?: string }[] }>(
      key,
      `/api/contacts?where=${where}&limit=5`
    );

    const existing = search.data?.[0];
    if (existing) {
      console.log(`[ZeroCRMService] Found contact: ${existing.email} (${existing.id})`);
      return { id: existing.id, email: existing.email };
    }

    const localPart = email.split('@')[0];
    const created = await this.post<{ data: { id: string; email: string } }>(
      key,
      '/api/contacts',
      {
        workspaceId,
        companyId,
        email,
        name: `${localPart} (Demo — ${firmName})`,
        title: PERSONA_TITLES[persona] ?? persona,
        source: 'mandate',
        externalId: `mandate_demo_${email}`,
      }
    );

    if (!created.data?.id) throw new Error('Zero contact create returned no id');
    console.log(`[ZeroCRMService] Created contact: ${email} (${created.data.id})`);
    return { id: created.data.id, email: created.data.email };
  }

  private async createIntelBriefTask(
    key: string,
    workspaceId: string,
    sequence: OutboundSequence,
    companyId: string,
    contactId: string,
    baseDate: Date
  ): Promise<string> {
    const brief = sequence.intel_brief ?? this.fallbackIntelBrief(sequence);
    const body = [
      brief,
      '',
      '---',
      `Regulatory trigger: ${sequence.trigger_name}`,
      `Basis: ${sequence.regulatory_basis}`,
      `Persona: ${PERSONA_TITLES[sequence.persona] ?? sequence.persona}`,
      sequence.intent_score !== undefined
        ? `Compliance Intent Score: ${sequence.intent_score}/100 (${sequence.intent_priority ?? 'MEDIUM'})`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const created = await this.post<{ data: { id: string } }>(key, '/api/tasks', {
      workspaceId,
      name: `[Mandate] Unify Intel Brief — read before outreach`,
      deadline: baseDate.toISOString(),
      priority: 4,
      companyIds: [companyId],
      contactIds: [contactId],
      source: 'mandate',
      externalId: `${sequence.id}_intel_brief`,
      description: this.tiptapDoc(body),
    });

    if (!created.data?.id) throw new Error('Intel brief task create failed');
    return created.data.id;
  }

  private fallbackIntelBrief(sequence: OutboundSequence): string {
    return [
      `COMPLIANCE INTENT BRIEF — ${sequence.firm.name}`,
      `FCA FRN: ${sequence.firm.frn}`,
      `Trigger: ${sequence.trigger_name}`,
      sequence.enrichment?.domain
        ? `Unify domain: ${sequence.enrichment.domain}`
        : 'No Unify enrichment available',
    ].join('\n');
  }

  private async createScheduledEmailTask(
    key: string,
    workspaceId: string,
    step: SequenceStep,
    sequence: OutboundSequence,
    companyId: string,
    contactId: string,
    baseDate: Date
  ): Promise<string> {
    const deadline = this.addDays(baseDate, step.delay_days);
    const name = `[Mandate] Email ${step.step} · Day ${step.delay_days}: ${step.subject.slice(0, 50)}`;

    const created = await this.post<{ data: { id: string } }>(key, '/api/tasks', {
      workspaceId,
      name,
      deadline: deadline.toISOString(),
      priority: step.step === 1 ? 3 : 2,
      companyIds: [companyId],
      contactIds: [contactId],
      source: 'mandate',
      externalId: `${sequence.id}_step_${step.step}`,
      description: this.tiptapDoc(
        `To: ${sequence.persona} at ${sequence.firm.name}\nSubject: ${step.subject}\n\n${step.body}`
      ),
    });

    if (!created.data?.id) throw new Error(`Task create failed for step ${step.step}`);
    return created.data.id;
  }

  private async createSummaryNote(
    key: string,
    workspaceId: string,
    companyId: string,
    contactId: string,
    sequence: OutboundSequence
  ): Promise<string> {
    const intelSection = sequence.intel_brief
      ? `UNIFY INTELLIGENCE\n${sequence.intel_brief}\n\n---\n\n`
      : '';

    const regulatorySection = [
      'REGULATORY TRIGGER',
      `${sequence.trigger_name}`,
      `Basis: ${sequence.regulatory_basis}`,
      sequence.intent_score !== undefined
        ? `Intent score: ${sequence.intent_score}/100 (${sequence.intent_priority})`
        : '',
      '',
      '---',
      '',
    ].join('\n');

    const bodyText = sequence.steps
      .map(
        (s) =>
          `Step ${s.step} (Day ${s.delay_days})\nSubject: ${s.subject}\n\n${s.body}`
      )
      .join('\n\n---\n\n');

    const created = await this.post<{ data: { id: string } }>(key, '/api/notes', {
      workspaceId,
      companyId,
      contactId,
      name: `[Mandate] ${sequence.trigger_name} — ${sequence.firm.name}`,
      emoji: '📋',
      source: 'mandate',
      externalId: sequence.id,
      content: this.tiptapDoc(`${regulatorySection}${intelSection}EMAIL SEQUENCE\n\n${bodyText}`),
    });

    if (!created.data?.id) throw new Error('Note create returned no id');
    return created.data.id;
  }

  private async findOrCreateCompany(
    key: string,
    workspaceId: string,
    name: string,
    frn: string
  ): Promise<{ id: string; name: string }> {
    const where = encodeURIComponent(
      JSON.stringify({ workspaceId, name: { $contains: name.split(' ')[0] } })
    );
    const search = await this.get<{ data?: { id: string; name: string }[] }>(
      key,
      `/api/companies?where=${where}&limit=20`
    );

    const exact = search.data?.find((c) => c.name.toLowerCase() === name.toLowerCase());
    const partial = search.data?.find((c) =>
      c.name.toLowerCase().includes(name.toLowerCase().slice(0, 8))
    );
    const match = exact ?? partial;
    if (match) {
      console.log(`[ZeroCRMService] Found company: ${match.name} (${match.id})`);
      return match;
    }

    const created = await this.post<{ data: { id: string; name: string } }>(
      key,
      '/api/companies',
      {
        workspaceId,
        name,
        description: `FCA FRN ${frn} — created by Mandate`,
        source: 'mandate',
        externalId: `fca_frn_${frn}`,
        location: { country: 'United Kingdom' },
      }
    );

    if (!created.data?.id) throw new Error('Zero company create returned no id');
    console.log(`[ZeroCRMService] Created company: ${created.data.name} (${created.data.id})`);
    return created.data;
  }

  private addDays(base: Date, days: number): Date {
    const d = new Date(base);
    d.setUTCDate(d.getUTCDate() + days);
    d.setUTCHours(9, 0, 0, 0);
    return d;
  }

  private tiptapDoc(text: string) {
    const paragraphs = text.split(/\n\n+/).filter((p) => p.trim().length > 0);
    return {
      type: 'doc',
      content: (paragraphs.length > 0 ? paragraphs : [text]).map((para) => ({
        type: 'paragraph',
        content: [{ type: 'text', text: para.trim() }],
      })),
    };
  }

  private async get<T>(key: string, path: string): Promise<T> {
    const res = await fetch(`${ZERO_API_BASE}${path}`, {
      headers: this.headers(key),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`Zero GET ${path} failed: HTTP ${res.status}`);
    return res.json() as Promise<T>;
  }

  private async post<T>(key: string, path: string, body: unknown): Promise<T> {
    const res = await fetch(`${ZERO_API_BASE}${path}`, {
      method: 'POST',
      headers: this.headers(key),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    const raw = await res.text();
    if (!res.ok) {
      throw new Error(`Zero POST ${path} failed: HTTP ${res.status} — ${raw.slice(0, 200)}`);
    }
    return JSON.parse(raw) as T;
  }

  private headers(apiKey: string): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    };
  }
}
