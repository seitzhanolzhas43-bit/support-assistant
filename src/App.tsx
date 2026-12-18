import { useEffect, useRef, useState } from "react";
import type { AppScreen } from "./api/brightwave.ts";
import { MODEL } from "./assistant/live.ts";
import { useAssistant, type Mode } from "./assistant/useAssistant.ts";
import { AssistantSheet, type SheetView } from "./components/AssistantSheet.tsx";
import { DesignDecisions } from "./components/DesignDecisions.tsx";
import { AppScreenView, HomeScreen } from "./components/PhoneScreens.tsx";
import { Tour, type TourStep } from "./components/Tour.tsx";
import { UnderTheHood } from "./components/UnderTheHood.tsx";

const PHONE_HEIGHT = 780;
const KEY_STORAGE = "brightwave-demo.anthropicApiKey";
type Tab = "hood" | "decisions";

export function App() {
  const [mode, setMode] = useState<Mode>("example");
  const [apiKey, setApiKey] = useState(() => localStorage.getItem(KEY_STORAGE) ?? "");
  const [screen, setScreen] = useState<AppScreen | "home">("home");
  const [sheet, setSheet] = useState<SheetView | null>(null);
  const [tab, setTab] = useState<Tab>("hood");
  const [highlight, setHighlight] = useState<string | null>(null);
  const [push, setPush] = useState<string | null>(null);
  const [touring, setTouring] = useState(false);
  const [followUpQueued, setFollowUpQueued] = useState(false);
  const [closeAfterHandoff, setCloseAfterHandoff] = useState(false);

  // Push only when the customer is not already looking at the chat.
  const sheetRef = useRef(sheet);
  sheetRef.current = sheet;
  const assistant = useAssistant(mode, (text) => sheetRef.current !== "chat" && setPush(text));

  useEffect(() => {
    if (!push) return;
    const timer = setTimeout(() => setPush(null), 7000);
    return () => clearTimeout(timer);
  }, [push]);

  // The tour asks for the customer's next message as soon as the Example run offers it.
  useEffect(() => {
    if (followUpQueued && assistant.followUp && !assistant.busy) {
      setFollowUpQueued(false);
      assistant.playFollowUp();
    }
  }, [followUpQueued, assistant]);

  // In the tour, the assistant closes after the handoff so the agent's reply arrives as a push.
  useEffect(() => {
    if (!closeAfterHandoff || !assistant.handedOff || assistant.busy) return;
    const timer = setTimeout(() => {
      setCloseAfterHandoff(false);
      setSheet(null);
    }, 1500);
    return () => clearTimeout(timer);
  }, [closeAfterHandoff, assistant.handedOff, assistant.busy]);

  // The phone keeps its 380x780 design and is zoomed down to fit short laptop screens below the header.
  const headerRef = useRef<HTMLElement>(null);
  const [phoneScale, setPhoneScale] = useState(1);
  useEffect(() => {
    const fit = () => setPhoneScale(Math.max(0.6, Math.min(1, (window.innerHeight - headerRef.current!.offsetHeight - 48) / PHONE_HEIGHT)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [mode]);

  const saveKey = (value: string) => {
    setApiKey(value);
    if (value) localStorage.setItem(KEY_STORAGE, value);
    else localStorage.removeItem(KEY_STORAGE);
  };

  const send = (text: string) => (mode === "live" ? void assistant.sendLive(apiKey.trim(), text) : assistant.sendExample(text));

  const openScreen = (s: AppScreen) => {
    setSheet(null);
    setScreen(s);
  };

  const showDecision = (id: string) => {
    setTab("decisions");
    setHighlight(id);
  };

  const tourSteps: TourStep[] = [
    {
      target: "assistant-button",
      title: "The assistant is one tap from home",
      text: "A floating button on the home screen, in reach of the thumb. Brightwave Mobile is a fictional operator; every number is synthetic.",
      onEnter: () => {
        setMode("example");
        setSheet(null);
        setScreen("home");
      },
    },
    {
      target: "cards",
      title: "A fresh start screen with quick actions",
      text: "Each time it opens, the assistant shows the most common requests as slowly floating cards, so nobody faces an empty chat box.",
      onEnter: () => setSheet("start"),
    },
    {
      target: "voice",
      title: "Hold to talk",
      text: "Records only while held, shows the live transcript and sends on release. In Live mode you can try it in Chrome or Edge.",
      onEnter: () => setSheet("start"),
    },
    {
      target: "history",
      title: "One continuous conversation",
      text: "One history behind the clock icon. Every new request continues the same conversation, so the customer never starts from zero.",
      onEnter: () => setSheet("start"),
    },
    {
      target: "phone",
      title: "The AI checks, explains and offers a shortcut",
      text: "Watch the “Internet not working” card: the model looks up the account and the network itself, explains the outage and gives a button to the network map.",
      onEnter: () => {
        setSheet("chat");
        assistant.playScenario("internet");
      },
    },
    {
      target: "panel",
      title: "Under the hood",
      text: "For the business side: the scenario the AI recognised, each tool call with its real input and output, and the guardrails that applied.",
      onEnter: () => setTab("hood"),
    },
    {
      target: "phone",
      title: "Handoff to a person, in the same chat",
      text: "The customer asks for compensation, which the AI may not give. It passes the chat to an agent with a summary and the customer leaves the chat. The only push they get is the agent's reply.",
      onEnter: () => {
        setSheet("chat");
        setFollowUpQueued(true);
        setCloseAfterHandoff(true);
      },
    },
    {
      target: "panel",
      title: "Every feature has a reason",
      text: "Design decisions: the problem, the solution and the metric to watch for each feature. Then try “Change my plan” for the confirmation card, or switch to Live mode with your own key.",
      onEnter: () => showDecision("handoff"),
    },
  ];

  return (
    <div className="min-h-screen">
      <header ref={headerRef} className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">AI support assistant inside a mobile app</h1>
            <p className="text-sm text-slate-500">Concept demo built by Olzhas Seitzhan · fictional operator, synthetic data</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setTouring(true)} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700">
              ▶ Take the tour
            </button>
            <div className="flex rounded-lg border border-slate-300 p-0.5 text-sm">
              {(["example", "live"] as Mode[]).map((m) => (
                <button key={m} onClick={() => setMode(m)} className={`rounded-md px-3 py-1.5 ${mode === m ? "bg-slate-900 text-white" : "text-slate-600"}`}>
                  {m === "example" ? "Example mode" : "Live mode"}
                </button>
              ))}
            </div>
          </div>
        </div>
        {mode === "live" && (
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-6 pb-4 text-sm">
            <label htmlFor="api-key" className="font-medium text-slate-700">Your Anthropic API key</label>
            <input
              id="api-key"
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => saveKey(e.target.value)}
              placeholder="sk-ant-..."
              className="w-72 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs"
            />
            {apiKey && <button onClick={() => saveKey("")} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs">Forget key</button>}
            <span className="text-xs text-slate-500">Kept only in this browser, sent only to api.anthropic.com. Model {MODEL}. Ask anything, typed or by voice.</span>
            {!apiKey.trim() && <span className="text-xs font-medium text-amber-700">Add a key to chat freely.</span>}
          </div>
        )}
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-6 py-6 lg:grid-cols-[400px_1fr]">
        <div className="flex justify-center">
          <div data-tour="phone" style={{ zoom: phoneScale }} className="relative h-[780px] w-[380px] shrink-0 rounded-[52px] border-[10px] border-slate-900 bg-slate-900 shadow-2xl">
            <div className="relative h-full w-full overflow-hidden rounded-[42px] bg-white">
              <div className="absolute top-2 left-1/2 z-40 h-7 w-28 -translate-x-1/2 rounded-full bg-slate-900" />
              {screen === "home" ? (
                <HomeScreen account={assistant.account} onOpen={setScreen} onAssistant={() => setSheet("start")} />
              ) : (
                <AppScreenView screen={screen} account={assistant.account} onBack={() => setScreen("home")} />
              )}
              {sheet && (
                <AssistantSheet
                  assistant={assistant}
                  view={sheet}
                  onView={setSheet}
                  onClose={() => setSheet(null)}
                  onOpenScreen={openScreen}
                  onSend={send}
                />
              )}
              {push && (
                <button
                  onClick={() => {
                    setPush(null);
                    setSheet("chat");
                  }}
                  className="push-in absolute inset-x-3 top-11 z-30 rounded-2xl bg-white/95 p-3 text-left shadow-2xl ring-1 ring-slate-200 backdrop-blur"
                >
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <span className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-sky-500 to-violet-600 text-[10px] text-white">B</span>
                    BRIGHTWAVE · now
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">Maya from Customer Care replied</div>
                  <div className="line-clamp-2 text-xs text-slate-600">{push}</div>
                </button>
              )}
              <div className="absolute bottom-1.5 left-1/2 z-40 h-1 w-32 -translate-x-1/2 rounded-full bg-slate-900/80" />
            </div>
          </div>
        </div>

        <section data-tour="panel" className="min-w-0">
          <div className="mb-4 flex gap-1 rounded-xl bg-slate-200/70 p-1 text-sm font-medium">
            {([["hood", "Under the hood"], ["decisions", "Design decisions"]] as [Tab, string][]).map(([id, label]) => (
              <button key={id} onClick={() => setTab(id)} className={`flex-1 rounded-lg py-2 ${tab === id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="overflow-y-auto pr-1" style={{ maxHeight: Math.round(PHONE_HEIGHT * phoneScale) - 60 }}>
            {tab === "hood" ? <UnderTheHood entries={assistant.entries} /> : <DesignDecisions highlight={highlight} />}
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-6 pb-8 text-xs text-slate-400">
        Concept demo built by Olzhas Seitzhan. Brightwave Mobile, its customer and its agent are fictional; all data is synthetic and the agent's reply is simulated.
        Example mode replays saved model answers (“Example run”); Live mode calls the model with your own key.
      </footer>

      {touring && (
        <Tour
          steps={tourSteps}
          onClose={() => {
            setTouring(false);
            setHighlight(null);
          }}
        />
      )}
    </div>
  );
}
