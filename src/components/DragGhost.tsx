import { agentById, useStore } from '../store.ts';
import { Avatar } from './Avatar.tsx';

export function DragGhost() {
  const drag = useStore((s) => s.drag);
  const agent = useStore((s) => (s.drag ? agentById(s.agents, s.drag.agentId) : undefined));

  if (!drag || !agent) return null;

  const hint =
    drag.origin === 'library' && drag.hover === 'table'
      ? 'Seat at the table'
      : drag.origin === 'table' && drag.hover === 'remove'
        ? 'Remove from room'
        : '';

  return (
    <div
      style={{
        position: 'fixed',
        left: drag.x,
        top: drag.y,
        transform: 'translate(-50%,-50%) rotate(-4deg)',
        zIndex: 80,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
      }}
    >
      <div style={{ filter: 'drop-shadow(0 10px 18px rgba(0,0,0,.28))' }}>
        <Avatar agent={agent} size={60} />
      </div>
      {hint !== '' && (
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: '#fff',
            background: drag.hover === 'remove' ? '#d9455f' : '#5B5BD6',
            padding: '3px 9px',
            borderRadius: 7,
            whiteSpace: 'nowrap',
          }}
        >
          {hint}
        </div>
      )}
    </div>
  );
}
