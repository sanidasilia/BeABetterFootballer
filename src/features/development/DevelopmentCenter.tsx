import { useEffect, useState } from 'react';
import { Target, TrendingUp, Activity, Trash2 } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { getAll, save, remove } from '../../db';
import type { Row } from '../../db';
import { definitions } from '../performance/PerformanceCenter';
import '../../styles/wellness.css';

type Mode = 'goals' | 'ratings' | 'progress';
type Point = { date: string; value: number };
type Series = { key: string; name: string; unit: string; category: string; points: Point[] };
type Goal = Row & {
  name: string; category: string; dueDate: string; status: string; scope: string;
  baseline: number; target: number; current: number; metricKey: string;
};
type Rating = Row & { date: string; position: string; source: string; ratings: Record<string, number>; notes: string };

const skills: Record<string, string[]> = {
  Physical: ['Speed', 'Acceleration', 'Explosiveness', 'Strength', 'Endurance', 'Mobility'],
  Technical: ['Passing', 'First Touch', 'Shooting', 'Weak Foot', 'Dribbling'],
  Tactical: ['Scanning', 'Positioning', 'Decision Making', 'Off-Ball Movement', 'Defensive Duels'],
  Mental: ['Confidence', 'Focus', 'Composure', 'Communication']
};

const positions = ['CAM', 'CM', 'CDM', 'LW', 'RW'];
const categories = ['Speed', 'Strength', 'Power', 'Endurance', 'Mobility', 'Technical', 'Tactical', 'Mental', 'Career'];
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const fmt = (n: number | undefined) => n === undefined || !Number.isFinite(n) ? '—' : Number(n.toFixed(2)).toString();
const numeric = (v: unknown) => v == null || String(v).trim() === '' ? NaN : Number(String(v).replace(',', '.'));

const emptyGoal = {
  name: '', category: 'Strength', dueDate: '2027-06-30', status: 'active',
  baseline: '0', target: '100', current: '0', metricKey: ''
};

export default function DevelopmentCenter({ mode }: { mode: Mode }) {
  return <Center key={mode} mode={mode} />;
}

