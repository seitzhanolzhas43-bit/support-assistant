import type Anthropic from "@anthropic-ai/sdk";
import { useRef, useState } from "react";
import { createAccount, type Account } from "../api/brightwave.ts";
import { RUNS, segments } from "../examples/runs.ts";
import { SCENARIOS } from "../examples/scenarios.ts";
import { agentReply, apiMessages, blocks, userText, type Entry } from "./conversation.ts";
import { runLiveTurn } from "./live.ts";
import { runTool, type PlanDecision } from "./tools.ts";

export type Mode = "example" | "live";
export type PendingConfirm = { planId: string; resolve: (d: PlanDecision) => void };

const AGENT_REPLY_DELAY_MS = 6000;

export const TOOL_ACTIVITY: Record<string, string> = {
  get_account_summary: "Checking your account",
  check_network_status: "Checking the network at your address",
  get_plan_options: "Comparing plans with your usage",
  change_plan: "Waiting for your confirmation",
  get_roaming_options: "Looking up roaming rates",
  open_app_screen: "Preparing a shortcut",
  handoff_to_agent: "Connecting you to an agent",
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function useAssistant(mode: Mode, onAgentReply: (text: string) => void) {
  const accountRef = useRef<Account>(createAccount());
  const [, setAccountVersion] = useState(0);
  const [entries, setEntries] = useState<Entry[]>([]);
  const entriesRef = useRef<Entry[]>([]);
  const [activity, setActivity] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [handedOff, setHandedOff] = useState(false);
  const [followUp, setFollowUp] = useState<{ scenarioId: string; segment: number; text: string } | null>(null);
  const toolNames = useRef(new Map<string, { name: string; input: Record<string, unknown> }>());

  const commit = (next: Entry[]) => {
    entriesRef.current = next;
    setEntries(next);
  };

  const append = (entry: Entry) => {
    commit([...entriesRef.current, entry]);
    if (entry.kind !== "message") return;
    for (const b of blocks(entry.message)) {
      if (b.type === "tool_use") {
        const input = b.input as Record<string, unknown>;
        toolNames.current.set(b.id, { name: b.name, input });
        setActivity(TOOL_ACTIVITY[b.name] ?? "Working");
      }
      if (b.type === "tool_result") {
        const call = toolNames.current.get(b.tool_use_id);
        if (call?.name === "handoff_to_agent") {
          setHandedOff(true);
          const firstName = accountRef.current.customerName.split(" ")[0];
          setTimeout(() => {
            const text = agentReply(firstName);
            commit([...entriesRef.current, { kind: "agent", text }]);
            onAgentReply(text);
          }, AGENT_REPLY_DELAY_MS);
        }
      }
    }
    setAccountVersion((v) => v + 1);
  };

  // The confirmation card shows under the change_plan call that has no result yet.
  const confirmPlan = (planId: string) => new Promise<PlanDecision>((resolve) => setPendingConfirm({ planId, resolve }));

  const decidePlan = (decision: PlanDecision) => {
    pendingConfirm?.resolve(decision);
    setPendingConfirm(null);
  };

  // Example mode: replay one segment of a recorded run. Tools run again on the local backend so the
  // app's screens follow the conversation; the recorded results are what the chat shows.
  const playSegment = async (scenarioId: string, index: number) => {
    const parts = segments(RUNS[scenarioId]);
    setFollowUp(null);
    setNotice(null);
    for (const message of parts[index]) {
      const isCustomer = message.role === "user" && blocks(message).some((b) => b.type === "text");
      if (isCustomer) {
        append({ kind: "message", message, meta: { source: "user" } });
        setActivity("Thinking");
        await sleep(700);
        continue;
      }
      if (message.role === "assistant") {
        await sleep(500 + Math.min(1500, textLength(message) * 12));
        append({ kind: "message", message, meta: { source: "example", scenarioId } });
        continue;
      }
      // tool results
      for (const b of blocks(message)) {
        if (b.type !== "tool_result") continue;
        const call = toolNames.current.get(b.tool_use_id)!;
        const decision = call.name === "change_plan" ? await confirmPlan(String(call.input.plan_id)) : undefined;
        if (decision === "declined") throw new Error("Example runs were recorded with Confirm");
        runTool(accountRef.current, call.name, call.input, decision);
      }
      await sleep(600);
      append({ kind: "message", message, meta: { source: "user" } });
      setActivity("Thinking");
    }
    setActivity(null);
    const next = parts[index + 1];
    if (next) setFollowUp({ scenarioId, segment: index + 1, text: textOf(next[0]) });
  };

  const busy = activity !== null || pendingConfirm !== null;

  const playScenario = (scenarioId: string) => {
    if (busy) return;
    void playSegment(scenarioId, 0);
  };

  const playFollowUp = () => {
    if (!followUp || busy) return;
    void playSegment(followUp.scenarioId, followUp.segment);
  };

  const sendLive = async (apiKey: string, text: string) => {
    const before = entriesRef.current;
    setError(null);
    setNotice(null);
    setFollowUp(null);
    const message = userText(text);
    append({ kind: "message", message, meta: { source: "user" } });
    setActivity("Thinking");
    try {
      await runLiveTurn(apiKey, apiMessages(entriesRef.current), accountRef.current, {
        onEntry: (entry) => {
          append(entry);
          setActivity(entry.kind === "message" && entry.message.role === "user" ? "Thinking" : activityAfter(entry));
        },
        confirmPlan,
      });
    } catch (e) {
      commit(before); // keep the history valid for the next request
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setActivity(null);
    }
  };

  // Example mode answers only the recorded scenarios; anything else needs the visitor's own key.
  const sendExample = (text: string) => {
    const scenario = SCENARIOS.find((s) => s.opening.toLowerCase() === text.trim().toLowerCase());
    if (scenario) return playScenario(scenario.id);
    if (followUp && followUp.text.toLowerCase() === text.trim().toLowerCase()) return playFollowUp();
    setNotice(`"${text}" needs Live mode: add your own API key at the top of the page. In Example mode, tap one of the cards.`);
  };

  return {
    mode,
    account: accountRef.current,
    entries,
    activity,
    busy,
    error,
    notice,
    pendingConfirm,
    followUp,
    handedOff,
    playScenario,
    playFollowUp,
    decidePlan,
    sendLive,
    sendExample,
    dismissNotice: () => setNotice(null),
  };
}

function textOf(message: Anthropic.MessageParam): string {
  return blocks(message)
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("");
}

function textLength(message: Anthropic.MessageParam): number {
  return textOf(message).length;
}

function activityAfter(entry: Entry): string | null {
  if (entry.kind !== "message") return null;
  const lastTool = blocks(entry.message).filter((b) => b.type === "tool_use").at(-1);
  return lastTool && lastTool.type === "tool_use" ? (TOOL_ACTIVITY[lastTool.name] ?? "Working") : null;
}
