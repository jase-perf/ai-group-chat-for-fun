import { useCallback } from 'react';
import { agentById, getEngine, useStore } from '../store.ts';
import { useIsMobile } from '../hooks/useIsMobile.ts';
import { beginAgentDrag, registerTableElement } from '../hooks/drag.ts';
import { Avatar } from './Avatar.tsx';
import { MuteIcon } from './icons.tsx';

function hexA(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${String(r)},${String(g)},${String(b)},${String(alpha)})`;
}

export function TableZone() {
  const isMobile = useIsMobile();
  const agents = useStore((s) => s.agents);
  const room = useStore((s) => s.rooms.find((r) => r.id === s.activeRoomId));
  const engine = useStore((s) => (room ? getEngine(s, room.id) : undefined));
  const directedId = useStore((s) => s.directedId);
  const toggleMute = useStore((s) => s.toggleMute);
  const drag = useStore((s) => s.drag);

  const tableRef = useCallback((el: HTMLDivElement | null) => {
    registerTableElement(el);
  }, []);

  if (!room) return null;

  const seated = room.agentIds
    .map((id) => agentById(agents, id))
    .filter((a): a is NonNullable<typeof a> => a !== undefined);
  const n = seated.length;
  const thinkingAgent = engine?.thinkingId ? agentById(agents, engine.thinkingId) : undefined;
  const size = isMobile ? 50 : 56;

  return (
    <div
      ref={tableRef}
      style={{
        flex: 'none',
        position: 'relative',
        padding: '14px 0 6px',
        background: 'linear-gradient(#f6f4ef,#efebe4)',
        borderBottom: '1px solid rgba(0,0,0,.06)',
      }}
    >
      {/* table surface */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 26,
          transform: 'translateX(-50%)',
          width: 'min(560px,80%)',
          height: 70,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse at 50% 35%, #e4d7c0, #d8c8ad)',
          boxShadow: 'inset 0 3px 8px rgba(0,0,0,.08), 0 6px 14px rgba(0,0,0,.06)',
          zIndex: 1,
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: 20,
          flexWrap: 'nowrap',
          overflowX: 'auto',
          overflowY: 'hidden',
          padding: '16px 16px 14px',
          maxWidth: '100%',
        }}
      >
        {n === 0 && (
          <div
            style={{
              height: size + 24,
              display: 'grid',
              placeItems: 'center',
              fontSize: 12.5,
              color: '#9a938a',
            }}
          >
            The table is empty — drag agents here from the panel on the right.
          </div>
        )}
        {seated.map((agent, i) => {
          const speaking = engine?.speakingId === agent.id;
          const thinking = engine?.thinkingId === agent.id;
          const muted = room.mutedIds.includes(agent.id);
          const directed = directedId === agent.id;
          const t = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
          const y = Math.round(t * t * 12 - 5);
          return (
            <div
              key={agent.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 5,
                position: 'relative',
                transform: `translateY(${String(y)}px)`,
                transition: 'transform .3s',
                flex: 'none',
              }}
            >
              <div
                onPointerDown={(e) => {
                  beginAgentDrag(e, agent.id, 'table', () => {
                    useStore.getState().setDirected(directed ? null : agent.id);
                  });
                }}
                title={
                  directed ? 'Directed — tap to clear' : `Tap to direct a question to ${agent.name}`
                }
                style={
                  {
                    position: 'relative',
                    width: size,
                    height: size,
                    borderRadius: '50%',
                    cursor: 'pointer',
                    '--rc': agent.color,
                    '--rg': hexA(agent.color, 0.4),
                    boxShadow:
                      directed && !speaking && !thinking
                        ? `0 0 0 3px ${agent.color}`
                        : !speaking && !thinking
                          ? '0 1px 6px rgba(0,0,0,.15)'
                          : 'none',
                    animation: speaking
                      ? 'rtSpeak 1.4s infinite'
                      : thinking
                        ? 'rtThink 1.05s infinite'
                        : 'none',
                    filter: muted ? 'grayscale(1)' : 'none',
                    opacity: muted ? 0.55 : 1,
                    transition: 'filter .2s, opacity .2s, box-shadow .2s',
                    touchAction: 'none',
                  } as React.CSSProperties
                }
              >
                <Avatar agent={agent} size={size} />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleMute(room.id, agent.id);
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                  }}
                  title={muted ? `Unmute ${agent.name}` : `Mute ${agent.name}`}
                  style={{
                    position: 'absolute',
                    bottom: -3,
                    right: -3,
                    width: 21,
                    height: 21,
                    borderRadius: '50%',
                    border: '1.5px solid rgba(0,0,0,.08)',
                    background: '#fff',
                    cursor: 'pointer',
                    boxShadow: '0 1px 3px rgba(0,0,0,.15)',
                    padding: 0,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <MuteIcon muted={muted} />
                </button>
              </div>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  lineHeight: 1.15,
                  marginTop: 2,
                }}
              >
                <span style={{ fontWeight: 600, fontSize: 12.5, color: '#2a2723' }}>
                  {agent.name.split(' ')[0]}
                </span>
                <span style={{ fontSize: 10, color: '#9a938a', marginTop: 1 }}>{agent.role}</span>
              </div>
              {directed && (
                <span
                  style={{
                    position: 'absolute',
                    top: -8,
                    background: agent.color,
                    color: '#fff',
                    fontSize: 8.5,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '.04em',
                    padding: '2px 6px',
                    borderRadius: 6,
                    animation: 'rtPop .18s ease',
                  }}
                >
                  directed
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* thinking status line */}
      <div
        style={{
          height: 22,
          flex: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2,
          position: 'relative',
        }}
      >
        {thinkingAgent && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              fontSize: 12,
              color: '#8a847b',
              animation: 'rtPop .2s ease',
            }}
          >
            <span style={{ fontWeight: 600, color: thinkingAgent.color }}>
              {thinkingAgent.name.split(' ')[0]}
            </span>
            <span>is thinking</span>
            <span style={{ display: 'inline-flex', gap: 3 }}>
              {[0, 0.18, 0.36].map((delay) => (
                <span
                  key={delay}
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: '50%',
                    background: '#b3aca2',
                    animation: 'rtBlink 1.1s infinite',
                    animationDelay: `${String(delay)}s`,
                  }}
                />
              ))}
            </span>
          </div>
        )}
        {!thinkingAgent && engine?.running && !engine.speakingId && (
          <div style={{ fontSize: 12, color: '#8a847b', animation: 'rtPop .2s ease' }}>
            deciding who speaks next…
          </div>
        )}
      </div>

      {drag?.origin === 'library' && drag.hover === 'table' && (
        <div
          style={{
            position: 'absolute',
            inset: 8,
            border: '2px dashed rgba(91,91,214,.55)',
            borderRadius: 16,
            background: 'rgba(91,91,214,.06)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 5,
            pointerEvents: 'none',
            fontWeight: 600,
            color: '#5B5BD6',
            fontSize: 14,
          }}
        >
          Drop to seat at the table
        </div>
      )}
    </div>
  );
}
