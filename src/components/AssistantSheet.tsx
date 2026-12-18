import type Anthropic from "@anthropic-ai/sdk";
import { useEffect, useRef, useState } from "react";
import { planById, type AppScreen, type PlanId } from "../api/brightwave.ts";
import { blocks, resultText, toolResults, type Entry } from "../assistant/conversation.ts";
import { TOOL_ACTIVITY, type useAssistant } from "../assistant/useAssistant.ts";
import { SCENARIOS } from "../examples/scenarios.ts";
import { StatusBar } from "./PhoneScreens.tsx";
import { useHoldToTalk } from "./useHoldToTalk.ts";

type Assistant = ReturnType<typeof useAssistant>;
export type SheetView = "start" | "chat";

type Props = {
  assistant: Assistant;
  view: SheetView;
  onView: (v: SheetView) => void;
  onClose: () => void;
  onOpenScreen: (s: AppScreen) => void;
  onSend: (text: string) => void;
};

export function AssistantSheet({ assistant, view, onView, onClose, onOpenScreen, onSend }: Props) {
  const send = (text: string) => {
    onView("chat");
    onSend(text);
  };
  const play = (scenarioId: string) => {
    onView("chat");
    assistant.playScenario(scenarioId);
  };
  const voice = useHoldToTalk(send);

  return (
    <div className="sheet-in absolute inset-0 z-20 flex flex-col bg-white">
      <StatusBar />
      <div className="flex items-center justify-between border-b border-slate-100 px-4 pb-2.5">
        <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600" aria-label="Close assistant">✕</button>
        <div className="text-center">
          <div className="text-sm font-semibold">Brightwave Assistant</div>
          <div className="text-[11px] text-emerald-600">● online</div>
        </div>
        <button
          data-tour="history"
          onClick={() => onView(view === "chat" ? "start" : "chat")}
          className={`flex h-8 w-8 items-center justify-center rounded-full ${view === "chat" ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600"}`}
          aria-label="Conversation history"
          title="Conversation history"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="8" cy="8" r="6.3" /><path d="M8 4.5V8l2.4 1.6" strokeLinecap="round" /></svg>
        </button>
      </div>

      {view === "start" ? <StartView assistant={assistant} voice={voice} onSend={send} onPlay={play} /> : <ChatView assistant={assistant} voice={voice} onSend={send} onOpenScreen={onOpenScreen} />}
    </div>
  );
}

type Voice = ReturnType<typeof useHoldToTalk>;

function StartView({ assistant, voice, onSend, onPlay }: { assistant: Assistant; voice: Voice; onSend: (t: string) => void; onPlay: (id: string) => void }) {
  const firstName = assistant.account.customerName.split(" ")[0];
  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-gradient-to-b from-white via-indigo-50/60 to-violet-100/70">
      <div className="px-6 pt-6 text-center">
        <div className="text-2xl font-semibold text-slate-900">How can I help, {firstName}?</div>
        <div className="mt-1 text-sm text-slate-500">Hold the button and speak, or type below</div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center">
        <button
          data-tour="voice"
          onPointerDown={voice.start}
          onPointerUp={voice.stop}
          onPointerLeave={() => voice.listening && voice.stop()}
          className={`relative flex h-28 w-28 items-center justify-center rounded-full text-white shadow-xl transition-transform select-none ${
            voice.listening ? "scale-110 bg-rose-500" : "bg-gradient-to-br from-sky-500 to-violet-600"
          }`}
          aria-label="Hold to talk"
        >
          {voice.listening && <span className="absolute inset-0 animate-ping rounded-full bg-rose-400 opacity-40" />}
          <MicIcon size={40} />
        </button>
        <div className="mt-3 h-10 px-6 text-center text-xs text-slate-500">
          {voice.listening ? voice.transcript || "Listening… release to send" : voice.error ?? "Hold to talk"}
        </div>
      </div>

      <div data-tour="cards" className="relative mx-4 mt-4 h-44">
        {SCENARIOS.map((s, i) => (
          <button
            key={s.id}
            onClick={() => onPlay(s.id)}
            disabled={assistant.busy}
            className="float-card absolute flex items-center gap-2 rounded-2xl border border-white bg-white/90 px-3.5 py-2.5 text-sm font-medium text-slate-800 shadow-md backdrop-blur"
            style={{ ...CARD_SPOTS[i], animationDelay: `${i * -1.7}s` }}
          >
            <span>{s.icon}</span>
            {s.card}
          </button>
        ))}
      </div>

      <Composer onSend={onSend} disabled={assistant.busy} />
    </div>
  );
}

