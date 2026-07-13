import type { DragOrigin, DropTarget } from '../store.ts';
import { useStore } from '../store.ts';

/**
 * Pointer-based drag & drop (mouse + touch) for moving agents between the
 * library and the table. A press that moves less than the threshold is a tap.
 */

interface PendingDrag {
  agentId: string;
  origin: DragOrigin;
  x0: number;
  y0: number;
  started: boolean;
  onTap: () => void;
}

const DRAG_THRESHOLD_PX = 7;

let pending: PendingDrag | null = null;
let tableEl: HTMLElement | null = null;

export function registerTableElement(el: HTMLElement | null): void {
  tableEl = el;
}

function hoverTarget(x: number, y: number, origin: DragOrigin): DropTarget {
  const rect = tableEl?.getBoundingClientRect();
  if (rect && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
    return 'table';
  }
  return origin === 'table' ? 'remove' : null;
}

function onPointerMove(e: PointerEvent): void {
  if (!pending) return;
  if (!pending.started) {
    if (Math.hypot(e.clientX - pending.x0, e.clientY - pending.y0) <= DRAG_THRESHOLD_PX) return;
    pending.started = true;
  }
  useStore.getState().setDrag({
    agentId: pending.agentId,
    origin: pending.origin,
    x: e.clientX,
    y: e.clientY,
    hover: hoverTarget(e.clientX, e.clientY, pending.origin),
  });
}

function cleanup(): void {
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerCancel);
  document.body.style.userSelect = '';
  document.body.style.removeProperty('-webkit-user-select');
}

function onPointerUp(): void {
  cleanup();
  const p = pending;
  pending = null;
  const store = useStore.getState();
  const drag = store.drag;
  store.setDrag(null);
  if (!p) return;
  if (!p.started) {
    p.onTap();
    return;
  }
  if (!drag) return;
  const roomId = store.activeRoomId;
  if (!roomId) return;
  if (p.origin === 'library' && drag.hover === 'table') {
    store.addAgentToRoom(roomId, p.agentId);
  } else if (p.origin === 'table' && drag.hover === 'remove') {
    store.removeAgentFromRoom(roomId, p.agentId);
  }
}

function onPointerCancel(): void {
  cleanup();
  pending = null;
  useStore.getState().setDrag(null);
}

export function beginAgentDrag(
  e: React.PointerEvent,
  agentId: string,
  origin: DragOrigin,
  onTap: () => void,
): void {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  pending = { agentId, origin, x0: e.clientX, y0: e.clientY, started: false, onTap };
  document.body.style.userSelect = 'none';
  document.body.style.setProperty('-webkit-user-select', 'none');
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
}
