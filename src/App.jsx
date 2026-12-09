import { useState } from 'react';
import ApproverView from './components/ApproverView.jsx';
import AuditLog from './components/AuditLog.jsx';
import CampaignerView from './components/CampaignerView.jsx';
import DesignerView from './components/DesignerView.jsx';
import Header from './components/Header.jsx';
import { Modal, SettingsModal } from './components/SettingsModal.jsx';
import { StatusBadge, Stepper } from './components/Shared.jsx';
import { useSettings, useStore } from './lib/store.js';

function NewCampaignModal({ onCreate, onClose }) {
  const [name, setName] = useState('');
  return (
    <Modal title="New Campaign" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onCreate(name);
        }}
        className="space-y-4"
      >
        <div>
          <label className="label" htmlFor="new-name">
            Campaign name
          </label>
          <input id="new-name" autoFocus className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Spring Promo Email Set" />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-secondary" disabled={!name.trim()}>
            Create
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function App() {
  const [state, dispatch] = useStore();
  const [settings, setSettings] = useSettings();
  const [modal, setModal] = useState(null); // 'settings' | 'new' | null
  const c = state.campaigns.find((x) => x.id === state.activeId) || state.campaigns[0];

  return (
    <div className="min-h-screen">
      <Header state={state} dispatch={dispatch} onNew={() => setModal('new')} onSettings={() => setModal('settings')} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-marine/60">
              Viewing as <span className="rounded bg-lobster px-1.5 py-0.5 text-white">{state.role}</span>
            </p>
            <h2 className="mt-1 text-2xl font-extrabold">{c.name}</h2>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <StatusBadge status={c.status} large />
            <Stepper status={c.status} />
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
          <div key={c.id + state.role}>
            {state.role === 'Campaigner' && (
              <CampaignerView c={c} dispatch={dispatch} settings={settings} openSettings={() => setModal('settings')} />
            )}
            {state.role === 'Designer' && <DesignerView c={c} dispatch={dispatch} />}
            {state.role === 'Approver' && <ApproverView c={c} dispatch={dispatch} />}
          </div>
          <aside className="xl:sticky xl:top-4 xl:self-start">
            <AuditLog log={c.log} />
          </aside>
        </div>
      </main>

      {modal === 'settings' && (
        <SettingsModal settings={settings} setSettings={setSettings} onReset={() => dispatch({ type: 'RESET' })} onClose={() => setModal(null)} />
      )}
      {modal === 'new' && (
        <NewCampaignModal
          onClose={() => setModal(null)}
          onCreate={(name) => {
            dispatch({ type: 'NEW_CAMPAIGN', name });
            setModal(null);
          }}
        />
      )}
    </div>
  );
}
