# Roundtable

A group chat where you sit at a table with multiple AI agents — each with their own
personality, expertise, system prompt, and model — and they converse with you *and with each
other*. An invisible turn-taking director decides who speaks next, or when to hand the floor
back to you.

![Roundtable](https://img.shields.io/badge/react-19-blue) ![strict](https://img.shields.io/badge/typescript-strict-blue)

## Features

- **Rooms** (left panel): create, rename, search, sort, delete. Each room keeps its own
  conversation history, persisted locally.
- **Agent library** (right panel): create and edit agents — name, role, accent color,
  personality, system prompt, extra context, and model tier (Haiku / Sonnet / Opus).
- **The table**: agents seated in the active room, drawn in an arc. Avatars animate while an
  agent is thinking or speaking. Tap an avatar to direct your next question to that agent;
  use the small badge to mute/unmute them.
- **Drag & drop** (mouse and touch): drag an agent card onto the table to seat them
  ("…joined the room"), drag a seated avatar off the table to remove them ("…left the room").
- **Turn-taking director**: after every message, a fast Haiku call with forced structured
  tool output picks the next speaker — or waits for you. Directed questions skip the
  director; a hard cap stops agents from rambling forever.
- **Streaming replies** via the official Anthropic SDK, straight from the browser.
- **Responsive**: docked panels on desktop, slide-over panels with backdrop on mobile.

## Getting started

```sh
npm install
npm run dev
```

Open the printed URL, click the key icon in the top bar, and paste an Anthropic API key
(created at <https://platform.claude.com/>). The key is stored only in your browser's
localStorage; all API calls go directly from your browser to the Anthropic API — there is no
server component.

## Scripts

| Script                 | What it does                                |
| ---------------------- | ------------------------------------------- |
| `npm run dev`          | Vite dev server with HMR                    |
| `npm run build`        | Typecheck + production build to `dist/`     |
| `npm run typecheck`    | `tsc -b` with all strict flags              |
| `npm run lint`         | ESLint (typescript-eslint strict-type-checked) |
| `npm run format`       | Prettier                                    |

## Architecture

```
src/
  types.ts            Domain model (Agent, Room, ChatMessage, model tiers)
  store.ts            Zustand store — rooms, agents, engine state; persisted to localStorage
  seed.ts             Default personas and the starter room
  avatars.ts          Flat-design SVG avatar set
  llm/
    client.ts         Anthropic browser client
    models.ts         Model-tier → model/thinking/effort mapping
    prompts.ts        Agent system prompts + transcript→messages conversion
    orchestrator.ts   Turn-taking director (Haiku, forced strict tool use)
    engine.ts         Per-room conversation loop: decide → stream → repeat
  components/         UI (top bar, panels, table, chat, composer, drawers)
  hooks/              useIsMobile, pointer-based drag & drop
```

Model tiers map to real models in `src/llm/models.ts`: Fast → Haiku 4.5,
Balanced → Sonnet 5, Deep reasoning / Creative → Opus 4.8 (adaptive thinking).
