import { useEffect, useMemo, useState } from 'react';
import { Search, Heart, Dumbbell, Zap, Footprints, Activity, Move, StretchHorizontal, Shield, Target, Moon, Plus, X, PlayCircle, Pencil, Save, Trash2, ArrowUpRight, SlidersHorizontal } from 'lucide-react';
import { getAll, save, remove, newId } from '../../db';
import { seedExercises } from '../exercises/seed';
import type { Exercise, ExerciseCategory } from '../../types/exercise';
import '../../styles/exercises.css';
import ExerciseDemo from '../../components/ExerciseDemo';

const categories = [
  { name: 'Strength', icon: Dumbbell, color: '#91ce63' },
  { name: 'Power', icon: Zap, color: '#eab75c' },
  { name: 'Speed', icon: Footprints, color: '#75b5ed' },
  { name: 'Endurance', icon: Activity, color: '#ef8585' },
  { name: 'Agility', icon: Move, color: '#ae94e6' },
  { name: 'Mobility', icon: StretchHorizontal, color: '#dc91b5' },
  { name: 'Core', icon: Shield, color: '#65b9b1' },
  { name: 'Technical', icon: Target, color: '#76b4db' },
  { name: 'Injury Prevention', icon: Shield, color: '#b5c77a' },
  { name: 'Recovery', icon: Moon, color: '#9eafa3' }
] as const;

const blank = (): Exercise => ({
  id: newId(), name: '', category: 'Strength', equipment: '',
  muscles: '', difficulty: 'Beginner', instructions: '',
  trainingGoal: '', favorite: false, custom: true
});

const validUrl = (value?: string) => {
  try { return value && new URL(value).protocol === 'https:' ? value : undefined; }
  catch { return undefined; }
};

