import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Agent, ChatMessage, Room } from './types.ts';
import { SEED_AGENTS, AGENT_COLOR_OPTIONS, seedRooms } from './seed.ts';

export type RoomSort = 'recent' | 'alpha';
export type DragOrigin = 'library' | 'table';
export type DropTarget = 'table' | 'remove' | null;

export interface DragState {
  agentId: string;
  origin: DragOrigin;
  x: number;
  y: number;
  hover: DropTarget;
}

export interface RoomEngineState {
  /** Agent currently composing (pre-stream). */
  thinkingId: string | null;
  /** Agent whose reply is currently streaming in. */
  speakingId: string | null;
  running: boolean;
}

const IDLE_ENGINE: RoomEngineState = { thinkingId: null, speakingId: null, running: false };

interface RoundtableState {
  // persisted
  agents: Agent[];
  rooms: Room[];
  activeRoomId: string;
  apiKey: string;
  roomSort: RoomSort;

  // transient UI
  leftOpen: boolean;
  rightOpen: boolean;
  directedId: string | null;
  editingId: string | null;
  renamingRoom: boolean;
  roomQuery: string;
  keyDialogOpen: boolean;
  engine: Record<string, RoomEngineState>;
  drag: DragState | null;

  // room actions
  switchRoom: (id: string) => void;
  newRoom: () => void;
  deleteRoom: (id: string) => void;
  renameRoom: (id: string, name: string) => void;
  setRenamingRoom: (v: boolean) => void;
  setRoomQuery: (q: string) => void;
  setRoomSort: (s: RoomSort) => void;

  // agent roster actions
  updateAgent: (id: string, patch: Partial<Omit<Agent, 'id'>>) => void;
  newAgent: () => void;
  deleteAgent: (id: string) => void;
  setEditing: (id: string | null) => void;

  // room membership
  addAgentToRoom: (roomId: string, agentId: string) => void;
  removeAgentFromRoom: (roomId: string, agentId: string) => void;
  toggleMute: (roomId: string, agentId: string) => void;

  // chat
  setDirected: (id: string | null) => void;
  appendMessage: (roomId: string, msg: ChatMessage) => void;
  appendStreamText: (roomId: string, messageId: string, delta: string) => void;
  finishStreaming: (roomId: string, messageId: string) => void;
  setEngine: (roomId: string, patch: Partial<RoomEngineState>) => void;

  // panels & misc
  setLeftOpen: (v: boolean) => void;
  setRightOpen: (v: boolean) => void;
  setApiKey: (key: string) => void;
  setKeyDialogOpen: (v: boolean) => void;
  setDrag: (d: DragState | null) => void;
}

function newId(): string {
  return crypto.randomUUID();
}

function patchRoom(rooms: Room[], roomId: string, fn: (room: Room) => Room): Room[] {
  return rooms.map((r) => (r.id === roomId ? fn(r) : r));
}

export function systemMessage(text: string): ChatMessage {
  return { kind: 'system', id: newId(), text, at: Date.now() };
}

