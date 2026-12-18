import { useEffect, useState } from "react";

export type TourStep = { target: string; title: string; text: string; onEnter: () => void };

type Rect = { top: number; left: number; width: number; height: number };

// Step-by-step spotlight over the live page. Each step runs its action, then highlights its target
// as soon as it is on screen and follows it while the layout moves.
export function Tour({ steps, onClose }: { steps: TourStep[]; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const step = steps[index];

  useEffect(() => {
    step.onEnter();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    let frame = 0;
    const track = () => {
      const el = document.querySelector(`[data-tour="${step.target}"]`);
      if (el) {
        const r = el.getBoundingClientRect();
        setRect((prev) => (prev && prev.top === r.top && prev.left === r.left && prev.width === r.width && prev.height === r.height ? prev : { top: r.top, left: r.left, width: r.width, height: r.height }));
      } else setRect(null);
      frame = requestAnimationFrame(track);
    };
    track();
    return () => cancelAnimationFrame(frame);
  }, [step.target]);

  const pad = 8;
  const captionLeft = rect ? (rect.left + rect.width / 2 < window.innerWidth / 2 ? rect.left + rect.width + pad * 3 : rect.left - 340 - pad * 3) : window.innerWidth / 2 - 170;
  const captionTop = rect ? Math.min(Math.max(16, rect.top), window.innerHeight - 260) : window.innerHeight / 2 - 100;

  return (
    <div className="fixed inset-0 z-50">
      {rect ? (
        <div
          className="pointer-events-none absolute rounded-2xl ring-4 ring-indigo-400 transition-all duration-300"
          style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.55)" }}
        />
      ) : (
        <div className="absolute inset-0 bg-slate-900/55" />
      )}
      <div className="reveal absolute w-[340px] rounded-2xl bg-white p-4 shadow-2xl" style={{ top: captionTop, left: Math.max(16, captionLeft) }} key={index}>
        <div className="text-[11px] font-semibold tracking-wide text-indigo-600 uppercase">
          Step {index + 1} of {steps.length}
        </div>
        <div className="mt-1 text-base font-semibold text-slate-900">{step.title}</div>
        <p className="mt-1 text-sm text-slate-600">{step.text}</p>
        <div className="mt-3 flex items-center justify-between">
          <button onClick={onClose} className="text-sm text-slate-500 hover:text-slate-800">End tour</button>
          <button
              onClick={() => (index === steps.length - 1 ? onClose() : setIndex(index + 1))}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white"
            >
            {index === steps.length - 1 ? "Explore on my own" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
