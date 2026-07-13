import { useEffect, useLayoutEffect, useRef } from 'react';
import type { Agent, ChatMessage } from '../types.ts';
import { USER_COLOR, USER_NAME } from '../types.ts';
import { agentById, useStore } from '../store.ts';
import { Avatar } from './Avatar.tsx';

function formatTime(at: number): string {
  const d = new Date(at);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (sameDay) return time;
  return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${time}`;
}

function ChatRow({
  msg,
  agent,
}: {
  msg: ChatMessage & { kind: 'chat' };
  agent?: Agent | undefined;
}) {
  const isUser = msg.authorId === 'user';
  const name = isUser ? USER_NAME : (agent?.name ?? 'Unknown agent');
  const color = isUser ? '#211F1D' : (agent?.color ?? USER_COLOR);
  return (
    <div
      style={{
        display: 'flex',
        gap: 11,
        padding: '9px 12px',
        borderRadius: 13,
        background: isUser ? 'rgba(91,91,214,.05)' : 'transparent',
        animation: 'rtMsgIn .25s ease',
      }}
    >
      <div style={{ flex: 'none', marginTop: 2 }}>
        <Avatar agent={isUser ? 'user' : (agent ?? 'user')} size={38} />
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 3 }}>
          <span style={{ fontWeight: 700, fontSize: 13, color }}>{name}</span>
          <span style={{ fontSize: 10.5, color: '#b3aca2' }}>{isUser ? '' : agent?.role}</span>
          <span style={{ fontSize: 10.5, color: '#c3bcb2', marginLeft: 'auto' }}>
            {formatTime(msg.at)}
          </span>
        </div>
        <div
          className={msg.streaming ? 'streaming-caret' : undefined}
          style={{
            fontSize: 14.5,
            lineHeight: 1.5,
            color: msg.error ? '#c0304a' : '#33302b',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {msg.text}
        </div>
      </div>
    </div>
  );
}

export function MessageList() {
  const agents = useStore((s) => s.agents);
  const room = useStore((s) => s.rooms.find((r) => r.id === s.activeRoomId));

  const scrollRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);

  const roomId = room?.id;
  const messageCount = room?.messages.length ?? 0;
  const lastMessage = room?.messages[messageCount - 1];
  const lastText = lastMessage?.text ?? '';

  // Jump straight to the bottom when entering a room.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
    pinnedRef.current = true;
  }, [roomId]);

  // Follow new content only while the user is pinned near the bottom.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && pinnedRef.current) el.scrollTop = el.scrollHeight;
  }, [messageCount, lastText]);

  if (!room) return null;

  return (
    <div
      ref={scrollRef}
      onScroll={(e) => {
        const el = e.currentTarget;
        pinnedRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }}
      style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '18px 20px 8px' }}
    >
      <div
        style={{
          maxWidth: 760,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {room.messages.map((msg) =>
          msg.kind === 'system' ? (
            <div
              key={msg.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                margin: '10px 0',
                animation: 'rtMsgIn .25s ease',
              }}
            >
              <div style={{ flex: 1, height: 1, background: 'rgba(0,0,0,.07)' }} />
              <span
                style={{
                  fontSize: 11.5,
                  color: '#9a938a',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '80%',
                }}
              >
                {msg.text}
              </span>
              <div style={{ flex: 1, height: 1, background: 'rgba(0,0,0,.07)' }} />
            </div>
          ) : (
            <ChatRow
              key={msg.id}
              msg={msg}
              agent={msg.authorId === 'user' ? undefined : agentById(agents, msg.authorId)}
            />
          ),
        )}
      </div>
    </div>
  );
}
