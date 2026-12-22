import { useEffect, useState } from 'react';
import { Plus, Search, Dumbbell, Clock, Save, Copy, Trash2, ArrowUp, ArrowDown, X, Layers, MapPin, Pencil, Star } from 'lucide-react';
import { getAll, newId } from '../../db';
import { seedExercises } from '../exercises/seed';
import { seedWorkoutTemplates } from '../../data/workouts';
import { workoutService } from '../../services/workoutService';
import type { Exercise } from '../../types/exercise';
import type { WorkoutTemplate, WorkoutExercise, WorkoutCategory, WorkoutLocation, WorkoutIntensity, ExerciseBlock } from '../../types/workout';
import '../../styles/workouts.css';
import { NavLink } from 'react-router-dom';

const categories: WorkoutCategory[] = [
  'Strength', 'Hypertrophy', 'Power', 'Speed', 'Endurance',
  'Agility', 'Technical', 'Mobility', 'Core', 'Recovery', 'Prevention', 'Mixed'
];

const blocks: ExerciseBlock[] = ['Warm-up', 'Main', 'Finisher', 'Cool-down'];
const locations: WorkoutLocation[] = ['Gym', 'Home', 'Pitch', 'Anywhere'];
const intensities: WorkoutIntensity[] = ['Low', 'Moderate', 'High'];

const emptyTemplate = (): WorkoutTemplate => ({
  id: newId(), name: '', description: '', category: 'Strength',
  location: 'Gym', intensity: 'Low', duration: 0,
  exercises: [], goals: [], favorite: false, custom: true
});

