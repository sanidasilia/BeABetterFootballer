import { useEffect, useState } from 'react';
import { Brain, BookOpen, Target, Trash2 } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { getAll, save, remove } from '../../db';
import type { Row } from '../../db';
import '../../styles/wellness.css';

type Mode = 'mental' | 'journal' | 'personal-goals';
type EntryType = 'daily' | 'pre-match' | 'post-match';
type Field = { key: string; label: string; type?: string; min?: number; max?: number; options?: string[]; required?: boolean };

const rating = (key: string, label: string): Field => ({ key, label: `${label} (1–10)`, type: 'number', min: 1, max: 10 });
const text = (key: string, label: string, required = false): Field => ({ key, label, type: 'textarea', required });
const select = (key: string, label: string, options: string[]): Field => ({ key, label, options });

const mentalFields: Record<EntryType, Field[]> = {
  daily: [rating('confidence', 'Confidence'), rating('focus', 'Focus'), rating('motivation', 'Motivation'),
    rating('stress', 'Stress'), rating('composure', 'Composure'), text('reflection', 'Daily Reflection')],
  'pre-match': [{ key: 'matchId', label: 'Match', type: 'match' },
    rating('confidence', 'Confidence'), rating('nerves', 'Pre-Match Nerves'), rating('focus', 'Focus'),
    text('objective', 'Match Objective'), text('cue', 'Personal Performance Cue'),
    text('routine', 'Pre-Match Routine')],
  'post-match': [{ key: 'matchId', label: 'Match', type: 'match' },
    rating('focus', 'Focus'), rating('composure', 'Composure'), rating('confidence', 'Confidence'),
    text('positive', 'What Went Well'), text('improve', 'What Can Improve'), text('action', 'Next Action')]
};

const journalFields: Field[] = [
  { key: 'title', label: 'Title', required: true },
  select('mood', 'Mood', ['Great', 'Good', 'Neutral', 'Low', 'Stressed']),
  text('entry', 'Journal Entry', true), text('gratitude', 'Something I Appreciate'),
  text('lesson', 'What I Learned'), text('tomorrow', 'Tomorrow’s Priority')
];

const goalFields: Field[] = [
  { key: 'name', label: 'Personal Goal', required: true },
  select('category', 'Category', ['Education', 'Career', 'Wellbeing', 'Relationships', 'Personal Growth', 'Other']),
  { key: 'dueDate', label: 'Deadline', type: 'date', required: true },
  { key: 'progress', label: 'Progress (%)', type: 'number', min: 0, max: 100, required: true },
  select('status', 'Status', ['planned', 'active', 'completed', 'cancelled']),
  text('action', 'Next Action'), text('notes', 'Notes')
];

const exercises = [
  { title: 'Controlled Breathing', duration: '2–3 min', content: 'Sit comfortably and breathe gently without forcing or holding your breath. Return to natural breathing if uncomfortable.' },
  { title: 'Match Visualization', duration: '3–5 min', content: 'Imagine receiving between the lines, scanning, choosing a pass and responding calmly when an action does not go as planned.' },
  { title: 'Positive Self-Talk', duration: '2 min', content: 'Choose a short, realistic cue: scan early, play simple, next action. Repeat it before training.' },
  { title: 'Focus Reset', duration: '1–2 min', content: 'Notice your surroundings, release unnecessary tension and identify the next controllable football action.' },
  { title: 'Confidence Reflection', duration: '3 min', content: 'Recall three actions you performed well. Identify one action you want to improve without judging your overall ability.' },
  { title: 'Pre-Match Preparation', duration: '5 min', content: 'Review your tactical responsibilities, choose two controllable objectives and prepare your equipment calmly.' }
];

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const titles = { mental: 'Mental Performance', journal: 'Personal Journal', 'personal-goals': 'Personal Goals' };
const defaults = (mode: Mode): Record<string, string> =>
  mode === 'personal-goals' ? { progress: '0', status: 'active', category: 'Personal Growth' } : {};

export default function PersonalGrowth({ mode }: { mode: Mode }) {
  return <Center key={mode} mode={mode} />;
}

