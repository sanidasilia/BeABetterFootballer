import { useEffect, useState } from 'react';
import { Flame, Trophy, CheckCircle, CalendarDays, Plus } from 'lucide-react';
import { getAll, save, remove } from '../../db';
import type { Row } from '../../db';
import '../../styles/wellness.css';

type Mode = '30-days' | 'active' | 'library' | 'habits' | 'achievements';
type Template = Row & { name: string; category: string; duration: number; tasks: string[] };
type Challenge = Template & { templateId: string; startDate: string; endDate: string; status: string; progress: number };
type Log = Row & { challengeId: string; date: string; checked: string[] };
type Habit = Row & { name: string; category: string; active: boolean };
type HabitLog = Row & { habitId: string; date: string };
type Achievement = Row & { name: string; description: string; date: string };

const templates: Template[] = [
  { id: 'ch-30', name: '30 Days Better', category: 'Complete Athlete', duration: 30,
    tasks: ['Follow training or rest plan', 'Mobility or scheduled recovery', 'Technical development or scheduled rest',
      'Meet hydration needs', 'Fuel adequately', 'Prioritise sleep', 'Football IQ', 'Daily reflection'] },
  { id: 'ch-speed', name: 'Acceleration Development', category: 'Speed', duration: 28,
    tasks: ['Follow scheduled speed or rest plan', 'Record training feedback'] },
  { id: 'ch-strength', name: 'Stronger Footballer', category: 'Strength', duration: 30,
    tasks: ['Follow strength or rest plan', 'Review training progression', 'Prioritise recovery'] },
  { id: 'ch-foot', name: 'Weak Foot Mastery', category: 'Technical', duration: 21,
    tasks: ['Follow planned weak-foot practice or rest', 'Record technical feedback'] },
  { id: 'ch-mobility', name: 'Better Mobility', category: 'Mobility', duration: 30,
    tasks: ['Follow planned mobility or recovery routine'] },
  { id: 'ch-endurance', name: 'Endurance Development', category: 'Endurance', duration: 28,
    tasks: ['Follow conditioning or rest plan', 'Record fatigue and recovery'] },
  { id: 'ch-iq', name: 'Football Brain', category: 'Football IQ', duration: 14,
    tasks: ['Complete a lesson or tactical review', 'Identify one learning point'] },
  { id: 'ch-recovery', name: 'Recovery First', category: 'Wellness', duration: 14,
    tasks: ['Log sleep', 'Record readiness', 'Follow recovery plan'] }
];

const defaultHabits = ['Log hydration', 'Log nutrition', 'Log sleep', 'Daily readiness', 'Follow training plan', 'Mobility or recovery', 'Football IQ'];
const localDate = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = () => localDate();
const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + n); return localDate(d);
};

async function seed() {
  const [t, h] = await Promise.all([getAll('challengeTemplates'), getAll('habits')]);
  for (const x of templates) if (!t.some(r => r.id === x.id)) await save('challengeTemplates', x);
  for (const [i, name] of defaultHabits.entries())
    if (!h.some(r => r.id === `habit-${i}`))
      await save('habits', { id: `habit-${i}`, name, category: 'Athlete', active: true });
}

const dayCount = (c: Challenge, logs: Log[], date: string) =>
  c.tasks.filter(t => logs.find(l => l.challengeId === c.id && l.date === date)?.checked.includes(t)).length;

const completedDays = (c: Challenge, logs: Log[]) => Array.from({ length: c.duration }, (_, i) =>
  addDays(c.startDate, i)).filter(d => d <= today() && dayCount(c, logs, d) === c.tasks.length);

const progressOf = (c: Challenge, logs: Log[]) => Math.round(
  Array.from({ length: c.duration }, (_, i) => addDays(c.startDate, i))
    .filter(d => d <= today()).reduce((sum, d) => sum + dayCount(c, logs, d), 0)
  / (c.duration * c.tasks.length) * 100
);

function streak(c: Challenge, logs: Log[]) {
  const days = new Set(completedDays(c, logs));
  let d = today() > c.endDate ? c.endDate : today(), count = 0;
  if (d === today() && !days.has(d)) d = addDays(d, -1);
  while (d >= c.startDate && days.has(d)) { count++; d = addDays(d, -1); }
  return count;
}

const titles = { '30-days': '30 Days Better', active: 'Active Challenges', library: 'Challenge Library',
  habits: 'Habit Tracker', achievements: 'Achievements' };

export default function ChallengeCenter({ mode }: { mode: Mode }) {
  return <Center key={mode} mode={mode} />;
}

