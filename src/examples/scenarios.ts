// The quick-action cards on the assistant's start screen. Each one is the opening message of a scenario;
// followUps are the customer's next messages, offered as reply chips while an Example run plays.
export type Scenario = { id: string; card: string; icon: string; opening: string; followUps: string[] };

export const SCENARIOS: Scenario[] = [
  { id: "balance", card: "Check my balance", icon: "💳", opening: "What's my balance?", followUps: [] },
  {
    id: "internet",
    card: "Internet not working",
    icon: "📶",
    opening: "My mobile internet isn't working at home",
    followUps: ["This is the third time this month. I want some compensation."],
  },
  {
    id: "plan",
    card: "Change my plan",
    icon: "🔁",
    opening: "I keep running out of data. Which plan should I get?",
    followUps: ["OK, switch me to that one"],
  },
  { id: "roaming", card: "Roaming abroad", icon: "✈️", opening: "I'm flying to Turkey next week. What do I need?", followUps: [] },
];