function Center({ mode }: { mode: Mode }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [matches, setMatches] = useState<Row[]>([]);
  const [entryType, setEntryType] = useState<EntryType>('daily');
  const [date, setDate] = useState(today);
  const [values, setValues] = useState<Record<string, string>>(() => defaults(mode));
  const [editing, setEditing] = useState('');
  const [metric, setMetric] = useState('confidence');
  const [error, setError] = useState('');

  const store = mode === 'personal-goals' ? 'goals' : 'journal';
  const fields = mode === 'mental' ? mentalFields[entryType] : mode === 'journal' ? journalFields : goalFields;

  const load = async () => {
    const [r, m] = await Promise.all([getAll(store), getAll('matches')]);
    setRows(r.filter(x => mode === 'personal-goals' ? x.scope === 'personal' : x.category === mode)
      .sort((a, b) => String(b.date ?? b.createdAt ?? '').localeCompare(String(a.date ?? a.createdAt ?? ''))));
    setMatches(m);
  };

  useEffect(() => { load().catch(e => setError(String(e))); }, [mode]);

  const reset = () => { setEditing(''); setValues(defaults(mode)); };
  const change = (key: string, value: string) => setValues(v => ({ ...v, [key]: value }));

  const submit = async () => {
    try {
      setError('');
      const data = Object.fromEntries(fields.filter(f => (values[f.key] ?? '') !== '')
        .map(f => [f.key, f.type === 'number' ? Number(values[f.key]) : values[f.key]]));
      if (!Object.keys(data).length) throw new Error('Enter at least one value.');

      const existing = rows.find(r => r.id === editing) ?? (mode === 'mental' && entryType === 'daily'
        ? rows.find(r => r.date === date && r.entryType === 'daily') : undefined);

      await save(store, { ...existing, ...data, id: existing?.id ?? crypto.randomUUID(), date,
        ...(mode === 'personal-goals' ? { scope: 'personal' } : { category: mode, entryType }) });
      reset(); await load();
    } catch (e) { setError(String(e)); }
  };

  const edit = (r: Row) => {
    const type = (r.entryType as EntryType) || 'daily';
    const list = mode === 'mental' ? mentalFields[type] : fields;
    setEntryType(type); setEditing(r.id); setDate(String(r.date ?? today()));
    setValues(Object.fromEntries(list.map(f => [f.key, String(r[f.key] ?? '')])));
  };

  const deleteEntry = async (id: string) => {
    if (!confirm('Delete this entry?')) return;
    try { await remove(store, id); if (editing === id) reset(); await load(); }
    catch (e) { setError(String(e)); }
  };

  const dailyRows = rows.filter(r => r.entryType === 'daily');
  const trend = dailyRows.filter(r => r[metric] !== undefined && Number.isFinite(Number(r[metric])))
    .map(r => ({ date: String(r.date), value: Number(r[metric]) })).sort((a, b) => a.date.localeCompare(b.date));

  const completed = rows.filter(r => r.status === 'completed').length;
  const Icon = mode === 'mental' ? Brain : mode === 'journal' ? BookOpen : Target;

  return (
    <div className="wellness-page">
      <h1 className="page-title"><Icon size={24} /> {titles[mode]}</h1>
      {error && <p role="alert">{error}</p>}

      <div className="metric-grid">
        <div className="metric-card"><span className="muted">{mode === 'personal-goals' ? 'Total Goals' : 'Total Entries'}</span><strong>{rows.length}</strong></div>
        {mode === 'personal-goals' ? <>
          <div className="metric-card"><span className="muted">Active</span><strong>{rows.filter(r => r.status === 'active').length}</strong></div>
          <div className="metric-card"><span className="muted">Completed</span><strong>{completed}</strong></div>
        </> : mode === 'mental' ? <div className="metric-card">
          <span className="muted">Latest Confidence</span><strong>{String(dailyRows.find(r => r.confidence !== undefined)?.confidence ?? '—')}<small>/10</small></strong>
        </div> : null}
      </div>

      {mode === 'mental' && <div className="settings-actions">
        {(['daily', 'pre-match', 'post-match'] as const).map(t =>
          <button key={t} className={`btn ${entryType === t ? 'btn-primary' : ''}`}
            onClick={() => { setEntryType(t); reset(); }}>{t === 'daily' ? 'Daily Check-In' : t === 'pre-match' ? 'Pre-Match' : 'Post-Match'}</button>)}
      </div>}

      <form className="panel" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <h3>{editing ? 'Edit Entry' : 'New Entry'}</h3>
        <div className="wellness-grid">
          {mode !== 'personal-goals' && <label>Date<input required type="date" max={today()} value={date} onChange={e => setDate(e.target.value)} /></label>}

          {fields.filter(f => f.type !== 'textarea').map(f => <label key={f.key}>{f.label}
            {f.type === 'match' ? <select value={values[f.key] ?? ''} onChange={e => change(f.key, e.target.value)}>
              <option value="">Select Match (Optional)</option>
              {matches.map(m => <option key={m.id} value={m.id}>{String(m.date)} · {String(m.opponent)}</option>)}
            </select> : f.options ? <select value={values[f.key] ?? ''} required={f.required} onChange={e => change(f.key, e.target.value)}>
              <option value="">Select</option>{f.options.map(o => <option key={o}>{o}</option>)}
            </select> : <input required={f.required} type={f.type || 'text'} min={f.min} max={f.max}
              value={values[f.key] ?? ''} onChange={e => change(f.key, e.target.value)} />}
          </label>)}
        </div>

        {fields.filter(f => f.type === 'textarea').map(f => <label className="wellness-notes" key={f.key}>{f.label}
          <textarea required={f.required} value={values[f.key] ?? ''} rows={3} onChange={e => change(f.key, e.target.value)} />
        </label>)}

        <div className="settings-actions" style={{ marginTop: 12 }}>
          <button className="btn btn-primary">Save Entry</button>
          {editing && <button className="btn" type="button" onClick={reset}>Cancel</button>}
        </div>
      </form>

      {mode === 'mental' && <>
        <section className="panel">
          <h3>Mental Progress</h3>
          <select value={metric} onChange={e => setMetric(e.target.value)}>
            {['confidence', 'focus', 'motivation', 'stress', 'composure'].map(m => <option key={m}>{m}</option>)}
          </select>
          {trend.length ? <ResponsiveContainer width="100%" height={250}>
            <LineChart data={trend}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--muted)' }} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <Tooltip contentStyle={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text)' }} />
              <Line dataKey="value" stroke="var(--primary)" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer> : <p className="muted">No ratings for this metric yet.</p>}
        </section>

        <section className="panel">
          <h3><Brain size={18} /> Mental Exercise Library</h3>
          {exercises.map(e => <details key={e.title} style={{ padding: '12px 0', borderTop: '1px solid var(--border)' }}>
            <summary style={{ cursor: 'pointer' }}><strong>{e.title}</strong> · <span className="muted">{e.duration}</span></summary>
            <p className="muted">{e.content}</p>
          </details>)}
        </section>
      </>}

      <section className="panel">
        <h3>{mode === 'personal-goals' ? 'My Goals' : 'Entry History'}</h3>
        {!rows.length && <p className="muted">No entries yet.</p>}
        {rows.map(r => <div className="wellness-entry" key={r.id}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong>{String(r.name ?? r.title ?? r.entryType ?? 'Entry')}</strong>
            <p className="muted">{mode === 'personal-goals' ? `Deadline: ${r.dueDate}` : String(r.date)}</p>

            {(mode === 'mental' ? mentalFields[(r.entryType as EntryType) || 'daily'] : fields)
              .filter(f => r[f.key] !== undefined && f.type !== 'textarea').map(f =>
                <span className="tag" style={{ display: 'inline-block', margin: 3 }} key={f.key}>
                  {f.label}: {f.key === 'matchId' ? String(matches.find(m => m.id === r.matchId)?.opponent ?? '—') : String(r[f.key])}
                </span>)}

            {(mode === 'mental' ? mentalFields[(r.entryType as EntryType) || 'daily'] : fields)
              .filter(f => f.type === 'textarea' && !!r[f.key]).map(f =>
                <p key={f.key} className="muted" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}><strong>{f.label}:</strong> {String(r[f.key])}</p>)}

            {mode === 'personal-goals' && <progress max={100} value={Number(r.progress || 0)} style={{ width: '100%', accentColor: 'var(--primary)' }} />}
          </div>
          <div className="wellness-actions">
            <button className="btn" onClick={() => edit(r)}>Edit</button>
            <button className="icon-btn" aria-label="Delete entry" onClick={() => deleteEntry(r.id)}><Trash2 size={16} /></button>
          </div>
        </div>)}
      </section>
    </div>
  );
}