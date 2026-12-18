// Replays every tool call of the Example runs against a fresh fake backend and checks that the
// recorded results are exactly what the app's tools return, so the runs stay in step with the code.
import { readFileSync } from "node:fs";
import { createAccount } from "../src/api/brightwave.ts";
import { runTool } from "../src/assistant/tools.ts";
import { SCENARIOS } from "../src/examples/scenarios.ts";

type Block = { type: string; text?: string; id?: string; name?: string; input?: Record<string, unknown>; tool_use_id?: string; content?: string; is_error?: boolean };
type Run = { meta: { model: string }; messages: { role: string; content: Block[] }[] };

const dir = new URL("../src/examples/runs/", import.meta.url);
let failures = 0;
for (const scenario of SCENARIOS) {
  const run: Run = JSON.parse(readFileSync(new URL(`${scenario.id}.json`, dir), "utf8"));
  const account = createAccount();
  const calls = new Map<string, Block>();
  const customerTurns: string[] = [];
  for (const message of run.messages) {
    for (const block of message.content) {
      if (block.type === "text" && message.role === "user") customerTurns.push(block.text!);
      if (block.type === "tool_use") calls.set(block.id!, block);
      if (block.type === "tool_result") {
        const call = calls.get(block.tool_use_id!);
        if (!call) throw new Error(`${scenario.id}: tool_result for unknown id ${block.tool_use_id}`);
        const outcome = runTool(account, call.name!, call.input!, call.name === "change_plan" ? "confirmed" : undefined);
        if (outcome.content !== block.content || outcome.isError !== Boolean(block.is_error)) {
          failures++;
          console.log(`${scenario.id}: ${call.name} result differs\n  recorded: ${block.content}\n  now:      ${outcome.content}`);
        }
      }
    }
  }
  const expected = [scenario.opening, ...scenario.followUps];
  if (JSON.stringify(customerTurns) !== JSON.stringify(expected)) {
    failures++;
    console.log(`${scenario.id}: customer turns differ from scenarios.ts`);
  }
  console.log(`${scenario.id}: ${run.messages.length} messages, ${calls.size} tool calls, model ${run.meta.model}`);
}
if (failures) throw new Error(`${failures} problem(s) in Example runs`);
console.log("All Example runs match the backend.");
