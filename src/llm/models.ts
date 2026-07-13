import type { ModelTier } from '../types.ts';

export interface TierConfig {
  model: string;
  maxTokens: number;
  /** Adaptive thinking — set explicitly where it is not the model default. */
  thinking: boolean;
  effort?: 'low' | 'medium' | 'high';
  /** Extra style instruction appended to the agent's system prompt. */
  styleNudge?: string;
}

export const TIER_CONFIG: Record<ModelTier, TierConfig> = {
  fast: {
    model: 'claude-haiku-4-5',
    maxTokens: 1024,
    thinking: false,
  },
  balanced: {
    // Sonnet 5 runs adaptive thinking by default when `thinking` is omitted.
    model: 'claude-sonnet-5',
    maxTokens: 2048,
    thinking: false,
    effort: 'medium',
  },
  deep: {
    model: 'claude-opus-4-8',
    maxTokens: 8192,
    thinking: true,
    effort: 'high',
  },
  creative: {
    model: 'claude-opus-4-8',
    maxTokens: 4096,
    thinking: true,
    effort: 'medium',
    styleNudge:
      'Vary your phrasing and structure across messages; take creative, unexpected angles rather than the obvious response.',
  },
};

/** Cheap, fast model for the invisible turn-taking director. */
export const ORCHESTRATOR_MODEL = 'claude-haiku-4-5';
