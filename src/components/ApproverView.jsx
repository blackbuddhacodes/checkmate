import { useState } from 'react';
import { STATUS } from '../lib/store.js';
import { AssetPreview, BriefView, Card, Empty, StatusBadge, fmt } from './Shared.jsx';

export default function ApproverView({ c, dispatch }) {
  const [comment, setComment] = useState('');
  const [showRaw, setShowRaw] = useState(false);

  if (!c.briefConfirmed) {
    return <Empty>No confirmed brief yet. The Campaigner needs to confirm it before anything can be reviewed.</Empty>;
  }

  const latest = c.versions[c.versions.length - 1];
  const reviewable = c.status === STATUS.REVIEW && latest;
  const needsComment = !comment.trim();

  const decide = (type) => {
    dispatch({ type, id: c.id, comment });
    setComment('');
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <Card
          title="Confirmed Brief"
          right={
            <button className="btn btn-outline !px-3 !py-1.5" onClick={() => setShowRaw((s) => !s)}>
              {showRaw ? 'Hide raw notes' : 'Compare with raw notes'}
            </button>
          }
        >
          {showRaw && (
            <div className="mb-4 rounded-lg border border-marine/20 bg-cream/60 p-3">
              <div className="label">Original raw notes</div>
              <pre className="whitespace-pre-wrap font-mono text-[12px] leading-relaxed">{c.rawNotes}</pre>
            </div>
          )}
          <BriefView brief={c.brief} />
        </Card>

        <div className="space-y-5">
          <Card title="Latest Asset Version" right={latest && <StatusBadge status={c.status} />}>
            {latest ? (
              <div className="flex flex-wrap gap-5">
                <AssetPreview previewKey={latest.previewKey} label={latest.label} />
                <dl className="min-w-[10rem] flex-1 space-y-2 text-sm">
                  <div>
                    <dt className="label">Version</dt>
                    <dd className="font-bold">{latest.label}</dd>
                  </div>
                  <div>
                    <dt className="label">Title / link</dt>
                    <dd className="break-all">
                      {/^https?:\/\//i.test(latest.title) ? (
                        <a className="underline" href={latest.title} target="_blank" rel="noopener noreferrer">
                          {latest.title}
                        </a>
                      ) : (
                        latest.title
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="label">Designer notes</dt>
                    <dd className="whitespace-pre-line">{latest.notes || '—'}</dd>
                  </div>
                  <div>
                    <dt className="label">Checklist at submission</dt>
                    <dd>
                      {latest.checklistDone}/{latest.checklistTotal} ticked by Designer
                    </dd>
                  </div>
                  <div>
                    <dt className="label">Submitted</dt>
                    <dd>{fmt(latest.submittedAt)}</dd>
                  </div>
                </dl>
              </div>
            ) : (
              <p className="text-sm text-marine/70">No asset submitted yet.</p>
            )}
          </Card>

          <Card title="Review Decision">
            <label className="label" htmlFor="reviewer-comments">
              Reviewer comments
            </label>
            <textarea
              id="reviewer-comments"
              rows={4}
              className="input"
              placeholder={reviewable ? 'Required when requesting changes. Optional for approval.' : 'Nothing to review right now.'}
              value={comment}
              disabled={!reviewable}
              onChange={(e) => setComment(e.target.value)}
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button className="btn btn-danger-outline" disabled={!reviewable || needsComment} onClick={() => decide('REQUEST_CHANGES')}>
                Request Changes
              </button>
              <button className="btn btn-secondary" disabled={!reviewable} onClick={() => decide('APPROVE')}>
                Approve Asset
              </button>
            </div>
            <p className="mt-3 text-xs text-marine/70">
              {reviewable
                ? 'Only these two buttons can change status. AI is used for drafting briefs only and never approves or signs off.'
                : c.status === STATUS.APPROVED
                ? 'Approved. This campaign is closed.'
                : c.status === STATUS.CHANGES
                ? 'Waiting for the Designer to submit a new version.'
                : 'Waiting for the Designer to submit an asset.'}
            </p>
          </Card>
        </div>
      </div>

      <Card title="Revision History">
        {c.versions.length === 0 ? (
          <p className="text-sm text-marine/70">No versions yet.</p>
        ) : (
          <ul className="divide-y divide-marine/10">
            {[...c.versions].reverse().map((v) => (
              <li key={v.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <div className="text-sm font-bold">
                    {v.label} <span className="font-normal text-marine/70">· {v.title}</span>
                  </div>
                  <div className="text-xs text-marine/60">Submitted {fmt(v.submittedAt)}</div>
                  {v.comment && <p className="mt-1 whitespace-pre-line rounded border-l-4 border-marine/30 bg-cream/50 px-2 py-1 text-sm">{v.comment}</p>}
                </div>
                {v.decision ? <StatusBadge status={v.decision} /> : <StatusBadge status={STATUS.REVIEW} />}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
