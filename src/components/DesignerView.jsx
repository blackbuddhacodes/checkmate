import { useState } from 'react';
import { PREVIEWS, STATUS } from '../lib/store.js';
import { AssetPreview, BriefView, Card, Empty, fmt } from './Shared.jsx';

export default function DesignerView({ c, dispatch }) {
  const [title, setTitle] = useState('');
  const [previewKey, setPreviewKey] = useState('social');
  const [notes, setNotes] = useState('');

  if (!c.briefConfirmed) {
    return <Empty>Waiting for the Campaigner to confirm the structured brief. Switch to the Campaigner role to do that.</Empty>;
  }

  const nextLabel = `v${c.versions.length + 1}`;
  const canSubmit = c.status === STATUS.DRAFT || c.status === STATUS.CHANGES;
  const lastChange = [...c.versions].reverse().find((v) => v.decision === STATUS.CHANGES);

  const submit = (e) => {
    e.preventDefault();
    if (!canSubmit || !title.trim()) return;
    dispatch({ type: 'SUBMIT_ASSET', id: c.id, title, previewKey, notes });
    setTitle('');
    setNotes('');
  };

  const blockedMsg =
    c.status === STATUS.REVIEW
      ? 'The latest version is with the Approver. You can submit again after changes are requested.'
      : c.status === STATUS.APPROVED
      ? 'This campaign is approved. No further submissions.'
      : '';

  return (
    <div className="space-y-5">
      {c.status === STATUS.CHANGES && lastChange && (
        <Card accent title="Approver revision notes" right={<span className="rounded-full bg-lobster px-2.5 py-0.5 text-xs font-bold text-white">Changes Requested</span>}>
          <p className="text-xs text-marine/60">
            On {lastChange.label} · {fmt(lastChange.decidedAt)}
          </p>
          <p className="mt-1 whitespace-pre-line text-sm font-medium">{lastChange.comment}</p>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Confirmed Brief & Checklist">
          <BriefView
            brief={c.brief}
            lockChecks={c.status === STATUS.APPROVED}
            onToggle={(itemId) => dispatch({ type: 'TOGGLE_CHECK', id: c.id, itemId })}
          />
        </Card>

        <Card title="Asset Submission">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <div className="label">Version</div>
              <div className="inline-block rounded-lg border border-marine/25 bg-cream/60 px-3 py-1.5 text-sm font-bold">{nextLabel}</div>
              <span className="ml-2 text-xs text-marine/60">auto-incremented</span>
            </div>
            <div>
              <label className="label" htmlFor="asset-title">
                Asset title or link
              </label>
              <input
                id="asset-title"
                className="input"
                placeholder="e.g. Aurora_IG_Feed_Set_v1 or https://figma.com/…"
                value={title}
                disabled={!canSubmit}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <fieldset disabled={!canSubmit}>
              <legend className="label">Sample visual preview</legend>
              <div className="flex flex-wrap gap-3">
                {PREVIEWS.map((p) => (
                  <label
                    key={p.key}
                    className={`cursor-pointer rounded-lg border p-2 ${previewKey === p.key ? 'border-2 border-marine bg-marine/5' : 'border-marine/20'}`}
                  >
                    <input type="radio" name="preview" className="sr-only" checked={previewKey === p.key} onChange={() => setPreviewKey(p.key)} />
                    <span className="block text-xs font-bold">{p.label}</span>
                    <span className="block text-[11px] text-marine/60">{p.spec}</span>
                  </label>
                ))}
              </div>
              <div className="mt-3">
                <AssetPreview previewKey={previewKey} label={nextLabel} />
              </div>
            </fieldset>
            <div>
              <label className="label" htmlFor="designer-notes">
                Designer notes
              </label>
              <textarea id="designer-notes" rows={3} className="input" placeholder="What changed, what to look at…" value={notes} disabled={!canSubmit} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={!canSubmit || !title.trim()}>
              Submit for Review
            </button>
            {blockedMsg && <p className="text-xs text-marine/70">{blockedMsg}</p>}
          </form>
        </Card>
      </div>
    </div>
  );
}
