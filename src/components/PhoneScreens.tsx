import { planById, PLANS, SCREEN_TITLES, type Account, type AppScreen } from "../api/brightwave.ts";

export function StatusBar({ dark }: { dark?: boolean }) {
  return (
    <div className={`flex h-11 shrink-0 items-center justify-between px-7 text-[13px] font-semibold ${dark ? "text-white" : "text-slate-900"}`}>
      <span>9:41</span>
      <span className="flex items-center gap-1.5">
        <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg>
        <svg width="24" height="11" viewBox="0 0 24 11" fill="none"><rect x="0.5" y="0.5" width="20" height="10" rx="3" stroke="currentColor" opacity="0.5" /><rect x="2" y="2" width="14" height="7" rx="1.5" fill="currentColor" /><rect x="21.5" y="3.5" width="1.5" height="4" rx="0.7" fill="currentColor" opacity="0.5" /></svg>
      </span>
    </div>
  );
}

const money = (n: number) => `$${n.toFixed(2)}`;
const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

export function HomeScreen({ account, onOpen, onAssistant }: { account: Account; onOpen: (s: AppScreen) => void; onAssistant: () => void }) {
  const plan = planById(account.planId);
  const left = Math.max(0, (plan.dataGb ?? 0) - account.dataUsedGb);
  const share = plan.dataGb ? account.dataUsedGb / plan.dataGb : 0;
  return (
    <div className="relative flex h-full flex-col bg-slate-50">
      <div className="bg-gradient-to-br from-sky-500 via-indigo-500 to-violet-600 pb-16 text-white">
        <StatusBar dark />
        <div className="flex items-center justify-between px-5 pt-2">
          <div>
            <div className="text-xs opacity-80">Brightwave Mobile</div>
            <div className="text-xl font-semibold">Hi, {account.customerName.split(" ")[0]}</div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-sm font-semibold">AC</div>
        </div>
      </div>

      <div className="-mt-12 flex-1 space-y-3 overflow-y-auto px-4 pb-28">
        <div className="rounded-2xl bg-white p-4 shadow-md">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs text-slate-500">Balance</div>
              <div className={`text-3xl font-bold ${account.balanceUsd < 10 ? "text-rose-600" : "text-slate-900"}`}>{money(account.balanceUsd)}</div>
              <div className="mt-0.5 text-xs text-slate-500">{plan.name} renews {shortDate(account.renewsOn)} · {money(plan.priceUsd)}</div>
            </div>
            <button onClick={() => onOpen("top_up")} className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Top up</button>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-slate-900">{plan.name}</span>
            <span className="text-slate-500">{left.toFixed(1)} GB left</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500" style={{ width: `${Math.min(100, share * 100)}%` }} />
          </div>
          <div className="mt-1.5 text-xs text-slate-500">{account.dataUsedGb} of {plan.dataGb} GB used</div>
          {account.pendingPlanId && (
            <div className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800">
              Switching to {planById(account.pendingPlanId).name} on {shortDate(account.renewsOn)}
            </div>
          )}
        </div>

        <div className="grid grid-cols-4 gap-2">
          {(["plans", "roaming", "usage", "network"] as AppScreen[]).map((s) => (
            <button key={s} onClick={() => onOpen(s)} className="flex flex-col items-center gap-1 rounded-2xl bg-white py-3 text-[11px] font-medium text-slate-700 shadow-sm">
              <span className="text-lg">{SCREEN_ICONS[s]}</span>
              {SCREEN_TITLES[s]}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-gradient-to-r from-violet-100 to-sky-100 p-4 text-sm">
          <div className="font-semibold text-slate-900">Holiday travel?</div>
          <div className="text-xs text-slate-600">Travel packs from $8. Buy before you fly.</div>
        </div>
      </div>

      <button
        data-tour="assistant-button"
        onClick={onAssistant}
        className="absolute right-4 bottom-20 flex items-center gap-2 rounded-full bg-slate-900 py-3 pr-5 pl-3 text-sm font-semibold text-white shadow-xl"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-violet-500">✦</span>
        Ask assistant
      </button>

      <nav className="absolute inset-x-0 bottom-0 flex h-16 items-start justify-around border-t border-slate-200 bg-white pt-2 text-[10px] text-slate-500">
        {["Home", "Plans", "Support", "Profile"].map((label, i) => (
          <span key={label} className={`flex flex-col items-center ${i === 0 ? "text-indigo-600" : ""}`}>
            <span className="text-base">{["⌂", "▤", "?", "◯"][i]}</span>
            {label}
          </span>
        ))}
      </nav>
    </div>
  );
}

const SCREEN_ICONS: Record<AppScreen, string> = { top_up: "💳", plans: "📋", usage: "📊", roaming: "✈️", network: "📡" };

export function AppScreenView({ screen, account, onBack }: { screen: AppScreen; account: Account; onBack: () => void }) {
  return (
    <div className="flex h-full flex-col bg-white">
      <StatusBar />
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 pb-3">
        <button onClick={onBack} className="text-2xl leading-none text-indigo-600" aria-label="Back">‹</button>
        <span className="text-lg font-semibold">{SCREEN_TITLES[screen]}</span>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
        <ScreenBody screen={screen} account={account} />
        <div className="pt-4 text-center text-[11px] text-slate-400">Demo screen: nothing is charged.</div>
      </div>
    </div>
  );
}

function ScreenBody({ screen, account }: { screen: AppScreen; account: Account }) {
  switch (screen) {
    case "top_up":
      return (
        <>
          <div className="text-slate-500">Current balance <b className="text-slate-900">{money(account.balanceUsd)}</b></div>
          <div className="grid grid-cols-3 gap-2">
            {[10, 25, 50].map((v) => (
              <div key={v} className={`rounded-xl border py-3 text-center font-semibold ${v === 25 ? "border-indigo-600 bg-indigo-50 text-indigo-700" : "border-slate-200"}`}>${v}</div>
            ))}
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-slate-600">Card •••• 4821</div>
          <div className="rounded-xl bg-indigo-600 py-3 text-center font-semibold text-white">Pay $25</div>
        </>
      );
    case "plans":
      return (
        <>
          {PLANS.map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold">{p.name}</span>
                <span className="font-semibold">${p.priceUsd}/mo</span>
              </div>
              <div className="text-xs text-slate-500">{p.dataGb ? `${p.dataGb} GB` : "Unlimited data"} · {p.perks.join(" · ")}</div>
              {p.id === account.planId && <span className="mt-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[11px]">Current</span>}
              {p.id === account.pendingPlanId && <span className="mt-1 ml-1 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] text-emerald-800">From {shortDate(account.renewsOn)}</span>}
            </div>
          ))}
        </>
      );
    case "usage":
      return (
        <>
          <div className="font-semibold">Data, last 3 months</div>
          {[["Sep", 16.2], ["Oct", 17.9], ["Nov", 15.4], ["Dec so far", account.dataUsedGb]].map(([m, v]) => (
            <div key={m}>
              <div className="flex justify-between text-xs text-slate-500"><span>{m}</span><span>{v} GB</span></div>
              <div className="h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-500" style={{ width: `${(Number(v) / 20) * 100}%` }} /></div>
            </div>
          ))}
          <div className="text-xs text-slate-500">Your plan includes {planById(account.planId).dataGb} GB.</div>
        </>
      );
    case "roaming":
      return (
        <>
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-800">Roaming is on</div>
          {[["Travel 3 GB", "7 days", 12], ["Travel 10 GB", "15 days", 25], ["EU 5 GB", "7 days", 8]].map(([n, d, p]) => (
            <div key={n} className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
              <div><div className="font-semibold">{n}</div><div className="text-xs text-slate-500">{d}</div></div>
              <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">${p}</span>
            </div>
          ))}
        </>
      );
    case "network":
      return (
        <>
          <svg viewBox="0 0 300 160" className="w-full rounded-xl bg-slate-100">
            <path d="M0 90 H300 M120 0 V160 M0 30 L300 140" stroke="#cbd5e1" strokeWidth="8" />
            <circle cx="150" cy="80" r="46" fill="#f43f5e" opacity="0.18" />
            <circle cx="150" cy="80" r="7" fill="#e11d48" />
            <text x="165" y="70" fontSize="11" fill="#9f1239">Harbor St</text>
          </svg>
          <div className="rounded-xl bg-rose-50 p-3 text-rose-800">
            <div className="font-semibold">Outage INC-48213</div>
            <div className="text-xs">Mobile data and 5G near Harbor Street. Calls work. Fix expected by 12:00 UTC.</div>
          </div>
        </>
      );
  }
}
