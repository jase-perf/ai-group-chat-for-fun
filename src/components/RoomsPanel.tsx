import { useStore } from '../store.ts';
import { useIsMobile } from '../hooks/useIsMobile.ts';
import { USER_NAME } from '../types.ts';
import { PlusIcon } from './icons.tsx';
import { addBtnStyle, sectionTitleStyle } from './sharedStyles.ts';

export function RoomsPanel() {
  const isMobile = useIsMobile();
  const rooms = useStore((s) => s.rooms);
  const activeRoomId = useStore((s) => s.activeRoomId);
  const leftOpen = useStore((s) => s.leftOpen);
  const roomQuery = useStore((s) => s.roomQuery);
  const roomSort = useStore((s) => s.roomSort);
  const switchRoom = useStore((s) => s.switchRoom);
  const newRoom = useStore((s) => s.newRoom);
  const deleteRoom = useStore((s) => s.deleteRoom);
  const setRoomQuery = useStore((s) => s.setRoomQuery);
  const setRoomSort = useStore((s) => s.setRoomSort);
  const setLeftOpen = useStore((s) => s.setLeftOpen);

  const q = roomQuery.trim().toLowerCase();
  const filtered = rooms.filter((r) => {
    if (!q) return true;
    if (r.name.toLowerCase().includes(q)) return true;
    return r.messages.some((m) => m.text.toLowerCase().includes(q));
  });
  const sorted = [...filtered].sort((a, b) =>
    roomSort === 'alpha' ? a.name.localeCompare(b.name) : b.lastActivity - a.lastActivity,
  );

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
        left: 0,
        width: '82%',
        maxWidth: 320,
        zIndex: 40,
        borderRight: '1px solid rgba(0,0,0,.07)',
        transform: leftOpen ? 'translateX(0)' : 'translateX(-100%)',
        transition: 'transform .28s cubic-bezier(.4,0,.2,1)',
        boxShadow: leftOpen ? '0 0 44px rgba(0,0,0,.22)' : 'none',
      }
    : {
        ...panelBase,
        width: leftOpen ? 250 : 0,
        borderRight: leftOpen ? '1px solid rgba(0,0,0,.07)' : 'none',
        transition: 'width .24s ease',
      };

  return (
    <div style={style}>
      <div
        style={{
          padding: '16px 14px 10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flex: 'none',
        }}
      >
        <span style={sectionTitleStyle}>Rooms</span>
        <button className="dark-btn" onClick={newRoom} title="New room" style={addBtnStyle}>
          <PlusIcon />
        </button>
      </div>

      <div
        style={{
          padding: '0 12px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          flex: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            background: '#f4f2ee',
            border: '1px solid rgba(0,0,0,.08)',
            borderRadius: 9,
            padding: '7px 9px',
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#9a938a"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.4-3.4" />
          </svg>
          <input
            value={roomQuery}
            onChange={(e) => {
              setRoomQuery(e.target.value);
            }}
            placeholder="Search rooms & messages"
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 12.5,
              color: '#211F1D',
              minWidth: 0,
            }}
          />
          {roomQuery !== '' && (
            <button
              onClick={() => {
                setRoomQuery('');
              }}
              title="Clear"
              style={{
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                color: '#9a938a',
                padding: 0,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            gap: 3,
            background: '#f4f2ee',
            border: '1px solid rgba(0,0,0,.08)',
            borderRadius: 9,
            padding: 3,
          }}
        >
          <button
            onClick={() => {
              setRoomSort('recent');
            }}
            style={roomSort === 'recent' ? segOnStyle : segOffStyle}
          >
            Recent
          </button>
          <button
            onClick={() => {
              setRoomSort('alpha');
            }}
            style={roomSort === 'alpha' ? segOnStyle : segOffStyle}
          >
            A–Z
          </button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '2px 10px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        {sorted.length === 0 && (
          <div
            style={{
              padding: '20px 12px',
              textAlign: 'center',
              fontSize: 12,
              color: '#a8a198',
              lineHeight: 1.5,
            }}
          >
            {rooms.length === 0 ? 'No rooms yet — create one.' : 'No rooms match your search.'}
          </div>
        )}
        {sorted.map((room) => {
          const active = room.id === activeRoomId;
          const lastMsg = [...room.messages]
            .reverse()
            .find((m): m is Extract<typeof m, { kind: 'chat' }> => m.kind === 'chat');
          const preview = lastMsg
            ? `${lastMsg.authorId === 'user' ? `${USER_NAME}: ` : ''}${lastMsg.text}`
            : 'No messages yet';
          return (
            <div
              key={room.id}
              className="room-row"
              onClick={() => {
                switchRoom(room.id);
                if (isMobile) setLeftOpen(false);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') switchRoom(room.id);
              }}
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                width: '100%',
                border: 'none',
                textAlign: 'left',
                cursor: 'pointer',
                padding: '10px 12px 10px 14px',
                borderRadius: 11,
                background: active ? '#f1f0fb' : 'transparent',
                transition: 'background .15s',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: 4,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 3,
                  height: active ? 22 : 0,
                  borderRadius: 3,
                  background: '#5B5BD6',
                  transition: 'height .2s',
                }}
              />
              <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: 13.5,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    color: '#2a2723',
                  }}
                >
                  {room.name}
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
                  {preview}
                </div>
              </div>
              <span
                style={{
                  flex: 'none',
                  fontSize: 11,
                  fontWeight: 600,
                  color: active ? '#5B5BD6' : '#a8a198',
                  background: active ? '#e6e6fb' : 'rgba(0,0,0,.05)',
                  borderRadius: 7,
                  padding: '2px 7px',
                }}
              >
                {room.agentIds.length}
              </span>
              <button
                className="room-del"
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm(`Delete room "${room.name}" and its history?`)) {
                    deleteRoom(room.id);
                  }
                }}
                title="Delete room"
                style={{
                  flex: 'none',
                  width: 22,
                  height: 22,
                  border: 'none',
                  background: 'transparent',
                  borderRadius: 6,
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  color: '#b3aca2',
                  padding: 0,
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
                  <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M6 6l1 14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-14" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const segBase: React.CSSProperties = {
  flex: 1,
  border: 'none',
  borderRadius: 7,
  padding: '5px 0',
  fontSize: 11.5,
  fontWeight: 600,
  cursor: 'pointer',
  transition: 'background .15s, color .15s',
};
const segOnStyle: React.CSSProperties = {
  ...segBase,
  background: '#fff',
  color: '#2a2723',
  boxShadow: '0 1px 2px rgba(0,0,0,.12)',
};
const segOffStyle: React.CSSProperties = {
  ...segBase,
  background: 'transparent',
  color: '#9a938a',
  boxShadow: 'none',
};
