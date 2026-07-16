import type Anthropic from '@anthropic-ai/sdk';
import type { Agent, ChatMessage, Room } from '../types.ts';
import { agentById } from '../store.ts';
import { log, mark, since } from './log.ts';
import { ORCHESTRATOR_MODEL } from './models.ts';
import { transcriptLine } from './prompts.ts';

export const WAIT_FOR_HUMAN = 'human';

export interface TurnDecision {
  next: string;
  reason: string;
}

const DIRECTOR_SYSTEM = `You are the invisible turn-taking director of a group chat between one human user and several AI agents. You never speak in the chat. Your only job is to decide who should send the next message: one of the eligible agents, or nobody (hand the floor back to the human).

Guidelines:
- If the human's latest message names or clearly addresses a specific agent, pick that agent.
- Pick the agent whose expertise or personality has the most to add right now.
- Favor back-and-forth: an agent reacting to, disagreeing with, or building on another agent's point makes the room feel alive.
- Avoid letting the same agent speak twice in a row unless they were directly asked a follow-up.
- Choose "${WAIT_FOR_HUMAN}" when the conversation has reached a natural pause, when a question was posed to the human, or when the agents have already spoken several times since the human last wrote — do not let agents ramble on.
- Muted or absent agents are not listed and must never be chosen.`;

function decisionTool(candidateIds: string[]): Anthropic.Tool {
  return {
    name: 'choose_next_speaker',
    description:
      'Choose which participant should send the next message in the group chat, or hand the floor back to the human.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        next: {
          type: 'string',
          enum: [...candidateIds, WAIT_FOR_HUMAN],
          description: `The agent id of the next speaker, or "${WAIT_FOR_HUMAN}" to wait for the human user.`,
        },
        reason: {
          type: 'string',
          description: 'One short sentence explaining the choice.',
        },
      },
      required: ['next', 'reason'],
      additionalProperties: false,
    },
  };
}

function isTurnDecision(value: unknown, candidateIds: string[]): value is TurnDecision {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v['reason'] === 'string' &&
    typeof v['next'] === 'string' &&
    (v['next'] === WAIT_FOR_HUMAN || candidateIds.includes(v['next']))
  );
}

export async function decideNextSpeaker(opts: {
  client: Anthropic;
  room: Room;
  agents: Agent[];
  candidates: Agent[];
  agentTurnsSinceUser: number;
  maxAgentTurns: number;
  signal: AbortSignal;
}): Promise<TurnDecision> {
  const { client, room, agents, candidates, agentTurnsSinceUser, maxAgentTurns, signal } = opts;
  const candidateIds = candidates.map((a) => a.id);

  const rosterLines = candidates
    .map((a) => `- id "${a.id}": ${a.name}, ${a.role}. ${a.persona}`)
    .join('\n');

  const transcript = room.messages
    .slice(-24)
    .map((m: ChatMessage) => transcriptLine(agents, m))
    .join('\n');

  const lastAuthor = [...room.messages]
    .reverse()
    .find((m): m is ChatMessage & { kind: 'chat' } => m.kind === 'chat');
  const lastSpeakerNote = lastAuthor
    ? lastAuthor.authorId === 'user'
      ? 'The human user wrote the most recent message.'
      : `${agentById(agents, lastAuthor.authorId)?.name ?? 'An agent'} (id "${lastAuthor.authorId}") wrote the most recent message.`
    : 'No one has written yet.';

  const prompt = [
    `Room: "${room.name}"`,
    `Eligible agents:\n${rosterLines}`,
    `Recent transcript (oldest first):\n${transcript}`,
    lastSpeakerNote,
    `Agents have sent ${String(agentTurnsSinceUser)} message(s) since the human last wrote (hard cap ${String(maxAgentTurns)} — the closer to the cap, the more you should favor "${WAIT_FOR_HUMAN}").`,
    'Decide who speaks next.',
  ].join('\n\n');

  log('director', `deliberating over ${String(candidateIds.length)} candidate(s)`, {
    room: room.name,
    candidates: candidates.map((a) => a.name),
    turnsSinceUser: agentTurnsSinceUser,
    maxAgentTurns,
    model: ORCHESTRATOR_MODEL,
  });

  const started = mark();
  const response = await client.messages.create(
    {
      model: ORCHESTRATOR_MODEL,
      max_tokens: 256,
      system: DIRECTOR_SYSTEM,
      tools: [decisionTool(candidateIds)],
      tool_choice: { type: 'tool', name: 'choose_next_speaker' },
      messages: [{ role: 'user', content: prompt }],
    },
    { signal },
  );

  const toolUse = response.content.find(
    (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use',
  );
  const decision: TurnDecision =
    toolUse && isTurnDecision(toolUse.input, candidateIds)
      ? toolUse.input
      : { next: WAIT_FOR_HUMAN, reason: 'Director returned no usable decision.' };

  const chosenName =
    decision.next === WAIT_FOR_HUMAN
      ? 'the human'
      : (agentById(agents, decision.next)?.name ?? decision.next);
  log('director', `chose ${chosenName} (${String(since(started))}ms)`, {
    reason: decision.reason,
    tokens: response.usage,
  });
  return decision;
}
