import { CalendarDays, ChevronLeft, ChevronRight, List, Plus, Search } from 'lucide-react';
import { useEffect, useRef, type Dispatch, type KeyboardEvent, type SetStateAction } from 'react';
import { daysAgo, displayDate, latestLog, localDate, type Exercise, type Log, type Split, type CustomSplit } from '../domain';
import { SPLITS } from '../catalog';
import { splitOptions } from '../customSplits';
import { historyDefaultSplit, historyExercises, logsOnDate, shiftDate, weekDates } from '../history';
import { ExerciseImage } from './ExerciseImage';
import { EntryMoreButton, useEntryPress } from './EntryActions';

export interface HistoryViewState { split: Split | null; mode: 'exercises' | 'calendar'; date: string | null; query: string }
export const initialHistoryView: HistoryViewState = { split: null, mode: 'exercises', date: null, query: '' };

export function HistoryBrowser({ exercises, logs, user, images, state, setState, onAddDate, onEntryActions, customSplits = [] }: {
  exercises: Exercise[]; logs: Log[]; user: string; images: Record<string, string>;
  state: HistoryViewState; setState: Dispatch<SetStateAction<HistoryViewState>>;
  onAddDate: (date: string) => void; onEntryActions: (exercise: Exercise, log: Log) => void;
  customSplits?: CustomSplit[];
}) {
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const dayStrip = useRef<HTMLDivElement>(null);
  const currentLogs = logs.filter(log => log.user_id === user);
  const choices = splitOptions(SPLITS, customSplits);
  const split = state.split && choices.some(item => item.key === state.split) ? state.split : historyDefaultSplit(exercises, logs, user);
  const latest = latestLog(currentLogs);
  const date = state.date ?? latest?.date ?? localDate();
  const today = localDate();
  const week = weekDates(date);
  const daysWithLogs = new Set(currentLogs.map(log => log.date));
  const splitName = choices.find(item => item.key === split)?.name ?? split;
  const items = historyExercises(exercises, logs, user, split, customSplits).filter(ex => ex.name.toLowerCase().includes(state.query.trim().toLowerCase()));
  const dayEntries = logsOnDate(logs, user, date).flatMap(log => {
    const exercise = exercises.find(ex => ex.id === log.exercise_id);
    return exercise ? [{ exercise, log }] : [];
  });
  useEffect(() => {
    const strip = dayStrip.current;
    const selected = strip?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (strip && selected) strip.scrollTo({ left: selected.offsetLeft - strip.offsetLeft - (strip.clientWidth - selected.clientWidth) / 2, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, [date, state.mode]);
  function selectSplit(value: Split) { setState(previous => ({ ...previous, split: value })); }
  function tabKeys(event: KeyboardEvent, index: number) {
    let next: number;
    if (event.key === 'ArrowRight') next = (index + 1) % choices.length;
    else if (event.key === 'ArrowLeft') next = (index + choices.length - 1) % choices.length;
    else if (event.key === 'ArrowDown') next = (index + 3) % choices.length;
    else if (event.key === 'ArrowUp') next = (index + choices.length - 3) % choices.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = choices.length - 1;
    else return;
    event.preventDefault(); selectSplit(choices[next].key); tabs.current[next]?.focus();
  }
  function selectDate(value: string) {
    if (value && value <= today) setState(previous => ({ ...previous, date: value }));
  }
  return <div className="history-browser">
    {state.mode === 'exercises' && <div className="history-split-tabs" role="tablist" aria-label="History splits">{choices.map((item, index) => <button key={item.key} ref={element => { tabs.current[index] = element; }} role="tab" type="button" id={`history-tab-${item.key}`} aria-selected={split === item.key} tabIndex={split === item.key ? 0 : -1} onKeyDown={event => tabKeys(event, index)} onClick={() => selectSplit(item.key)}>{item.name}</button>)}</div>}
    <div className="history-view-tools">
      {state.mode === 'exercises' ? <div className="history-search-field"><Search size={16} aria-hidden="true" /><label htmlFor="history-search" className="sr-only">Find an exercise</label><input id="history-search" className="search-input" type="search" value={state.query} onChange={event => setState(previous => ({ ...previous, query: event.target.value }))} placeholder="Find an exercise…" /></div> : <h2 className="calendar-month">{new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2>}
      <button className={`icon-button history-mode-button ${state.mode === 'calendar' ? 'selected' : ''}`} aria-label={state.mode === 'calendar' ? 'Show exercise list' : 'Show calendar'} onClick={() => setState(previous => ({ ...previous, mode: previous.mode === 'calendar' ? 'exercises' : 'calendar' }))}>{state.mode === 'calendar' ? <List size={21} /> : <CalendarDays size={21} />}</button>
    </div>
    {state.mode === 'exercises' ? <section role="tabpanel" id="split-history-panel" aria-labelledby={`history-tab-${split}`} tabIndex={items.length ? undefined : 0}>
      <div className="section-heading"><h2>{splitName}</h2><span className="muted small">{items.length} {items.length === 1 ? 'exercise' : 'exercises'}</span></div>
      {items.length ? <div className="history-picker glass">{items.map(exercise => {
        const last = latestLog(currentLogs.filter(log => log.exercise_id === exercise.id));
        return <a href={`#/history/${exercise.id}`} className="history-picker-row" key={exercise.id}><ExerciseImage exercise={exercise} images={images} /><span><strong>{exercise.name}</strong><small>{last ? `${last.max_kg} kg × ${last.reps} · ${daysAgo(last.date)}` : 'No entries yet'}</small></span><ChevronRight size={17} /></a>;
      })}</div> : <p className="empty-copy muted">{state.query ? `No exercises match “${state.query}” in ${splitName}.` : `No exercises in ${splitName} yet.`}</p>}
    </section> : <section aria-label="Calendar history">
      <div className="week-navigation"><button className="icon-button" aria-label="Previous week" onClick={() => selectDate(shiftDate(date, -7))}><ChevronLeft size={20} /></button><span>{displayDate(week[0])} – {displayDate(week[6])}</span><button className="icon-button" aria-label="Next week" disabled={week[6] >= today} onClick={() => selectDate(shiftDate(date, 7) > today ? today : shiftDate(date, 7))}><ChevronRight size={20} /></button></div>
      <div ref={dayStrip} className="calendar-days" role="group" aria-label="Days of the week">{week.map(day => <button type="button" key={day} aria-label={`${displayDate(day, true)}${daysWithLogs.has(day) ? ', exercises logged' : ''}`} aria-pressed={day === date} aria-current={day === today ? 'date' : undefined} disabled={day > today} className={`calendar-day ${day === date ? 'selected' : ''}`} onClick={() => selectDate(day)}><span>{new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short' })}</span><strong>{Number(day.slice(-2))}</strong><span className={`day-activity ${daysWithLogs.has(day) ? 'has-logs' : ''}`} aria-hidden="true" /></button>)}</div>
      <div className="calendar-date-tools"><label htmlFor="history-jump-date" className="sr-only">Go to date</label><input id="history-jump-date" type="date" value={date} max={today} onChange={event => selectDate(event.target.value)} /><button className="text-button" onClick={() => selectDate(today)}>Today</button></div>
      <div className="section-heading calendar-day-heading"><div><h2>{date === today ? 'Today' : displayDate(date, true)}</h2><span className="muted small">{dayEntries.length} {dayEntries.length === 1 ? 'exercise' : 'exercises'}</span></div><button type="button" className="icon-button calendar-add-entry" aria-label={`Add entries for ${displayDate(date, true)}`} onClick={() => onAddDate(date)}><Plus size={22} /></button></div>
      {dayEntries.length ? <div className="history-picker glass">{dayEntries.map(({ exercise, log }) => <CalendarEntry key={log.id} exercise={exercise} log={log} images={images} onOpen={() => onEntryActions(exercise, log)} />)}</div> : <div className="empty-state calendar-empty"><CalendarDays size={30} strokeWidth={1.3} /><h2>A quiet day.</h2><p>No exercises logged for this date.</p></div>}
    </section>}
  </div>;
}
function CalendarEntry({ exercise, log, images, onOpen }: { exercise: Exercise; log: Log; images: Record<string, string>; onOpen: () => void }) {
  const press = useEntryPress(onOpen);
  return <div className="calendar-entry" {...press}><a href={`#/history/${exercise.id}`} className="history-picker-row"><ExerciseImage exercise={exercise} images={images} /><span><strong>{exercise.name}</strong><small>{exercise.split} · {log.max_kg} kg × {log.reps}</small></span></a><EntryMoreButton label={`${exercise.name}, ${displayDate(log.date, true)}`} onOpen={onOpen} /></div>;
}
