import Anthropic from '@anthropic-ai/sdk';

/**
 * Roundtable is a fully client-side app: the user's own API key is stored locally
 * and calls go straight from the browser to the Anthropic API, which is why
 * `dangerouslyAllowBrowser` is required here.
 */
export function createClient(apiKey: string): Anthropic {
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 });
}
