import { useEffect, useState } from 'react';
import { BarChart3, Brain, Save } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { getAll, save } from '../../db';
import type { Row } from '../../db';
import { definitions } from '../performance/PerformanceCenter';
import '../../styles/wellness.css';

type Mode = 'weekly' | 'monthly' | 'insights';
type Period = { start: string; end: string };

const stores = ['calendar', 'workouts', 'trainingLoad', 'sleep', 'readiness', 'recovery',
  'hydration', 'meals', 'mealItems', 'matchReviews', 'testResults',
  'habitLogs', 'quizAttempts', 'reports', 'insights'] as const;

type Data = Record<typeof stores[number], Row[]>;

const localDate = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const today = () => localDate();
const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + n); return localDate(d);
};
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const number = (v: unknown) => v == null || String(v).trim() === '' ? NaN : Number(v);
const sum = (v: number[]) => v.filter(Number.isFinite).reduce((a, b) => a + b, 0);
const avg = (v: number[]) => { const valid = v.filter(Number.isFinite); return valid.length ? sum(valid) / valid.length : undefined; };
const fmt = (v: number | undefined) => v === undefined || !Number.isFinite(v) ? '—' : Number(v.toFixed(2)).toString();
const within = (rows: Row[], p: Period) => rows.filter(r => String(r.date) >= p.start && String(r.date) <= p.end);

function periods(date: string, monthly: boolean) {
  const d = new Date(`${date}T12:00:00`);
  const start = monthly ? localDate(new Date(d.getFullYear(), d.getMonth(), 1))
    : addDays(date, -((d.getDay() + 6) % 7));
  const fullEnd = monthly ? localDate(new Date(d.getFullYear(), d.getMonth() + 1, 0)) : addDays(start, 6);
  const end = fullEnd > today() ? today() : fullEnd;
  const previousStart = monthly ? localDate(new Date(d.getFullYear(), d.getMonth() - 1, 1)) : addDays(start, -7);
  const previousEnd = addDays(start, -1), equivalentEnd = addDays(previousStart, daysBetween(start, end));
  return { current: { start, end }, previous: { start: previousStart, end: equivalentEnd > previousEnd ? previousEnd : equivalentEnd } };
}

function daily(rows: Row[], key: string, total = false): Record<string, number> {
  const grouped: Record<string, number[]> = {};
  for (const r of rows) {
    const v = number(r[key]);
    if (Number.isFinite(v)) (grouped[String(r.date)] ??= []).push(v);
  }
  return Object.fromEntries(Object.entries(grouped).map(([d, values]) => [d, total ? sum(values) : sum(values) / values.length]));
}

function correlation(x: Record<string, number>, y: Record<string, number>, lag = 0) {
  const pairs = Object.entries(x).map(([d, v]) => [v, y[addDays(d, lag)]])
    .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
  const n = pairs.length;
  if (n < 10) return { n, r: undefined };
  const mx = sum(pairs.map(p => p[0])) / n, my = sum(pairs.map(p => p[1])) / n;
  const dx = pairs.map(p => p[0] - mx), dy = pairs.map(p => p[1] - my);
  const denominator = Math.sqrt(sum(dx.map(v => v * v)) * sum(dy.map(v => v * v)));
  return { n, r: denominator ? sum(dx.map((v, i) => v * dy[i])) / denominator : undefined };
}

