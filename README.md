# AI support assistant inside a mobile app

Concept demo built by Olzhas Seitzhan. Brightwave Mobile, its customer and its support agent are fictional; all data is synthetic.

A clickable phone with a mobile operator's app and a real AI assistant inside it. The assistant reads the customer's account,
checks the network, recommends and changes plans (only after the customer confirms), looks up roaming and hands the chat to a
person when it should. A side panel shows what happens under the hood, and a guided tour explains why each feature exists.

![Demo](docs/demo.gif)

## What to look at

| Feature | Why it is there |
|---|---|
| Fresh start screen with floating quick-action cards | Nobody faces an empty chat box; the cards are the top contact reasons |
| Hold-to-talk voice (Web Speech API) | Records only while held, shows the live transcript, sends on release |
| One continuous conversation (clock icon) | Every new request continues the same history, so the customer never repeats themselves |
| Tools instead of guesses | 7 tools on a fake operator backend: account, network status, plans, plan change, roaming, app shortcuts, handoff |
| Confirmation card before any account change | The model can only request a plan change; nothing happens until the customer taps Confirm |
| Handoff to a person in the same chat | The agent gets the AI's summary; the only push notification is the agent's reply |
| Under the hood panel | Recognised scenario, every tool call with real input and output, guardrails, model and tokens |
| Design decisions tab | Problem, solution and the metric to watch for each feature (no invented results) |

## Modes

- **Example mode** (default, no key): four recorded conversations, played from the quick-action cards. Each was produced blind:
  Claude Opus 5.5 got only the app's system prompt, the tool definitions and the customer's messages, and every tool call ran
  against the app's fake backend. `npm run check` replays each tool call and confirms the recorded results match the backend.
- **Live mode**: paste your own Anthropic API key (kept only in your browser's localStorage, sent only to api.anthropic.com)
  and ask anything, typed or by voice. The same prompt, tools, confirmation card and handoff run in your browser.

## Screenshots

| | |
|---|---|
| ![Start screen](docs/start-screen.png) | ![Tools under the hood](docs/tools-under-the-hood.png) |
| ![Handoff and push](docs/handoff-push.png) | ![Confirmation and design decisions](docs/confirm-design-decisions.png) |

## Stack

Vite, React, TypeScript, Tailwind CSS, Anthropic TypeScript SDK (`claude-opus-5-5`, tool use with strict schemas, manual tool loop
so the app can stop for the customer's confirmation), Web Speech API for voice.

## Layout

| Path | What |
|---|---|
| `src/api/brightwave.ts` | Fake operator backend: one customer, plans, outage, roaming rates |
| `src/assistant/` | System prompt, tool definitions and execution, live tool loop, conversation state |
| `src/examples/` | Quick-action scenarios and the recorded Example runs (`runs/*.json`) |
| `src/components/` | Phone screens, assistant sheet, under-the-hood panel, design decisions, guided tour |
| `scripts/check-examples.ts` | Replays the Example runs' tool calls against the backend |
| `scripts/tool.ts` | Calls one tool from the command line (used to record the Example runs) |

## Commands

```bash
npm install
npm run dev      # http://localhost:5173
npm run check    # Example runs match the backend
npm run build    # type-check and build to dist/
```

Node 22.18 or newer is required (the scripts run TypeScript directly).

## Deploy

GitHub Pages, built by `.github/workflows/pages.yml` on every push to `main`. The build uses relative asset paths (`base: "./"`), so `dist/` works on any static host.