function Center({ mode }: { mode: Mode }) {
  const [catalog, setCatalog] = useState<Template[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [awards, setAwards] = useState<Achievement[]>([]);
  const [date, setDate] = useState(today);
  const [startDate, setStartDate] = useState('2027-01-01');
  const [habitName, setHabitName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    const [t, c, l, h, hl, a] = await Promise.all([
      getAll<Template>('challengeTemplates'), getAll<Challenge>('challenges'),
      getAll<Log>('challengeLogs'), getAll<Habit>('habits'),
      getAll<HabitLog>('habitLogs'), getAll<Achievement>('achievements')
    ]);

    const updated = c.map(x => {
      const progress = progressOf(x, l);
      const status = x.status === 'cancelled' ? 'cancelled' : progress === 100 ? 'completed'
        : today() < x.startDate ? 'planned' : today() > x.endDate ? 'ended' : 'active';
      return { ...x, progress, status };
    });

    for (const x of updated) {
      const old = c.find(r => r.id === x.id);
      if (old?.progress !== x.progress || old.status !== x.status) await save('challenges', x);
    }

    const bestStreak = Math.max(0, ...updated.map(x => streak(x, l)));
    const fullDays = new Set(updated.flatMap(x => completedDays(x, l)));
    const milestones: [string, string, string, boolean][] = [
      ['first-day', 'First Step', 'Complete your first challenge day', fullDays.size >= 1],
      ['7-days', 'Consistency Builder', 'Complete 7 challenge days', fullDays.size >= 7],
      ['7-streak', 'One Week Strong', 'Complete 7 consecutive challenge days', bestStreak >= 7],
      ['14-days', 'Keep Growing', 'Complete 14 challenge days', fullDays.size >= 14],
      ['first-challenge', 'Challenge Finisher', 'Complete a full challenge', updated.some(x => x.progress === 100)],
      ['30-better', '30 Days Better', 'Complete the 30 Days Better challenge', updated.some(x => x.templateId === 'ch-30' && x.progress === 100)]
    ];

    for (const [id, name, description, earned] of milestones)
      if (earned && !a.some(x => x.id === id)) a.push(await save('achievements', { id, name, description, date: today() }));

    setCatalog(t); setChallenges(updated); setLogs(l); setHabits(h); setHabitLogs(hl); setAwards(a);
  };

  useEffect(() => { seed().then(load).catch(e => setError(String(e))); }, []);

  const run = async (action: () => Promise<unknown>) => {
    if (busy) return;
    try { setBusy(true); setError(''); await action(); await load(); }
    catch (e) { setError(String(e)); }
    finally { setBusy(false); }
  };

  const start = (t: Template) => run(async () => {
    if (!startDate) throw new Error('Choose a start date.');
    if (challenges.some(c => c.templateId === t.id && ['active', 'planned'].includes(c.status)))
      throw new Error('This challenge is already scheduled or active.');

    await save('challenges', { ...t, id: crypto.randomUUID(), templateId: t.id,
      startDate, endDate: addDays(startDate, t.duration - 1), progress: 0,
      status: startDate > today() ? 'planned' : 'active' });
  });

  const toggleTask = (c: Challenge, task: string) => run(async () => {
    if (date > today() || date < c.startDate || date > c.endDate || c.status === 'cancelled') return;
    const id = `${c.id}-${date}`, checked = logs.find(l => l.id === id)?.checked ?? [];
    const next = checked.includes(task) ? checked.filter(x => x !== task) : [...checked, task];
    await save('challengeLogs', { id, challengeId: c.id, date, checked: next });
  });

  const toggleHabit = (h: Habit) => run(async () => {
    if (date > today()) return;
    const id = `${h.id}-${date}`;
    if (habitLogs.some(l => l.id === id)) await remove('habitLogs', id);
    else await save('habitLogs', { id, habitId: h.id, date });
  });

  const addHabit = () => run(async () => {
    if (!habitName.trim()) return;
    await save('habits', { id: crypto.randomUUID(), name: habitName.trim(), category: 'Personal', active: true });
    setHabitName('');
  });

  const visible = mode === '30-days' ? challenges.filter(c => c.templateId === 'ch-30') : challenges;
  const activeHabits = habits.filter(h => h.active);
  const doneHabits = activeHabits.filter(h => habitLogs.some(l => l.habitId === h.id && l.date === date)).length;

  return (
    <div className="wellness-page">
      <h1 className="page-title"><Flame size={24} /> {titles[mode]}</h1>
      {error && <p role="alert">{error}</p>}

      <div className="metric-grid">
        <div className="metric-card"><span className="muted">Active</span><strong>{challenges.filter(c => c.status === 'active').length}</strong></div>
        <div className="metric-card"><span className="muted">Completed</span><strong>{challenges.filter(c => c.status === 'completed').length}</strong></div>
        <div className="metric-card"><span className="muted">Achievements</span><strong>{awards.length}</strong></div>
      </div>

      {(mode === 'library' || mode === '30-days') && <>
        <section className="panel"><label><CalendarDays size={16} /> Start Date
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
        </label></section>
        {catalog.filter(t => mode === 'library' || t.id === 'ch-30').map(t =>
          <section className="panel" key={t.id}>
            <h3><Flame size={18} /> {t.name}</h3>
            <div className="tags"><span className="tag">{t.category}</span><span className="tag">{t.duration} days</span></div>
            <ul>{t.tasks.map(task => <li key={task}>{task}</li>)}</ul>
            <button className="btn btn-primary" disabled={busy || challenges.some(c => c.templateId === t.id &&
              ['active', 'planned'].includes(c.status))} onClick={() => start(t)}>Start Challenge</button>
          </section>)}
      </>}

      {['active', '30-days', 'habits'].includes(mode) && <section className="panel">
        <label>Tracking Date<input type="date" max={today()} value={date} onChange={e => setDate(e.target.value)} /></label>
      </section>}

      {(mode === 'active' || mode === '30-days') && visible.map(c => {
        const log = logs.find(l => l.challengeId === c.id && l.date === date);
        const available = date >= c.startDate && date <= c.endDate && date <= today() && c.status !== 'cancelled';

        return <section className="panel" key={c.id}>
          <div className="section-header"><h3><Flame size={18} /> {c.name}</h3><span className="tag">{c.status}</span></div>
          <p className="muted">{c.startDate} — {c.endDate}</p>
          <div className="metric-grid">
            <div className="metric-card"><span className="muted">Progress</span><strong>{c.progress}%</strong></div>
            <div className="metric-card"><span className="muted">Complete Days</span><strong>{completedDays(c, logs).length}/{c.duration}</strong></div>
            <div className="metric-card"><span className="muted">Streak</span><strong>{streak(c, logs)}</strong></div>
          </div>
          <progress value={c.progress} max={100} style={{ width: '100%', accentColor: 'var(--primary)', margin: '12px 0' }} />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(32px,1fr))', gap: 5 }}>
            {Array.from({ length: c.duration }, (_, i) => {
              const d = addDays(c.startDate, i), n = dayCount(c, logs, d);
              return <button key={d} title={d} disabled={d > today()} onClick={() => setDate(d)}
                className={`btn ${n === c.tasks.length ? 'btn-primary' : ''}`}
                style={{ padding: 6, outline: date === d ? '1px solid var(--primary)' : undefined }}>{i + 1}</button>;
            })}
          </div>

          <h3 style={{ marginTop: 16 }}>Daily Checklist · {date}</h3>
          {available ? c.tasks.map(task => <button key={task} disabled={busy}
            className={`btn ${log?.checked.includes(task) ? 'btn-primary' : ''}`}
            style={{ display: 'flex', justifyContent: 'flex-start', width: '100%', marginBottom: 6 }}
            onClick={() => toggleTask(c, task)}>
            <CheckCircle size={16} /> {task}
          </button>) : <p className="muted">Select an available challenge day.</p>}

          {['active', 'planned'].includes(c.status) && <button className="btn" disabled={busy} onClick={() => {
            if (confirm('Cancel this challenge? Your history will be kept.'))
              void run(() => save('challenges', { ...c, status: 'cancelled' }));
          }}>Cancel Challenge</button>}
        </section>;
      })}

      {mode === 'habits' && <>
        <section className="panel">
          <h3>Daily Habits · {doneHabits}/{activeHabits.length}</h3>
          <progress value={doneHabits} max={Math.max(1, activeHabits.length)} style={{ width: '100%', accentColor: 'var(--primary)' }} />
          {activeHabits.map(h => <div className="wellness-entry" key={h.id}>
            <button className={`btn ${habitLogs.some(l => l.habitId === h.id && l.date === date) ? 'btn-primary' : ''}`}
              disabled={busy} onClick={() => toggleHabit(h)}><CheckCircle size={16} /> {h.name}</button>
            <button className="btn" disabled={busy} onClick={() => run(() => save('habits', { ...h, active: false }))}>Archive</button>
          </div>)}
        </section>
        <form className="panel" onSubmit={e => { e.preventDefault(); void addHabit(); }}>
          <h3>Custom Habit</h3>
          <input required placeholder="Habit name" value={habitName} onChange={e => setHabitName(e.target.value)} />
          <button className="btn btn-primary" disabled={busy} style={{ marginTop: 10 }}><Plus size={16} /> Add Habit</button>
        </form>
        {habits.filter(h => !h.active).map(h => <div className="panel section-header" key={h.id}>
          <span>{h.name}</span><button className="btn" disabled={busy} onClick={() => run(() => save('habits', { ...h, active: true }))}>Restore</button>
        </div>)}
      </>}

      {mode === 'achievements' && <>
        {!awards.length && <section className="panel"><p className="muted">Complete your first challenge day to unlock an achievement.</p></section>}
        {awards.map(a => <section className="panel player-hero" key={a.id}>
          <div className="player-avatar"><Trophy size={30} /></div>
          <div><h3>{a.name}</h3><p>{a.description}</p><small className="muted">Unlocked · {a.date}</small></div>
        </section>)}
      </>}
    </div>
  );
}