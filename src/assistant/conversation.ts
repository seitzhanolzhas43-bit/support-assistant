import type Anthropic from "@anthropic-ai/sdk";

// One continuous conversation. API messages are what the model sees; agent messages come from the
// (simulated) human agent after a handoff and are shown in the chat only.
export type Entry =
  | { kind: "message"; message: Anthropic.MessageParam; meta: TurnMeta }
  | { kind: "agent"; text: string };

export type TurnMeta =
  | { source: "live"; model: string; latencyMs: number; inputTokens: number; outputTokens: number }
  | { source: "example"; scenarioId: string }
  | { source: "user" };

export function apiMessages(entries: Entry[]): Anthropic.MessageParam[] {
  return entries.flatMap((e) => (e.kind === "message" ? [e.message] : []));
}

export function blocks(message: Anthropic.MessageParam): Anthropic.ContentBlockParam[] {
  return typeof message.content === "string" ? [{ type: "text", text: message.content }] : message.content;
}

export function userText(text: string): Anthropic.MessageParam {
  return { role: "user", content: [{ type: "text", text }] };
}

// tool_use id -> its tool_result, across the whole conversation.
export function toolResults(entries: Entry[]): Map<string, Anthropic.ToolResultBlockParam> {
  const results = new Map<string, Anthropic.ToolResultBlockParam>();
  for (const e of entries) {
    if (e.kind !== "message") continue;
    for (const b of blocks(e.message)) if (b.type === "tool_result") results.set(b.tool_use_id, b);
  }
  return results;
}

export function resultText(result: Anthropic.ToolResultBlockParam): string {
  if (typeof result.content === "string") return result.content;
  return (result.content ?? []).map((c) => (c.type === "text" ? c.text : "")).join("");
}

export function agentReply(customerFirstName: string): string {
  return `Hi ${customerFirstName}, Maya from Brightwave Customer Care here. I've read the assistant's summary, so no need to repeat anything. I'm looking into it now and will update you right here.`;
}