const CARD_SPOTS = [
  { left: "0%", top: "4%" },
  { right: "0%", top: "26%" },
  { left: "4%", top: "52%" },
  { right: "6%", top: "76%" },
];

function ChatView({ assistant, voice, onSend, onOpenScreen }: { assistant: Assistant; voice: Voice; onSend: (t: string) => void; onOpenScreen: (s: AppScreen) => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const results = toolResults(assistant.entries);
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [assistant.entries.length, assistant.activity, assistant.pendingConfirm, assistant.followUp, assistant.notice, assistant.error]);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-slate-50">
      <div ref={scroller} data-tour="chat" className="flex-1 space-y-2 overflow-y-auto px-3 py-3">
        {assistant.entries.length === 0 && <div className="pt-10 text-center text-sm text-slate-400">No conversation yet. Ask anything or tap a card.</div>}
        {assistant.entries.map((entry, i) => (
          <EntryView key={i} entry={entry} results={results} assistant={assistant} onOpenScreen={onOpenScreen} />
        ))}
        {assistant.activity && !assistant.pendingConfirm && (
          <div className="flex items-center gap-2 px-1 text-xs text-slate-500">
            <span className="typing"><i /><i /><i /></span>
            {assistant.activity}…
          </div>
        )}
        {assistant.notice && <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">{assistant.notice}</div>}
        {assistant.error && <div className="rounded-xl bg-rose-50 p-3 text-xs text-rose-800">Live request failed: {assistant.error}</div>}
      </div>

      {assistant.followUp && !assistant.busy && (
        <div className="flex justify-end px-3 pb-2">
          <button onClick={assistant.playFollowUp} className="reveal rounded-full border border-indigo-300 bg-white px-3.5 py-2 text-xs font-medium text-indigo-700 shadow-sm">
            Reply: “{assistant.followUp.text}”
          </button>
        </div>
      )}
      <Composer onSend={onSend} disabled={assistant.busy} voice={voice} />
    </div>
  );
}

function EntryView({ entry, results, assistant, onOpenScreen }: { entry: Entry; results: Map<string, Anthropic.ToolResultBlockParam>; assistant: Assistant; onOpenScreen: (s: AppScreen) => void }) {
  if (entry.kind === "agent") {
    return (
      <div className="reveal flex items-end gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-white">M</span>
        <div className="max-w-[80%]">
          <div className="mb-0.5 text-[10px] text-slate-500">Maya · Customer Care (simulated agent)</div>
          <div className="rounded-2xl rounded-bl-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-slate-900">{entry.text}</div>
        </div>
      </div>
    );
  }
  const { message } = entry;
  if (message.role === "user") {
    return (
      <>
        {blocks(message).map((b, i) =>
          b.type === "text" ? (
            <div key={i} className="reveal flex justify-end">
              <div className="max-w-[80%] rounded-2xl rounded-br-md bg-indigo-600 px-3 py-2 text-sm text-white">{b.text}</div>
            </div>
          ) : null,
        )}
      </>
    );
  }
  return (
    <>
      {blocks(message).map((b, i) => {
        if (b.type === "text" && b.text.trim()) {
          return (
            <div key={i} className="reveal flex">
              <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-white px-3 py-2 text-sm text-slate-900 shadow-sm">{b.text}</div>
            </div>
          );
        }
        if (b.type !== "tool_use") return null;
        const result = results.get(b.id);
        const input = b.input as Record<string, string>;
        if (b.name === "open_app_screen") {
          return (
            <button key={i} data-tour="deep-link" onClick={() => onOpenScreen(input.screen as AppScreen)} className="reveal ml-1 flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow">
              {input.button_label} <span aria-hidden>→</span>
            </button>
          );
        }
        if (b.name === "change_plan") return <ConfirmCard key={i} planId={input.plan_id as PlanId} result={result} assistant={assistant} />;
        if (b.name === "handoff_to_agent") {
          return result ? (
            <div key={i} data-tour="handoff" className="reveal my-2 rounded-xl border border-dashed border-amber-300 bg-amber-50/60 px-3 py-2 text-center text-xs text-amber-900">
              Chat passed to Maya from Customer Care, with a summary. Feel free to close the assistant: you'll get a notification when she replies.
            </div>
          ) : null;
        }
        return result ? (
          <div key={i} className="reveal px-1 text-[11px] text-slate-400">
            ✓ {TOOL_ACTIVITY[b.name]?.replace("Checking", "Checked").replace("Comparing", "Compared").replace("Looking up", "Looked up") ?? b.name}
          </div>
        ) : null;
      })}
    </>
  );
}

