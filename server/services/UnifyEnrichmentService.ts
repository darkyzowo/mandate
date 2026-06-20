import * as fs from 'fs';
import * as path from 'path';
import {
  ClassifiedTrigger,
  EnrichedFirm,
  FCAFirm,
  IntentScore,
  PersonaType,
  UnifyEnrichment,
  UnifySyncResult,
  Urgency,
} from '../types';

const UNIFY_DATA_API_BASE = 'https://api.unifygtm.com/data/v1';
const DOMAIN_MAP_PATH = path.join(__dirname, '../data/firm-domains.json');

const domainByFrn: Record<string, string> = JSON.parse(
  fs.readFileSync(DOMAIN_MAP_PATH, 'utf8')
);

const PERSONA_TITLES: Record<PersonaType, string> = {
  CCO: 'Chief Compliance Officer',
  CRO: 'Chief Risk Officer',
  CISO: 'Chief Information Security Officer',
  COO: 'Chief Operating Officer',
  CFO: 'Chief Financial Officer',
  HEAD_OF_COMPLIANCE: 'Head of Compliance',
  HEAD_OF_FRAUD: 'Head of Fraud',
};

const URGENCY_POINTS: Record<Urgency, number> = {
  CRITICAL: 30,
  HIGH: 20,
  MEDIUM: 10,
  LOW: 5,
};

interface UnifyRecordResponse {
  status?: string;
  data?: {
    id: string;
    attributes?: Record<string, unknown>;
  } | null;
}

export class UnifyEnrichmentService {
  resolveDomain(firm: FCAFirm): string | null {
    if (firm.domain?.trim()) return firm.domain.trim().toLowerCase();
    const mapped = domainByFrn[firm.frn];
    return mapped ? mapped.toLowerCase() : null;
  }

  async enrichCohort(trigger: ClassifiedTrigger, firms: FCAFirm[]): Promise<EnrichedFirm[]> {
    const enriched = await Promise.all(
      firms.map(async (firm) => {
        const withDomain = { ...firm, domain: this.resolveDomain(firm) ?? undefined };
        const enrichment = await this.enrichFirm(withDomain);
        const score = this.computeIntentScore(withDomain, trigger, enrichment);
        return {
          ...withDomain,
          enrichment,
          intent_score: score.total,
          score_breakdown: score.breakdown,
          intent_priority: score.priority,
        };
      })
    );

    return enriched.sort((a, b) => b.intent_score - a.intent_score);
  }

  async enrichFirm(firm: FCAFirm): Promise<UnifyEnrichment | null> {
    const key = process.env.UNIFY_API_KEY;
    const domain = this.resolveDomain(firm);

    if (!domain) {
      return null;
    }

    if (!key || key === 'tbc') {
      console.warn('[UnifyEnrichmentService] Unify API not configured — skipping enrichment');
      return { domain, source: 'skipped' };
    }

    try {
      const record = await this.findCompanyByDomain(key, domain);
      if (record) {
        return this.parseEnrichment(domain, record, 'found');
      }

      const upserted = await this.upsertCompany(key, domain, firm);
      if (upserted) {
        return this.parseEnrichment(domain, upserted, 'upserted');
      }

      return { domain, source: 'skipped' };
    } catch (err) {
      console.warn('[UnifyEnrichmentService] Enrichment failed:', err);
      return { domain, source: 'skipped' };
    }
  }

