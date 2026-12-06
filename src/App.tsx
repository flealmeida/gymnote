import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Dumbbell, History as HistoryIcon, Plus, SlidersHorizontal, Star } from 'lucide-react';
import { CATALOG, SPLITS } from './catalog';
import { daysAgo, latestLog, localDate, upsertLog, workoutExercises, type Exercise, type Log, type Profile, type Snapshot, type Split } from './domain';
import { createRepository } from './storage';
import type { CloudRepository } from './cloudRepository';
import { ExerciseImage } from './components/ExerciseImage';
import { History } from './components/History';
import { LogDialog } from './components/LogDialog';
import { ManageDialog } from './components/ManageDialog';
import { ProfileDialog } from './components/ProfileDialog';
import { HistoryBrowser, initialHistoryView, type HistoryViewState } from './components/HistoryBrowser';
import { DayLogDialog } from './components/DayLogDialog';
import { EntryActions } from './components/EntryActions';
import type { AccountOption } from './components/AccountSwitcher';
import { ImportHistoryDialog } from './components/ImportHistoryDialog';

export function App({ cloudRepository: repository, onSignOut, accounts, activeSlot, onSwitchAccount, onAddAccount, onChangePassword }: {
  cloudRepository: CloudRepository; onSignOut: () => Promise<void>;
  accounts: AccountOption[]; activeSlot: string; onSwitchAccount: (slot: string) => void; onAddAccount: () => void;
  onChangePassword: (currentPassword: string, password: string) => Promise<void>;
}) {
  const [data, setData] = useState<Snapshot | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [hash, setHash] = useState(window.location.hash || '#/');
  const [logging, setLogging] = useState<{ exercise: Exercise; allowDate?: boolean; initialDate?: string; dateReadOnly?: boolean } | null>(null);
  const [dayPicker, setDayPicker] = useState<{ date: string; split: Split | null } | null>(null);
  const [entryMenu, setEntryMenu] = useState<{ exercise: Exercise; log: Log } | null>(null);
  const [managing, setManaging] = useState<Split | null>(null);
  const [account, setAccount] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [today, setToday] = useState(localDate());
  const [message, setMessage] = useState('');
  const [historyView, setHistoryView] = useState<HistoryViewState>(initialHistoryView);
  const [favoriting, setFavoriting] = useState<string | null>(null);
  const [deviceData, setDeviceData] = useState<Snapshot | null>(null);
  const revision = useRef(0);
  useEffect(() => {
    let active = true; let refreshing = false;
    const refresh = async () => {
      if (document.hidden || refreshing || logging || managing || dayPicker || entryMenu || account || importOpen || favoriting) return;
      const version = revision.current; refreshing = true;
      try {
        const snapshot = await repository.load(CATALOG);
        if (active && revision.current === version) setData(snapshot);
      } catch { if (active) setMessage('Could not refresh. Your saved history is safe.'); }
      finally { refreshing = false; }
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { active = false; window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, [repository, logging, managing, dayPicker, entryMenu, account, importOpen, favoriting]);
  useEffect(() => {
    let active = true;
    const local = createRepository();
    local.hasImportedHistory().then(imported => imported ? null : local.load(CATALOG)).then(snapshot => {
      if (active && snapshot && (snapshot.logs.length || snapshot.exercises.some(ex => {
        const seed = CATALOG.find(item => item.source_id === ex.source_id || item.id === ex.id);
        return ex.favorite || ex.image_url.startsWith('upload:') || (seed && (ex.name !== seed.name || ex.split !== seed.split || ex.order !== seed.order));
      }))) setDeviceData(snapshot);
    }).catch(() => { /* An unavailable old browser database must not block cloud access. */ });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    repository.load(CATALOG).then(snapshot => { if (active) setData(snapshot); }).catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [repository]);
  useEffect(() => {
    const updateRoute = () => { setHash(window.location.hash || '#/'); setLogging(null); setManaging(null); setDayPicker(null); setEntryMenu(null); setAccount(false); setImportOpen(false); window.scrollTo(0, 0); };
    const updateDay = () => setToday(localDate());
    window.addEventListener('hashchange', updateRoute);
    document.addEventListener('visibilitychange', updateDay);
    const interval = window.setInterval(updateDay, 30000);
    return () => { window.removeEventListener('hashchange', updateRoute); document.removeEventListener('visibilitychange', updateDay); clearInterval(interval); };
  }, []);
  useEffect(() => {
    if (!data) return;
    const urls = Object.fromEntries(Object.entries(data.images).map(([id, blob]) => [id, URL.createObjectURL(blob)]));
    setImageUrls(urls);
    return () => { Object.values(urls).forEach(URL.revokeObjectURL); };
  }, [data?.images]);
  useEffect(() => { if (!message) return; const timeout = setTimeout(() => setMessage(''), 2800); return () => clearTimeout(timeout); }, [message]);

  const [section, routeId] = hash.replace(/^#\/?/, '').split('/');
  const split = section === 'split' && SPLITS.includes(routeId as Split) ? routeId as Split : null;
  const historyExercise = section === 'history' && routeId ? data?.exercises.find(ex => ex.id === routeId) : undefined;
  const historyTab = section === 'history';
  const historyIndex = historyTab && !historyExercise;
  const profile = data?.profile;
  useEffect(() => { document.title = `${historyExercise?.name ?? split ?? (historyTab ? 'History' : 'Train')} · Gym Note`; }, [historyExercise?.name, split, historyTab]);

  if (!data || !profile) return <main className="app-shell loading-screen"><div className="brand"><Dumbbell size={23} /> Gym Note</div><h1>{loadError ? 'Could not open your history.' : 'A little space for your progress.'}</h1><p className="muted">{loadError ? 'Check your connection and try again. Your saved entries are safe.' : 'Opening your gym note…'}</p>{loadError && <><button className="primary" onClick={() => location.reload()}>Try again</button><button className="text-button" onClick={() => { void onSignOut().catch(() => setMessage('Could not sign out. Please try again.')); }}>Sign out</button></>}</main>;

  const logs = data.logs.filter(log => log.user_id === profile.id);
  const activeExercises = data.exercises.filter(ex => !ex.archived && SPLITS.includes(ex.split));
  const initials = profile.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const latest = (exerciseId: string) => latestLog(logs.filter(log => log.exercise_id === exerciseId));
  const lastForSplit = (name: Split) => {
    const ids = new Set(activeExercises.filter(ex => ex.split === name).map(ex => ex.id));
    return latestLog(logs.filter(log => ids.has(log.exercise_id)));
  };
  const recent = latestLog(logs.filter(log => activeExercises.some(ex => ex.id === log.exercise_id)));
  const recentSplit = recent ? activeExercises.find(ex => ex.id === recent.exercise_id)?.split : undefined;

  async function saveLog(log: Log) {
    const saved = { ...log, updated_at: new Date().toISOString() };
    try { await repository.saveLog(saved); }
    catch { throw new Error('Could not save. Check your connection and try again. Your values are still here.'); }
    revision.current++;
    setData(previous => previous ? { ...previous, logs: upsertLog(previous.logs, saved) } : previous);
    setLogging(null); setToday(localDate()); setMessage('Saved. You’re good to go.');
  }
  async function saveExercise(exercise: Exercise, image?: Blob) {
    const saved = await repository.saveExercise(exercise, image);
    revision.current++;
    setData(previous => previous ? { ...previous, exercises: [...previous.exercises.filter(ex => ex.id !== exercise.id), saved], images: image ? { ...previous.images, [exercise.id]: image } : previous.images } : previous);
  }
  async function deleteEntry(log: Log) {
    await repository.deleteLog(log);
    revision.current++;
    setData(previous => previous ? { ...previous, logs: previous.logs.filter(entry => !(entry.user_id === log.user_id && entry.exercise_id === log.exercise_id && entry.date === log.date)) } : previous);
    setEntryMenu(null); setMessage('Entry deleted.');
  }
  async function saveOrder(exercises: Exercise[]) {
    await repository.saveOrder(exercises);
    revision.current++;
    const changed = new Map(exercises.map(ex => [ex.id, ex]));
    setData(previous => previous ? { ...previous, exercises: previous.exercises.map(ex => changed.get(ex.id) ?? ex) } : previous);
  }
  async function saveProfile(next: Profile) { await repository.saveProfile(next); revision.current++; setData(previous => previous ? { ...previous, profile: next } : previous); setAccount(false); setMessage('Name updated.'); }
  async function importDeviceData() {
    if (!deviceData) return;
    const snapshot = await repository.importLocal(deviceData, CATALOG);
    revision.current++;
    setData(snapshot); setDeviceData(null); setMessage('Device history imported.');
    await createRepository().markHistoryImported();
  }
  async function toggleFavorite(exercise: Exercise) {
    if (favoriting) return;
    setFavoriting(exercise.id);
    try {
      const updated = await repository.setFavorite(exercise.id, !exercise.favorite);
      revision.current++;
      setData(previous => previous ? { ...previous, exercises: previous.exercises.map(ex => ex.id === updated.id ? updated : ex) } : previous);
      setMessage(updated.favorite ? 'Favorite saved.' : 'Removed from favorites.');
    } catch { setMessage('Could not save your favorite. Please try again.'); }
    finally { setFavoriting(null); }
  }
  const openHistory = (exercise: Exercise) => { setLogging(null); window.location.hash = `/history/${exercise.id}`; };

  return <>
    <a className="skip-link" href="#main" onClick={event => { event.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
    <main id="main" tabIndex={-1} className={`app-shell ${split ? 'split-screen' : ''}`}>
      <div className="brand-row"><a className="brand" href="#/" aria-label="Gym Note home"><span className="brand-mark"><Dumbbell size={17} strokeWidth={1.8} /></span>gym note<span className="brand-dot">.</span></a><button className="avatar" onClick={() => setAccount(true)} aria-label="Open your account">{initials}</button></div>
      {!historyIndex && <header className="page-header"><div className="heading-text">
        {split ? <><a className="back-link" href="#/"><ChevronLeft size={17} /> Splits</a><h1>{split}</h1></> : historyExercise ? <><a className="back-link" href="#/history"><ChevronLeft size={17} /> History</a><h1 className="exercise-title">{historyExercise.name}</h1></> : <h1 className="home-greeting">Hi, {profile.name.trim().split(/\s+/)[0]}</h1>}
      </div></header>}
      {historyIndex && <h1 className="sr-only">History</h1>}

      {!split && !historyTab && <>
        {deviceData && <button className="device-import-notice glass" onClick={() => setImportOpen(true)}>Your device history is ready to import <ChevronRight size={17} /></button>}
        <a className="session-hero" href={`#/split/${recentSplit ?? SPLITS[0]}`}><div><span className="hero-caption">{recentSplit ? 'Last session' : 'Your next session'}</span><h2>{recentSplit ?? 'Keep it simple.'}</h2><p>{recent ? daysAgo(recent.date) : 'Two numbers. Then get on with your day.'}</p></div><span className="hero-action" aria-hidden="true"><ArrowUpRight size={25} /></span></a>
        <div className="section-heading home-section-heading"><h2>Your splits</h2><span className="muted small">Go at your own pace.</span></div>
        <div className="split-list">{SPLITS.map(name => { const last = lastForSplit(name); const count = activeExercises.filter(ex => ex.split === name).length; return <a className="split-pill glass" href={`#/split/${name}`} key={name}><span className="split-pill-main"><strong>{name}</strong><span>{count} {count === 1 ? 'exercise' : 'exercises'}</span></span><span className="split-recency">{last ? daysAgo(last.date) : 'Not logged yet'}<ChevronRight size={17} /></span></a>; })}</div>
        <p className="quiet-footer">A gym log. Nothing more to keep up with.</p>
      </>}

      {split && <>
        <div className="split-subheader"><p className="muted">Tap what you did today.</p><button className="text-button manage-trigger" onClick={() => setManaging(split)}><SlidersHorizontal size={15} /> Manage</button></div>
        {workoutExercises(data.exercises, split, logs, profile.id).length ? <div className="exercise-grid">{workoutExercises(data.exercises, split, logs, profile.id).map((exercise, index) => {
          const last = latest(exercise.id); const loggedToday = last?.date === today;
          return <article className={`exercise-card glass ${loggedToday ? 'logged-today' : ''}`} key={exercise.id}>
            <button type="button" className="exercise-log" onClick={() => setLogging({ exercise })} aria-label={`${exercise.name}. ${loggedToday ? 'Today' : last ? 'Last' : 'No entries yet'}${last ? `: ${last.max_kg} kilograms, ${last.reps} reps` : ''}. ${loggedToday ? 'Edit entry' : 'Log exercise'}.`}><ExerciseImage exercise={exercise} images={imageUrls} eager={index < 4} /><span className="exercise-name">{exercise.name}</span><span className={`exercise-last ${loggedToday ? 'soft' : ''}`}>{loggedToday && <Check size={13} />}{last ? `${loggedToday ? 'Today ·' : 'Last:'} ${last.max_kg} kg × ${last.reps}` : 'Tap to log'}</span></button>
            <button type="button" className={`favorite-button ${exercise.favorite ? 'is-favorite' : ''}`} aria-label={`Favorite ${exercise.name}`} aria-pressed={Boolean(exercise.favorite)} disabled={favoriting !== null} onClick={() => toggleFavorite(exercise)}><Star size={19} strokeWidth={1.8} fill={exercise.favorite ? 'currentColor' : 'none'} aria-hidden="true" /></button>
          </article>;
        })}</div> : <div className="empty-state"><Dumbbell size={36} strokeWidth={1.2} /><h2>Your {split.toLowerCase()} space.</h2><p>Add the exercises you like to do.</p><button className="primary" onClick={() => setManaging(split)}><Plus size={18} /> Add an exercise</button></div>}
      </>}

      {historyTab && !historyExercise && <>
        {routeId && <p className="form-error">This exercise could not be found. Choose one below.</p>}
        <HistoryBrowser exercises={data.exercises} logs={logs} user={profile.id} images={imageUrls} state={historyView} setState={setHistoryView} onAddDate={date => setDayPicker({ date, split: null })} onEntryActions={(exercise, log) => setEntryMenu({ exercise, log })} />
      </>}
      {historyExercise && <History exercise={historyExercise} logs={logs} user={profile.id} onLog={() => setLogging({ exercise: historyExercise })} onOldLog={() => setLogging({ exercise: historyExercise, allowDate: true })} onEntryActions={log => setEntryMenu({ exercise: historyExercise, log })} />}
    </main>
    <nav className="bottom-nav" aria-label="Primary"><a href="#/" className={!historyTab ? 'active' : ''} aria-current={!historyTab ? 'page' : undefined}><Dumbbell size={19} strokeWidth={1.7} /> Train</a><a href="#/history" onClick={() => { if (!historyTab) setHistoryView(initialHistoryView); }} className={historyTab ? 'active' : ''} aria-current={historyTab ? 'page' : undefined}><HistoryIcon size={19} strokeWidth={1.7} /> History</a></nav>
    <div className={`toast ${message ? 'visible' : ''}`} role="status">{message && <><Check size={16} />{message}</>}</div>
    {logging && <LogDialog key={`${logging.exercise.id}:${logging.initialDate ?? 'new'}`} exercise={logging.exercise} allowDate={logging.allowDate} initialDate={logging.initialDate} dateReadOnly={logging.dateReadOnly} logs={logs} profile={profile} images={imageUrls} onClose={() => setLogging(null)} onSave={saveLog} onHistory={() => openHistory(logging.exercise)} />}
    {dayPicker && !logging && <DayLogDialog date={dayPicker.date} split={dayPicker.split} exercises={data.exercises} logs={logs} user={profile.id} images={imageUrls} onClose={() => setDayPicker(null)} onSplit={split => setDayPicker(previous => previous ? { ...previous, split } : previous)} onExercise={exercise => setLogging({ exercise, allowDate: true, initialDate: dayPicker.date })} />}
    {entryMenu && <EntryActions exercise={entryMenu.exercise} log={entryMenu.log} onClose={() => setEntryMenu(null)} onEdit={() => { setLogging({ exercise: entryMenu.exercise, allowDate: true, initialDate: entryMenu.log.date, dateReadOnly: true }); setEntryMenu(null); }} onDelete={() => deleteEntry(entryMenu.log)} />}
    {managing && <ManageDialog split={managing} exercises={data.exercises} images={imageUrls} onClose={() => setManaging(null)} onSave={saveExercise} onReorder={saveOrder} />}
    {account && <ProfileDialog profile={profile} onClose={() => setAccount(false)} onSave={saveProfile} onSignOut={onSignOut} accounts={accounts} activeSlot={activeSlot} onSwitch={onSwitchAccount} onAddAccount={onAddAccount} onChangePassword={onChangePassword} />}
    {importOpen && <ImportHistoryDialog email={profile.email} onImport={importDeviceData} onClose={() => setImportOpen(false)} />}
  </>;
}