function ConfirmCard({ planId, result, assistant }: { planId: PlanId; result: Anthropic.ToolResultBlockParam | undefined; assistant: Assistant }) {
  const plan = planById(planId);
  const status = result ? (JSON.parse(resultText(result)) as { status: string }).status : null;
  return (
    <div data-tour="confirm" className="reveal rounded-2xl border border-indigo-200 bg-white p-3 shadow-sm">
      <div className="text-[11px] font-semibold tracking-wide text-indigo-600 uppercase">Confirm plan change</div>
      <div className="mt-1 text-sm text-slate-900">
        Switch to <b>{plan.name}</b>, ${plan.priceUsd}/month, from your next renewal on {new Date(`${assistant.account.renewsOn}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}.
      </div>
      {status === null && assistant.pendingConfirm ? (
        <div className="mt-3 flex gap-2">
          <button onClick={() => assistant.decidePlan("confirmed")} className="flex-1 rounded-xl bg-indigo-600 py-2 text-sm font-semibold text-white">Confirm</button>
          <button
            onClick={() => assistant.decidePlan("declined")}
            disabled={assistant.mode === "example"}
            title={assistant.mode === "example" ? "This Example run was recorded with Confirm" : undefined}
            className="flex-1 rounded-xl border border-slate-300 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
          >
            Cancel
          </button>
        </div>
      ) : (
        <div className={`mt-2 text-xs font-semibold ${status === "scheduled" ? "text-emerald-700" : "text-slate-500"}`}>
          {status === "scheduled" ? "✓ Confirmed by you" : status === "declined_by_customer" ? "Cancelled by you" : ""}
        </div>
      )}
    </div>
  );
}

function Composer({ onSend, disabled, voice }: { onSend: (t: string) => void; disabled: boolean; voice?: Voice }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim() || disabled) return;
    onSend(text.trim());
    setText("");
  };
  return (
    <div className="border-t border-slate-200 bg-white px-3 pt-2 pb-5">
      {voice?.listening && <div className="mb-1 px-1 text-xs text-rose-600">{voice.transcript || "Listening… release to send"}</div>}
      <div className="flex items-center gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="Message the assistant"
          className="min-w-0 flex-1 rounded-full bg-slate-100 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-300"
        />
        {voice && (
          <button
            onPointerDown={voice.start}
            onPointerUp={voice.stop}
            onPointerLeave={() => voice.listening && voice.stop()}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white select-none ${voice.listening ? "bg-rose-500" : "bg-slate-800"}`}
            aria-label="Hold to talk"
            title="Hold to talk"
          >
            <MicIcon size={18} />
          </button>
        )}
        <button onClick={submit} disabled={disabled || !text.trim()} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white disabled:bg-slate-300" aria-label="Send">
          ↑
        </button>
      </div>
    </div>
  );
}

function MicIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}
