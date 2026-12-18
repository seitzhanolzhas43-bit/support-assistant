import { blocks, resultText, type Entry, type TurnMeta } from "../assistant/conversation.ts";
import { MODEL } from "../assistant/live.ts";
import { SYSTEM_PROMPT } from "../assistant/prompt.ts";
import { TOOLS } from "../assistant/tools.ts";
import { RUNS } from "../examples/runs.ts";

type Step =
  | { kind: "tool"; id: string; name: string; input: unknown; result: string | null; isError: boolean }
  | { kind: "reply"; text: string }
  | { kind: "agent"; text: string };

type Turn = { customer: string; steps: Step[]; metas: TurnMeta[] };

// get_account_summary is also used to look up the address, so it names the scenario only when nothing else does.
const SCENARIO_OF_TOOL: Record<string, string> = {
  check_network_status: "Connectivity problem",
  get_plan_options: "Plan advice",
  change_plan: "Plan change",
  get_roaming_options: "Roaming",
  handoff_to_agent: "Escalation to a person",
};

const GUARDRAIL_OF_TOOL: Record<string, string> = {
  change_plan: "Customer confirmation required before the change",
  handoff_to_agent: "AI summary passed to the agent",
  open_app_screen: "Customer finishes the action in the app",
};

function buildTurns(entries: Entry[]): Turn[] {
  const turns: Turn[] = [];
  const toolSteps = new Map<string, Extract<Step, { kind: "tool" }>>();
  for (const entry of entries) {
    if (entry.kind === "agent") {
      turns.at(-1)?.steps.push({ kind: "agent", text: entry.text });
      continue;
    }
    for (const b of blocks(entry.message)) {
      if (b.type === "text" && entry.message.role === "user") turns.push({ customer: b.text, steps: [], metas: [] });
      const turn = turns.at(-1);
      if (!turn) throw new Error("Conversation must start with a customer message");
      if (b.type === "text" && entry.message.role === "assistant" && b.text.trim()) turn.steps.push({ kind: "reply", text: b.text });
      if (b.type === "tool_use") {
        const step = { kind: "tool" as const, id: b.id, name: b.name, input: b.input, result: null, isError: false };
        toolSteps.set(b.id, step);
        turn.steps.push(step);
      }
      if (b.type === "tool_result") {
        const step = toolSteps.get(b.tool_use_id);
        if (step) Object.assign(step, { result: resultText(b), isError: Boolean(b.is_error) });
      }
    }
    if (entry.message.role === "assistant") turns.at(-1)?.metas.push(entry.meta);
  }
  return turns;
}

export function UnderTheHood({ entries }: { entries: Entry[] }) {
  const turns = buildTurns(entries).reverse();
  return (
    <div className="space-y-3">
      {turns.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
          Open the assistant on the phone and tap a card. Every step the AI takes shows up here: the scenario it recognised, the tools it called with their real inputs and outputs, and the guardrails that applied.
        </div>
      )}
      {turns.map((turn, i) => (
        <TurnCard key={turns.length - i} turn={turn} latest={i === 0} />
      ))}
      <details className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
        <summary className="cursor-pointer font-medium text-slate-800">What the model gets: system prompt and {TOOLS.length} tools</summary>
        <pre className="mt-2 max-h-60 overflow-auto rounded-lg bg-slate-50 p-2 text-[11px] whitespace-pre-wrap text-slate-700">{SYSTEM_PROMPT}</pre>
        <ul className="mt-2 space-y-1 text-xs text-slate-600">
          {TOOLS.map((t) => (
            <li key={t.name}><code className="font-semibold text-slate-800">{t.name}</code>: {t.description}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function TurnCard({ turn, latest }: { turn: Turn; latest: boolean }) {
  const tools = turn.steps.flatMap((s) => (s.kind === "tool" ? [s.name] : []));
  const named = [...new Set(tools.map((t) => SCENARIO_OF_TOOL[t]).filter(Boolean))];
  const scenarios = named.length ? named : tools.includes("get_account_summary") ? ["Balance and billing"] : ["General question"];
  const guardrails = [...new Set(tools.map((t) => GUARDRAIL_OF_TOOL[t]).filter(Boolean))];
  return (
    <div className={`reveal rounded-xl border bg-white p-3 shadow-sm ${latest ? "border-indigo-300" : "border-slate-200"}`}>
      <div className="text-xs text-slate-500">Customer</div>
      <div className="text-sm font-medium text-slate-900">“{turn.customer}”</div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {scenarios.map((s) => (
          <span key={s} className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">Scenario: {s}</span>
        ))}
        {guardrails.map((g) => (
          <span key={g} className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">🛡 {g}</span>
        ))}
      </div>

      <ol className="mt-3 space-y-1.5 border-l-2 border-slate-100 pl-3">
        {turn.steps.map((step, i) => (
          <li key={i} className="text-xs">
            {step.kind === "tool" && (
              <details>
                <summary className="cursor-pointer">
                  <span className={step.result === null ? "text-amber-600" : step.isError ? "text-rose-600" : "text-emerald-600"}>{step.result === null ? "…" : step.isError ? "✕" : "✓"}</span>{" "}
                  <code className="font-semibold text-slate-800">{step.name}</code> <code className="text-slate-500">{JSON.stringify(step.input)}</code>
                </summary>
                {step.result !== null && <pre className="mt-1 max-h-40 overflow-auto rounded bg-slate-50 p-2 text-[11px] whitespace-pre-wrap text-slate-600">{pretty(step.result)}</pre>}
              </details>
            )}
            {step.kind === "reply" && <div className="text-slate-600">💬 Reply: {step.text}</div>}
            {step.kind === "agent" && <div className="text-amber-700">🧑 Agent Maya replied in the same chat; a push goes out if the chat is closed</div>}
          </li>
        ))}
      </ol>
      <MetaLine metas={turn.metas} />
    </div>
  );
}

function MetaLine({ metas }: { metas: TurnMeta[] }) {
  const live = metas.filter((m) => m.source === "live");
  const example = metas.find((m) => m.source === "example");
  if (live.length) {
    const ms = live.reduce((a, m) => a + m.latencyMs, 0);
    const tokensIn = live.reduce((a, m) => a + m.inputTokens, 0);
    const tokensOut = live.reduce((a, m) => a + m.outputTokens, 0);
    return (
      <div className="mt-2 text-[11px] text-slate-400">
        Live · {live[0].model} · {live.length} model call{live.length > 1 ? "s" : ""} · {(ms / 1000).toFixed(1)} s · {tokensIn.toLocaleString()} in / {tokensOut.toLocaleString()} out tokens
      </div>
    );
  }
  if (example) {
    const run = RUNS[example.scenarioId];
    return (
      <div className="mt-2 text-[11px] text-slate-400" title={run.meta.recordedWith}>
        Example run · {run.meta.model} · recorded {run.meta.recordedAt.slice(0, 10)} · tool results from the demo backend
      </div>
    );
  }
  return <div className="mt-2 text-[11px] text-slate-400">Model: {MODEL}</div>;
}

function pretty(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}