export default function WorkoutBuilder() {
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [draft, setDraft] = useState<WorkoutTemplate | null>(null);
  const [search, setSearch] = useState('');
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [favorites, setFavorites] = useState(false);
  const [picker, setPicker] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const refresh = async () => setTemplates(await workoutService.templates());

  useEffect(() => {
    Promise.all([seedExercises(), seedWorkoutTemplates()])
      .then(async () => {
        await refresh();
        setExercises(await getAll<Exercise>('exercises'));
      })
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  const update = (values: Partial<WorkoutTemplate>) =>
    setDraft(prev => prev ? { ...prev, ...values } : prev);

  const updateExercise = (id: string, values: Partial<WorkoutExercise>) =>
    setDraft(prev => prev ? {
      ...prev, exercises: prev.exercises.map(x => x.id === id ? { ...x, ...values } : x)
    } : prev);

  const addExercise = (exercise: Exercise) => {
    setDraft(prev => prev ? {
      ...prev, exercises: [...prev.exercises, {
        id: newId(), exerciseId: exercise.id,
        order: prev.exercises.length, block: 'Main',
        sets: 1, rest: 0
      }]
    } : prev);
    setPicker(false);
    setExerciseSearch('');
  };

  const removeExercise = (id: string) =>
    setDraft(prev => prev ? {
      ...prev, exercises: prev.exercises.filter(x => x.id !== id)
    } : prev);

  const moveExercise = (index: number, direction: number) => {
    setDraft(prev => {
      if (!prev) return prev;
      const list = [...prev.exercises], target = index + direction;
      if (target < 0 || target >= list.length) return prev;
      [list[index], list[target]] = [list[target], list[index]];
      return { ...prev, exercises: list.map((x, i) => ({ ...x, order: i })) };
    });
  };

  const saveTemplate = async () => {
    if (!draft || !draft.name.trim()) {
      setError('Workout name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await workoutService.saveTemplate({
        ...draft, name: draft.name.trim(),
        exercises: draft.exercises.map((x, i) => ({ ...x, order: i }))
      });
      await refresh();
      setDraft(null);
      setPicker(false);
    } catch (e) { setError(String(e)); }
    finally { setSaving(false); }
  };

  const toggleFavorite = async (item: WorkoutTemplate) => {
    try {
      await workoutService.saveTemplate({ ...item, favorite: !item.favorite });
      await refresh();
    } catch (e) { setError(String(e)); }
  };

  const duplicate = async (item: WorkoutTemplate) => {
    try {
      await workoutService.duplicateTemplate(item);
      await refresh();
    } catch (e) { setError(String(e)); }
  };

  const deleteTemplate = async (item: WorkoutTemplate) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await workoutService.deleteTemplate(item.id);
      await refresh();
    } catch (e) { setError(String(e)); }
  };

  const visible = templates.filter(x =>
    `${x.name} ${x.description}`.toLowerCase().includes(search.toLowerCase()) &&
    (category === 'All' || x.category === category) &&
    (!favorites || x.favorite)
  );

  const available = exercises.filter(x =>
    `${x.name} ${x.category} ${x.equipment}`.toLowerCase().includes(exerciseSearch.toLowerCase())
  );

  const closeEditor = () => {
    setDraft(null);
    setPicker(false);
    setError('');
  };

  return (
    <div className="workouts-page">
      <div className="section-header">
        <div>
          <span className="wb-eyebrow">TRAIN SMARTER</span>
          <h1 className="page-title">Workout Programs</h1>
          <span className="muted">Build, organize and personalize your training.</span>
        </div>
        <NavLink to="/workout" className="btn">
            Start Workout
      </NavLink>
        <button className="btn btn-primary" onClick={() => setDraft(emptyTemplate())}>
          <Plus size={17} /> New workout
        </button>
      </div>

      {error && <div className="wb-error">{error}</div>}

      <div className="wb-stats">
        {[
          [Layers, templates.length, 'Templates'],
          [Dumbbell, exercises.length, 'Exercises'],
          [Star, templates.filter(x => x.favorite).length, 'Favorites'],
          [Save, templates.filter(x => x.exercises.length > 0).length, 'Configured']
        ].map(([Icon, value, label]) => {
          const StatIcon = Icon as typeof Layers;
          return (
            <div className="panel wb-stat" key={String(label)}>
              <StatIcon size={20} />
              <strong>{String(value)}</strong>
              <span>{String(label)}</span>
            </div>
          );
        })}
      </div>

      <div className="wb-toolbar">
        <div className="wb-search">
          <Search size={18} />
          <input placeholder="Search workouts..." value={search}
            onChange={e => setSearch(e.target.value)} />
        </div>
        <button className={`btn ${favorites ? 'btn-primary' : ''}`}
          onClick={() => setFavorites(!favorites)}>
          <Star size={16} /> Favorites
        </button>
      </div>

      <div className="wb-categories">
        {['All', ...categories].map(c => (
          <button key={c} className={category === c ? 'active' : ''}
            onClick={() => setCategory(c)}>{c}</button>
        ))}
      </div>

      {loading ? <div className="panel">Loading workouts...</div> : (
        <div className="wb-grid">
          {visible.map(item => (
            <article className="panel wb-card" key={item.id}>
              <div className="wb-card-top">
                <div className="wb-card-icon"><Dumbbell size={23} /></div>
                <span className="tag">{item.category}</span>
                <button className={`wb-icon ${item.favorite ? 'selected' : ''}`}
                  aria-label="Toggle favorite" onClick={() => toggleFavorite(item)}>
                  <Star size={19} fill={item.favorite ? 'currentColor' : 'none'} />
                </button>
              </div>

              <h3>{item.name}</h3>
              <p>{item.description}</p>

              <div className="wb-details">
                <span><MapPin size={14} /> {item.location}</span>
                <span><Clock size={14} /> {item.duration || '—'} min</span>
                <span><Layers size={14} /> {item.exercises.length} exercises</span>
              </div>

              <div className="wb-status">
                <span className={`wb-dot ${item.exercises.length ? 'ready' : ''}`} />
                {item.exercises.length ? 'Configured' : 'Not configured'}
              </div>

              <div className="wb-actions">
                <button className="btn" onClick={() => setDraft(structuredClone(item))}>
                  <Pencil size={14} /> Edit workout
                </button>
                <button className="wb-icon" aria-label="Duplicate"
                  onClick={() => duplicate(item)}><Copy size={17} /></button>
                {item.custom && <button className="wb-icon danger" aria-label="Delete"
                  onClick={() => deleteTemplate(item)}><Trash2 size={17} /></button>}
              </div>
            </article>
          ))}
          {!visible.length && <div className="panel muted">No workouts found.</div>}
        </div>
      )}

      {draft && (
        <div className="wb-backdrop">
          <section className="wb-editor" role="dialog" aria-modal="true" aria-label="Workout editor">
            <header className="wb-editor-header">
              <div>
                <span className="wb-eyebrow">WORKOUT BUILDER</span>
                <h2>{draft.name || 'New workout'}</h2>
              </div>
              <button className="wb-icon" onClick={closeEditor} aria-label="Close">
                <X size={23} />
              </button>
            </header>

            <div className="wb-editor-body">
              {error && <div className="wb-error">{error}</div>}

              <div className="wb-form">
                <label>Name
                  <input value={draft.name} onChange={e => update({ name: e.target.value })} />
                </label>
                <label>Category
                  <select value={draft.category}
                    onChange={e => update({ category: e.target.value as WorkoutCategory })}>
                    {categories.map(c => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label>Location
                  <select value={draft.location}
                    onChange={e => update({ location: e.target.value as WorkoutLocation })}>
                    {locations.map(x => <option key={x}>{x}</option>)}
                  </select>
                </label>
                <label>Intensity
                  <select value={draft.intensity}
                    onChange={e => update({ intensity: e.target.value as WorkoutIntensity })}>
                    {intensities.map(x => <option key={x}>{x}</option>)}
                  </select>
                </label>
                <label>Duration (min)
                  <input type="number" min="0" value={draft.duration}
                    onChange={e => update({ duration: Math.max(0, +e.target.value) })} />
                </label>
                <label className="wb-wide">Description
                  <textarea rows={2} value={draft.description}
                    onChange={e => update({ description: e.target.value })} />
                </label>
              </div>

              <div className="section-header">
                <h3>Exercises ({draft.exercises.length})</h3>
                <button className="btn btn-primary" onClick={() => setPicker(!picker)}>
                  <Plus size={16} /> Add exercise
                </button>
              </div>

              {picker && (
                <div className="wb-picker">
                  <div className="wb-search">
                    <Search size={17} />
                    <input autoFocus placeholder="Search exercise library..."
                      value={exerciseSearch} onChange={e => setExerciseSearch(e.target.value)} />
                  </div>
                  <div className="wb-picker-list">
                    {available.map(x => (
                      <button key={x.id} onClick={() => addExercise(x)}>
                        <div><strong>{x.name}</strong><small>{x.category} · {x.equipment}</small></div>
                        <Plus size={18} />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!draft.exercises.length && (
                <div className="wb-empty">Add exercises to start building your workout.</div>
              )}

              {draft.exercises.map((item, index) => {
                const exercise = exercises.find(x => x.id === item.exerciseId);
                const measures = exercise?.measurementTypes ?? ['reps'];
                return (
                  <div className="wb-exercise" key={item.id}>
                    <div className="wb-exercise-header">
                      <span className="wb-number">{index + 1}</span>
                      <div>
                        <strong>{exercise?.name ?? item.exerciseId}</strong>
                        <small>{exercise?.category} · {exercise?.equipment}</small>
                      </div>
                      <button className="wb-icon" disabled={index === 0}
                        aria-label="Move up" onClick={() => moveExercise(index, -1)}><ArrowUp size={16} /></button>
                      <button className="wb-icon" disabled={index === draft.exercises.length - 1}
                        aria-label="Move down" onClick={() => moveExercise(index, 1)}><ArrowDown size={16} /></button>
                      <button className="wb-icon danger" aria-label="Remove"
                        onClick={() => removeExercise(item.id)}><Trash2 size={16} /></button>
                    </div>

                    <div className="wb-form wb-exercise-form">
                      <label>Block
                        <select value={item.block}
                          onChange={e => updateExercise(item.id, { block: e.target.value as ExerciseBlock })}>
                          {blocks.map(x => <option key={x}>{x}</option>)}
                        </select>
                      </label>

                      {([
                        ['sets', 'Sets', true],
                        ['reps', 'Reps', measures.includes('reps')],
                        ['weight', 'Weight (kg)', measures.includes('weight')],
                        ['duration', 'Duration (sec)', measures.includes('duration')],
                        ['distance', 'Distance (m)', measures.includes('distance')],
                        ['rest', 'Rest (sec)', true],
                        ['rir', 'RIR', measures.includes('weight')]
                      ] as const).filter(x => x[2]).map(([key, label]) => (
                        <label key={key}>{label}
                          <input type="number" min={key === 'sets' ? 1 : 0}
                            step={key === 'weight' ? 0.5 : 1}
                            value={item[key] ?? ''}
                            onChange={e => updateExercise(item.id, {
                              [key]: e.target.value === '' && key !== 'sets' && key !== 'rest'
                                ? undefined : Math.max(key === 'sets' ? 1 : 0, +e.target.value)
                            })} />
                        </label>
                      ))}

                      <label className="wb-wide">Notes
                        <input value={item.notes ?? ''} placeholder="Technique, tempo..."
                          onChange={e => updateExercise(item.id, { notes: e.target.value })} />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>

            <footer className="wb-editor-footer">
              <button className="btn" onClick={closeEditor}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={saveTemplate}>
                <Save size={17} /> {saving ? 'Saving...' : 'Save workout'}
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}