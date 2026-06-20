import path from 'path';
import { Agent } from '@cursor/sdk';

export type LLMProvider = 'cursor' | 'anthropic';

const PLACEHOLDER_KEYS = new Set(['your_llm_api_key', 'tbc']);

const CURSOR_JSON_PREFIX =
  'Respond with ONLY valid JSON as requested. Do not use tools, read files, or add explanation. Output raw JSON only.\n\n';

function isConfigured(value: string | undefined): value is string {
  return Boolean(value && !PLACEHOLDER_KEYS.has(value));
}

function resolveProvider(): LLMProvider {
  const explicit = process.env.LLM_PROVIDER?.toLowerCase();
  if (explicit === 'anthropic') {
    return 'anthropic';
  }
  return 'cursor';
}

function resolveCursorModel(): string {
  return process.env.CURSOR_MODEL ?? process.env.LLM_MODEL ?? 'composer-2.5';
}

function resolveAnthropicModel(): string {
  return process.env.LLM_MODEL ?? 'claude-sonnet-4-6';
}

function mandateRoot(): string {
  return path.resolve(__dirname, '../..');
}

export class LLMService {
  get provider(): LLMProvider {
    return resolveProvider();
  }

  async complete(prompt: string, _maxTokens: number): Promise<string> {
    if (resolveProvider() === 'cursor') {
      return this.completeWithCursor(prompt);
    }
    return this.completeWithAnthropic(prompt, _maxTokens);
  }

  private async completeWithCursor(prompt: string): Promise<string> {
    if (!isConfigured(process.env.CURSOR_API_KEY)) {
      throw new Error(
        'CURSOR_API_KEY not configured — add a key from cursor.com/dashboard → Settings → API Keys, or set LLM_PROVIDER=anthropic'
      );
    }

    let result;
    try {
      // SDK resolves auth from process.env.CURSOR_API_KEY when apiKey is omitted.
      result = await Agent.prompt(`${CURSOR_JSON_PREFIX}${prompt}`, {
        model: { id: resolveCursorModel() },
        local: { cwd: mandateRoot() },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (/invalid user api key|unauthenticated/i.test(message)) {
        throw new Error(
          'Invalid CURSOR_API_KEY — create a new key at cursor.com/dashboard → Settings → API Keys, or set LLM_PROVIDER=anthropic'
        );
      }
      throw err;
    }

    if (result.status === 'error') {
      throw new Error(`Cursor SDK error (run ${result.id})`);
    }
    if (result.status === 'cancelled') {
      throw new Error(`Cursor SDK run cancelled (run ${result.id})`);
    }

    const text = result.result?.trim();
    if (!text) {
      throw new Error('Cursor SDK returned empty response');
    }
    return text;
  }

  private async completeWithAnthropic(prompt: string, maxTokens: number): Promise<string> {
    const endpoint = process.env.LLM_API_ENDPOINT;
    const key = process.env.LLM_API_KEY;

    if (!endpoint || !isConfigured(key)) {
      throw new Error(
        'LLM API not configured — set LLM_API_KEY and LLM_API_ENDPOINT, or set LLM_PROVIDER=cursor to use @cursor/sdk'
      );
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: resolveAnthropicModel(),
        max_tokens: maxTokens,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!res.ok) {
      const detail = await res.text();
      throw new Error(`LLM API error: ${res.status} — ${detail.slice(0, 200)}`);
    }

    const data = (await res.json()) as {
      content?: { text?: string }[];
      choices?: { message?: { content?: string } }[];
    };
    const text = data?.content?.[0]?.text ?? data?.choices?.[0]?.message?.content ?? '';
    if (!text) {
      throw new Error('LLM returned empty response');
    }
    return text;
  }
}

export const llmService = new LLMService();
