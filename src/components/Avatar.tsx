import type { Agent } from '../types.ts';
import { BUILTIN_AVATARS, initialAvatarSvg } from '../avatars.ts';

function svgFor(agent: Agent | 'user'): string {
  if (agent === 'user') return BUILTIN_AVATARS['user'] ?? '';
  if (agent.builtinAvatar) {
    const svg = BUILTIN_AVATARS[agent.builtinAvatar];
    if (svg) return svg;
  }
  return initialAvatarSvg(agent.name, agent.color);
}

export function Avatar({ agent, size }: { agent: Agent | 'user'; size: number }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        display: 'block',
        borderRadius: '50%',
        flex: 'none',
        overflow: 'hidden',
      }}
      dangerouslySetInnerHTML={{ __html: svgFor(agent) }}
    />
  );
}
