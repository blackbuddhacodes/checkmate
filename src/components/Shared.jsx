import { useEffect, useLayoutEffect, useRef } from 'react';
import { PREVIEWS, STATUS, STATUS_FLOW } from '../lib/store.js';

/** Textarea that grows to fit its content, and re-fits when its width changes (layout shifts, resize). */
export function AutoTextarea({ value, className = '', ...rest }) {
  const ref = useRef(null);
  const fit = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  };
  useLayoutEffect(() => {
    fit();
    // Re-measure once layout has settled (Safari can report scrollHeight early).
    const id = requestAnimationFrame(fit);
    return () => cancelAnimationFrame(id);
  }, [value]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let lastWidth = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth) {
        lastWidth = el.clientWidth;
        fit();
      }
    });
    ro.observe(el);
    document.fonts?.ready?.then(fit);
    window.addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, []);
  return <textarea ref={ref} value={value} rows={1} className={`${className} resize-none overflow-hidden`} {...rest} />;
}

export const fmt = (iso) =>
  new Date(iso).toLocaleString('en-SG', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

export function Card({ title, right, children, className = '', accent = false }) {
  return (
    <section
      className={`overflow-hidden rounded-xl border bg-white shadow-sm ${accent ? 'border-2 border-lobster' : 'border-marine/15'} ${className}`}
    >
      {(title || right) && (
        <header className="flex items-center justify-between gap-3 border-b border-marine/15 bg-marine/5 px-5 py-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-marine">{title}</h2>
          {right}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function StatusBadge({ status, large = false }) {
  const styles = {
    [STATUS.DRAFT]: 'border border-marine/40 bg-white text-marine',
    [STATUS.REVIEW]: 'border border-marine bg-marine/10 text-marine',
    [STATUS.CHANGES]: 'border border-lobster bg-lobster text-white',
    [STATUS.APPROVED]: 'border border-marine bg-marine text-white',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full font-bold ${large ? 'px-3 py-1 text-sm' : 'px-2 py-0.5 text-xs'} ${styles[status]}`}
    >
      {status === STATUS.APPROVED && <span className="mr-1">✓</span>}
      {status}
    </span>
  );
}

export function Stepper({ status }) {
  return (
    <ol className="flex flex-wrap items-center gap-2" aria-label="Status flow">
      {STATUS_FLOW.map((s, i) => {
        const current = s === status;
        const cls = current
          ? s === STATUS.CHANGES
            ? 'bg-lobster text-white border-lobster'
            : 'bg-marine text-white border-marine'
          : 'bg-white text-marine/60 border-marine/20';
        return (
          <li key={s} className="flex items-center gap-2">
            <span
              aria-current={current ? 'step' : undefined}
              className={`rounded-full border px-3 py-1 text-xs font-bold ${cls}`}
            >
              {s}
            </span>
            {i < STATUS_FLOW.length - 1 && <span className="text-marine/30">→</span>}
          </li>
        );
      })}
    </ol>
  );
}

/** Placeholder "sample visual" so the demo needs no uploads. */
export function AssetPreview({ previewKey, label }) {
  const p = PREVIEWS.find((x) => x.key === previewKey) || PREVIEWS[0];
  const shape = { social: 'aspect-[4/5] w-48', story: 'aspect-[9/16] w-36', banner: 'aspect-[300/250] w-64' }[p.key];
  return (
    <figure className="inline-block">
      <div
        className={`${shape} relative flex flex-col justify-between overflow-hidden rounded-lg border border-marine/20 bg-marine p-3 text-cream`}
      >
        <span className="text-[10px] font-semibold uppercase tracking-widest opacity-70">Aurora · Q1 Launch</span>
        <div>
          <div className="text-xl font-extrabold leading-tight">Carry less waste.</div>
          <span className="mt-2 inline-block rounded-full bg-lobster px-2 py-1 text-[10px] font-bold text-white">
            Pre-order now
          </span>
          <div className="mt-1 text-[8px] opacity-70">Terms apply</div>
        </div>
        {label && (
          <span className="absolute right-2 top-2 rounded bg-cream px-1.5 py-0.5 text-[10px] font-bold text-marine">
            {label}
          </span>
        )}
      </div>
      <figcaption className="mt-1 text-xs text-marine/60">
        Sample visual · {p.label} · {p.spec}
      </figcaption>
    </figure>
  );
}

const Block = ({ title, children }) => (
  <div>
    <div className="label">{title}</div>
    <div className="whitespace-pre-line text-sm leading-relaxed">{children}</div>
  </div>
);

/** Read-only brief. If onToggle is given, checklist items are interactive. */
export function BriefView({ brief, onToggle, lockChecks = false }) {
  const done = brief.checklist.filter((i) => i.done).length;
  return (
    <div className="space-y-4">
      <Block title="Campaign objective">{brief.objective}</Block>
      <Block title="Target audience">{brief.audience}</Block>
      <Block title="Deliverables & specs">{brief.deliverables}</Block>
      <Block title="Key dates">{brief.keyDates}</Block>
      <div className="rounded-lg border-l-4 border-marine bg-cream/60 p-3">
        <Block title="Mandatory disclaimers">{brief.disclaimers}</Block>
      </div>
      <div>
        <div className="label">
          Review checklist{' '}
          <span className="font-semibold normal-case text-marine/60">
            ({done}/{brief.checklist.length})
          </span>
        </div>
        <ul className="space-y-1.5">
          {brief.checklist.map((i) => (
            <li key={i.id}>
              <label className={`flex items-start gap-2 text-sm ${onToggle && !lockChecks ? 'cursor-pointer' : ''}`}>
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-marine"
                  checked={i.done}
                  disabled={!onToggle || lockChecks}
                  onChange={() => onToggle?.(i.id)}
                />
                <span className={i.done ? 'text-marine/60 line-through' : ''}>{i.text}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function Empty({ children }) {
  return (
    <div className="rounded-xl border border-dashed border-marine/30 bg-white/60 p-10 text-center text-sm text-marine/70">
      {children}
    </div>
  );
}
