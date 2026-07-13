import { useState } from 'react';
import { agentById, useStore } from '../store.ts';
import { sendUserMessage } from '../llm/engine.ts';
import { Avatar } from './Avatar.tsx';
import { CloseIcon } from './icons.tsx';

export function Composer() {
  const [input, setInput] = useState('');
  const room = useStore((s) => s.rooms.find((r) => r.id === s.activeRoomId));
  const agents = useStore((s) => s.agents);
  const directedId = useStore((s) => s.directedId);
  const setDirected = useStore((s) => s.setDirected);
  const apiKey = useStore((s) => s.apiKey);
  const setKeyDialogOpen = useStore((s) => s.setKeyDialogOpen);

  if (!room) return null;

  const directedAgent = directedId ? agentById(agents, directedId) : undefined;
  const canSend = input.trim() !== '';

  const send = () => {
    const text = input.trim();
    if (!text) return;
    if (!apiKey) {
      setKeyDialogOpen(true);
      return;
    }
    sendUserMessage(room.id, text, directedId);
    setInput('');
    setDirected(null);
  };

  return (
    <div
      style={{
        flex: 'none',
        padding: '12px 20px 16px',
        background: '#EFEBE4',
        borderTop: '1px solid rgba(0,0,0,.06)',
      }}
    >
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        {directedAgent && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '4px 6px 4px 4px',
              background: '#fff',
              border: '1px solid rgba(0,0,0,.09)',
              borderRadius: 999,
              marginBottom: 8,
              boxShadow: '0 1px 2px rgba(0,0,0,.05)',
              animation: 'rtPop .18s ease',
            }}
          >
            <span style={{ width: 22, height: 22, display: 'block' }}>
              <Avatar agent={directedAgent} size={22} />
            </span>
            <span style={{ fontSize: 12, color: '#57534c' }}>
              Directing to{' '}
              <b style={{ color: directedAgent.color }}>{directedAgent.name.split(' ')[0]}</b>
            </span>
            <button
              className="chip-x"
              onClick={() => {
                setDirected(null);
              }}
              style={{
                width: 18,
                height: 18,
                border: 'none',
                background: 'rgba(0,0,0,.06)',
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                color: '#57534c',
                padding: 0,
              }}
            >
              <CloseIcon size={10} strokeWidth={3} />
            </button>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 9,
            background: '#fff',
            border: '1px solid rgba(0,0,0,.1)',
            borderRadius: 16,
            padding: '6px 6px 6px 16px',
            boxShadow: '0 2px 8px rgba(0,0,0,.05)',
          }}
        >
          <input
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={
              directedAgent
                ? `Ask ${directedAgent.name.split(' ')[0] ?? ''} something…`
                : 'Message the room…'
            }
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 14.5,
              padding: '9px 0',
              color: '#211F1D',
              minWidth: 0,
            }}
          />
          <button
            onClick={send}
            title="Send"
            style={{
              flex: 'none',
              width: 38,
              height: 38,
              borderRadius: 12,
              border: 'none',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
              color: '#fff',
              background: canSend ? '#5B5BD6' : '#cfcabf',
              transition: 'background .15s',
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 12h15M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
