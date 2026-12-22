import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Check, Clock, Dumbbell, SkipForward, Trophy, RotateCcw } from 'lucide-react';
import { get, getAll, save, newId } from '../../db';
import { workoutService } from '../../services/workoutService';
import { seedExercises } from '../exercises/seed';
import { seedWorkoutTemplates } from '../../data/workouts';
import type { Exercise } from '../../types/exercise';
import type { Workout, WorkoutTemplate, WorkoutSet } from '../../types/workout';
import ExerciseDemo from '../../components/ExerciseDemo';
import '../../styles/liveWorkout.css';

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

type Values = {
  weight: string; reps: string; duration: string;
  distance: string; rpe: string; rir: string; notes: string;
};

const emptyValues: Values = {
  weight: '', reps: '', duration: '',
  distance: '', rpe: '', rir: '', notes: ''
};

const numeric = (v: string) => v.trim() === '' ? undefined : Number(v);

export default function LiveWorkout() {
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [sets, setSets] = useState<WorkoutSet[]>([]);
  const [history, setHistory] = useState<WorkoutSet[]>([]);
  const [selected, setSelected] = useState('');
  const [values, setValues] = useState<Values>(emptyValues);
  const [restUntil, setRestUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [timerStart, setTimerStart] = useState(0);
  const [timerMs, setTimerMs] = useState(0);
  const [sessionRpe, setSessionRpe] = useState('');
  const [sessionNotes, setSessionNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [finished, setFinished] = useState(false);
  const lock = useRef(false);

  useEffect(() => {
    Promise.all([seedExercises(), seedWorkoutTemplates()])
      .then(async () => {
        const [tpl, ex, workouts, allSets] = await Promise.all([
          workoutService.templates(),
          getAll<Exercise>('exercises'),
          workoutService.workouts(),
          workoutService.sets()
        ]);

        setTemplates(tpl.filter(x => x.exercises.length > 0));
        setExercises(ex);
        setHistory(allSets);

        const active = workouts.filter(x => x.status === 'in-progress')
          .sort((a, b) => (b.startedAt ?? '').localeCompare(a.startedAt ?? ''))[0];

        if (active) {
          setWorkout(active);
          setSets(allSets.filter(x => x.workoutId === active.id));
          setRestUntil(Number(localStorage.getItem(`rest-${active.id}`)) || 0);
        }
      })
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const tasks = (workout?.exercises ?? [])
    .slice().sort((a, b) => a.order - b.order)
    .flatMap(item => Array.from({ length: item.sets }, (_, i) => ({
      item, setNumber: i + 1,
      key: `${workout?.id}:${item.id}:${i + 1}`
    })));

  const current = tasks.find(t => !sets.some(s =>
    s.workoutExerciseId === t.item.id && s.setNumber === t.setNumber));

  const item = current?.item;
  const exercise = exercises.find(x => x.id === item?.exerciseId);
  const measures = exercise?.measurementTypes ?? ['reps'];
  const hasDuration = measures.includes('duration') || item?.duration !== undefined;
  const completed = sets.filter(x => x.completed).length;
  const progress = tasks.length ? Math.round(sets.length / tasks.length * 100) : 0;
  const rest = Math.max(0, Math.ceil((restUntil - now) / 1000));
  const elapsed = workout?.startedAt
    ? Math.max(0, Math.floor((now - Date.parse(workout.startedAt)) / 1000)) : 0;

  const setSeconds = Math.floor(
    (timerMs + (timerStart ? Math.max(0, now - timerStart) : 0)) / 1000
  );

  const previous = history.filter(x =>
    x.exerciseId === exercise?.id &&
    x.workoutId !== workout?.id && x.completed)
    .sort((a, b) => b.date.localeCompare(a.date) ||
      (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))[0];

  useEffect(() => {
    setValues({
      ...emptyValues,
      weight: item?.weight?.toString() ?? '',
      reps: item?.reps?.toString() ?? '',
      duration: item?.duration?.toString() ?? '',
      distance: item?.distance?.toString() ?? ''
    });
    setTimerStart(0);
    setTimerMs(0);
  }, [current?.key, item?.weight, item?.reps, item?.duration, item?.distance]);

  const toggleTimer = () => {
    const t = Date.now();
    setNow(t);
    if (timerStart) {
      setTimerMs(ms => ms + Math.max(0, t - timerStart));
      setTimerStart(0);
    } else if (!rest) setTimerStart(t);
  };

  const resetTimer = () => {
    setTimerStart(0);
    setTimerMs(0);
  };

  const useTimer = () => {
    const t = Date.now();
    const seconds = Math.floor(
      (timerMs + (timerStart ? Math.max(0, t - timerStart) : 0)) / 1000
    );
    setTimerStart(0);
    setTimerMs(seconds * 1000);
    setNow(t);
    setValues(v => ({ ...v, duration: String(seconds) }));
  };

  const perform = async (action: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try { await action(); }
    catch (e) { setError(String(e)); }
    finally { lock.current = false; setBusy(false); }
  };

  const start = () => perform(async () => {
    const template = templates.find(x => x.id === selected);
    if (!template || workout) return;

    const active: Workout = {
      id: newId(), templateId: template.id, name: template.name,
      date: today(), status: 'in-progress',
      startedAt: new Date().toISOString(),
      exercises: structuredClone(template.exercises)
    };

    await workoutService.saveWorkout(active);
    setWorkout(active);
    setSets([]);
    setFinished(false);
    setSessionRpe('');
    setSessionNotes('');
    setRestUntil(0);
    setNow(Date.now());
    resetTimer();
  });

  const setRest = (seconds: number) => {
    const until = seconds > 0 ? Date.now() + seconds * 1000 : 0;
    setNow(Date.now());
    setRestUntil(until);
    if (workout) localStorage.setItem(`rest-${workout.id}`, String(until));
  };

  const logSet = (success: boolean) => perform(async () => {
    if (!workout || !current || rest > 0) return;

    const metrics = {
      weight: numeric(values.weight), reps: numeric(values.reps),
      duration: numeric(values.duration), distance: numeric(values.distance),
      rpe: numeric(values.rpe), rir: numeric(values.rir)
    };

    if (success) {
      if (Object.values(metrics).some(v =>
        v !== undefined && (!Number.isFinite(v) || v < 0)))
        throw new Error('Enter valid non-negative values.');

      if ((metrics.rpe ?? 0) > 10 || (metrics.rir ?? 0) > 10)
        throw new Error('RPE and RIR must be between 0 and 10.');

      if (metrics.reps !== undefined && !Number.isInteger(metrics.reps))
        throw new Error('Repetitions must be a whole number.');
    }

    const record: WorkoutSet = {
      id: current.key, workoutId: workout.id,
      exerciseId: current.item.exerciseId,
      workoutExerciseId: current.item.id,
      date: workout.date, setNumber: current.setNumber,
      completed: success,
      ...(success ? metrics : {}),
      notes: success ? values.notes : 'Skipped'
    };

    await workoutService.saveSet(record);
    setSets(prev => [...prev.filter(x => x.id !== record.id), record]);
    setRest(success && sets.length + 1 < tasks.length ? current.item.rest : 0);
    resetTimer();
  });

  const undo = () => perform(async () => {
    const latest = [...tasks].reverse()
      .map(t => sets.find(s => s.workoutExerciseId === t.item.id &&
        s.setNumber === t.setNumber)).find(Boolean);

    if (!latest) return;
    await workoutService.deleteSet(latest.id);
    setSets(prev => prev.filter(x => x.id !== latest.id));
    setRest(0);
    resetTimer();
  });

  const finish = () => perform(async () => {
    if (!workout) return;
    const rpe = Number(sessionRpe);

    if (sessionRpe.trim() === '' || !Number.isFinite(rpe) || rpe < 0 || rpe > 10)
      throw new Error('Enter your session RPE between 0 and 10.');

    if (current && !window.confirm('Finish with unfinished sets?')) return;

    await workoutService.completeWorkout(workout, rpe, sessionNotes);

    if (workout.calendarId) {
      try {
        const event = await get('calendar', workout.calendarId);
        if (event) await save('calendar', { ...event, status: 'completed' });
      } catch (e) {
        setError('Workout saved, but calendar update failed: ' + String(e));
      }
    }

    localStorage.removeItem(`rest-${workout.id}`);
    setHistory(prev => [...prev.filter(x => x.workoutId !== workout.id), ...sets]);
    setWorkout(null);
    setRestUntil(0);
    setFinished(true);
    resetTimer();
  });

  if (loading) return <div className="panel">Loading workouts...</div>;

  return (
    <div className="live-page">
      <h1 className="page-title">Live Workout</h1>

      {error && <div className="live-error" role="alert">{error}</div>}

      {finished && <div className="panel live-success">
        <Trophy size={35} />
        <h2>Workout completed!</h2>
        <p>{completed} sets completed. Your performance has been saved.</p>
      </div>}

      {!workout ? (
        <div className="panel live-start">
          <Dumbbell size={35} />
          <h2>Start a workout</h2>

          <select value={selected} onChange={e => setSelected(e.target.value)}>
            <option value="">Select workout...</option>
            {templates.map(x => <option key={x.id} value={x.id}>
              {x.name} · {x.duration} min
            </option>)}
          </select>

          <button className="btn btn-primary" disabled={!selected || busy} onClick={start}>
            <Play size={18} /> Start workout
          </button>
        </div>
      ) : <>
        <div className="panel live-overview">
          <div className="live-heading">
            <h2>{workout.name}</h2>
            <span><Clock size={16} /> {formatTime(elapsed)}</span>
          </div>
          <div className="live-progress">
            <div style={{ width: `${progress}%` }} />
          </div>
          <div className="live-heading muted">
            <span>{sets.length}/{tasks.length} sets processed</span>
            <span>{progress}%</span>
          </div>
          <small>{completed} completed · {sets.length - completed} skipped</small>
        </div>

        {rest > 0 && <div className="panel live-rest">
          <Clock size={20} />
          <span>REST TIMER</span>
          <strong>{formatTime(rest)}</strong>
          <button className="btn" onClick={() => setRest(0)}>
            <SkipForward size={15} /> Skip rest
          </button>
        </div>}

        {current && item && <div className="panel live-exercise">
          <div className="live-heading">
            <span className="tag">{item.block}</span>
            <span className="muted">Set {current.setNumber}/{item.sets}</span>
          </div>

          <h2>{exercise?.name ?? item.exerciseId}</h2>
          <p className="muted">{exercise?.equipment}</p>

          <div className="live-training-grid">
            <div className="live-media">
              <ExerciseDemo exercise={exercise} />
            </div>

            <div className="live-metrics">
              <div className="live-set-timer">
                <div className="live-heading">
                  <span className="muted"><Clock size={16} /> Set timer</span>
                  <strong className="live-timer-value">
                    {formatTime(setSeconds)}
                  </strong>
                </div>

                <div className="live-timer-actions">
                  <button className="btn btn-primary"
                    disabled={busy || rest > 0} onClick={toggleTimer}>
                    {timerStart ? <Pause size={15} /> : <Play size={15} />}
                    {timerStart ? 'Pause' : setSeconds ? 'Resume' : 'Start'}
                  </button>

                  <button className="btn" disabled={busy} onClick={resetTimer}>
                    <RotateCcw size={15} /> Reset
                  </button>

                  {hasDuration && <button className="btn"
                    disabled={busy || (setSeconds === 0 && !timerStart)}
                    onClick={useTimer}>Use time</button>}
                </div>
              </div>

              <div className="live-inputs">
                {([
                  ['weight', 'Weight (kg)', measures.includes('weight') || item.weight !== undefined],
                  ['reps', 'Repetitions', measures.includes('reps') || item.reps !== undefined],
                  ['duration', 'Duration (sec)', hasDuration],
                  ['distance', 'Distance (m)', measures.includes('distance') || item.distance !== undefined],
                  ['rpe', 'RPE (0–10)', true],
                  ['rir', 'RIR (0–10)', measures.includes('weight') || item.rir !== undefined]
                ] as const).filter(x => x[2]).map(([key, label]) => (
                  <label key={key}>{label}
                    <input type="number" min="0"
                      max={key === 'rpe' || key === 'rir' ? 10 : undefined}
                      step={key === 'weight' || key === 'duration' ? 0.1 : 1}
                      value={values[key]}
                      onChange={e => setValues(prev => ({ ...prev, [key]: e.target.value }))} />
                  </label>
                ))}
              </div>

              {item.perSide && <small className="muted">Record repetitions per side.</small>}

              <button className="btn btn-primary live-main-btn"
                disabled={busy || rest > 0} onClick={() => logSet(true)}>
                <Check size={19} /> Complete set
              </button>

              <div className="live-actions">
                <button className="btn" disabled={busy || rest > 0}
                  onClick={() => logSet(false)}>
                  <SkipForward size={16} /> Skip set
                </button>

                <button className="btn" disabled={busy || !sets.length} onClick={undo}>
                  <RotateCcw size={16} /> Undo last
                </button>
              </div>
            </div>
          </div>

          <div className="live-previous">
            <small>PREVIOUS PERFORMANCE</small>
            <strong>{previous ? [
              previous.weight !== undefined ? `${previous.weight} kg` : '',
              previous.reps !== undefined ? `${previous.reps} reps` : '',
              previous.duration !== undefined ? `${previous.duration} sec` : '',
              previous.distance !== undefined ? `${previous.distance} m` : ''
            ].filter(Boolean).join(' · ') || 'Recorded set' : 'No previous records'}</strong>
          </div>

          <details className="live-instructions">
            <summary>Exercise instructions & notes</summary>
            <p>{exercise?.instructions}</p>
            {exercise?.coachingCues?.map((cue, i) => <p key={i}>• {cue}</p>)}
            {item.notes && <p className="live-note">{item.notes}</p>}
            <textarea rows={2} placeholder="Set notes..." value={values.notes}
              onChange={e => setValues(prev => ({ ...prev, notes: e.target.value }))} />
          </details>
        </div>}

        {!current && <div className="panel live-success">
          <Trophy size={30} />
          <h2>All sets processed!</h2>
          <button className="btn" onClick={undo} disabled={busy || !sets.length}>
            <RotateCcw size={15} /> Undo last set
          </button>
        </div>}

        <div className="panel live-finish">
          <h3>Finish workout</h3>

          <label>Session RPE (0–10)
            <input type="number" min="0" max="10" step="1"
              value={sessionRpe} onChange={e => setSessionRpe(e.target.value)} />
          </label>

          <textarea rows={3} placeholder="How did the session feel?"
            value={sessionNotes} onChange={e => setSessionNotes(e.target.value)} />

          <button className="btn btn-primary live-main-btn"
            disabled={busy || !sessionRpe} onClick={finish}>
            <Check size={18} /> Finish & save workout
          </button>
        </div>
      </>}
    </div>
  );
}