import { useEffect, useRef } from 'react';
import { useStore } from '../store.ts';
import { useIsMobile } from '../hooks/useIsMobile.ts';

export function TopBar() {
  const isMobile = useIsMobile();
  const room = useStore((s) => s.rooms.find((r) => r.id === s.activeRoomId));
  const renaming = useStore((s) => s.renamingRoom);
  const leftOpen = useStore((s) => s.leftOpen);
  const rightOpen = useStore((s) => s.rightOpen);
  const setLeftOpen = useStore((s) => s.setLeftOpen);
  const setRightOpen = useStore((s) => s.setRightOpen);
  const setRenamingRoom = useStore((s) => s.setRenamingRoom);
  const renameRoom = useStore((s) => s.renameRoom);
  const setKeyDialogOpen = useStore((s) => s.setKeyDialogOpen);
  const hasKey = useStore((s) => s.apiKey !== '');

  const renameRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (renaming) {
      renameRef.current?.focus();
      renameRef.current?.select();
    }
  }, [renaming]);

  const msgCount = room?.messages.filter((m) => m.kind === 'chat').length ?? 0;
  const agentCount = room?.agentIds.length ?? 0;

  return (
    <div
      style={{
        height: 54,
        flex: 'none',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '0 14px',
        background: '#fff',
        borderBottom: '1px solid rgba(0,0,0,.07)',
        zIndex: 10,
        position: 'relative',
      }}
    >
      <button
        className="icon-btn"
        onClick={() => {
          setLeftOpen(!leftOpen);
          if (isMobile) setRightOpen(false);
        }}
        title="Rooms"
        style={iconBtnStyle}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        >
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 9, flex: 'none' }}>
        <div
          style={{
            width: 26,
            height: 26,
            borderRadius: 8,
            background: 'linear-gradient(135deg,#5B5BD6,#8b5cf6)',
            position: 'relative',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <div style={{ ...logoDot, top: 6, left: 6 }} />
          <div style={{ ...logoDot, top: 6, right: 6 }} />
          <div
            style={{
              width: 12,
              height: 6,
              borderRadius: '0 0 8px 8px',
              background: '#fff',
              position: 'absolute',
              bottom: 6,
            }}
          />
        </div>
        {!isMobile && (
          <span
            style={{
              fontFamily: "'Space Grotesk'",
              fontWeight: 700,
              fontSize: 17,
              letterSpacing: '-.02em',
            }}
          >
            Roundtable
          </span>
        )}
      </div>

      <div style={{ width: 1, height: 22, background: 'rgba(0,0,0,.1)', margin: '0 2px' }} />

      <div
        style={{
          minWidth: 0,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          lineHeight: 1.15,
        }}
      >
        {room && renaming ? (
          <input
            ref={renameRef}
            value={room.name}
            onChange={(e) => {
              renameRoom(room.id, e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                e.preventDefault();
                setRenamingRoom(false);
              }
            }}
            onBlur={() => {
              setRenamingRoom(false);
            }}
            style={{
              fontWeight: 600,
              fontSize: 14,
              border: '1.5px solid #5B5BD6',
              borderRadius: 8,
              padding: '4px 8px',
              outline: 'none',
              maxWidth: 280,
              width: '100%',
              color: '#211F1D',
              background: '#fff',
            }}
          />
        ) : room ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
              <span
                style={{
                  fontWeight: 600,
                  fontSize: 14,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {room.name}
              </span>
              <button
                className="rename-btn"
                onClick={() => {
                  setRenamingRoom(true);
                }}
                title="Rename room"
                style={{
                  width: 22,
                  height: 22,
                  flex: 'none',
                  border: 'none',
                  background: 'transparent',
                  borderRadius: 6,
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  color: '#b3aca2',
                }}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.05 2.05 0 0 1 2.9 2.9L7 19.3 3 20.3l1-4z" />
                </svg>
              </button>
            </div>
            <div
              style={{
                fontSize: 11.5,
                color: '#8a847b',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {agentCount} agent{agentCount === 1 ? '' : 's'} · {msgCount} message
              {msgCount === 1 ? '' : 's'}
            </div>
          </>
        ) : (
          <span style={{ fontSize: 13, color: '#8a847b' }}>No room selected</span>
        )}
      </div>

      <button
        className="icon-btn"
        onClick={() => {
          setKeyDialogOpen(true);
        }}
        title={hasKey ? 'API key (set)' : 'Set your Anthropic API key'}
        style={{ ...iconBtnStyle, color: hasKey ? '#57534c' : '#c0304a' }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="7.5" cy="15.5" r="4.5" />
          <path d="M10.7 12.3 21 2M14 6l3 3M18 4l2 2" />
        </svg>
      </button>

      <button
        className="icon-btn"
        onClick={() => {
          setRightOpen(!rightOpen);
          if (isMobile) setLeftOpen(false);
        }}
        title="Agents"
        style={iconBtnStyle}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="9" cy="8" r="3" />
          <path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
          <circle cx="17" cy="8.5" r="2.4" opacity=".55" />
          <path d="M15 14.4c2.4.3 5 2 5 4.6" opacity=".55" />
        </svg>
      </button>
    </div>
  );
}

const iconBtnStyle: React.CSSProperties = {
  width: 34,
  height: 34,
  flex: 'none',
  border: 'none',
  background: 'transparent',
  borderRadius: 9,
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
  color: '#57534c',
};

const logoDot: React.CSSProperties = {
  width: 6,
  height: 6,
  borderRadius: '50%',
  background: '#fff',
  position: 'absolute',
};
