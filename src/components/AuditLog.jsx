import { Card, fmt } from './Shared.jsx';

const roleStyle = {
  Campaigner: 'bg-marine/10 text-marine',
  Designer: 'bg-marine/10 text-marine',
  Approver: 'bg-marine text-white',
  System: 'bg-cream text-marine/70',
};

export default function AuditLog({ log }) {
  const entries = [...log].reverse();
  return (
    <Card title="Activity & Audit Log" right={<span className="text-xs text-marine/60">{log.length} events</span>}>
      <ol className="max-h-[32rem] space-y-3 overflow-y-auto pr-1" aria-label="Audit log">
        {entries.map((e) => (
          <li key={e.id} className="border-l-2 border-marine/20 pl-3">
            <div className="flex items-center gap-2">
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${roleStyle[e.role] || roleStyle.System}`}>
                {e.role}
              </span>
              <time dateTime={e.at} className="text-[11px] tabular-nums text-marine/60">
                {fmt(e.at)}
              </time>
            </div>
            <p className="mt-0.5 text-sm">{e.action}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}