function summarize(data: Data, period: Period) {
  const get = (key: keyof Data) => within(data[key], period);
  const workouts = get('workouts').filter(w => w.status === 'completed');
  const linked = new Set(workouts.map(w => w.calendarId).filter(Boolean));
  const calendar = get('calendar').filter(c => ['teamTraining', 'gym', 'individual', 'mobility'].includes(String(c.type))
    && ['completed', 'planned'].includes(String(c.status)));
  const completed = calendar.filter(c => c.status === 'completed' || linked.has(c.id)).length;

  const manual = get('trainingLoad').filter(r => !r.workoutId || !data.workouts.some(w => w.id === r.workoutId));
  const sessions = [...workouts.map(w => ({ id: w.id, date: w.date, duration: w.duration, rpe: w.sessionRpe })), ...manual]
    .filter(r => number(r.duration) > 0 && number(r.rpe) >= 0 && number(r.rpe) <= 10);

  const loadRows: Row[] = sessions.map(r => ({ id: r.id, date: r.date, load: number(r.duration) * number(r.rpe) }));
  const load = daily(loadRows, 'load', true);
  const water = daily(get('hydration'), 'amountMl', true);
  const sleep = daily(get('sleep'), 'hours');
  const energy = daily(get('readiness'), 'energy');
  const fatigue = daily(get('readiness'), 'fatigue');

  const meals = get('meals').filter(m => !m.plannedRecipeId);
  const mealDates = new Map(meals.map(m => [m.id, String(m.date)]));
  const foods = data.mealItems.filter(i => mealDates.has(String(i.mealId)))
    .map(i => ({ ...i, date: mealDates.get(String(i.mealId)) }));
  const protein = daily(foods, 'protein', true), carbs = daily(foods, 'carbs', true);
  const matches = get('matchReviews');
  const quizzes = get('quizAttempts').filter(q => number(q.total) > 0);
  const total = (key: string) => sum(matches.map(m => number(m[key])));

  return {
    load, sleep, energy, fatigue, water,
    metrics: [
      { label: 'Scheduled Training Sessions', value: calendar.length, unit: '' },
      { label: 'Completed Scheduled Sessions', value: completed, unit: '' },
      { label: 'Training Adherence', value: calendar.length ? completed / calendar.length * 100 : undefined, unit: '%' },
      { label: 'Completed Individual Workouts', value: workouts.length, unit: '' },
      { label: 'Recorded Session Load', value: sessions.length ? sum(Object.values(load)) : undefined, unit: 'AU' },
      { label: 'Sessions with Load Data', value: sessions.length, unit: '' },
      { label: 'Average Sleep', value: avg(Object.values(sleep)), unit: 'h' },
      { label: 'Sleep Tracking Days', value: Object.keys(sleep).length, unit: '' },
      { label: 'Average Energy', value: avg(Object.values(energy)), unit: '/5' },
      { label: 'Average Fatigue', value: avg(Object.values(fatigue)), unit: '/5' },
      { label: 'Average Logged Water', value: avg(Object.values(water).map(v => v / 1000)), unit: 'L' },
      { label: 'Hydration Tracking Days', value: Object.keys(water).length, unit: '' },
      { label: 'Average Logged Protein', value: avg(Object.values(protein)), unit: 'g' },
      { label: 'Average Logged Carbohydrates', value: avg(Object.values(carbs)), unit: 'g' },
      { label: 'Nutrition Tracking Days', value: new Set(foods.map(f => f.date)).size, unit: '' },
      { label: 'Reviewed Matches', value: matches.length, unit: '' },
      { label: 'Match Minutes', value: matches.length ? total('minutes') : undefined, unit: 'min' },
      { label: 'Goals', value: matches.length ? total('goals') : undefined, unit: '' },
      { label: 'Assists', value: matches.length ? total('assists') : undefined, unit: '' },
      { label: 'Habit Completions', value: get('habitLogs').length, unit: '' },
      { label: 'Quiz Attempts', value: quizzes.length, unit: '' },
      { label: 'Quiz Accuracy', value: quizzes.length ? sum(quizzes.map(q => number(q.score))) / sum(quizzes.map(q => number(q.total))) * 100 : undefined, unit: '%' },
      { label: 'Performance Tests', value: get('testResults').length, unit: '' }
    ]
  };
}

