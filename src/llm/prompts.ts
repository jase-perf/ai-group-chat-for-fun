import type Anthropic from '@anthropic-ai/sdk';
import type { Agent, ChatMessage, Room } from '../types.ts';
import { USER_NAME } from '../types.ts';
import { agentById } from '../store.ts';
import { TIER_CONFIG } from './models.ts';

function authorName(agents: Agent[], authorId: string): string {
  if (authorId === 'user') return USER_NAME;
  return agentById(agents, authorId)?.name ?? 'Unknown';
}

/** One transcript line, e.g. `Maya Chen: Let's anchor on the problem.` */
export function transcriptLine(agents: Agent[], msg: ChatMessage): string {
  if (msg.kind === 'system') return `[event] ${msg.text}`;
  return `${authorName(agents, msg.authorId)}: ${msg.text}`;
}

export function buildAgentSystemPrompt(room: Room, agent: Agent, agents: Agent[]): string {
  const others = room.agentIds
    .filter((id) => id !== agent.id)
    .map((id) => agentById(agents, id))
    .filter((a): a is Agent => a !== undefined);

  const roster = [
    `- ${agent.name} (${agent.role}) — this is you`,
    ...others.map((a) => `- ${a.name} (${a.role})`),
    `- ${USER_NAME} — the human user`,
  ].join('\n');

  const nudge = TIER_CONFIG[agent.model].styleNudge;

  const sections = [
    `You are ${agent.name} (${agent.role}), one participant in a group chat room called "${room.name}". The room contains a human user and several AI agents, each with their own personality. You all converse together like colleagues in a shared channel.`,
    agent.persona ? `Your voice, in one line: ${agent.persona}` : null,
    `Your instructions:\n${agent.prompt}`,
    agent.context ? `Extra context you know:\n${agent.context}` : null,
    `Participants currently in the room:\n${roster}`,
    [
      'Rules for the group chat:',
      `- Write exactly one chat message, as ${agent.name}. Do not prefix it with your name.`,
      '- Keep it conversational and short — usually one to three sentences, never more than a short paragraph. This is a fast-moving chat, not an essay.',
      '- React to what was just said. Address other participants by name when it helps.',
      '- Never speak for, quote as new, or impersonate other participants.',
      '- Stay in character; disagree when your perspective calls for it.',
      '- Plain text only: no markdown headings, no bullet lists unless genuinely necessary.',
      nudge ? `- ${nudge}` : null,
    ]
      .filter((line): line is string => line !== null)
      .join('\n'),
  ];

  return sections.filter((s): s is string => s !== null).join('\n\n');
}

/**
 * Convert the room transcript into an Anthropic message array from `agent`'s
 * point of view: its own past messages are assistant turns, everything else
 * (human, other agents, join/leave events) becomes labelled user turns.
 */
export function buildAgentMessages(
  room: Room,
  agent: Agent,
  agents: Agent[],
): Anthropic.MessageParam[] {
  const merged: { role: 'user' | 'assistant'; text: string }[] = [];

  for (const msg of room.messages) {
    if (msg.kind === 'chat' && msg.error) continue;
    const role: 'user' | 'assistant' =
      msg.kind === 'chat' && msg.authorId === agent.id ? 'assistant' : 'user';
    const text =
      role === 'assistant' && msg.kind === 'chat' ? msg.text : transcriptLine(agents, msg);
    const last = merged[merged.length - 1];
    if (last?.role === role) {
      last.text += `\n${text}`;
    } else {
      merged.push({ role, text });
    }
  }

  // The API requires the first message to be a user turn.
  if (merged[0]?.role !== 'user') {
    merged.unshift({ role: 'user', text: '[event] The conversation begins.' });
  }
  // A trailing assistant turn would be an (unsupported) prefill — close it out.
  if (merged[merged.length - 1]?.role === 'assistant') {
    merged.push({
      role: 'user',
      text: '[event] The room is waiting — add one more short message continuing your thought.',
    });
  }

  return merged.map((m) => ({ role: m.role, content: m.text }));
}
