import type Anthropic from "@anthropic-ai/sdk";
import {
  accountSummary,
  changePlan,
  networkStatus,
  planOptions,
  roamingOptions,
  SCREEN_TITLES,
  type Account,
  type AppScreen,
  type PlanId,
} from "../api/brightwave.ts";

const noInput: Anthropic.Tool.InputSchema = { type: "object", properties: {}, required: [], additionalProperties: false };

export const TOOLS: Anthropic.Tool[] = [
  {
    name: "get_account_summary",
    description: "Home address, balance, current plan, data used this cycle, renewal date, autopay and any scheduled plan change for the signed-in customer.",
    input_schema: noInput,
    strict: true,
  },
  {
    name: "check_network_status",
    description: "Known outages and planned work at an address. Use the customer's home address from the account unless they name another place.",
    input_schema: {
      type: "object",
      properties: { address: { type: "string", description: "Street address to check" } },
      required: ["address"],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    name: "get_plan_options",
    description: "All plans the customer can switch to, plus their data use and extra data bought over the last 3 months.",
    input_schema: noInput,
    strict: true,
  },
  {
    name: "change_plan",
    description:
      "Schedule a plan change from the next renewal date. The app shows the customer a confirmation card first; the result says whether they confirmed. Call it only after the customer has asked for this specific plan.",
    input_schema: {
      type: "object",
      properties: { plan_id: { type: "string", enum: ["flex-15", "flex-40", "unlimited"] } },
      required: ["plan_id"],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    name: "get_roaming_options",
    description: "Roaming zone, pay-as-you-go rates and travel packs for a destination country.",
    input_schema: {
      type: "object",
      properties: { country: { type: "string", description: "Destination country in English, e.g. Spain" } },
      required: ["country"],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    name: "open_app_screen",
    description: "Show the customer a button in the chat that opens a screen of the app where they can act themselves.",
    input_schema: {
      type: "object",
      properties: {
        screen: { type: "string", enum: Object.keys(SCREEN_TITLES) },
        button_label: { type: "string", description: "Short call to action, at most 4 words, e.g. Top up now" },
      },
      required: ["screen", "button_label"],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    name: "handoff_to_agent",
    description:
      "Pass the chat to a human support agent in the same conversation. Use when the customer asks for a person, or wants something you cannot do (compensation, refunds, complaints, disputes). The summary is shown to the agent so the customer does not have to repeat themselves.",
    input_schema: {
      type: "object",
      properties: {
        reason: { type: "string", enum: ["customer_request", "compensation_or_refund", "complaint", "cannot_resolve"] },
        summary: { type: "string", description: "Two or three sentences for the agent: the problem, what was already checked, what the customer wants" },
      },
      required: ["reason", "summary"],
      additionalProperties: false,
    },
    strict: true,
  },
];

export type ToolName =
  | "get_account_summary"
  | "check_network_status"
  | "get_plan_options"
  | "change_plan"
  | "get_roaming_options"
  | "open_app_screen"
  | "handoff_to_agent";

// What the customer decided on the confirmation card, for change_plan.
export type PlanDecision = "confirmed" | "declined";

export type ToolOutcome = { content: string; isError: boolean };

// Runs one tool against the fake backend. change_plan needs the customer's decision from the UI first.
export function runTool(account: Account, name: string, input: Record<string, unknown>, planDecision?: PlanDecision): ToolOutcome {
  try {
    return { content: JSON.stringify(execute(account, name as ToolName, input, planDecision)), isError: false };
  } catch (e) {
    return { content: e instanceof Error ? e.message : String(e), isError: true };
  }
}

function execute(account: Account, name: ToolName, input: Record<string, unknown>, planDecision?: PlanDecision): unknown {
  switch (name) {
    case "get_account_summary":
      return accountSummary(account);
    case "check_network_status":
      return networkStatus(String(input.address));
    case "get_plan_options":
      return planOptions(account);
    case "change_plan":
      if (!planDecision) throw new Error("change_plan needs the customer's decision from the confirmation card");
      return planDecision === "confirmed" ? changePlan(account, input.plan_id as PlanId) : { status: "declined_by_customer" };
    case "get_roaming_options":
      return roamingOptions(String(input.country));
    case "open_app_screen":
      return { shown: true, screen: SCREEN_TITLES[input.screen as AppScreen] };
    case "handoff_to_agent":
      return { status: "queued", agent: "Maya (Customer Care)", estimated_wait: "about 1 minute", customer_notified: "push when the agent replies" };
    default:
      throw new Error(`Unknown tool ${name}`);
  }
}