function Center({ mode }: { mode: Mode }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [results, setResults] = useState<Row[]>([]);
  const [measurements, setMeasurements] = useState<Row[]>([]);
  const [goal, setGoal] = useState(emptyGoal);
  const [editing, setEditing] = useState('');
  const [date, setDate] = useState(today);
  const [position, setPosition] = useState('CAM');
  const [source, setSource] = useState('Self');
  const [scores, setScores] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [selected, setSelected] = useState('');
  const [filter, setFilter] = useState('All');
  const [error, setError] = useState('');

  const load = async () => {
    const [g, r, t, m] = await Promise.all([
      getAll<Goal>('goals'), getAll<Rating>('skillRatings'), getAll('testResults'), getAll('measurements')
    ]);
    setGoals(g.filter(x => x.scope === 'football'));
    setRatings(r.filter(x => !!x.ratings).sort((a, b) => b.date.localeCompare(a.date)));
    setResults(t); setMeasurements(m);
  };

  useEffect(() => { load().catch(e => setError(String(e))); }, []);
  useEffect(() => {
    const r = ratings.find(x => x.date === date && x.position === position && x.source === source);
    setScores(Object.fromEntries(Object.entries(r?.ratings ?? {}).map(([k, v]) => [k, String(v)])));
    setNotes(r?.notes ?? '');
  }, [ratings, date, position, source]);

  const series: Series[] = [];

  const addSeries = (key: string, name: string, unit: string, category: string, points: Point[]) => {
    const valid = points.filter(p => Number.isFinite(p.value)).sort((a, b) => a.date.localeCompare(b.date));
    if (valid.length) series.push({ key, name, unit, category, points: valid });
  };

  for (const d of definitions) {
    const rows = results.filter(r => r.testId === d.id);
    for (const protocol of new Set(rows.map(r => String(r.protocol ?? ''))))
      addSeries(JSON.stringify(['test', d.id, protocol]), `${d.name} · ${protocol || 'Protocol not recorded'}`,
        d.unit, 'Tests', rows.filter(r => String(r.protocol ?? '') === protocol)
          .map(r => ({ date: String(r.date), value: numeric(r.value) })));
  }

  const labKeys = new Set(measurements.map(r => JSON.stringify([r.metric, r.unit ?? ''])));
  for (const key of labKeys) {
    const [metric, unit] = JSON.parse(key);
    addSeries(`lab-${key}`, String(metric), String(unit), 'Laboratory', measurements
      .filter(r => r.metric === metric && String(r.unit ?? '') === unit)
      .map(r => ({ date: String(r.date), value: numeric(r.value) })));
  }

  for (const p of positions) for (const src of ['Self', 'Coach']) for (const skill of Object.values(skills).flat())
    addSeries(`skill-${p}-${src}-${skill}`, `${skill} · ${p} · ${src}`, '/10', 'Skills',
      ratings.filter(r => r.position === p && r.source === src && r.ratings[skill] !== undefined)
        .map(r => ({ date: r.date, value: r.ratings[skill] })));

  const available = series.filter(s => filter === 'All' || s.category === filter);
  const active = available.find(s => s.key === selected) ?? available[0];
  const first = active?.points[0]?.value, last = active?.points.at(-1)?.value;
  const goalValue = (g: Goal) => g.metricKey ? series.find(s => s.key === g.metricKey)?.points.at(-1)?.value : g.current;
  const goalProgress = (g: Goal) => {
    const v = goalValue(g);
    return v === undefined || g.target === g.baseline ? undefined :
      Math.max(0, Math.min(100, Math.round((v - g.baseline) / (g.target - g.baseline) * 100)));
  };

  const updateGoal = (key: string, value: string) => setGoal(g => ({ ...g, [key]: value }));

  const saveGoal = async () => {
    try {
      setError('');
      const baseline = numeric(goal.baseline), target = numeric(goal.target);
      const current = goal.metricKey ? baseline : numeric(goal.current);
      if (![baseline, target, current].every(Number.isFinite) || baseline === target)
        throw new Error('Enter valid values and a target different from the baseline.');

      await save('goals', { ...goal, id: editing || crypto.randomUUID(), scope: 'football', baseline, target, current });
      setGoal(emptyGoal); setEditing(''); await load();
    } catch (e) { setError(String(e)); }
  };

  const editGoal = (g: Goal) => {
    setEditing(g.id);
    setGoal({ name: g.name, category: g.category, dueDate: g.dueDate, status: g.status,
      baseline: String(g.baseline), target: String(g.target), current: String(g.current), metricKey: g.metricKey ?? '' });
  };

  const saveRating = async () => {
    try {
      setError('');
      const values = Object.fromEntries(Object.entries(scores).filter(([, v]) => v !== '').map(([k, v]) => [k, Number(v)]));
      if (!Object.keys(values).length) throw new Error('Enter at least one rating.');
      if (Object.values(values).some(v => !Number.isFinite(v) || v < 1 || v > 10)) throw new Error('Ratings must be between 1 and 10.');
      const old = ratings.find(r => r.date === date && r.position === position && r.source === source);
      await save('skillRatings', { id: old?.id ?? crypto.randomUUID(), date, position, source, ratings: values, notes });
      await load();
    } catch (e) { setError(String(e)); }
  };

  const deleteEntry = async (store: 'goals' | 'skillRatings', id: string) => {
    if (!confirm('Delete entry?')) return;
    try { await remove(store, id); if (editing === id) { setEditing(''); setGoal(emptyGoal); } await load(); }
    catch (e) { setError(String(e)); }
  };

  return (
    <div className="wellness-page">
      <h1 className="page-title"><TrendingUp size={24} /> {mode === 'goals' ? 'Development Goals' : mode === 'ratings' ? 'Skill Ratings' : 'Progress Center'}</h1>
      {error && <p role="alert">{error}</p>}

      {mode === 'goals' && <>
        <div className="metric-grid">
          <div className="metric-card"><span className="muted">Active Goals</span><strong>{goals.filter(g => g.status === 'active').length}</strong></div>
          <div className="metric-card"><span className="muted">Targets Reached</span><strong>{goals.filter(g => g.status !== 'cancelled' && goalProgress(g) === 100).length}</strong></div>
        </div>

        <form className="panel" onSubmit={e => { e.preventDefault(); void saveGoal(); }}>
          <h3><Target size={18} /> {editing ? 'Edit Goal' : 'New Goal'}</h3>
          <div className="wellness-grid">
            <label>Goal<input required value={goal.name} onChange={e => updateGoal('name', e.target.value)} /></label>
            <label>Category<select value={goal.category} onChange={e => updateGoal('category', e.target.value)}>
              {categories.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>Deadline<input required type="date" value={goal.dueDate} onChange={e => updateGoal('dueDate', e.target.value)} /></label>
            <label>Status<select value={goal.status} onChange={e => updateGoal('status', e.target.value)}>
              {['active', 'planned', 'completed', 'cancelled'].map(s => <option key={s}>{s}</option>)}</select></label>
            <label>Linked Metric<select value={goal.metricKey} onChange={e => {
              const s = series.find(x => x.key === e.target.value);
              setGoal(g => ({ ...g, metricKey: e.target.value,
                baseline: String(s?.points.at(-1)?.value ?? g.baseline) }));
            }}>
              <option value="">Manual Progress</option>
              {series.filter(s => s.category === 'Tests').map(s => <option key={s.key} value={s.key}>{s.name} ({s.unit})</option>)}
            </select></label>

            {(['baseline', 'target', 'current'] as const).map(k => <label key={k}>{k}
              <input required type="number" step="any" disabled={k === 'current' && !!goal.metricKey}
                value={k === 'current' && goal.metricKey ? series.find(s => s.key === goal.metricKey)?.points.at(-1)?.value ?? '' : goal[k]}
                onChange={e => updateGoal(k, e.target.value)} /></label>)}
          </div>
          <div className="settings-actions" style={{ marginTop: 12 }}>
            <button className="btn btn-primary" type="submit">Save Goal</button>
            {editing && <button className="btn" type="button" onClick={() => { setEditing(''); setGoal(emptyGoal); }}>Cancel</button>}
          </div>
        </form>

        {goals.map(g => <section className="panel" key={g.id}>
          <div className="section-header"><h3>{g.name}</h3><span className="tag">{g.status}</span></div>
          <p className="muted">{g.category} · Deadline {g.dueDate}</p>
          <div className="metric-grid">
            <div className="metric-card"><span className="muted">Baseline</span><strong>{fmt(g.baseline)}</strong></div>
            <div className="metric-card"><span className="muted">Current</span><strong>{fmt(goalValue(g))}</strong></div>
            <div className="metric-card"><span className="muted">Target</span><strong>{fmt(g.target)}</strong></div>
          </div>
          <p>{goalProgress(g) === undefined ? 'No data' : `${goalProgress(g)}% achieved`}</p>
          <progress value={goalProgress(g) ?? 0} max={100} style={{ width: '100%', accentColor: 'var(--primary)' }} />
          <div className="settings-actions" style={{ marginTop: 10 }}>
            <button className="btn" onClick={() => editGoal(g)}>Edit</button>
            <button className="icon-btn" aria-label="Delete goal" onClick={() => deleteEntry('goals', g.id)}><Trash2 size={16} /></button>
          </div>
        </section>)}
      </>}

      {mode === 'ratings' && <>
        <form className="panel" onSubmit={e => { e.preventDefault(); void saveRating(); }}>
          <h3><Activity size={18} /> Player Evaluation</h3>
          <div className="wellness-grid">
            <label>Date<input required type="date" max={today()} value={date} onChange={e => setDate(e.target.value)} /></label>
            <label>Position<select value={position} onChange={e => setPosition(e.target.value)}>
              {positions.map(p => <option key={p}>{p}</option>)}</select></label>
            <label>Evaluation Source<select value={source} onChange={e => setSource(e.target.value)}>
              <option>Self</option><option>Coach</option></select></label>
          </div>
          {Object.entries(skills).map(([group, list]) => <div key={group}>
            <h3 style={{ marginTop: 20 }}>{group}</h3>
            <div className="wellness-grid">{list.map(s => <label key={s}>{s}
              <input type="number" min={1} max={10} step={1} placeholder="1–10" value={scores[s] ?? ''}
                onChange={e => setScores(v => ({ ...v, [s]: e.target.value }))} /></label>)}</div>
          </div>)}
          <label className="wellness-notes">Notes<textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} /></label>
          <button className="btn btn-primary" style={{ marginTop: 12 }}>Save Evaluation</button>
        </form>

        <section className="panel">
          <h3>Evaluation History</h3>
          {ratings.map(r => <div className="wellness-entry" key={r.id}>
            <div><strong>{r.date} · {r.position} · {r.source}</strong>
              <div className="tags">{Object.entries(r.ratings).map(([k, v]) =>
                <span className="tag" key={k}>{k}: {v}/10</span>)}</div>
              {!!r.notes && <p className="muted">{r.notes}</p>}
            </div>
            <div className="wellness-actions">
              <button className="btn" onClick={() => { setDate(r.date); setPosition(r.position); setSource(r.source); }}>Edit</button>
              <button className="icon-btn" aria-label="Delete rating" onClick={() => deleteEntry('skillRatings', r.id)}><Trash2 size={16} /></button>
            </div>
          </div>)}
        </section>
      </>}

      {mode === 'progress' && <>
        <section className="panel">
          <h3>Performance Trends</h3>
          <div className="wellness-grid">
            <label>Category<select value={filter} onChange={e => { setFilter(e.target.value); setSelected(''); }}>
              {['All', 'Tests', 'Laboratory', 'Skills'].map(s => <option key={s}>{s}</option>)}</select></label>
            <label>Metric<select value={active?.key ?? ''} onChange={e => setSelected(e.target.value)}>
              {!available.length && <option value="">No data yet</option>}
              {available.map(s => <option key={s.key} value={s.key}>{s.name} ({s.unit})</option>)}</select></label>
          </div>
        </section>

        {active ? <>
          <div className="metric-grid">
            <div className="metric-card"><span className="muted">Baseline</span><strong>{fmt(first)} <small>{active.unit}</small></strong></div>
            <div className="metric-card"><span className="muted">Latest</span><strong>{fmt(last)} <small>{active.unit}</small></strong></div>
            <div className="metric-card"><span className="muted">Change</span><strong>{first !== undefined && last !== undefined ? fmt(last - first) : '—'}</strong></div>
            <div className="metric-card"><span className="muted">Measurements</span><strong>{active.points.length}</strong></div>
          </div>
          <section className="panel">
            <h3>{active.name}</h3>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={active.points}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--muted)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  domain={active.category === 'Skills' ? [0, 10] : ['auto', 'auto']} />
                <Tooltip contentStyle={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text)' }} />
                <Line type="linear" dataKey="value" stroke="var(--primary)" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </section>
          <section className="panel">
            <h3>Measurement History</h3>
            {[...active.points].reverse().map((p, i) => <div className="wellness-entry" key={i}>
              <span>{p.date}</span><strong>{fmt(p.value)} {active.unit}</strong>
            </div>)}
          </section>
        </> : <section className="panel"><p className="muted">Add performance tests, laboratory measurements or skill evaluations to see your progress.</p></section>}
      </>}
    </div>
  );
}