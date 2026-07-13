import { agentById, useStore } from '../store.ts';
import { useIsMobile } from '../hooks/useIsMobile.ts';
import type { ModelTier } from '../types.ts';
import { MODEL_TIER_LABELS } from '../types.ts';
import { AGENT_COLOR_OPTIONS } from '../seed.ts';
import { Avatar } from './Avatar.tsx';
import { CloseIcon, TrashIcon } from './icons.tsx';
import { backdropStyle, fieldLabelStyle } from './sharedStyles.ts';

const MODEL_TIERS: ModelTier[] = ['fast', 'balanced', 'deep', 'creative'];

export function SettingsDrawer() {
  const isMobile = useIsMobile();
  const editingId = useStore((s) => s.editingId);
  const agent = useStore((s) => (s.editingId ? agentById(s.agents, s.editingId) : undefined));
  const room = useStore((s) => s.rooms.find((r) => r.id === s.activeRoomId));
  const setEditing = useStore((s) => s.setEditing);
  const updateAgent = useStore((s) => s.updateAgent);
  const deleteAgent = useStore((s) => s.deleteAgent);
  const addAgentToRoom = useStore((s) => s.addAgentToRoom);
  const removeAgentFromRoom = useStore((s) => s.removeAgentFromRoom);
  const toggleMute = useStore((s) => s.toggleMute);

  const open = editingId !== null && agent !== undefined;
  const inRoom = open && room ? room.agentIds.includes(agent.id) : false;
  const muted = open && room ? room.mutedIds.includes(agent.id) : false;

  const close = () => {
    setEditing(null);
  };

  return (
    <>
      {open && <div onClick={close} style={{ ...backdropStyle, zIndex: 55 }} />}
      <div
        style={{
          position: 'fixed',
          top: 0,
          bottom: 0,
          right: 0,
          width: isMobile ? '100%' : 400,
          maxWidth: '100%',
          background: '#fff',
          zIndex: 60,
          boxShadow: '-10px 0 44px rgba(0,0,0,.18)',
          display: 'flex',
          flexDirection: 'column',
          transform: open ? 'translateX(0)' : 'translateX(101%)',
          transition: 'transform .3s cubic-bezier(.4,0,.2,1)',
        }}
      >
        {open && (
          <>
            <div
              style={{
                flex: 'none',
                padding: '18px 20px',
                borderBottom: '1px solid rgba(0,0,0,.08)',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div style={{ flex: 'none' }}>
                <Avatar agent={agent} size={48} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontFamily: "'Space Grotesk'",
                    fontWeight: 700,
                    fontSize: 16,
                    letterSpacing: '-.01em',
                  }}
                >
                  {agent.name}
                </div>
                <div style={{ fontSize: 12, color: '#9a938a' }}>{agent.role}</div>
              </div>
              <button
                className="icon-btn-strong"
                onClick={close}
                style={{
                  width: 32,
                  height: 32,
                  border: 'none',
                  background: 'rgba(0,0,0,.05)',
                  borderRadius: 9,
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  color: '#57534c',
                }}
              >
                <CloseIcon />
              </button>
            </div>

            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
              }}
            >
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => {
                    if (!room) return;
                    if (inRoom) removeAgentFromRoom(room.id, agent.id);
                    else addAgentToRoom(room.id, agent.id);
                  }}
                  disabled={!room}
                  style={{
                    flex: 1,
                    padding: 10,
                    borderRadius: 10,
                    border: '1px solid',
                    borderColor: inRoom ? 'rgba(0,0,0,.12)' : '#5B5BD6',
                    background: inRoom ? '#fff' : '#5B5BD6',
                    color: inRoom ? '#57534c' : '#fff',
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: room ? 'pointer' : 'not-allowed',
                    opacity: room ? 1 : 0.45,
                  }}
                >
                  {inRoom ? 'Remove from room' : 'Add to room'}
                </button>
                <button
                  onClick={() => {
                    if (room && inRoom) toggleMute(room.id, agent.id);
                  }}
                  disabled={!inRoom}
                  style={{
                    flex: 'none',
                    padding: '10px 16px',
                    borderRadius: 10,
                    border: '1px solid rgba(0,0,0,.12)',
                    background: muted ? '#fae9d4' : '#fff',
                    color: muted ? '#b8641e' : '#57534c',
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: inRoom ? 'pointer' : 'not-allowed',
                    opacity: inRoom ? 1 : 0.45,
                  }}
                >
                  {muted ? 'Unmute' : 'Mute'}
                </button>
              </div>

              <label style={fieldGroupStyle}>
                <span style={fieldLabelStyle}>Display name</span>
                <input
                  className="field"
                  value={agent.name}
                  onChange={(e) => {
                    updateAgent(agent.id, { name: e.target.value });
                  }}
                />
              </label>

              <label style={fieldGroupStyle}>
                <span style={fieldLabelStyle}>Role / title</span>
                <input
                  className="field"
                  value={agent.role}
                  onChange={(e) => {
                    updateAgent(agent.id, { role: e.target.value });
                  }}
                />
              </label>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={fieldLabelStyle}>Accent color</span>
                <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}>
                  {AGENT_COLOR_OPTIONS.map((color) => (
                    <button
                      key={color}
                      onClick={() => {
                        updateAgent(agent.id, { color });
                      }}
                      title={color}
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: '50%',
                        background: color,
                        border:
                          agent.color === color ? '3px solid #211F1D' : '3px solid transparent',
                        cursor: 'pointer',
                        boxShadow: '0 1px 3px rgba(0,0,0,.15)',
                      }}
                    />
                  ))}
                </div>
              </div>

              <label style={fieldGroupStyle}>
                <span style={fieldLabelStyle}>Personality</span>
                <input
                  className="field"
                  value={agent.persona}
                  onChange={(e) => {
                    updateAgent(agent.id, { persona: e.target.value });
                  }}
                  placeholder="One line that defines their voice"
                />
              </label>

              <label style={fieldGroupStyle}>
                <span style={fieldLabelStyle}>System prompt</span>
                <textarea
                  className="field"
                  value={agent.prompt}
                  onChange={(e) => {
                    updateAgent(agent.id, { prompt: e.target.value });
                  }}
                  rows={6}
                />
              </label>

              <label style={fieldGroupStyle}>
                <span style={fieldLabelStyle}>Extra context</span>
                <textarea
                  className="field"
                  value={agent.context}
                  onChange={(e) => {
                    updateAgent(agent.id, { context: e.target.value });
                  }}
                  rows={4}
                  placeholder="Docs, links, facts this agent should know…"
                />
              </label>

              <label style={fieldGroupStyle}>
                <span style={fieldLabelStyle}>Model</span>
                <select
                  className="field"
                  value={agent.model}
                  onChange={(e) => {
                    updateAgent(agent.id, { model: e.target.value as ModelTier });
                  }}
                >
                  {MODEL_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {MODEL_TIER_LABELS[tier]}
                    </option>
                  ))}
                </select>
              </label>

              <div style={{ marginTop: 4, paddingTop: 16, borderTop: '1px solid rgba(0,0,0,.08)' }}>
                <button
                  className="danger-btn"
                  onClick={() => {
                    if (window.confirm(`Delete ${agent.name} from your roster and every room?`)) {
                      deleteAgent(agent.id);
                    }
                  }}
                  style={{
                    width: '100%',
                    padding: 11,
                    borderRadius: 10,
                    border: '1px solid rgba(192,48,74,.4)',
                    background: '#fff',
                    color: '#c0304a',
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 7,
                  }}
                >
                  <TrashIcon />
                  Delete agent
                </button>
                <div
                  style={{
                    fontSize: 11,
                    color: '#a8a198',
                    textAlign: 'center',
                    marginTop: 8,
                    lineHeight: 1.4,
                  }}
                >
                  Removes this agent from your roster and every room.
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

const fieldGroupStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
};