export default function ExerciseLibrary() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [subcategory, setSubcategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [equipment, setEquipment] = useState('All');
  const [favorites, setFavorites] = useState(false);
  const [filters, setFilters] = useState(false);
  const [selected, setSelected] = useState<Exercise | null>(null);
  const [draft, setDraft] = useState<Exercise | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    try { setExercises(await getAll<Exercise>('exercises')); }
    catch (e) { setError(String(e)); }
  };

  useEffect(() => {
    seedExercises().then(load).catch(e => setError(String(e))).finally(() => setLoading(false));
  }, []);

  const equipmentOptions = useMemo(() =>
    [...new Set(exercises.flatMap(e => e.equipment.split(',').map(v => v.trim()).filter(Boolean)))].sort(), [exercises]);

  const subcategories = useMemo(() =>
    [...new Set(exercises.filter(e => category === 'All' || e.category === category)
      .map(e => e.subcategory).filter((v): v is string => !!v))].sort(), [exercises, category]);

  const filtered = useMemo(() => exercises.filter(e =>
    (category === 'All' || e.category === category) &&
    (subcategory === 'All' || e.subcategory === subcategory) &&
    (difficulty === 'All' || e.difficulty === difficulty) &&
    (equipment === 'All' || e.equipment.split(',').map(v => v.trim()).includes(equipment)) &&
    (!favorites || e.favorite) &&
    `${e.name} ${e.muscles} ${e.equipment} ${e.trainingGoal ?? ''}`.toLowerCase().includes(search.toLowerCase())
  ), [exercises, category, subcategory, difficulty, equipment, favorites, search]);

  const update = (patch: Partial<Exercise>) => setDraft(d => d ? { ...d, ...patch } : null);

  const favorite = async (e: Exercise) => {
    try {
      const updated = await save('exercises', { ...e, favorite: !e.favorite });
      setExercises(prev => prev.map(item => item.id === e.id ? updated : item));
      setSelected(prev => prev?.id === e.id ? updated : prev);
    } catch (e) { setError(String(e)); }
  };

  const persist = async () => {
    if (!draft?.name.trim()) return;
    if ([draft.videoUrl, draft.imageUrl].some(v => v && !validUrl(v))) {
      setError('Please use valid HTTPS image and video URLs.'); return;
    }
    try {
      await save('exercises', { ...draft, name: draft.name.trim() });
      setDraft(null); setSelected(null); setError(''); await load();
    } catch (e) { setError(String(e)); }
  };

  const deleteExercise = async (e: Exercise) => {
    if (!e.custom || !window.confirm('Delete this custom exercise?')) return;
    try { await remove('exercises', e.id); setSelected(null); await load(); }
    catch (e) { setError(String(e)); }
  };

  const reset = () => {
    setSearch(''); setCategory('All'); setSubcategory('All');
    setDifficulty('All'); setEquipment('All'); setFavorites(false);
  };

  if (loading) return <p className="muted">Loading exercise library...</p>;

  return (
    <section className="exercise-page">
      <div className="section-header">
        <div><span className="exercise-eyebrow">BUILD YOUR PERFORMANCE</span><h1 className="page-title">Exercise Library</h1></div>
        <button className="btn btn-primary" onClick={() => setDraft(blank())}><Plus size={17} /> Add</button>
      </div>

      <div className="library-hero">
        <div><span>YOUR TRAINING TOOLBOX</span><h2>Train with purpose.</h2><p>Strength, speed, technique and performance.</p></div>
        <div className="library-count"><strong>{exercises.length}</strong><small>EXERCISES</small></div>
      </div>

      <div className="exercise-search">
        <Search size={19} />
        <input placeholder="Search exercises, muscles, goals..." value={search} onChange={e => setSearch(e.target.value)} />
        <button className={`icon-btn ${favorites ? 'favorite-active' : ''}`} onClick={() => setFavorites(!favorites)} aria-label="Favorites"><Heart size={20} fill={favorites ? 'currentColor' : 'none'} /></button>
        <button className="icon-btn" onClick={() => setFilters(!filters)} aria-label="Filters" aria-expanded={filters}><SlidersHorizontal size={19} /></button>
      </div>

      <div className="category-grid">
        {categories.map(({ name, icon: Icon, color }) => (
          <button key={name} className={`category-card ${category === name ? 'active' : ''}`}
            onClick={() => { setCategory(category === name ? 'All' : name); setSubcategory('All'); }}>
            <Icon size={22} style={{ color }} />
            <strong>{name}</strong>
            <small>{exercises.filter(e => e.category === name).length} exercises</small>
          </button>
        ))}
      </div>

      {filters && (
        <div className="panel exercise-filter-panel">
          <label>Subcategory<select value={subcategory} onChange={e => setSubcategory(e.target.value)}>{['All', ...subcategories].map(v => <option key={v}>{v}</option>)}</select></label>
          <label>Difficulty<select value={difficulty} onChange={e => setDifficulty(e.target.value)}>{['All', 'Beginner', 'Intermediate', 'Advanced'].map(v => <option key={v}>{v}</option>)}</select></label>
          <label>Equipment<select value={equipment} onChange={e => setEquipment(e.target.value)}>{['All', ...equipmentOptions].map(v => <option key={v}>{v}</option>)}</select></label>
        </div>
      )}

      <div className="exercise-summary"><span>{filtered.length} exercises · {category}</span><button onClick={reset}>Clear filters</button></div>

      <div className="exercise-grid">
        {filtered.map(e => {
          const config = categories.find(c => c.name === e.category);
          const Icon = config?.icon ?? Dumbbell;
          return (
            <article className="exercise-card" key={e.id}>
              <div className="exercise-card-top">
                {validUrl(e.imageUrl) ? <img className="exercise-thumbnail" src={e.imageUrl} alt={e.name} loading="lazy" /> :
                  <div className="exercise-icon" style={{ color: config?.color }}><Icon size={30} /></div>}
                <button className={`icon-btn ${e.favorite ? 'favorite-active' : ''}`} onClick={() => favorite(e)} aria-label={`Favorite ${e.name}`}><Heart size={19} fill={e.favorite ? 'currentColor' : 'none'} /></button>
              </div>
              <button className="exercise-card-body" onClick={() => setSelected(e)}>
                <span className="exercise-category" style={{ color: config?.color }}>{e.subcategory ?? e.category}</span>
                <strong>{e.name}</strong><small>{e.muscles}</small>
                <span className="exercise-goal">{e.trainingGoal || e.category}</span>
                <div className="exercise-card-footer"><span>{e.difficulty}</span>{e.videoUrl ? <PlayCircle size={16} /> : <ArrowUpRight size={16} />}</div>
              </button>
            </article>
          );
        })}
      </div>

      {!filtered.length && <div className="panel exercise-empty">No exercises found.</div>}
      {error && <p role="alert">{error}</p>}

      {selected && !draft && (
        <div className="exercise-overlay" onClick={() => setSelected(null)}>
          <div className="panel exercise-modal" role="dialog" aria-modal="true" aria-label="Exercise details" onClick={e => e.stopPropagation()}>
            <div className="section-header"><span className="tag">{selected.category}</span><button className="icon-btn" onClick={() => setSelected(null)} aria-label="Close"><X size={20} /></button></div>
            {validUrl(selected.imageUrl) ? <img className="exercise-detail-image" src={selected.imageUrl} alt={selected.name} /> :
              <div className="exercise-detail-icon"><Dumbbell size={44} /></div>}
            <h2>{selected.name}</h2>
            <div className="tags"><span className="tag">{selected.difficulty}</span><span className="tag">{selected.equipment}</span><span className="tag">{selected.trainingLoad ?? 'Unspecified'} Load</span></div>
            <h3>Training Goal</h3><p>{selected.trainingGoal || 'Not specified'}</p>
            <h3>Target Muscles</h3><p>{selected.muscles}</p>
            <h3>Instructions</h3><p>{selected.instructions}</p>
          {selected.coachingCues?.length ? <>
  <h3>Coaching Cues</h3>
  {selected.coachingCues.map(v => <p key={v}>• {v}</p>)}
</> : null}

{selected.commonMistakes?.length ? <>
  <h3>Common Mistakes</h3>
  {selected.commonMistakes.map(v => <p key={v}>• {v}</p>)}
</> : null} 
            {selected.prerequisites?.length ? <><h3>Prerequisites</h3>{selected.prerequisites.map(v => <p key={v}>• {v}</p>)}</> : null}
            {selected.footballTransfer && <><h3>Football Transfer</h3><p>{selected.footballTransfer}</p></>}
            <ExerciseDemo exercise={selected} />
            {!validUrl(selected.videoUrl) && (
  <a
    className="btn"
    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
      `${selected.name} ${
        selected.category === 'Technical'
          ? 'football drill'
          : 'exercise'
      } proper technique demonstration`
    )}`}
    target="_blank"
    rel="noopener noreferrer"
  >
    <PlayCircle size={16} />
    Find video demonstration
  </a>
)}
            <div className="exercise-detail-actions">
              <button className="btn" onClick={() => favorite(selected)}><Heart size={16} /> {selected.favorite ? 'Remove favorite' : 'Favorite'}</button>
              <button className="btn" onClick={() => setDraft({ ...selected })}><Pencil size={16} /> Edit</button>
              {selected.custom && <button className="btn delete-btn" onClick={() => deleteExercise(selected)}><Trash2 size={16} /></button>}
            </div>
          </div>
        </div>
      )}

      {draft && (
        <div className="exercise-overlay" onClick={() => setDraft(null)}>
          <div className="panel exercise-modal" role="dialog" aria-modal="true" aria-label="Exercise editor" onClick={e => e.stopPropagation()}>
            <div className="section-header"><h3>Exercise Editor</h3><button className="icon-btn" onClick={() => setDraft(null)} aria-label="Close"><X size={20} /></button></div>
            <form className="exercise-form" onSubmit={e => { e.preventDefault(); void persist(); }}>
              {([['name', 'Name'], ['subcategory', 'Subcategory'], ['equipment', 'Equipment'], ['muscles', 'Muscles'], ['trainingGoal', 'Training Goal'], ['footballTransfer', 'Football Transfer'], ['imageUrl', 'Image URL'], ['videoUrl', 'Video URL']] as const).map(([key, label]) => (
                <label key={key}>{label}<input required={key === 'name'} value={draft[key] ?? ''} onChange={e => update({ [key]: e.target.value })} /></label>
              ))}
              <label>Category<select value={draft.category} onChange={e => update({ category: e.target.value as ExerciseCategory })}>{categories.map(c => <option key={c.name}>{c.name}</option>)}</select></label>
              <label>Difficulty<select value={draft.difficulty} onChange={e => update({ difficulty: e.target.value as Exercise['difficulty'] })}>{['Beginner', 'Intermediate', 'Advanced'].map(v => <option key={v}>{v}</option>)}</select></label>
              <label>Instructions<textarea rows={4} value={draft.instructions} onChange={e => update({ instructions: e.target.value })} /></label>
              <button className="btn btn-primary" type="submit"><Save size={17} /> Save exercise</button>
            </form>
            {error && <p role="alert">{error}</p>}
          </div>
        </div>
      )}
    </section>
  );
}