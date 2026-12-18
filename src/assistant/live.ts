import type Anthropic from "@anthropic-ai/sdk";
import type { Account } from "../api/brightwave.ts";
import type { Entry } from "./conversation.ts";
import { SYSTEM_PROMPT } from "./prompt.ts";
import { runTool, TOOLS, type PlanDecision } from "./tools.ts";

export const MODEL = "claude-opus-5-5";

export type TurnHooks = {
  onEntry: (entry: Entry) => void;
  confirmPlan: (planId: string) => Promise<PlanDecision>;
};

// Live mode: the visitor's own key, sent from the browser straight to the Anthropic API.
// Runs the tool loop until the model ends its turn; every message is reported as it happens.
export async function runLiveTurn(apiKey: string, history: Anthropic.MessageParam[], account: Account, hooks: TurnHooks): Promise<void> {
  const { default: AnthropicClient } = await import("@anthropic-ai/sdk");
  const client = new AnthropicClient({ apiKey, dangerouslyAllowBrowser: true });
  const messages = [...history];

  for (;;) {
    const started = performance.now();
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: "low" },
      system: SYSTEM_PROMPT,
      tools: TOOLS,
      messages,
    });
    if (response.stop_reason !== "end_turn" && response.stop_reason !== "tool_use") {
      throw new Error(`Model stopped with ${response.stop_reason}${response.stop_details ? `: ${response.stop_details.explanation}` : ""}`);
    }

    const assistant: Anthropic.MessageParam = { role: "assistant", content: response.content };
    messages.push(assistant);
    hooks.onEntry({
      kind: "message",
      message: assistant,
      meta: {
        source: "live",
        model: response.model,
        latencyMs: Math.round(performance.now() - started),
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      },
    });
    if (response.stop_reason === "end_turn") return;

    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const block of response.content) {
      if (block.type !== "tool_use") continue;
      const input = block.input as Record<string, unknown>;
      const decision = block.name === "change_plan" ? await hooks.confirmPlan(String(input.plan_id)) : undefined;
      const outcome = runTool(account, block.name, input, decision);
      results.push({ type: "tool_result", tool_use_id: block.id, content: outcome.content, is_error: outcome.isError });
    }
    const toolTurn: Anthropic.MessageParam = { role: "user", content: results };
    messages.push(toolTurn);
    hooks.onEntry({ kind: "message", message: toolTurn, meta: { source: "user" } });
  }
}