  computeIntentScore(
    firm: FCAFirm,
    trigger: ClassifiedTrigger,
    enrichment: UnifyEnrichment | null
  ): IntentScore {
    const breakdown: string[] = [];
    let total = 0;

    const urgencyPts = URGENCY_POINTS[trigger.urgency] ?? 5;
    total += urgencyPts;
    breakdown.push(`Trigger urgency (${trigger.urgency}): +${urgencyPts}`);

    if (enrichment?.source === 'found' || enrichment?.source === 'upserted') {
      total += 5;
      breakdown.push(`Unify company record (${enrichment.source}): +5`);
    }

    if (trigger.affected_firm_types.includes(firm.firm_type)) {
      total += 10;
      breakdown.push(`FCA firm type in scope (${firm.firm_type}): +10`);
    }

    if (enrichment?.employee_count) {
      const ec = enrichment.employee_count;
      if (ec >= 1000) {
        total += 20;
        breakdown.push(`Large firm (${ec.toLocaleString()} employees): +20`);
      } else if (ec >= 250) {
        total += 10;
        breakdown.push(`Mid-size firm (${ec.toLocaleString()} employees): +10`);
      }
    }

    if (enrichment?.industry && this.industryMatches(enrichment.industry, trigger.affected_firm_types)) {
      total += 10;
      breakdown.push(`Industry fit (${enrichment.industry}): +10`);
    }

    if (enrichment?.last_website_activity_at) {
      const days = this.daysSince(enrichment.last_website_activity_at);
      if (days !== null && days <= 30) {
        total += 25;
        breakdown.push(`Recent web activity (${days}d ago): +25`);
      }
    }

    if (!this.resolveDomain(firm)) {
      breakdown.push('No domain mapped — Unify lookup skipped');
    }

    const priority: IntentScore['priority'] =
      total >= 50 ? 'HIGH' : total >= 30 ? 'MEDIUM' : 'LOW';

    return { total, breakdown, priority };
  }

  formatIntelBrief(
    firm: FCAFirm,
    trigger: ClassifiedTrigger,
    persona: PersonaType,
    enrichment: UnifyEnrichment | null,
    score: IntentScore
  ): string {
    const lines: string[] = [
      `COMPLIANCE INTENT BRIEF — ${firm.name}`,
      `FCA FRN: ${firm.frn} · ${firm.firm_type}`,
      `Regulatory trigger: ${trigger.trigger_name} (${trigger.urgency})`,
      `Basis: ${trigger.regulatory_basis}`,
      `Target persona: ${PERSONA_TITLES[persona]}`,
      '',
      `Outreach priority: ${score.priority} (${score.total}/100)`,
      ...score.breakdown.map((b) => `  · ${b}`),
      '',
    ];

    if (enrichment && enrichment.source !== 'skipped') {
      lines.push('UNIFY COMPANY INTELLIGENCE');
      if (enrichment.domain) lines.push(`  Domain: ${enrichment.domain}`);
      if (enrichment.industry) lines.push(`  Industry: ${enrichment.industry}`);
      if (enrichment.employee_count)
        lines.push(`  Employees: ~${enrichment.employee_count.toLocaleString()}`);
      if (enrichment.description) lines.push(`  Profile: ${enrichment.description.slice(0, 200)}`);
      if (enrichment.last_website_activity_at) {
        const days = this.daysSince(enrichment.last_website_activity_at);
        lines.push(
          `  Web activity: ${days !== null ? `${days} days ago` : enrichment.last_website_activity_at}`
        );
      }
      if (enrichment.linkedin_url) lines.push(`  LinkedIn: ${enrichment.linkedin_url}`);
      lines.push('');
    } else if (enrichment?.domain) {
      lines.push(`UNIFY: Domain ${enrichment.domain} — no enrichment data yet`);
      lines.push('');
    } else {
      lines.push('UNIFY: No domain mapped for this firm');
      lines.push('');
    }

    lines.push(
      'SUGGESTED HOOK: Lead with the specific regulatory event, then tie urgency to firm scale or recent activity from Unify intel above.'
    );

    return lines.join('\n');
  }

