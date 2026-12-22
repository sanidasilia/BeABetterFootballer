import { useEffect, useState } from 'react';
import { Activity, Moon, HeartPulse, Dumbbell, Shield, CalendarDays, Trash2 } from 'lucide-react';
import { getAll, save, remove } from '../../db';
import type { Row } from '../../db';
import '../../styles/wellness.css';

type Mode = 'readiness' | 'sleep' | 'recovery' | 'trainingLoad' | 'injuries' | 'cycleLogs';
type Field = { key: string; label: string; min?: number; max?: number; step?: number; options?: string[]; text?: boolean; required?: boolean };

const scale = (key: string, label: string): Field => ({ key, label, min: 1, max: 5 });
const number = (key: string, label: string, min = 0, max?: number, step = 1): Field =>
  ({ key, label, min, max, step, required: true });
const select = (key: string, label: string, options: string[]): Field => ({ key, label, options, required: true });
const text = (key: string, label: string): Field => ({ key, label, text: true });

const config: Record<Mode, { title: string; icon: typeof Activity; daily: boolean; metric: string; fields: Field[] }> = {
  readiness: { title: 'Daily Readiness', icon: Activity, daily: true, metric: 'energy',
    fields: [scale('energy', 'Energy'), scale('motivation', 'Motivation'), scale('mood', 'Mood'),
      scale('fatigue', 'Fatigue'), scale('stress', 'Stress'), { key: 'restingHR', label: 'Resting HR', min: 1 }] },
  sleep: { title: 'Sleep Tracker', icon: Moon, daily: true, metric: 'hours',
    fields: [number('hours', 'Hours slept', 0, 24, .1), scale('quality', 'Sleep quality'), number('awakenings', 'Awakenings')] },
  recovery: { title: 'Recovery Tracker', icon: HeartPulse, daily: true, metric: 'soreness',
    fields: [scale('soreness', 'Muscle soreness'), scale('recovery', 'Feeling recovered'),
      select('method', 'Method', ['Rest', 'Walking', 'Mobility', 'Stretching', 'Foam Rolling', 'Other']), number('minutes', 'Minutes')] },
  trainingLoad: { title: 'Training Load', icon: Dumbbell, daily: false, metric: 'load',
    fields: [select('type', 'Session', ['Team Training', 'Match', 'Other (not logged in Workouts)']),
      number('duration', 'Actual minutes', 1), number('rpe', 'Session RPE (0–10)', 0, 10)] },
  injuries: { title: 'Injury History', icon: Shield, daily: false, metric: 'pain',
    fields: [{ ...text('area', 'Body area'), required: true }, number('pain', 'Pain (0–10)', 0, 10),
      select('status', 'Status', ['Active', 'Recovering', 'Resolved'])] },
  cycleLogs: { title: 'Female Athlete', icon: CalendarDays, daily: true, metric: 'discomfort',
    fields: [select('bleeding', 'Bleeding', ['None', 'Spotting', 'Light', 'Moderate', 'Heavy']),
      scale('discomfort', 'Discomfort'), scale('energy', 'Energy'), text('symptoms', 'Symptoms')] }
};

const localDate = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = () => localDate();
const sessionLoad = (r: Row) => Number(r.duration || 0) * Number(r.rpe || 0);

export default function WellnessCenter({ mode }: { mode: Mode }) {
  return <Tracker key={mode} mode={mode} />;
}

