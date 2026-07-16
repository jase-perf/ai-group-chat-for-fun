/**
 * Colour-coded console logging for the turn-taking engine, so you can watch —
 * live in devtools — who gets picked to speak, why, and where the limits and
 * guards kick in.
 *
 * All app console output funnels through here (the `no-console` lint rule is
 * disabled for this file only, in eslint.config.js), so it stays easy to audit
 * and silence.
 *
 * Toggle at runtime from the devtools console, then reload:
 *   localStorage.setItem('rt:log', 'off')  // silence
 *   localStorage.removeItem('rt:log')      // re-enable (default: on)
 */

export type LogCategory =
  | 'user' // the human sent a message
  | 'loop' // conversation-loop lifecycle (start / abort / end)
  | 'director' // turn-taking decisions (who speaks next)
  | 'speaker' // an agent takes the floor
  | 'stream' // token streaming
  | 'limit' // caps & guards that stop the agents
  | 'engine'; // errors

const STYLE: Record<LogCategory, string> = {
  user: '#64748b',
  loop: '#8b5cf6',
  director: '#6366f1',
  speaker: '#0ea5e9',
  stream: '#10b981',
  limit: '#f59e0b',
  engine: '#ef4444',
};

function isEnabled(): boolean {
  try {
    return localStorage.getItem('rt:log') !== 'off';
  } catch {
    return true;
  }
}

/** A monotonic timestamp (ms) to pair with {@link since} for latency timing. */
export function mark(): number {
  return performance.now();
}

/** Whole milliseconds elapsed since a {@link mark}. */
export function since(from: number): number {
  return Math.round(performance.now() - from);
}

/**
 * Log one engine event as a coloured badge plus a message, with optional
 * structured data appended as an inspectable object.
 */
export function log(category: LogCategory, message: string, data?: Record<string, unknown>): void {
  if (!isEnabled()) return;
  const badge = `%c RT · ${category} %c ${message}`;
  const badgeStyle = `background:${STYLE[category]};color:#fff;padding:2px 6px;border-radius:4px;font-weight:600`;
  const textStyle = 'color:inherit;font-weight:400';
  if (data && Object.keys(data).length > 0) {
    console.log(badge, badgeStyle, textStyle, data);
  } else {
    console.log(badge, badgeStyle, textStyle);
  }
}
