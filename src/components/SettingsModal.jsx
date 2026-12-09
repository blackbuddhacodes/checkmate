import { useState } from 'react';

export function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-marine/60 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-md rounded-xl border border-marine/15 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-marine/15 bg-marine/5 px-5 py-3">
          <h2 className="text-sm font-bold uppercase tracking-wide">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="text-xl leading-none text-marine/60 hover:text-marine">
            ×
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function SettingsModal({ settings, setSettings, onReset, onClose }) {
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <Modal title="Settings" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="proxy">
            Gemini proxy URL (recommended)
          </label>
          <input
            id="proxy"
            className="input"
            placeholder="https://checkmate-proxy.your-name.workers.dev"
            value={settings.proxyUrl}
            onChange={(e) => setSettings({ proxyUrl: e.target.value })}
          />
          <p className="mt-1 text-xs text-marine/70">The proxy holds the API key server-side, so no key is shipped to the browser.</p>
        </div>
        <div>
          <label className="label" htmlFor="apikey">
            Direct API key (local dev only, used if no proxy)
          </label>
          <input
            id="apikey"
            type="password"
            autoComplete="off"
            className="input"
            placeholder="AIza…"
            value={settings.apiKey}
            onChange={(e) => setSettings({ apiKey: e.target.value })}
          />
          <p className="mt-1 text-xs text-marine/70">
            Stored only in this browser&apos;s localStorage. Anyone using this browser profile can read it, so don&apos;t use it on shared machines.
          </p>
        </div>
        <div>
          <label className="label" htmlFor="model">
            Model
          </label>
          <input id="model" className="input" value={settings.model} onChange={(e) => setSettings({ model: e.target.value })} />
          <p className="mt-1 text-xs text-marine/70">Must support structured JSON output. With the proxy, it must be on the proxy's allowlist.</p>
        </div>
        <div className="border-t border-marine/15 pt-4">
          {!confirmReset ? (
            <button className="btn btn-outline" onClick={() => setConfirmReset(true)}>
              Reset demo data…
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-sm">Erase all campaigns and logs?</span>
              <button
                className="btn btn-danger-outline"
                onClick={() => {
                  onReset();
                  onClose();
                }}
              >
                Yes, reset
              </button>
              <button className="btn btn-outline" onClick={() => setConfirmReset(false)}>
                Cancel
              </button>
            </div>
          )}
        </div>
        <div className="flex justify-end">
          <button className="btn btn-secondary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
