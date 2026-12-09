import { useState } from 'react';
import { generateBrief } from '../lib/gemini.js';
import { SAMPLE_BRIEF, SAMPLE_NOTES } from '../lib/store.js';
import { AutoTextarea, BriefView, Card } from './Shared.jsx';

const FIELD_DEFS = [
  ['objective', 'Campaign objective'],
  ['audience', 'Target audience'],
  ['deliverables', 'Deliverables & specs'],
  ['keyDates', 'Key dates'],
  ['disclaimers', 'Mandatory disclaimers'],
];

export default function CampaignerView({ c, dispatch, settings, openSettings }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showRaw, setShowRaw] = useState(true);
  const locked = c.briefConfirmed;
  const stale = c.brief && !locked && c.briefNotes !== c.rawNotes;
  const canOfferOffline = error && c.rawNotes.trim() === SAMPLE_NOTES.trim();

  const generate = async () => {
    setError('');
    if (!c.rawNotes.trim()) return setError('Add some raw campaign notes first.');
    const apiKey = settings.apiKey.trim();
    const proxyUrl = settings.proxyUrl.trim();
    if (!apiKey && !proxyUrl) return setError('No Gemini proxy URL or API key set. Open Settings (⚙).');
    setBusy(true);
    try {
      const brief = await generateBrief(c.rawNotes, { apiKey, proxyUrl, model: settings.model });
      dispatch({ type: 'SET_BRIEF', id: c.id, brief, notes: c.rawNotes, source: 'gemini' });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const setField = (k, v) => dispatch({ type: 'EDIT_BRIEF', id: c.id, brief: { ...c.brief, [k]: v } });
  const setCheck = (id, text) =>
    dispatch({ type: 'EDIT_BRIEF', id: c.id, brief: { ...c.brief, checklist: c.brief.checklist.map((i) => (i.id === id ? { ...i, text } : i)) } });
  const removeCheck = (id) =>
    dispatch({ type: 'EDIT_BRIEF', id: c.id, brief: { ...c.brief, checklist: c.brief.checklist.filter((i) => i.id !== id) } });
  const addCheck = () =>
    dispatch({
      type: 'EDIT_BRIEF',
      id: c.id,
      brief: { ...c.brief, checklist: [...c.brief.checklist, { id: Math.random().toString(36).slice(2, 10), text: '', done: false }] },
    });

  const canConfirm = c.brief && c.brief.objective.trim() && c.brief.checklist.some((i) => i.text.trim());

  return (
    <div className="space-y-5">
      {locked && (
        <div className="rounded-xl border border-marine bg-marine p-4 text-sm text-white">
          <strong>Brief confirmed and locked.</strong> The Designer can now submit assets. Switch to the Designer role to continue.
        </div>
      )}

      <div className={`grid gap-5 ${showRaw && c.brief ? 'lg:grid-cols-2' : ''}`}>
        {(showRaw || !c.brief) && (
          <Card
            title="Raw Campaign Notes"
            right={
              <button className="btn btn-outline !px-3 !py-1.5" disabled={locked} onClick={() => dispatch({ type: 'SET_NOTES', id: c.id, notes: SAMPLE_NOTES })}>
                Load Sample Rough Notes
              </button>
            }
          >
            <label className="sr-only" htmlFor="raw-notes">
              Raw campaign notes
            </label>
            <textarea
              id="raw-notes"
              className="input min-h-[22rem] font-mono text-[13px] leading-relaxed"
              placeholder="Paste messy notes, emails, meeting scribbles…"
              value={c.rawNotes}
              disabled={locked}
              onChange={(e) => dispatch({ type: 'SET_NOTES', id: c.id, notes: e.target.value })}
            />
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button className="btn btn-primary" onClick={generate} disabled={busy || locked}>
                {busy ? 'Generating…' : c.brief ? 'Regenerate Structured Brief' : 'Generate Structured Brief'}
              </button>
              {c.brief && !locked && <span className="text-xs text-marine/60">Regenerating overwrites your edits to the brief.</span>}
            </div>
            {error && (
              <div role="alert" className="mt-3 rounded-lg border border-lobster bg-white p-3 text-sm">
                <strong className="text-lobster">Couldn&apos;t generate:</strong> {error}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button className="btn btn-outline !py-1.5" onClick={openSettings}>
                    Open Settings
                  </button>
                  {canOfferOffline && (
                    <button
                      className="btn btn-outline !py-1.5"
                      onClick={() => {
                        dispatch({ type: 'SET_BRIEF', id: c.id, brief: SAMPLE_BRIEF, notes: c.rawNotes, source: 'offline' });
                        setError('');
                      }}
                    >
                      Use offline sample brief (not AI)
                    </button>
                  )}
                </div>
              </div>
            )}
          </Card>
        )}

        {c.brief ? (
          <Card
            title={locked ? 'Confirmed Structured Brief' : 'AI-Structured Brief (editable draft)'}
            right={
              <button className="btn btn-outline !px-3 !py-1.5" onClick={() => setShowRaw((s) => !s)}>
                {showRaw ? 'Hide raw notes' : 'Show raw notes side-by-side'}
              </button>
            }
          >
            {stale && (
              <div className="mb-4 rounded-lg border border-lobster bg-white p-3 text-sm">
                Raw notes changed since this brief was generated. Regenerate, or verify the brief by hand before confirming.
              </div>
            )}
            {locked ? (
              <BriefView brief={c.brief} />
            ) : (
              <div className="space-y-4">
                {FIELD_DEFS.map(([k, label]) => (
                  <div key={k}>
                    <label className="label" htmlFor={`f-${k}`}>
                      {label}
                    </label>
                    <AutoTextarea id={`f-${k}`} className="input" value={c.brief[k]} onChange={(e) => setField(k, e.target.value)} />
                  </div>
                ))}
                <div>
                  <div className="label">Review checklist (4–5 items)</div>
                  <ul className="space-y-2">
                    {c.brief.checklist.map((i, idx) => (
                      <li key={i.id} className="flex gap-2">
                        <AutoTextarea aria-label={`Checklist item ${idx + 1}`} className="input" value={i.text} onChange={(e) => setCheck(i.id, e.target.value)} />
                        <button className="btn btn-outline !px-3" aria-label={`Remove item ${idx + 1}`} onClick={() => removeCheck(i.id)}>
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                  {c.brief.checklist.length < 6 && (
                    <button className="btn btn-outline mt-2 !py-1.5" onClick={addCheck}>
                      + Add item
                    </button>
                  )}
                </div>
                <div className="border-t border-marine/15 pt-4">
                  <button className="btn btn-secondary" disabled={!canConfirm} onClick={() => dispatch({ type: 'CONFIRM_BRIEF', id: c.id })}>
                    Confirm &amp; Send to Designer
                  </button>
                  <p className="mt-2 text-xs text-marine/60">Check the brief against the raw notes first. Confirming locks it.</p>
                </div>
              </div>
            )}
          </Card>
        ) : (
          <div className="hidden" />
        )}
      </div>
    </div>
  );
}
