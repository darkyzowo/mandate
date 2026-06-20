import * as fs from 'fs';
import * as path from 'path';
import { XMLParser } from 'fast-xml-parser';
import { RegulatoryItem } from '../types';

const BOE_RSS_URL = 'https://www.bankofengland.co.uk/rss/prudential-regulation-publications';
const SEED_PATH = path.join(__dirname, '../../data/seed-triggers.json');

export class RegulatoryFeedService {
  async fetchFeed(): Promise<RegulatoryItem[]> {
    const seeds = this.loadSeedData();
    try {
      const res = await fetch(BOE_RSS_URL, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      const parser = new XMLParser({ ignoreAttributes: false });
      const parsed = parser.parse(xml);
      const items = parsed?.rss?.channel?.item ?? [];
      const arr = Array.isArray(items) ? items : [items];
      const live = arr.map((item: any) => ({
        id: this.generateId(item.link ?? item.guid ?? ''),
        title: item.title ?? '',
        date: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
        url: item.link ?? item.guid ?? '',
        summary: (item.description ?? '').slice(0, 300),
        source: 'BOE_PRA' as const,
      }));
      return [...seeds, ...live];
    } catch (err) {
      console.warn('[RegulatoryFeedService] Live fetch failed, using seed data:', err);
      return seeds;
    }
  }

  private generateId(url: string): string {
    let hash = 0;
    for (let i = 0; i < url.length; i++) {
      hash = (hash << 5) - hash + url.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash).toString(16).slice(0, 12);
  }

  private loadSeedData(): RegulatoryItem[] {
    return JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
  }
}
