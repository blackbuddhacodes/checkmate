import { useEffect, useReducer } from 'react';
import { DEFAULT_PROXY } from './gemini.js';

/**
 * CheckMate state.
 *
 * Status transitions are DETERMINISTIC and live ONLY in this reducer:
 *   Draft -> In Review -> Changes Requested -> In Review -> ... -> Approved
 * They are triggered only by explicit button actions (SUBMIT_ASSET, REQUEST_CHANGES, APPROVE).
 * The Gemini client (lib/gemini.js) can only ever produce brief text; it has no access to dispatch.
 */

export const STATUS = {
  DRAFT: 'Draft',
  REVIEW: 'In Review',
  CHANGES: 'Changes Requested',
  APPROVED: 'Approved',
};
export const STATUS_FLOW = [STATUS.DRAFT, STATUS.REVIEW, STATUS.CHANGES, STATUS.APPROVED];
export const ROLES = ['Campaigner', 'Designer', 'Approver'];

export const PREVIEWS = [
  { key: 'social', label: 'Social post', spec: '1080×1350' },
  { key: 'story', label: 'Story', spec: '1080×1920' },
  { key: 'banner', label: 'Display banner', spec: '300×250' },
];

const STORAGE_KEY = 'checkmate.v1';
const uid = () => Math.random().toString(36).slice(2, 10);
const nowIso = () => new Date().toISOString();

export const SAMPLE_NOTES = `Q1 launch - new Aurora reusable bottle line (350ml + 500ml, 3 colours: Glacier, Moss, Ember). Need social + display stuff asap.
Goal is awareness first, then push to the preorder page - aiming for ~15k preorder page visits by end Feb??
Audience: urban professionals 25-40 + gym / outdoor people. Singapore mainly, bit of Malaysia.
Social: IG feed posts x3 (1080x1350), IG stories x3 (1080x1920). Display banners 300x250, 728x90, 160x600.
Hero line "Carry less waste." Do NOT say "eco-friendly" or "sustainable" unless we have the claim sheet - legal said.
Anything showing the preorder promo (10% off first 500 orders) must have "Terms apply" + T&C link.
Draft round by 13 Jan, final approved assets by 20 Jan, go live 3 Feb.
Use the new logo lockup w/ min clear space. Alt text for all social posts. Don't show bottle with any competitor lids lol.`;

/** Used only by the explicit "offline sample" fallback button (NOT AI output). */
export const SAMPLE_BRIEF = {
  objective:
    'Build awareness of the new Aurora reusable bottle line, then drive traffic to the preorder page (target ~15k preorder page visits by end Feb — confirm with Campaigner).',
  audience: 'Urban professionals aged 25–40 and gym / outdoor enthusiasts. Primary market Singapore; secondary Malaysia.',
  deliverables:
    'Instagram feed posts ×3 (1080×1350)\nInstagram stories ×3 (1080×1920)\nDisplay banners: 300×250, 728×90, 160×600\nHero line: "Carry less waste."\nNew logo lockup with minimum clear space; alt text on all social posts; no competitor lids shown.',
  keyDates: 'Draft round: 13 Jan\nFinal approved assets: 20 Jan\nGo live: 3 Feb',
  disclaimers:
    'Do NOT use "eco-friendly" or "sustainable" without an approved claim sheet.\nAny asset showing the preorder promo (10% off first 500 orders) must include "Terms apply" and the T&C link.',
  checklist: [
    'All requested sizes delivered (3 feed, 3 story, 3 display)',
    'Hero line "Carry less waste." used; no "eco-friendly" / "sustainable" wording',
    'Promo assets include "Terms apply" + T&C link',
    'New logo lockup with correct clear space',
    'Alt text provided for every social post',
  ],
};

const withIds = (checklist) => checklist.map((t) => (typeof t === 'string' ? { id: uid(), text: t, done: false } : t));

export function makeBrief(raw) {
  return {
    objective: raw.objective || '',
    audience: raw.audience || '',
    deliverables: raw.deliverables || '',
    keyDates: raw.keyDates || '',
    disclaimers: raw.disclaimers || '',
    checklist: withIds(raw.checklist || []),
  };
}

export function makeCampaign(name, { sample = false } = {}) {
  const at = nowIso();
  return {
    id: uid(),
    name,
    status: STATUS.DRAFT,
    rawNotes: sample ? SAMPLE_NOTES : '',
    brief: null,
    briefNotes: null, // snapshot of raw notes the brief was generated from
    briefConfirmed: false,
    versions: [],
    log: [{ id: uid(), at, role: 'System', action: sample ? 'Sample campaign created' : 'Campaign created' }],
  };
}

export function seed() {
  const sample = makeCampaign('Q1 Launch Social & Display Campaign', { sample: true });
  return { campaigns: [sample], activeId: sample.id, role: 'Campaigner' };
}

const logEntry = (role, action) => ({ id: uid(), at: nowIso(), role, action });
const patch = (state, id, fn) => ({
  ...state,
  campaigns: state.campaigns.map((c) => (c.id === id ? fn(c) : c)),
});
const addLog = (c, role, action) => ({ ...c, log: [...c.log, logEntry(role, action)] });

