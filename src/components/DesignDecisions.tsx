import { useEffect } from "react";

export type Decision = { id: string; title: string; problem: string; solution: string; metric: string };

export const DECISIONS: Decision[] = [
  {
    id: "cards",
    title: "A fresh start screen with floating quick actions",
    problem: "An empty chat box makes people guess what the assistant can do, so many close it without asking anything.",
    solution: "Every time the assistant opens it shows a start screen with the most common requests as cards. A slow drift draws the eye without being noisy.",
    metric: "Card tap rate, and the share of sessions that send a first message.",
  },
  {
    id: "data",
    title: "Scenarios picked from data, not guesses",
    problem: "Teams tend to build the flows they imagine, not the ones customers need most.",
    solution: "The cards and tools cover the top contact reasons, the kind you find by analysing support tickets and in-app event funnels: balance, plan change, connectivity and roaming.",
    metric: "Share of all support contacts that start from a card scenario.",
  },
  {
    id: "voice",
    title: "Hold to talk",
    problem: "Typing on a phone is slow, and tap-to-start microphones record by accident or cut people off mid-sentence.",
    solution: "A big button records only while it is held, shows the live transcript, and sends on release.",
    metric: "Share of requests started by voice, and how often customers edit or resend a voice request.",
  },
  {
    id: "history",
    title: "One continuous conversation",
    problem: "When every visit starts a new chat, context is lost and customers repeat themselves.",
    solution: "There is a single history behind the clock icon. A new request, typed or spoken, continues the same conversation, and the model sees what came before.",
    metric: "Repeat contacts on the same topic within 7 days.",
  },
  {
    id: "tools",
    title: "The assistant acts, then hands over to the right screen",
    problem: "A bot that only explains sends customers hunting through menus, and guessing numbers erodes trust.",
    solution: "The model reads real account, network, plan and roaming data through tools, and offers a button that opens the exact app screen to finish the job.",
    metric: "Containment rate (resolved without an agent) and shortcut click-through.",
  },
  {
    id: "confirm",
    title: "No account change without a tap",
    problem: "A misunderstood request must never change what a customer pays.",
    solution: "The model can only request a plan change. The app shows a confirmation card with the exact plan, price and date, and nothing happens until the customer confirms.",
    metric: "Confirm vs cancel rate, and complaints about unwanted changes.",
  },
  {
    id: "handoff",
    title: "Handoff to a person inside the same chat",
    problem: "Moving to a call or another channel loses context, and status pushes for every step train people to ignore notifications.",
    solution: "The agent joins the same conversation with the AI's summary, so nothing is repeated. The only push is the one that matters: when the agent replies.",
    metric: "Agent handle time after handoff, CSAT after handoff, and push opt-out rate.",
  },
];

export function DesignDecisions({ highlight }: { highlight: string | null }) {
  useEffect(() => {
    if (highlight) document.getElementById(`decision-${highlight}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [highlight]);
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        Each feature answers a real support problem. These are the metrics I would track after launch; this demo uses synthetic data, so it shows no results.
      </p>
      {DECISIONS.map((d, i) => (
        <div key={d.id} id={`decision-${d.id}`} className={`rounded-xl border bg-white p-4 shadow-sm transition ${highlight === d.id ? "border-indigo-400 ring-2 ring-indigo-200" : "border-slate-200"}`}>
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[11px] text-white">{i + 1}</span>
            {d.title}
          </div>
          <dl className="mt-2 grid gap-1.5 text-xs">
            <Row label="Problem" text={d.problem} tone="text-rose-700" />
            <Row label="Solution" text={d.solution} tone="text-indigo-700" />
            <Row label="Metric to watch" text={d.metric} tone="text-emerald-700" />
          </dl>
        </div>
      ))}
    </div>
  );
}

function Row({ label, text, tone }: { label: string; text: string; tone: string }) {
  return (
    <div className="grid grid-cols-[96px_1fr] gap-2">
      <dt className={`font-semibold ${tone}`}>{label}</dt>
      <dd className="text-slate-700">{text}</dd>
    </div>
  );
}
