# Roundtable

A group chat where you sit at a table with multiple AI agents — each with their own
personality, expertise, system prompt, and model — and they converse with you *and with each
other*. An invisible turn-taking director decides who speaks next, or when to hand the floor
back to you.

![Roundtable](https://img.shields.io/badge/react-19-blue) ![strict](https://img.shields.io/badge/typescript-strict-blue)

---

## New to this? Start here 👋

This guide assumes **no programming experience**. If you can copy, paste, and press Enter,
you can get Roundtable running on your own computer. It should take about 10 minutes.

Roundtable runs entirely on your machine in a web browser. There's no server and no account to
sign up for — the only thing you need is an **Anthropic API key** (a password-like code that
lets the app talk to Claude). More on that below.

### What you'll need

1. **A terminal.** This is a text window where you type commands.
   - **Mac:** Press `Cmd + Space`, type "Terminal", and press Enter.
   - **Windows:** Press the Start button, type "PowerShell", and press Enter.
2. **Node.js**, a free program that runs the app. Here's how to check if you already have it,
   and how to install it if not (next section).
3. **An Anthropic API key** to connect to Claude (covered further down).

Don't worry if none of this is familiar yet — each step is spelled out.

### Step 1 — Install Node.js

Node.js is the engine that runs Roundtable. To check whether it's already installed, type this
into your terminal and press Enter:

```sh
node --version
```

If you see a version number like `v20.x.x` or higher, you're good — skip to Step 2. If you see
an error like "command not found", install Node.js:

- Go to **<https://nodejs.org>**
- Download the version labelled **"LTS"** (it stands for Long-Term Support — the stable one)
- Open the downloaded file and click through the installer, accepting the defaults
- **Close and reopen your terminal**, then run `node --version` again to confirm

### Step 2 — Get the Roundtable files onto your computer

If someone shared this project with you as a **folder** (for example a `.zip` you unzipped),
just note where it lives — for example `Downloads/ai-group-chat`.

If instead you were given a **link to a code repository** (a web address ending in `.git`),
copy the files down with this command (replace the address with the one you were given):

```sh
git clone https://github.com/example/ai-group-chat.git
```

> `git` is a tool for downloading and tracking code. Macs usually have it already; on Windows
> the PowerShell installer for Node often includes it. If `git` isn't found, download it from
> <https://git-scm.com> or just ask whoever shared the project for a zip file instead.

### Step 3 — Open the project folder in your terminal

Your terminal needs to be "inside" the project folder to run its commands. Use `cd` (which
means "change directory") followed by the path to the folder. A shortcut: type `cd` followed
by a space, then **drag the project folder from your file explorer onto the terminal
window** — it fills in the path for you. Then press Enter.

```sh
cd path/to/ai-group-chat
```

To confirm you're in the right place, run `ls` (Mac) or `dir` (Windows). You should see files
like `README.md` and `package.json` listed.

### Step 4 — Install the app's building blocks

Run this once. It downloads everything Roundtable depends on (this can take a minute or two,
and it's normal to see a wall of text scroll by):

```sh
npm install
```

### Step 5 — Start the app

```sh
npm run dev
```

You'll see a message with a local web address, something like:

```
  ➜  Local:   http://localhost:5173/
```

Open that address in your web browser (hold `Cmd`/`Ctrl` and click it, or copy-paste it). 🎉
Roundtable is now running!

To **stop** the app later, come back to the terminal and press `Ctrl + C`. To start it again
another day, just run `npm run dev` from the project folder.

### Step 6 — Add your Anthropic API key

The app is running, but it needs permission to talk to Claude. An **API key** is a secret code
that acts like a password for that connection.

1. Go to **<https://platform.claude.com/>** and sign in (or create an account).
2. Find the **API keys** section and create a new key. Copy it — it's a long string starting
   with `sk-ant-`.
3. Back in Roundtable, click the **🔑 key icon** in the top bar and paste your key in.

> **Is this safe?** Your key is stored only in your own browser, on your own computer, and the
> app talks directly to Anthropic — nothing passes through any other server. Treat the key like
> a password: don't share it or post it anywhere. Note that using the API costs money based on
> usage (Anthropic bills per-message), so keep an eye on your usage in their dashboard.

### Step 7 — Play 🎉

- **Seat some agents:** drag an agent card from the right-hand panel onto the table.
- **Ask a question:** type in the box at the bottom and hit send — the agents will start
  talking to you and to each other.
- **Direct a question:** tap an agent's avatar first to aim your next message at them.
- **Make your own agent:** in the right panel, create one and give it a name, personality, and
  area of expertise.

Have fun. If something breaks, check the **Troubleshooting** section near the bottom.

---

## Improving Roundtable with Claude Code

Want to change how Roundtable looks or works — even without much coding experience? **Claude
Code** is an AI assistant that lives in your terminal and can read, explain, and edit this
project's code for you. You describe what you want in plain English; it makes the changes.

### Setting it up

1. Install it once (run this in your terminal):

   ```sh
   npm install -g @anthropic-ai/claude-code
   ```

2. Make sure your terminal is inside the project folder (see Step 3 above), then start it:

   ```sh
   claude
   ```

3. The first time, it'll walk you through signing in. After that, just type what you'd like.

### Things you could ask it

- *"Explain what this project does and how the files fit together."*
- *"Change the background color of the chat to a warm cream."*
- *"Add a new default agent who's an expert chef with a witty personality."*
- *"The agents talk too much — can you make them hand the conversation back to me sooner?"*
- *"Something's broken — here's the error I see. Can you fix it?"*

A good habit: keep the app running (`npm run dev`) in one terminal window and Claude Code in
another, so you can see your changes appear live in the browser as they're made.

> **Tip:** Claude Code works best when you're specific. Instead of "make it nicer", try "make
> the buttons rounder and the text larger". You can always ask it to undo something too.

---

## What Roundtable can do (feature tour)

- **Rooms** (left panel): create, rename, search, sort, delete. Each room keeps its own
  conversation history, saved automatically in your browser.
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

---

## Troubleshooting

| Problem | Try this |
| --- | --- |
| `node` or `npm` "command not found" | Node.js isn't installed or the terminal wasn't restarted. Redo Step 1 and open a fresh terminal. |
| `npm install` fails partway | Check your internet connection and run `npm install` again — it picks up where it left off. |
| The browser page is blank or won't load | Make sure `npm run dev` is still running in the terminal, and you opened the exact address it printed (e.g. `http://localhost:5173/`). |
| Agents don't respond | Click the 🔑 key icon and confirm your API key is pasted correctly. Also check your usage/credit at <https://platform.claude.com/>. |
| "Port already in use" | Another copy is already running. Close the other terminal, or let Vite pick a new port (it usually offers one automatically). |
| I want to stop the app | Click the terminal running it and press `Ctrl + C`. |

Still stuck? Ask Claude Code (see above) — paste in the exact error message and it can usually
help.

---

## For developers

### Prerequisites

- Node.js 20+ and npm.

### Scripts

| Script                 | What it does                                |
| ---------------------- | ------------------------------------------- |
| `npm run dev`          | Vite dev server with HMR                    |
| `npm run build`        | Typecheck + production build to `dist/`     |
| `npm run typecheck`    | `tsc -b` with all strict flags              |
| `npm run lint`         | ESLint (typescript-eslint strict-type-checked) |
| `npm run format`       | Prettier                                    |

### Architecture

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

The whole app is client-side — all API calls go directly from your browser to the Anthropic
API, and your key lives only in `localStorage`. There is no backend.