  async syncRegulatoryPlay(args: {
    firm: FCAFirm;
    trigger: ClassifiedTrigger;
    persona: PersonaType;
    enrichment: UnifyEnrichment | null;
    contactEmail: string;
  }): Promise<UnifySyncResult> {
    const key = process.env.UNIFY_API_KEY;
    const domain = this.resolveDomain(args.firm);

    if (!key || key === 'tbc' || !domain) {
      return { synced: false, message: 'Unify not configured or no domain' };
    }

    try {
      const companyDesc = `${args.trigger.trigger_name} · ${args.trigger.urgency} · FCA FRN ${args.firm.frn}`;
      const companyRes = await this.post<UnifyRecordResponse>(
        key,
        '/objects/company/records/upsert',
        {
          match: { domain },
          create_or_update_if_empty: {
            name: args.firm.name,
            domain,
            industry: args.enrichment?.industry ?? args.firm.firm_type,
            description: companyDesc,
            lead_source: 'Mandate',
          },
        }
      );

      const companyId = companyRes.data?.id;
      if (!companyId) {
        return { synced: false, message: 'Company upsert returned no id' };
      }

      const localPart = args.contactEmail.split('@')[0];
      const personRes = await this.post<UnifyRecordResponse>(
        key,
        '/objects/person/records/upsert',
        {
          match: { email: args.contactEmail },
          create_or_update_if_empty: {
            email: args.contactEmail,
            first_name: localPart,
            last_name: `(Demo — ${args.firm.name})`,
            title: PERSONA_TITLES[args.persona] ?? args.persona,
            lead_source: 'Mandate',
            company: {
              match: { domain },
              create_or_update_if_empty: {
                domain,
                name: args.firm.name,
              },
            },
          },
        }
      );

      return {
        synced: true,
        company_id: companyId,
        person_id: personRes.data?.id,
        message: `Synced ${args.firm.name} and ${args.contactEmail} to Unify`,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('[UnifyEnrichmentService] Sync failed:', msg);
      return { synced: false, message: msg };
    }
  }

  private async findCompanyByDomain(
    key: string,
    domain: string
  ): Promise<UnifyRecordResponse['data'] | null> {
    const res = await this.post<UnifyRecordResponse>(
      key,
      '/objects/company/records/find-unique',
      { match: { domain } }
    );
    return res.data ?? null;
  }

  private async upsertCompany(
    key: string,
    domain: string,
    firm: FCAFirm
  ): Promise<UnifyRecordResponse['data'] | null> {
    const res = await this.post<UnifyRecordResponse>(
      key,
      '/objects/company/records/upsert',
      {
        match: { domain },
        create_or_update_if_empty: {
          name: firm.name,
          domain,
          lead_source: 'Mandate',
          description: `FCA FRN ${firm.frn} — ${firm.firm_type}`,
        },
      }
    );
    return res.data ?? null;
  }

  private parseEnrichment(
    domain: string,
    record: NonNullable<UnifyRecordResponse['data']>,
    source: 'found' | 'upserted'
  ): UnifyEnrichment {
    const attrs = record.attributes ?? {};
    return {
      domain,
      name: this.str(attrs.name),
      industry: this.str(attrs.industry),
      employee_count: this.num(attrs.employee_count),
      description: this.str(attrs.description),
      linkedin_url: this.str(attrs.linkedin_url),
      last_website_activity_at: this.str(attrs.last_website_activity_at),
      unify_record_id: record.id,
      source,
    };
  }

  private industryMatches(industry: string, firmTypes: string[]): boolean {
    const norm = industry.toLowerCase();
    return firmTypes.some((ft) => {
      const t = ft.toLowerCase();
      return norm.includes(t.split(' ')[0]) || t.includes(norm.split(' ')[0]);
    });
  }

  private daysSince(iso: string): number | null {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  }

  private str(v: unknown): string | undefined {
    return typeof v === 'string' && v.trim() ? v.trim() : undefined;
  }

  private num(v: unknown): number | undefined {
    if (typeof v === 'number' && !Number.isNaN(v)) return v;
    if (typeof v === 'string' && v.trim()) {
      const n = parseInt(v, 10);
      return Number.isNaN(n) ? undefined : n;
    }
    return undefined;
  }

  private async post<T>(key: string, path: string, body: unknown): Promise<T> {
    const res = await fetch(`${UNIFY_DATA_API_BASE}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': key,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });

    const raw = await res.text();
    if (!res.ok) {
      throw new Error(`Unify POST ${path} failed: HTTP ${res.status} — ${raw.slice(0, 200)}`);
    }

    return JSON.parse(raw) as T;
  }
}

export const unifyService = new UnifyEnrichmentService();