export function reducer(state, a) {
  switch (a.type) {
    case 'SET_ROLE':
      return ROLES.includes(a.role) ? { ...state, role: a.role } : state;
    case 'SELECT':
      return state.campaigns.some((c) => c.id === a.id) ? { ...state, activeId: a.id } : state;
    case 'NEW_CAMPAIGN': {
      const name = (a.name || '').trim();
      if (!name) return state;
      const c = makeCampaign(name);
      return { ...state, campaigns: [...state.campaigns, c], activeId: c.id, role: 'Campaigner' };
    }
    case 'RESET':
      return seed();

    case 'SET_NOTES':
      return patch(state, a.id, (c) => (c.briefConfirmed ? c : { ...c, rawNotes: a.notes }));

    // AI output lands here as an editable DRAFT brief. It never touches status.
    case 'SET_BRIEF':
      return patch(state, a.id, (c) => {
        if (c.briefConfirmed) return c;
        const brief = makeBrief(a.brief);
        return addLog(
          { ...c, brief, briefNotes: a.notes },
          'Campaigner',
          a.source === 'offline' ? 'Loaded offline sample brief (not AI)' : 'Generated structured brief with Gemini (draft, unconfirmed)'
        );
      });

    case 'EDIT_BRIEF':
      return patch(state, a.id, (c) => (c.briefConfirmed || !c.brief ? c : { ...c, brief: a.brief }));

    case 'CONFIRM_BRIEF':
      return patch(state, a.id, (c) => {
        if (!c.brief || c.briefConfirmed) return c;
        return addLog({ ...c, briefConfirmed: true }, 'Campaigner', 'Campaigner confirmed structured brief and sent to Designer');
      });

    case 'TOGGLE_CHECK':
      return patch(state, a.id, (c) => {
        if (!c.briefConfirmed || c.status === STATUS.APPROVED) return c;
        return {
          ...c,
          brief: { ...c.brief, checklist: c.brief.checklist.map((i) => (i.id === a.itemId ? { ...i, done: !i.done } : i)) },
        };
      });

    case 'SUBMIT_ASSET':
      return patch(state, a.id, (c) => {
        const allowed = c.briefConfirmed && (c.status === STATUS.DRAFT || c.status === STATUS.CHANGES);
        const title = (a.title || '').trim();
        if (!allowed || !title) return c;
        const label = `v${c.versions.length + 1}`;
        const total = c.brief.checklist.length;
        const done = c.brief.checklist.filter((i) => i.done).length;
        const version = {
          id: uid(),
          label,
          title,
          previewKey: a.previewKey,
          notes: (a.notes || '').trim(),
          submittedAt: nowIso(),
          checklistDone: done,
          checklistTotal: total,
          decision: null,
          comment: '',
          decidedAt: null,
        };
        return addLog(
          { ...c, status: STATUS.REVIEW, versions: [...c.versions, version] },
          'Designer',
          `Designer submitted ${label} for review (checklist ${done}/${total})`
        );
      });

    case 'REQUEST_CHANGES':
      return patch(state, a.id, (c) => {
        const comment = (a.comment || '').trim();
        if (c.status !== STATUS.REVIEW || !comment || !c.versions.length) return c;
        const last = c.versions.length - 1;
        const versions = c.versions.map((v, i) =>
          i === last ? { ...v, decision: STATUS.CHANGES, comment, decidedAt: nowIso() } : v
        );
        return addLog({ ...c, status: STATUS.CHANGES, versions }, 'Approver', `Approver requested changes on ${c.versions[last].label}`);
      });

    case 'APPROVE':
      return patch(state, a.id, (c) => {
        if (c.status !== STATUS.REVIEW || !c.versions.length) return c;
        const last = c.versions.length - 1;
        const versions = c.versions.map((v, i) =>
          i === last ? { ...v, decision: STATUS.APPROVED, comment: (a.comment || '').trim(), decidedAt: nowIso() } : v
        );
        return addLog({ ...c, status: STATUS.APPROVED, versions }, 'Approver', `Approver approved ${c.versions[last].label}`);
      });

    default:
      return state;
  }
}

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (parsed && Array.isArray(parsed.campaigns) && parsed.campaigns.length) return parsed;
  } catch {
    /* fall through to seed */
  }
  return seed();
}

export function useStore() {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: keep running in memory */
    }
  }, [state]);
  return [state, dispatch];
}

const SETTINGS_KEY = 'checkmate.settings';
export function useSettings() {
  // An empty saved proxyUrl must not override the build-time default (it is saved on first visit).
  const read = () => {
    const base = { apiKey: '', proxyUrl: '', model: 'gemini-3.5-flash-lite' };
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
    } catch {
      /* ignore */
    }
    const merged = { ...base, ...saved };
    if (!merged.proxyUrl) merged.proxyUrl = DEFAULT_PROXY;
    // Migrate a saved model that Google has closed to new users.
    if (merged.model === 'gemini-2.5-flash') merged.model = base.model;
    return merged;
  };
  const [settings, set] = useReducer((s, next) => ({ ...s, ...next }), undefined, read);
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* ignore */
    }
  }, [settings]);
  return [settings, set];
}
