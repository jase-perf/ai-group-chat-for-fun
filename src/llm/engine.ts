import Anthropic from '@anthropic-ai/sdk';
import type { Agent, Room } from '../types.ts';
import { MAX_AGENT_TURNS, USER_ID } from '../types.ts';
import { agentById, systemMessage, useStore } from '../store.ts';
import { createClient } from './client.ts';
import { log, mark, since } from './log.ts';
import { TIER_CONFIG } from './models.ts';
import { buildAgentMessages, buildAgentSystemPrompt } from './prompts.ts';
import { decideNextSpeaker, WAIT_FOR_HUMAN } from './orchestrator.ts';

/** One in-flight conversation loop per room; a new user message replaces the old loop. */
const controllers = new Map<string, AbortController>();

export function stopConversation(roomId: string): void {
  if (controllers.has(roomId)) {
    log('loop', 'stopped by user');
  }
  controllers.get(roomId)?.abort();
  controllers.delete(roomId);
  useStore.getState().setEngine(roomId, { thinkingId: null, speakingId: null, running: false });
}

/** Append the human's message and let the agents take it from there. */
export function sendUserMessage(roomId: string, text: string, directedId: string | null): void {
  const directedName =
    directedId !== null ? agentById(useStore.getState().agents, directedId)?.name : undefined;
  log('user', text.length > 80 ? `${text.slice(0, 80)}…` : text, {
    ...(directedName !== undefined ? { directedTo: directedName } : {}),
    chars: text.length,
  });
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

  let iteration = 0;
  try {
    for (;;) {
      iteration++;
      const room = roomNow();
      if (!room) return;

      const seated = room.agentIds.map((id) => agentById(state().agents, id)?.name ?? id);
      const muted = room.mutedIds.map((id) => agentById(state().agents, id)?.name ?? id);
      const candidates = eligibleAgents(room, state().agents);
      const turnsSoFar = countAgentTurnsSinceUser(room);

      if (iteration === 1) {
        const directedName =
          directedId !== null ? agentById(state().agents, directedId)?.name : undefined;
        log('loop', `starting in "${room.name}"`, {
          seated,
          muted,
          eligible: candidates.map((a) => a.name),
          ...(directedName !== undefined ? { directedTo: directedName } : {}),
        });
      }

      if (candidates.length === 0) {
        log('limit', 'no eligible agents — all muted or none seated; waiting for human', {
          seated,
          muted,
        });
        return;
      }

      if (turnsSoFar >= MAX_AGENT_TURNS) {
        log('limit', `hit agent-turn cap (${String(turnsSoFar)}/${String(MAX_AGENT_TURNS)})`, {
          note: 'handing the floor back to the human',
        });
        return;
      }

      const apiKey = state().apiKey;
      if (!apiKey) {
        log('limit', 'no API key set — engine idle', { room: room.name });
        return;
      }
      const client = createClient(apiKey);

      // Pick the next speaker: a directed question skips the director once.
      let speaker: Agent | undefined;
      if (turnsSoFar === 0 && directedId !== null) {
        speaker = candidates.find((a) => a.id === directedId);
        if (speaker) {
          log('director', `directed to ${speaker.name} — skipping director`);
        }
      }
      if (!speaker && candidates.length === 1 && turnsSoFar === 0) {
        speaker = candidates[0];
        if (speaker) {
          log('director', `${speaker.name} is the only eligible agent — skipping director`);
        }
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
        if (decision.next === WAIT_FOR_HUMAN) {
          log('director', 'yielding to the human', { reason: decision.reason });
          return;
        }
        speaker = candidates.find((a) => a.id === decision.next);
      }
      if (!speaker) return;
      const speakerId = speaker.id;

      state().setEngine(roomId, { running: true, thinkingId: speakerId, speakingId: null });

      const freshRoom = roomNow();
      if (!freshRoom) return;
      const tier = TIER_CONFIG[speaker.model];
      log('speaker', `${speaker.name} is thinking`, {
        tier: speaker.model,
        model: tier.model,
        thinking: tier.thinking,
        turn: `${String(turnsSoFar + 1)}/${String(MAX_AGENT_TURNS)}`,
      });
      const startedThinking = mark();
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
      let chars = 0;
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
            log('stream', `${speaker.name} started speaking`, {
              firstTokenMs: since(startedThinking),
            });
          }
          chars += event.delta.text.length;
          state().appendStreamText(roomId, messageId, event.delta.text);
        }
      }
      if (messageId !== null) {
        state().finishStreaming(roomId, messageId);
        log('stream', `${speaker.name} finished`, {
          chars,
          totalMs: since(startedThinking),
        });
      } else {
        log('stream', `${speaker.name} produced no text`, { totalMs: since(startedThinking) });
      }
      state().setEngine(roomId, { thinkingId: null, speakingId: null });
      if (signal.aborted) return;
    }
  } catch (err) {
    if (isAbortError(err) || signal.aborted) {
      log('loop', 'aborted (superseded or stopped)');
      return;
    }
    const detail = err instanceof Error ? err.message : String(err);
    log('engine', `API error: ${detail}`, { error: err });
    state().appendMessage(roomId, systemMessage(`⚠️ Anthropic API error: ${detail}`));
  } finally {
    if (controllers.get(roomId) === controller) {
      controllers.delete(roomId);
      state().setEngine(roomId, { thinkingId: null, speakingId: null, running: false });
    }
  }
}
