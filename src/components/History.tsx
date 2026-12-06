import { Dumbbell, Plus, TrendingUp } from 'lucide-react';
import { displayDate, exerciseHistory, type Exercise, type Log } from '../domain';
import { EntryMoreButton, useEntryPress } from './EntryActions';

export function History({ exercise, logs, user, onLog, onOldLog, onEntryActions }: { exercise: Exercise; logs: Log[]; user: string; onLog: () => void; onOldLog: () => void; onEntryActions: (log: Log) => void }) {
  const { best, entries } = exerciseHistory(logs, exercise.id, user);
  const chronological = [...entries].reverse();
  const weights = chronological.map(log => log.max_kg);
  const min = Math.max(0, Math.min(...weights) - 5);
  const max = Math.max(...weights) + 5;
  const points = chronological.map((log, i) => ({ x: chronological.length === 1 ? 170 : 22 + i * 296 / (chronological.length - 1), y: 145 - (log.max_kg - min) / (max - min) * 112 }));
  const path = points.map(point => `${point.x},${point.y}`).join(' ');
  const latest = points.at(-1);
  return <>
    <div className="stats-grid"><div className="stat-card glass"><TrendingUp size={18} /><span>Personal best</span><strong className="soft">{best === null ? '—' : best}<small>{best === null ? '' : ' kg'}</small></strong></div><div className="stat-card glass"><Dumbbell size={18} /><span>Total sessions</span><strong>{entries.length}</strong></div></div>
    <div className="history-log-actions"><button type="button" className="secondary" onClick={onLog}><Plus size={18} /> Log Today</button><button type="button" className="secondary" onClick={onOldLog}><Plus size={18} /> Log Old</button></div>
    {entries.length ? <>
      <figure className="chart"><figcaption><span>Max weight</span><span className="muted small">kg</span></figcaption><svg viewBox="0 0 340 190" role="img" aria-label={`Max weight over ${entries.length} sessions. Latest: ${entries[0].max_kg} kilograms. Session details in the table below.`}>
        <defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#F15A3A" stopOpacity="0.22" /><stop offset="100%" stopColor="#F15A3A" stopOpacity="0" /></linearGradient></defs>
        {[35, 90, 145].map(y => <line key={y} x1="22" y1={y} x2="318" y2={y} className="chart-rule" />)}
        {points.length > 1 && <polygon points={`22,160 ${path} 318,160`} fill="url(#chart-fill)" />}
        <polyline points={path} fill="none" stroke="#F15A3A" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((point, i) => <circle key={i} cx={point.x} cy={point.y} r="2.5" fill="#F15A3A" />)}
        {latest && <><circle cx={latest.x} cy={latest.y} r="10" fill="#FF9B77" fillOpacity="0.15" /><circle cx={latest.x} cy={latest.y} r="5" fill="#FF9B77" /></>}
        <text x="22" y="184">{displayDate(chronological[0].date)}</text><text x="318" y="184" textAnchor="end">{points.length > 1 ? displayDate(entries[0].date) : ''}</text>
      </svg></figure>
      <div className="section-heading"><h2>Your sessions</h2><span className="muted small">kg × reps</span></div>
      <table className="history-table"><caption className="sr-only">Recorded max weight, reps, and weight change from the previous session</caption><thead className="sr-only"><tr><th scope="col">Date</th><th scope="col">Weight and reps</th><th scope="col">Change in kg</th><th scope="col">Entry actions</th></tr></thead><tbody>{entries.map(log => <HistoryEntryRow key={log.id} log={log} exercise={exercise} onOpen={() => onEntryActions(log)} />)}</tbody></table>
    </> : <div className="empty-state"><TrendingUp size={32} strokeWidth={1.3} /><h2>A starting point, then progress.</h2><p>Your weight history will appear here after your first entry.</p></div>}
  </>;
}
function HistoryEntryRow({ log, exercise, onOpen }: { log: Log & { delta: number | null }; exercise: Exercise; onOpen: () => void }) {
  const press = useEntryPress(onOpen);
  return <tr className="session-entry" {...press}><td><time dateTime={log.date}>{displayDate(log.date, true)}</time></td><td>{log.max_kg} kg <span className="muted">×</span> {log.reps}</td><td className={`history-delta ${log.delta !== null && log.delta > 0 ? 'soft' : 'muted'}`}>{log.delta === null ? '—' : `${log.delta >= 0 ? '+' : '−'}${Math.abs(log.delta)}`}</td><td className="entry-actions-cell"><EntryMoreButton label={`${exercise.name}, ${displayDate(log.date, true)}`} onOpen={onOpen} /></td></tr>;
}
