import * as fs from 'fs';
import * as path from 'path';
import { FCAFirm } from '../types';

const SEED_PATH = path.join(__dirname, '../../data/seed-firms.json');
const DOMAIN_MAP_PATH = path.join(__dirname, '../data/firm-domains.json');
const BASE_URL = 'https://register.fca.org.uk/services/V0.1';
const THROTTLE_MS = 250;

const domainByFrn: Record<string, string> = JSON.parse(
  fs.readFileSync(DOMAIN_MAP_PATH, 'utf8')
);

function attachDomain(firm: FCAFirm): FCAFirm {
  const domain = firm.domain ?? domainByFrn[firm.frn];
  return domain ? { ...firm, domain } : firm;
}

export class FCARegisterService {
  async resolveFirmCohort(firmTypes: string[]): Promise<FCAFirm[]> {
    const email = process.env.FCA_API_EMAIL;
    const key = process.env.FCA_API_KEY;

    if (!email || !key || email === 'your@email.com') {
      console.warn('[FCARegisterService] No API credentials — using seed firms');
      return this.loadSeedFirms(firmTypes);
    }

    try {
      const results: FCAFirm[] = [];
      for (const firmType of firmTypes) {
        await this.delay(THROTTLE_MS);
        const url = `${BASE_URL}/CommonSearch?q=${encodeURIComponent(firmType)}&type=firm`;
        const res = await fetch(url, {
          headers: {
            'X-Auth-Email': email,
            'X-Auth-Key': key,
          },
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) continue;
        const data = await res.json() as any;
        const firms: FCAFirm[] = (data?.Data ?? [])
          .filter((f: any) => f.Status === 'Authorised')
          .slice(0, 10)
          .map((f: any) => ({
            frn: f['Reference Number'] ?? '',
            name: f.Name ?? '',
            firm_type: firmType,
            status: 'Authorised' as const,
          }));
        results.push(...firms);
      }
      const withDomains = results.map(attachDomain);
      return withDomains.length > 0 ? withDomains : this.loadSeedFirms(firmTypes);
    } catch (err) {
      console.warn('[FCARegisterService] Live API failed, using seed firms:', err);
      return this.loadSeedFirms(firmTypes);
    }
  }

  private loadSeedFirms(firmTypes: string[]): FCAFirm[] {
    const all: FCAFirm[] = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
    const filtered = all.filter(f => firmTypes.includes(f.firm_type));
    const list = filtered.length > 0 ? filtered : all.slice(0, 10);
    return list.map(attachDomain);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