function Tracker({ mode }: { mode: Mode }) {
  const { title, icon: Icon, daily, fields, metric } = config[mode];
  const [rows, setRows] = useState<Row[]>([]);
  const [workouts, setWorkouts] = useState<Row[]>([]);
  const [date, setDate] = useState(today);
  const [values, setValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [editing, setEditing] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setRows((await getAll(mode)).sort((a, b) => String(b.date).localeCompare(String(a.date))));
    if (mode === 'trainingLoad') setWorkouts(await getAll('workouts'));
  };

  const fill = (r?: Row) => {
    setEditing(r?.id ?? '');
    setValues(Object.fromEntries(fields.map(f => [f.key, String(r?.[f.key] ?? '')])));
    setNotes(String(r?.notes ?? ''));
  };

  useEffect(() => { load().catch(e => setError(String(e))); }, [mode]);
  useEffect(() => { if (daily) fill(rows.find(r => r.date === date)); }, [date, rows]);

  const submit = async () => {
    try {
      setError('');
      const data = Object.fromEntries(fields.filter(f => (values[f.key] ?? '') !== '')
        .map(f => [f.key, f.text || f.options ? values[f.key] : Number(values[f.key])]));
      await save(mode, { id: editing || (daily ? `${mode}-${date}` : crypto.randomUUID()), date, ...data, notes });
      fill(); await load();
    } catch (e) { setError(String(e)); }
  };

  const deleteEntry = async (id: string) => {
    if (!confirm('Delete entry?')) return;
    try { await remove(mode, id); fill(); await load(); }
    catch (e) { setError(String(e)); }
  };

  const linked = new Set(rows.map(r => r.workoutId).filter(Boolean));
  const loadRows: Row[] = [...rows, ...workouts
    .filter(w => w.status === 'completed' && !linked.has(w.id) && Number(w.duration) > 0 && typeof w.sessionRpe === 'number')
    .map(w => ({ id: w.id, date: w.date, duration: w.duration, rpe: w.sessionRpe }))];

  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 6);
  const weeklyLoad = loadRows.filter(r => String(r.date) >= localDate(cutoff) && String(r.date) <= today())
    .reduce((sum, r) => sum + sessionLoad(r), 0);

  const trend = (mode === 'trainingLoad' ? loadRows : rows)
    .map(r => ({ date: String(r.date), value: mode === 'trainingLoad' ? sessionLoad(r) : Number(r[metric]) }))
    .filter(r => Number.isFinite(r.value)).sort((a, b) => a.date.localeCompare(b.date)).slice(-10);
  const max = Math.max(1, ...trend.map(r => r.value));

  return (
    <div className="wellness-page">
      <h1 className="page-title"><Icon size={24} /> {title}</h1>

      {mode === 'trainingLoad' && <section className="panel wellness-summary">
        <span className="muted">Training Load · Last 7 days</span>
        <strong>{weeklyLoad} <small>AU</small></strong>
        <span className="muted">Actual session minutes × RPE · Includes logged workouts</span>
      </section>}

      <form className="panel" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <h3>{editing ? 'Edit Entry' : 'New Entry'}</h3>
        <div className="wellness-grid">
          <label>Date<input type="date" required max={today()} value={date}
            onChange={e => setDate(e.target.value)} /></label>

          {fields.map(f => <label key={f.key}>{f.label}
            {f.options ? <select required={f.required} value={values[f.key] ?? ''}
              onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))}>
              <option value="">Select</option>{f.options.map(o => <option key={o}>{o}</option>)}
            </select> : <input type={f.text ? 'text' : 'number'} min={f.min} max={f.max}
              step={f.step ?? 1} required={f.required} value={values[f.key] ?? ''}
              onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))} />}
          </label>)}
        </div>

        <label className="wellness-notes">Notes
          <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} />
        </label>
        {fields.some(f => f.min === 1 && f.max === 5) && <p className="muted">1 = very low · 5 = very high</p>}
        <div className="settings-actions">
          <button className="btn btn-primary" type="submit">Save Entry</button>
          {!daily && editing && <button className="btn" type="button" onClick={() => fill()}>Cancel</button>}
        </div>
        {error && <p role="alert">{error}</p>}
      </form>

      <section className="panel">
        <h3>Recent Trend · {metric}</h3>
        {trend.length ? <div className="wellness-chart">
          {trend.map((r, i) => <div className="wellness-bar-item" key={i}>
            <strong>{Number(r.value.toFixed(1))}</strong>
            <div className="wellness-bar-track"><div className="wellness-bar"
              style={{ height: `${r.value / max * 100}%` }} /></div>
            <small>{r.date.slice(5)}</small>
          </div>)}
        </div> : <p className="muted">No measurements yet.</p>}
      </section>

      <section className="panel">
        <h3>Entry History</h3>
        {!rows.length && <p className="muted">No entries yet.</p>}
        {rows.map(r => <div className="wellness-entry" key={r.id}>
          <div>
            <strong>{String(r.date)}</strong>
            <div className="tags">{fields.filter(f => r[f.key] !== undefined).map(f =>
              <span className="tag" key={f.key}>{f.label}: {String(r[f.key])}</span>)}</div>
            {!!r.notes && <p className="muted">{String(r.notes)}</p>}
          </div>
          <div className="wellness-actions">
            <button className="btn" onClick={() => { setDate(String(r.date)); fill(r); }}>Edit</button>
            <button className="icon-btn" aria-label="Delete entry" onClick={() => deleteEntry(r.id)}>
              <Trash2 size={16} />
            </button>
          </div>
        </div>)}
      </section>
    </div>
  );
}