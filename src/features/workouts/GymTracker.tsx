import { useEffect, useState } from 'react';
import { Dumbbell, Trophy, TrendingUp, Activity, Clock } from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';
import { getAll } from '../../db';
import { workoutService } from '../../services/workoutService';
import { seedExercises } from '../exercises/seed';
import type { Exercise } from '../../types/exercise';
import type { WorkoutSet, Workout } from '../../types/workout';
import {
  totalVolume, maxWeight, bestEstimated1RM, percentageChange
} from '../../utils/workoutMetrics';
import '../../styles/gym.css';
import StrengthProgression from './StrengthProgression';


type Metric = 'weight' | 'volume' | 'reps' | 'e1rm';

const metrics: { key: Metric; label: string; unit: string }[] = [
  { key: 'weight', label: 'Max Weight', unit: 'kg' },
  { key: 'volume', label: 'Logged Volume', unit: 'kg' },
  { key: 'reps', label: 'Repetitions', unit: '' },
  { key: 'e1rm', label: 'Estimated 1RM', unit: 'kg' }
];

const dateLabel = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short'
  });

const format = (n: number) =>
  n.toLocaleString('en-GB', { maximumFractionDigits: 1 });

export default function GymTracker() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [sets, setSets] = useState<WorkoutSet[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [selected, setSelected] = useState('');
  const [metric, setMetric] = useState<Metric>('weight');
  const [period, setPeriod] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    seedExercises().then(async () => {
      const [ex, logs, sessions] = await Promise.all([
        getAll<Exercise>('exercises'),
        workoutService.sets(),
        workoutService.workouts()
      ]);

      const ids = new Set(sessions.filter(x => x.status === 'completed').map(x => x.id));
      const completed = logs.filter(x => x.completed && ids.has(x.workoutId));
      const loggedIds = new Set(completed.map(x => x.exerciseId));
      const weightedIds = new Set(completed.filter(x => x.weight !== undefined).map(x => x.exerciseId));

      const strength = ex.filter(x => x.category === 'Strength' ||
        x.measurementTypes?.includes('weight') || weightedIds.has(x.id))
        .sort((a, b) => a.name.localeCompare(b.name));

      setExercises(strength);
      setSets(completed);
      setWorkouts(sessions);
      setSelected(strength.find(x => loggedIds.has(x.id))?.id ?? strength[0]?.id ?? '');
    }).catch(e => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  const exercise = exercises.find(x => x.id === selected);
  const allLogs = sets.filter(x => x.exerciseId === selected);

  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - Math.max(0, Number(period) - 1));

  const logs = allLogs.filter(x =>
    period === 'all' || new Date(`${x.date}T12:00:00`) >= cutoff
  );

  const groups = new Map<string, WorkoutSet[]>();

  logs.forEach(x => {
    const group = groups.get(x.date) ?? [];
    groups.set(x.date, [...group, x]);
  });

  const chartData = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, items]) => ({
      date,
      weight: items.some(x => x.weight !== undefined)
        ? maxWeight(items) : null,
      volume: items.some(x => x.weight !== undefined && x.reps !== undefined)
        ? totalVolume(items) : null,
      reps: items.some(x => x.reps !== undefined)
        ? items.reduce((sum, x) => sum + (x.reps ?? 0), 0) : null,
      e1rm: bestEstimated1RM(items) || null
    }));

  const best = maxWeight(allLogs);
  const e1rm = bestEstimated1RM(allLogs);
  const recordedWeights = chartData.filter(x => x.weight !== null);
  const change = recordedWeights.length >= 2
    ? percentageChange(recordedWeights[0].weight!, recordedWeights.at(-1)!.weight!)
    : null;

  const sessions = new Set(logs.map(x => x.workoutId)).size;
  const hasWeight = allLogs.some(x => x.weight !== undefined);
  const activeMetric = metrics.find(x => x.key === metric)!;

  const stats = [
    { icon: Trophy, label: 'All-time Weight PR',
      value: hasWeight ? `${format(best)} kg` : '—' },
    { icon: TrendingUp, label: 'Weight Progress',
      value: change === null ? '—' : `${change > 0 ? '+' : ''}${change}%` },
    { icon: Activity, label: 'Estimated 1RM',
      value: e1rm ? `${format(e1rm)} kg` : '—' },
    { icon: Clock, label: 'Sessions in Period', value: sessions }
  ];

  const recent = [...logs].sort((a, b) =>
    b.date.localeCompare(a.date) ||
    (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')
  );

  const tooltipStyle = {
    backgroundColor: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 10,
    color: 'var(--text)'
  };

  if (loading) return <div className="panel">Loading strength data...</div>;

  return (
    <div className="gym-page">
      <div>
        <h1 className="page-title">Gym & Strength</h1>
        <span className="muted">Track strength, training volume and personal records.</span>
      </div>

      {error && <div className="gym-error">{error}</div>}

      <div className="panel gym-selector">
        <Dumbbell size={23} />
        <select value={selected} onChange={e => setSelected(e.target.value)}>
          {exercises.map(x => (
            <option key={x.id} value={x.id}>{x.name}</option>
          ))}
        </select>
        <select value={period} onChange={e => setPeriod(e.target.value)}>
          <option value="all">All time</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="180">Last 180 days</option>
        </select>
      </div>

      {exercise && (
        <div className="panel gym-exercise">
          <h2>{exercise.name}</h2>
          <span className="muted">{exercise.muscles} · {exercise.equipment}</span>
          {exercise.trainingGoal && <span className="tag">{exercise.trainingGoal}</span>}
        </div>
      )}

      <div className="gym-stats">
        {stats.map(({ icon: Icon, label, value }) => (
          <div className="panel gym-stat" key={label}>
            <Icon size={20} />
            <strong>{value}</strong>
            <small>{label}</small>
          </div>
        ))}
      </div>

      <div className="panel gym-chart">
        <h3><TrendingUp size={18} /> Performance Progression</h3>

        <div className="gym-tabs">
          {metrics.map(x => (
            <button key={x.key}
              className={metric === x.key ? 'active' : ''}
              onClick={() => setMetric(x.key)}>{x.label}</button>
          ))}
        </div>

        {!chartData.some(x => x[metric] !== null) ? (
          <div className="gym-empty">
            No recorded data for this metric yet.
          </div>
        ) : (
          <div className="gym-chart-area">
            <ResponsiveContainer width="100%" height={260}>
              {metric === 'volume' || metric === 'reps' ? (
                <BarChart data={chartData}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={dateLabel}
                    fontSize={11} stroke="var(--muted)" />
                  <YAxis width={48} fontSize={11} stroke="var(--muted)" />
<Tooltip
  contentStyle={tooltipStyle}
  labelFormatter={label => typeof label === 'string' ? dateLabel(label) : label}
/>                  <Bar dataKey={metric} fill="var(--primary)"
                    name={activeMetric.label} radius={[5, 5, 0, 0]} />
                </BarChart>
              ) : (
                <LineChart data={chartData}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={dateLabel}
                    fontSize={11} stroke="var(--muted)" />
                  <YAxis width={48} fontSize={11} stroke="var(--muted)"
                    domain={[0, 'auto']} />
<Tooltip
  contentStyle={tooltipStyle}
  labelFormatter={label => typeof label === 'string' ? dateLabel(label) : label}
/>                  <Line type="linear" dataKey={metric}
                    name={activeMetric.label} stroke="var(--primary)"
                    strokeWidth={3} dot={{ r: 4 }} connectNulls={false} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        )}

        {metric === 'volume' && <small className="muted">
          Logged volume = recorded weight × repetitions across sets.
        </small>}

        {metric === 'e1rm' && <small className="muted">
          Estimated strength from recorded weighted sets, not a measured maximum.
        </small>}
      </div>

{exercise?.category === 'Strength' && (
  <StrengthProgression
    key={selected}
    exerciseId={selected}
    workouts={workouts}
    sets={sets}
  />
)}
      <div className="panel gym-history">
        <div className="section-header">
          <h3><Clock size={17} /> Exercise History</h3>
          <span className="tag">{logs.length} sets</span>
        </div>

        {!recent.length ? (
          <div className="gym-empty">
            Complete a workout to start building your history.
          </div>
        ) : (
          <div className="gym-table-wrap">
            <table className="gym-table">
              <thead>
                <tr>
                  <th>Date</th><th>Set</th><th>Kg</th>
                  <th>Reps</th><th>RPE</th><th>RIR</th>
                  <th>Workout</th>
                </tr>
              </thead>
              <tbody>
                {recent.map(x => (
                  <tr key={x.id}>
                    <td>{dateLabel(x.date)}</td>
                    <td>{x.setNumber}</td>
                    <td className={x.weight !== undefined && x.weight === best ? 'gym-pr' : ''}>
                      {x.weight ?? '—'}
                      {hasWeight && x.weight === best && <Trophy size={12} />}
                    </td>
                    <td>{x.reps ?? '—'}</td>
                    <td>{x.rpe ?? '—'}</td>
                    <td>{x.rir ?? '—'}</td>
                    <td>{workouts.find(w => w.id === x.workoutId)?.name ?? 'Workout'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="panel gym-history">
        <h3><Trophy size={18} /> Personal Records</h3>

        {exercises.filter(ex => sets.some(s =>
          s.exerciseId === ex.id && s.weight !== undefined
        )).map(ex => {
          const records = sets.filter(s => s.exerciseId === ex.id);

          return (
            <div className="gym-record" key={ex.id}>
              <Dumbbell size={19} />
              <div>
                <strong>{ex.name}</strong>
                <small>{records.length} recorded sets</small>
              </div>
              <strong className="gym-pr">{format(maxWeight(records))} kg</strong>
            </div>
          );
        })}

        {!sets.some(x => x.weight !== undefined) &&
          <div className="gym-empty">Your personal records will appear here.</div>}
      </div>
    </div>
  );
}