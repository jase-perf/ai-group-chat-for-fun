/** Model tier an agent runs on; mapped to a concrete Anthropic model in llm/models.ts. */
export type ModelTier = 'fast' | 'balanced' | 'deep' | 'creative';

export const MODEL_TIER_LABELS: Record<ModelTier, string> = {
  fast: 'Fast (Haiku 4.5)',
  balanced: 'Balanced (Sonnet 5)',
  deep: 'Deep reasoning (Opus 4.8)',
  creative: 'Creative (Opus 4.8)',
};

export interface Agent {
  id: string;
  name: string;
  role: string;
  color: string;
  /** One-line voice definition shown in the card and injected into the prompt. */
  persona: string;
  /** Full system prompt for the agent. */
  prompt: string;
  /** Extra context (docs, facts) the agent should know. */
  context: string;
  model: ModelTier;
  /** Key into the built-in avatar set; agents without one get an initial-letter avatar. */
  builtinAvatar?: string;
}

export type ChatMessage =
  | {
      kind: 'system';
      id: string;
      text: string;
      at: number;
    }
  | {
      kind: 'chat';
      id: string;
      /** Agent id, or 'user' for the human. */
      authorId: string;
      text: string;
      at: number;
      /** True while tokens are still streaming in. */
      streaming?: boolean;
      /** Set when the message is an error notice from the engine. */
      error?: boolean;
    };

export interface Room {
  id: string;
  name: string;
  /** Seated agents, in seat order. */
  agentIds: string[];
  /** Seated agents currently muted (asked not to reply for a bit). */
  mutedIds: string[];
  messages: ChatMessage[];
  lastActivity: number;
}

export const USER_ID = 'user';
export const USER_NAME = 'You';
export const USER_COLOR = '#5b6470';

/** Max consecutive agent messages before the floor is handed back to the human. */
export const MAX_AGENT_TURNS = 4;
