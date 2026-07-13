import { useEffect } from 'react';
import { useStore } from './store.ts';
import { useIsMobile } from './hooks/useIsMobile.ts';
import { TopBar } from './components/TopBar.tsx';
import { RoomsPanel } from './components/RoomsPanel.tsx';
import { AgentsPanel } from './components/AgentsPanel.tsx';
import { TableZone } from './components/TableZone.tsx';
import { MessageList } from './components/MessageList.tsx';
import { Composer } from './components/Composer.tsx';
import { SettingsDrawer } from './components/SettingsDrawer.tsx';
import { ApiKeyDialog } from './components/ApiKeyDialog.tsx';
import { DragGhost } from './components/DragGhost.tsx';
import { backdropStyle } from './components/sharedStyles.ts';

export function App() {
  const isMobile = useIsMobile();
  const hasRoom = useStore((s) => s.rooms.some((r) => r.id === s.activeRoomId));
  const leftOpen = useStore((s) => s.leftOpen);
  const rightOpen = useStore((s) => s.rightOpen);
  const setLeftOpen = useStore((s) => s.setLeftOpen);
  const setRightOpen = useStore((s) => s.setRightOpen);
  const newRoom = useStore((s) => s.newRoom);

  // Panels are docked on desktop and overlays on mobile — reset when crossing the breakpoint.
  useEffect(() => {
    setLeftOpen(!isMobile);
    setRightOpen(!isMobile);
  }, [isMobile, setLeftOpen, setRightOpen]);

  const backdrop = isMobile && (leftOpen || rightOpen);

  return (
    <div
      style={{
        height: '100dvh',
        width: '100vw',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        background: '#EFEBE4',
        color: '#211F1D',
      }}
    >
      <TopBar />
      <div style={{ flex: 1, minHeight: 0, display: 'flex', position: 'relative' }}>
        <RoomsPanel />

        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
            background: '#EFEBE4',
          }}
        >
          {hasRoom ? (
            <>
              <TableZone />
              <MessageList />
              <Composer />
            </>
          ) : (
            <div
              style={{
                flex: 1,
                display: 'grid',
                placeItems: 'center',
                padding: 24,
              }}
            >
              <div style={{ textAlign: 'center', maxWidth: 320 }}>
                <div
                  style={{
                    fontFamily: "'Space Grotesk'",
                    fontWeight: 700,
                    fontSize: 18,
                    marginBottom: 8,
                  }}
                >
                  No rooms yet
                </div>
                <div style={{ fontSize: 13, color: '#8a847b', lineHeight: 1.5, marginBottom: 16 }}>
                  Create a room, drag some agents to the table, and start the conversation.
                </div>
                <button
                  className="dark-btn"
                  onClick={newRoom}
                  style={{
                    padding: '10px 18px',
                    borderRadius: 10,
                    border: 'none',
                    background: '#211F1D',
                    color: '#fff',
                    fontWeight: 600,
                    fontSize: 13.5,
                    cursor: 'pointer',
                  }}
                >
                  New room
                </button>
              </div>
            </div>
          )}
        </div>

        <AgentsPanel />

        {backdrop && (
          <div
            onClick={() => {
              setLeftOpen(false);
              setRightOpen(false);
            }}
            style={{ ...backdropStyle, zIndex: 35 }}
          />
        )}
      </div>

      <SettingsDrawer />
      <ApiKeyDialog />
      <DragGhost />
    </div>
  );
}
