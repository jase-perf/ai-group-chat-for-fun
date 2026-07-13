import Anthropic from '@anthropic-ai/sdk';
import type { Agent, Room } from '../types.ts';
import { MAX_AGENT_TURNS, USER_ID } from '../types.ts';
import { agentById, systemMessage, useStore } from '../store.ts';
import { createClient } from './client.ts';
import { TIER_CONFIG } from './models.ts';
import { buildAgentMessages, buildAgentSystemPrompt } from './prompts.ts';
import { decideNextSpeaker, WAIT_FOR_HUMAN } from './orchestrator.ts';

/** One in-flight conversation loop per room; a new user message replaces the old loop. */
const controllers = new Map<string, AbortController>();

export function stopConversation(roomId: string): void {
  controllers.get(roomId)?.abort();
  controllers.delete(roomId);
  useStore.getState().setEngine(roomId, { thinkingId: null, speakingId: null, running: false });
}

/** Append the human's message and let the agents take it from there. */
export function sendUserMessage(roomId: string, text: string, directedId: string | null): void {
  useStore.getState().appendMessage(roomId, {
    kind: 'chat',
    id: crypto.randomUUID(),
    authorId: USER_ID,
    text,
    at: Date.now(),
  });
  void runLoop(roomId, directedId);
}

function countAgentTurnsSinceUser(room: Room): number {
  let count = 0;
  for (let i = room.messages.length - 1; i >= 0; i--) {
    const msg = room.messages[i];
    if (msg?.kind !== 'chat') continue;
    if (msg.authorId === USER_ID) break;
    count++;
  }
  return count;
}

function isAbortError(err: unknown): boolean {
  return (
    err instanceof Anthropic.APIUserAbortError ||
    (err instanceof DOMException && err.name === 'AbortError')
  );
}

function eligibleAgents(room: Room, agents: Agent[]): Agent[] {
  return room.agentIds
    .filter((id) => !room.mutedIds.includes(id))
    .map((id) => agentById(agents, id))
    .filter((a): a is Agent => a !== undefined);
}

async function runLoop(roomId: string, directedId: string | null): Promise<void> {
  controllers.get(roomId)?.abort();
  const controller = new AbortController();
  controllers.set(roomId, controller);
  const { signal } = controller;

  const state = () => useStore.getState();
  const roomNow = (): Room | undefined => state().rooms.find((r) => r.id === roomId);

  try {
    for (;;) {
      const room = roomNow();
      if (!room) return;
      const candidates = eligibleAgents(room, state().agents);
      if (candidates.length === 0) return;

      const turnsSoFar = countAgentTurnsSinceUser(room);
      if (turnsSoFar >= MAX_AGENT_TURNS) return;

      const apiKey = state().apiKey;
      if (!apiKey) return;
      const client = createClient(apiKey);

      // Pick the next speaker: a directed question skips the director once.
      let speaker: Agent | undefined;
      if (turnsSoFar === 0 && directedId !== null) {
        speaker = candidates.find((a) => a.id === directedId);
      }
      if (!speaker && candidates.length === 1 && turnsSoFar === 0) {
        speaker = candidates[0];
      }
      if (!speaker) {
        state().setEngine(roomId, { running: true, thinkingId: null, speakingId: null });
        const decision = await decideNextSpeaker({
          client,
          room,
          agents: state().agents,
          candidates,
          agentTurnsSinceUser: turnsSoFar,
          maxAgentTurns: MAX_AGENT_TURNS,
          signal,
        });
        if (signal.aborted) return;
        if (decision.next === WAIT_FOR_HUMAN) return;
        speaker = candidates.find((a) => a.id === decision.next);
      }
      if (!speaker) return;
      const speakerId = speaker.id;

      state().setEngine(roomId, { running: true, thinkingId: speakerId, speakingId: null });

      const freshRoom = roomNow();
      if (!freshRoom) return;
      const tier = TIER_CONFIG[speaker.model];
      const stream = client.messages.stream(
        {
          model: tier.model,
          max_tokens: tier.maxTokens,
          ...(tier.thinking ? { thinking: { type: 'adaptive' as const } } : {}),
          ...(tier.effort ? { output_config: { effort: tier.effort } } : {}),
          system: buildAgentSystemPrompt(freshRoom, speaker, state().agents),
          messages: buildAgentMessages(freshRoom, speaker, state().agents),
        },
        { signal },
      );

      let messageId: string | null = null;
      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          if (messageId === null) {
            messageId = crypto.randomUUID();
            state().appendMessage(roomId, {
              kind: 'chat',
              id: messageId,
              authorId: speakerId,
              text: '',
              at: Date.now(),
              streaming: true,
            });
            state().setEngine(roomId, { thinkingId: null, speakingId: speakerId });
          }
          state().appendStreamText(roomId, messageId, event.delta.text);
        }
      }
      if (messageId !== null) {
        state().finishStreaming(roomId, messageId);
      }
      state().setEngine(roomId, { thinkingId: null, speakingId: null });
      if (signal.aborted) return;
    }
  } catch (err) {
    if (isAbortError(err) || signal.aborted) return;
    const detail = err instanceof Error ? err.message : String(err);
    state().appendMessage(roomId, systemMessage(`⚠️ Anthropic API error: ${detail}`));
  } finally {
    if (controllers.get(roomId) === controller) {
      controllers.delete(roomId);
      state().setEngine(roomId, { thinkingId: null, speakingId: null, running: false });
    }
  }
}
