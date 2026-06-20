import { RegulatoryItem, ClassifiedTrigger } from '../types';
import { buildClassificationPrompt } from '../prompts/classification';
import { llmService } from './LLMService';

const BATCH_SIZE = 5;
const TOKENS_PER_ITEM = 400;

export class TriggerClassificationService {
  async classify(items: RegulatoryItem[]): Promise<ClassifiedTrigger[]> {
    const results: ClassifiedTrigger[] = [];

    for (let i = 0; i < items.length; i += BATCH_SIZE) {
      const batch = items.slice(i, i + BATCH_SIZE);
      const classified = await this.classifyBatch(batch);
      results.push(...classified);
    }

    return results;
  }

  private async classifyBatch(items: RegulatoryItem[]): Promise<ClassifiedTrigger[]> {
    const prompt = buildClassificationPrompt(JSON.stringify(items, null, 2));
    const maxTokens = Math.min(4096, Math.max(1200, items.length * TOKENS_PER_ITEM));
    const raw = await llmService.complete(prompt, maxTokens);
    const parsed = this.parseJSON<ClassifiedTrigger[]>(raw);

    return parsed
      .map(item => {
        const source = items.find(i => i.id === item.id);
        if (!source) return null;
        return {
          ...source,
          ...item,
          trigger_id: item.confidence < 0.70 ? 'UNCLASSIFIED' : item.trigger_id,
        } as ClassifiedTrigger;
      })
      .filter((item): item is ClassifiedTrigger => item !== null);
  }

  private parseJSON<T>(raw: string): T {
    const cleaned = raw.replace(/```json|```/g, '').trim();
    const start = cleaned.indexOf('[');
    const end = cleaned.lastIndexOf(']');
    if (start === -1 || end === -1) {
      throw new Error('LLM response did not contain a JSON array');
    }
    return JSON.parse(cleaned.slice(start, end + 1));
  }
}