export default function ReportsCenter({ mode }: { mode: Mode }) {
  const [data, setData] = useState<Data | null>(null);
  const [date, setDate] = useState(today);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => setData(Object.fromEntries(await Promise.all(
    stores.map(async s => [s, await getAll(s)]))) as Data);

  useEffect(() => { load().catch(e => setError(String(e))); }, []);

  if (!data) return <p className="muted">{error || 'Loading report...'}</p>;

  const { current, previous } = periods(date, mode !== 'weekly');
  const report = summarize(data, current), baseline = summarize(data, previous);
  const charts = Object.entries(report.load).map(([date, value]) => ({ date, value })).sort((a, b) => a.date.localeCompare(b.date));

  const insights = [
    { title: 'Sleep & Same-Day Energy', ...correlation(report.sleep, report.energy) },
    { title: 'Training Load & Next-Day Fatigue', ...correlation(report.load, report.fatigue, 1) },
    { title: 'Logged Water & Energy', ...correlation(report.water, report.energy) }
  ];

  const changes = definitions.flatMap(d => {
    const rows = data.testResults.filter(r => r.testId === d.id && Number.isFinite(number(r.value)));
    return [...new Set(rows.map(r => String(r.protocol ?? '')))].flatMap(protocol => {
      const hist = rows.filter(r => String(r.protocol ?? '') === protocol).sort((a, b) => String(a.date).localeCompare(String(b.date)));
      const before = hist.filter(r => String(r.date) < current.start).at(-1);
      const during = within(hist, current).at(-1);
      return before && during ? [{ name: d.name, protocol, unit: d.unit, before: number(before.value), after: number(during.value) }] : [];
    });
  });

  const saveReport = async () => {
    try {
      setError('');
      if (mode === 'insights') await save('insights', { id: `insight-${current.start}-${current.end}`, date: today(), period: current, insights });
      else await save('reports', { id: `${mode}-${current.start}-${current.end}`, date: today(), type: mode,
        period: current, previousPeriod: previous, metrics: report.metrics, previousMetrics: baseline.metrics, changes });
      setMessage('Report saved successfully.'); await load();
    } catch (e) { setError(String(e)); }
  };

  const title = mode === 'weekly' ? 'Weekly Report' : mode === 'monthly' ? 'Monthly Report' : 'Smart Insights';
  const history = mode === 'insights' ? data.insights : data.reports.filter(r => r.type === mode);

  return (
    <div className="wellness-page">
      <h1 className="page-title">{mode === 'insights' ? <Brain size={24} /> : <BarChart3 size={24} />} {title}</h1>
      {error && <p role="alert">{error}</p>}
      <section className="panel">
        <label>Report Date<input type="date" max={today()} value={date} onChange={e => { if (e.target.value) setDate(e.target.value); setMessage(''); }} /></label>
        <p><strong>{current.start} — {current.end}</strong></p>
        <p className="muted">Comparison: {previous.start} — {previous.end}</p>
        <button className="btn btn-primary" onClick={saveReport}><Save size={16} /> Save Snapshot</button>
        {message && <p className="muted">{message}</p>}
      </section>

      {mode !== 'insights' && <>
        <section className="panel">
          <h3>Period Comparison</h3>
          {report.metrics.map((m, i) => {
            const prev = baseline.metrics[i].value, change = m.value !== undefined && prev !== undefined ? m.value - prev : undefined;
            return <div className="wellness-entry" key={m.label}>
              <div><strong>{m.label}</strong><p className="muted">Previous: {fmt(prev)} {m.unit}</p></div>
              <div style={{ textAlign: 'right' }}><strong>{fmt(m.value)} {m.unit}</strong>
                <p className="muted">{change === undefined ? '—' : `${change > 0 ? '+' : ''}${fmt(change)} ${m.unit === '%' ? 'pp' : m.unit}`}</p></div>
            </div>;
          })}
          <p className="muted">Averages use recorded days only. Missing logs are not treated as zero intake or zero sleep.</p>
        </section>

        <section className="panel">
          <h3>Daily Recorded Training Load</h3>
          {charts.length ? <ResponsiveContainer width="100%" height={260}>
            <BarChart data={charts}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <Tooltip contentStyle={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text)' }} />
              <Bar dataKey="value" name="Load (AU)" fill="var(--primary)" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer> : <p className="muted">No session load records.</p>}
        </section>

        <section className="panel">
          <h3>Performance Test Changes</h3>
          {!changes.length && <p className="muted">More comparable test measurements are needed.</p>}
          {changes.map((c, i) => <div className="wellness-entry" key={i}>
            <div><strong>{c.name}</strong><p className="muted">{c.protocol || 'Protocol not recorded'}</p></div>
            <div>{fmt(c.before)} → <strong>{fmt(c.after)} {c.unit}</strong></div>
          </div>)}
        </section>
      </>}

      {mode === 'insights' && <>
        {insights.map(i => <section className="panel" key={i.title}>
          <h3><Brain size={18} /> {i.title}</h3>
          <div className="metric-grid">
            <div className="metric-card"><span className="muted">Paired Days</span><strong>{i.n}</strong></div>
            <div className="metric-card"><span className="muted">Correlation</span><strong>{fmt(i.r)}</strong></div>
          </div>
          <p className="muted">{i.n < 10 ? 'At least 10 paired observations are required.' :
            i.r === undefined ? 'Not enough variation to calculate correlation.' :
            'This is an observed association, not evidence that one variable causes the other.'}</p>
        </section>)}
        <section className="panel">
          <h3>Tracking Coverage</h3>
          {Object.entries({ Sleep: report.sleep, Energy: report.energy, Fatigue: report.fatigue, Hydration: report.water, 'Training Load': report.load }).map(([label, values]) =>
            <div className="wellness-entry" key={label}><span>{label}</span><strong>{Object.keys(values).length}/{daysBetween(current.start, current.end) + 1} days</strong></div>)}
        </section>
      </>}

      <section className="panel">
        <h3>Saved Snapshots</h3>
        {!history.length && <p className="muted">No saved reports yet.</p>}
        {[...history].sort((a, b) => String(b.date).localeCompare(String(a.date))).map(r => {
          const p = r.period as Period | undefined;
          return <div className="wellness-entry" key={r.id}>
            <div><strong>{p ? `${p.start} — ${p.end}` : String(r.date)}</strong><p className="muted">Saved {String(r.date)}</p></div>
            {p && <button className="btn" onClick={() => { setDate(p.start); setMessage(''); }}>View Period</button>}
          </div>;
        })}
      </section>
    </div>
  );
}