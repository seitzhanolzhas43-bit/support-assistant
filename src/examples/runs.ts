import type Anthropic from "@anthropic-ai/sdk";
import balance from "./runs/balance.json";
import internet from "./runs/internet.json";
import plan from "./runs/plan.json";
import roaming from "./runs/roaming.json";

export type ExampleRun = {
  meta: { model: string; recordedAt: string; recordedWith: string };
  messages: Anthropic.MessageParam[];
};

export const RUNS: Record<string, ExampleRun> = {
  balance: balance as ExampleRun,
  internet: internet as ExampleRun,
  plan: plan as ExampleRun,
  roaming: roaming as ExampleRun,
};

// A run split at each customer message: segment k starts with the customer's k-th message
// and holds everything the assistant did until the next one.
export function segments(run: ExampleRun): Anthropic.MessageParam[][] {
  const result: Anthropic.MessageParam[][] = [];
  for (const message of run.messages) {
    const isCustomerText = message.role === "user" && Array.isArray(message.content) && message.content.some((b) => b.type === "text");
    if (isCustomerText) result.push([message]);
    else result[result.length - 1].push(message);
  }
  return result;
}
