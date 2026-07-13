import { useStore } from '../store.ts';
import { useIsMobile } from '../hooks/useIsMobile.ts';
import { beginAgentDrag } from '../hooks/drag.ts';
import { Avatar } from './Avatar.tsx';
import { PlusIcon } from './icons.tsx';
import { addBtnStyle, sectionTitleStyle } from './sharedStyles.ts';

export function AgentsPanel() {
  const isMobile = useIsMobile();
  const agents = useStore((s) => s.agents);
  const room = useStore((s) => s.rooms.find((r) => r.id === s.activeRoomId));
  const rightOpen = useStore((s) => s.rightOpen);
  const newAgent = useStore((s) => s.newAgent);
  const setEditing = useStore((s) => s.setEditing);

  const panelBase: React.CSSProperties = {
    background: '#fff',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    flex: 'none',
  };
  const style: React.CSSProperties = isMobile
    ? {
        ...panelBase,
        position: 'fixed',
        top: 0,
        bottom: 0,
        right: 0,
        width: '82%',
        maxWidth: 320,
        zIndex: 40,
        borderLeft: '1px solid rgba(0,0,0,.07)',
        transform: rightOpen ? 'translateX(0)' : 'translateX(100%)',
        transition: 'transform .28s cubic-bezier(.4,0,.2,1)',
        boxShadow: rightOpen ? '0 0 44px rgba(0,0,0,.22)' : 'none',
      }
    : {
        ...panelBase,
        width: rightOpen ? 286 : 0,
        borderLeft: rightOpen ? '1px solid rgba(0,0,0,.07)' : 'none',
        transition: 'width .24s ease',
      };

  return (
    <div style={style}>
      <div style={{ padding: '16px 14px 8px', flex: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={sectionTitleStyle}>Agents</span>
          <button className="dark-btn" onClick={newAgent} title="New agent" style={addBtnStyle}>
            <PlusIcon />
          </button>
        </div>
        <div style={{ fontSize: 11, color: '#a8a198', marginTop: 5, lineHeight: 1.45 }}>
          Drag a card onto the table to seat them — or drag someone off to remove. Tap a card to
          edit an agent.
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '6px 12px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        {agents.map((agent) => {
          const inRoom = room?.agentIds.includes(agent.id) ?? false;
          const muted = room?.mutedIds.includes(agent.id) ?? false;
          return (
            <div
              key={agent.id}
              className="agent-card"
              onPointerDown={(e) => {
                beginAgentDrag(e, agent.id, 'library', () => {
                  useStore.getState().setEditing(agent.id);
                });
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setEditing(agent.id);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 11,
                padding: '10px 12px',
                borderRadius: 13,
                border: '1px solid rgba(0,0,0,.08)',
                background: inRoom ? '#fff' : '#faf9f6',
                cursor: 'pointer',
                boxShadow: inRoom ? '0 1px 4px rgba(0,0,0,.06)' : 'none',
                opacity: inRoom ? 1 : 0.82,
                transition: 'box-shadow .15s, opacity .15s',
                touchAction: 'pan-y',
              }}
            >
              <Avatar agent={agent} size={40} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      fontWeight: 600,
                      fontSize: 13.5,
                      color: '#2a2723',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {agent.name}
                  </span>
                  {muted && (
                    <span
                      style={{
                        fontSize: 9.5,
                        fontWeight: 600,
                        color: '#b8641e',
                        background: '#fae9d4',
                        padding: '1px 5px',
                        borderRadius: 5,
                      }}
                    >
                      muted
                    </span>
                  )}
                </div>
                <div
                  style={{
                    fontSize: 11.5,
                    color: '#9a938a',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    marginTop: 1,
                  }}
                >
                  {agent.role}
                </div>
              </div>
              <span
                style={{
                  flex: 'none',
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  background: inRoom ? agent.color : 'transparent',
                  border: inRoom ? 'none' : '1.5px solid rgba(0,0,0,.18)',
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
