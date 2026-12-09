import { ROLES } from '../lib/store.js';

export default function Header({ state, dispatch, onNew, onSettings }) {
  return (
    <header className="bg-marine text-white shadow-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-cream text-lg font-black text-marine" aria-hidden>
            ✓
          </div>
          <div className="leading-tight">
            <h1 className="text-lg font-extrabold tracking-tight">CheckMate</h1>
            <p className="text-xs text-cream/80">AI Brief &amp; Asset Approval Hub</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="campaign-select">
            Campaign
          </label>
          <select
            id="campaign-select"
            value={state.activeId}
            onChange={(e) => dispatch({ type: 'SELECT', id: e.target.value })}
            className="max-w-[16rem] rounded-lg border border-white/30 bg-marine px-3 py-2 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-cream"
          >
            {state.campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            onClick={onNew}
            className="rounded-lg border border-white/40 px-3 py-2 text-sm font-semibold hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cream"
          >
            + New Campaign
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div role="group" aria-label="Switch role" className="flex rounded-full bg-white/10 p-1">
            {ROLES.map((r) => {
              const active = state.role === r;
              return (
                <button
                  key={r}
                  onClick={() => dispatch({ type: 'SET_ROLE', role: r })}
                  aria-pressed={active}
                  className={`rounded-full px-4 py-1.5 text-sm font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cream ${
                    active ? 'bg-lobster text-white shadow' : 'text-cream/80 hover:bg-white/10'
                  }`}
                >
                  {r}
                </button>
              );
            })}
          </div>
          <button
            onClick={onSettings}
            aria-label="Settings"
            title="Settings"
            className="rounded-lg border border-white/30 px-2.5 py-1.5 text-lg hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cream"
          >
            ⚙
          </button>
        </div>
      </div>
    </header>
  );
}