export const useStore = create<RoundtableState>()(
  persist(
    (set, get) => ({
      agents: SEED_AGENTS,
      rooms: seedRooms(Date.now()),
      activeRoomId: 'welcome',
      apiKey: '',
      roomSort: 'recent',

      leftOpen: true,
      rightOpen: true,
      directedId: null,
      editingId: null,
      renamingRoom: false,
      roomQuery: '',
      keyDialogOpen: false,
      engine: {},
      drag: null,

      switchRoom: (id) => {
        set({ activeRoomId: id, directedId: null, renamingRoom: false });
      },

      newRoom: () => {
        const n = get().rooms.length + 1;
        const now = Date.now();
        const room: Room = {
          id: newId(),
          name: `New room ${String(n)}`,
          agentIds: [],
          mutedIds: [],
          lastActivity: now,
          messages: [{ kind: 'system', id: newId(), text: 'Room created', at: now }],
        };
        set((s) => ({
          rooms: [...s.rooms, room],
          activeRoomId: room.id,
          directedId: null,
          renamingRoom: true,
        }));
      },

      deleteRoom: (id) => {
        set((s) => {
          const rooms = s.rooms.filter((r) => r.id !== id);
          const activeRoomId = s.activeRoomId === id ? (rooms[0]?.id ?? '') : s.activeRoomId;
          return { rooms, activeRoomId, directedId: null };
        });
      },

      renameRoom: (id, name) => {
        set((s) => ({ rooms: patchRoom(s.rooms, id, (r) => ({ ...r, name })) }));
      },

      setRenamingRoom: (v) => {
        set({ renamingRoom: v });
      },
      setRoomQuery: (q) => {
        set({ roomQuery: q });
      },
      setRoomSort: (sort) => {
        set({ roomSort: sort });
      },

      updateAgent: (id, patch) => {
        set((s) => ({
          agents: s.agents.map((a) => (a.id === id ? { ...a, ...patch } : a)),
        }));
      },

      newAgent: () => {
        const n = get().agents.length;
        const color = AGENT_COLOR_OPTIONS[n % AGENT_COLOR_OPTIONS.length] ?? '#5B5BD6';
        const agent: Agent = {
          id: newId(),
          name: 'New Agent',
          role: 'Custom role',
          color,
          persona: '',
          prompt:
            'You are a helpful assistant. Describe how this agent should behave, its expertise, and its tone.',
          context: '',
          model: 'balanced',
        };
        set((s) => ({ agents: [...s.agents, agent], editingId: agent.id }));
      },

      deleteAgent: (id) => {
        set((s) => ({
          agents: s.agents.filter((a) => a.id !== id),
          rooms: s.rooms.map((r) => ({
            ...r,
            agentIds: r.agentIds.filter((x) => x !== id),
            mutedIds: r.mutedIds.filter((x) => x !== id),
          })),
          editingId: s.editingId === id ? null : s.editingId,
          directedId: s.directedId === id ? null : s.directedId,
        }));
      },

      setEditing: (id) => {
        set({ editingId: id });
      },

      addAgentToRoom: (roomId, agentId) => {
        const agent = get().agents.find((a) => a.id === agentId);
        if (!agent) return;
        set((s) => ({
          rooms: patchRoom(s.rooms, roomId, (r) =>
            r.agentIds.includes(agentId)
              ? r
              : {
                  ...r,
                  agentIds: [...r.agentIds, agentId],
                  messages: [...r.messages, systemMessage(`${agent.name} joined the room`)],
                  lastActivity: Date.now(),
                },
          ),
        }));
      },

      removeAgentFromRoom: (roomId, agentId) => {
        const agent = get().agents.find((a) => a.id === agentId);
        if (!agent) return;
        set((s) => ({
          rooms: patchRoom(s.rooms, roomId, (r) =>
            r.agentIds.includes(agentId)
              ? {
                  ...r,
                  agentIds: r.agentIds.filter((x) => x !== agentId),
                  mutedIds: r.mutedIds.filter((x) => x !== agentId),
                  messages: [...r.messages, systemMessage(`${agent.name} left the room`)],
                  lastActivity: Date.now(),
                }
              : r,
          ),
          directedId: s.directedId === agentId ? null : s.directedId,
        }));
      },

      toggleMute: (roomId, agentId) => {
        const agent = get().agents.find((a) => a.id === agentId);
        if (!agent) return;
        set((s) => ({
          rooms: patchRoom(s.rooms, roomId, (r) => {
            const muted = r.mutedIds.includes(agentId);
            return {
              ...r,
              mutedIds: muted ? r.mutedIds.filter((x) => x !== agentId) : [...r.mutedIds, agentId],
              messages: [
                ...r.messages,
                systemMessage(`${agent.name} was ${muted ? 'unmuted' : 'muted'}`),
              ],
            };
          }),
        }));
      },

      setDirected: (id) => {
        set({ directedId: id });
      },

      appendMessage: (roomId, msg) => {
        set((s) => ({
          rooms: patchRoom(s.rooms, roomId, (r) => ({
            ...r,
            messages: [...r.messages, msg],
            lastActivity: msg.at,
          })),
        }));
      },

      appendStreamText: (roomId, messageId, delta) => {
        set((s) => ({
          rooms: patchRoom(s.rooms, roomId, (r) => ({
            ...r,
            messages: r.messages.map((m) =>
              m.id === messageId && m.kind === 'chat' ? { ...m, text: m.text + delta } : m,
            ),
          })),
        }));
      },

      finishStreaming: (roomId, messageId) => {
        set((s) => ({
          rooms: patchRoom(s.rooms, roomId, (r) => ({
            ...r,
            messages: r.messages.map((m) =>
              m.id === messageId && m.kind === 'chat' ? { ...m, streaming: false } : m,
            ),
            lastActivity: Date.now(),
          })),
        }));
      },

      setEngine: (roomId, patch) => {
        set((s) => ({
          engine: { ...s.engine, [roomId]: { ...(s.engine[roomId] ?? IDLE_ENGINE), ...patch } },
        }));
      },

      setLeftOpen: (v) => {
        set({ leftOpen: v });
      },
      setRightOpen: (v) => {
        set({ rightOpen: v });
      },
      setApiKey: (key) => {
        set({ apiKey: key });
      },
      setKeyDialogOpen: (v) => {
        set({ keyDialogOpen: v });
      },
      setDrag: (d) => {
        set({ drag: d });
      },
    }),
    {
      name: 'roundtable-v1',
      version: 1,
      partialize: (s) => ({
        agents: s.agents,
        rooms: s.rooms,
        activeRoomId: s.activeRoomId,
        apiKey: s.apiKey,
        roomSort: s.roomSort,
      }),
      merge: (persisted, current) => {
        const merged = { ...current, ...(persisted as Partial<RoundtableState>) };
        // A reload can never resume an in-flight stream — clear stale flags.
        merged.rooms = merged.rooms.map((r) => ({
          ...r,
          messages: r.messages.map((m) =>
            m.kind === 'chat' && m.streaming ? { ...m, streaming: false } : m,
          ),
        }));
        return merged;
      },
    },
  ),
);

export function getEngine(state: RoundtableState, roomId: string): RoomEngineState {
  return state.engine[roomId] ?? IDLE_ENGINE;
}

export function agentById(agents: Agent[], id: string): Agent | undefined {
  return agents.find((a) => a.id === id);
}
