import { useEffect, useState } from 'react';
import { Trophy, Activity, MessageSquare, Video, Trash2 } from 'lucide-react';
import { getAll, save, remove } from '../../db';
import type { Row } from '../../db';
import '../../styles/wellness.css';

type Mode = 'matches' | 'matchReviews' | 'coachFeedback' | 'media';
type Field = { key: string; label: string; type?: string; options?: string[]; max?: number; required?: boolean };

const txt = (key: string, label: string, required = false): Field => ({ key, label, required });
const num = (key: string, label: string, max?: number): Field => ({ key, label, type: 'number', max });
const select = (key: string, label: string, options: string[]): Field => ({ key, label, options });
const rating = (key: string, label: string): Field => num(key, `${label} (0–10)`, 10);

const config: Record<Mode, { title: string; icon: typeof Trophy; fields: Field[] }> = {
  matches: { title: 'Match Schedule', icon: Trophy, fields: [
    txt('opponent', 'Opponent', true), num('round', 'Round'),
    { key: 'time', label: 'Kick-off', type: 'time' }, txt('venue', 'Venue'),
    select('home', 'Location', ['Home', 'Away']),
    select('status', 'Status', ['planned', 'completed', 'cancelled']),
    num('goalsFor', 'Goals For'), num('goalsAgainst', 'Goals Against')
  ] },
  matchReviews: { title: 'Match Analysis', icon: Activity, fields: [
    select('position', 'Position', ['CAM (10)', 'CM (8)', 'CDM (6)', 'LW', 'RW', 'Other']),
    num('minutes', 'Minutes'), num('goals', 'Goals'), num('assists', 'Assists'),
    num('shots', 'Shots'), num('shotsOnTarget', 'Shots on Target'),
    num('passes', 'Pass Attempts'), num('completedPasses', 'Completed Passes'),
    num('keyPasses', 'Key Passes'), num('duels', 'Duels'), num('duelsWon', 'Duels Won'),
    num('interceptions', 'Interceptions'), num('recoveries', 'Ball Recoveries'),
    rating('technical', 'Technique'), rating('tactical', 'Tactical Performance'),
    rating('physical', 'Physical Performance'), rating('confidence', 'Confidence'),
    rating('rpe', 'Session RPE'), rating('overall', 'Overall Performance')
  ] },
  coachFeedback: { title: 'Coach Feedback', icon: MessageSquare, fields: [
    txt('coach', 'Coach'), txt('strengths', 'Positive Feedback'),
    txt('weaknesses', 'Areas to Improve'), txt('action', 'Next Action'),
    select('status', 'Status', ['Open', 'In Progress', 'Completed'])
  ] },
  media: { title: 'Video Analysis', icon: Video, fields: [
    txt('title', 'Clip Title', true), { key: 'url', label: 'Video URL', type: 'url', required: true },
    txt('timestamp', 'Timestamp (mm:ss)'),
    select('focus', 'Focus', ['Passing', 'Scanning', 'Movement', 'Finishing', 'Defending', 'Duels', 'Decision Making'])
  ] }
};

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export default function MatchCenter({ mode }: { mode: Mode }) {
  return <Center key={mode} mode={mode} />;
}

function Center({ mode }: { mode: Mode }) {
  const { title, icon: Icon, fields } = config[mode];
  const [matches, setMatches] = useState<Row[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [reviews, setReviews] = useState<Row[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [matchId, setMatchId] = useState('');
  const [editing, setEditing] = useState('');
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [m, r, a] = await Promise.all([getAll('matches'), getAll(mode), getAll('matchReviews')]);
    setMatches(m.sort((a, b) => String(b.date).localeCompare(String(a.date))));
    setRows(r.filter(x => mode !== 'media' || x.category === 'match-analysis')
      .sort((a, b) => String(b.date).localeCompare(String(a.date))));
    setReviews(a);
  };

  useEffect(() => { load().catch(e => setError(String(e))); }, [mode]);

  const reset = () => { setEditing(''); setValues({}); setNotes(''); setMatchId(''); };
  const change = (key: string, value: string) => setValues(v => ({ ...v, [key]: value }));

  const edit = (r: Row) => {
    setEditing(r.id); setDate(String(r.date ?? today())); setNotes(String(r.notes ?? ''));
    setMatchId(String(r.matchId ?? ''));
    setValues(Object.fromEntries(fields.map(f => [f.key,
      f.key === 'home' ? (r.home ? 'Home' : 'Away') : String(r[f.key] ?? '')])));
  };

  const submit = async () => {
    try {
      setError('');
      const data = Object.fromEntries(fields.filter(f => (values[f.key] ?? '') !== '')
        .map(f => [f.key, f.type === 'number' ? Number(values[f.key]) : values[f.key]]));
      const old = rows.find(r => r.id === editing);
      const selectedMatch = matches.find(m => m.id === matchId);

      if (mode === 'matches') {
        if (matches.some(m => m.date === date && m.id !== editing))
          throw new Error('A match already exists on this date. Edit that match instead.');

        const id = editing || crypto.randomUUID();
        const calendar = await getAll('calendar');
        const candidates = calendar.filter(c => c.type === 'match' && c.date === (old?.date ?? date));
        const linked = calendar.find(c => c.id === old?.calendarId || c.matchId === id);
        if (!linked && candidates.length > 1) throw new Error('Multiple calendar events found for this match.');

        const event = linked ?? candidates[0];
        const calendarId = event?.id ?? `calendar-${id}`;
        const status = values.status || 'planned';

        await save('matches', { ...old, ...data, id, date, notes, calendarId,
          status, home: values.home !== 'Away' });
        await save('calendar', { ...event, id: calendarId, matchId: id, date,
          type: 'match', title: `vs ${values.opponent}`, time: values.time || '', status });

      } else {
        if (!selectedMatch) throw new Error('Select a match first.');
        if (mode === 'matchReviews') {
          if (Number(data.completedPasses) > Number(data.passes) ||
              Number(data.duelsWon) > Number(data.duels) ||
              Number(data.shotsOnTarget) > Number(data.shots))
            throw new Error('Check the successful attempts against total attempts.');
        }

        if (mode === 'media' && !/^https?:\/\//i.test(String(data.url)))
          throw new Error('Enter an HTTP or HTTPS video URL.');

        const existing = mode === 'matchReviews' ? rows.find(r => r.matchId === matchId) : old;
        await save(mode, { ...existing, ...data, id: editing || existing?.id || crypto.randomUUID(),
          date: mode === 'matchReviews' ? selectedMatch.date : date, matchId, notes,
          ...(mode === 'media' ? { category: 'match-analysis' } : {}) });
      }
      reset(); await load();
    } catch (e) { setError(String(e)); }
  };

  const deleteEntry = async (id: string) => {
    if (!confirm('Delete entry?')) return;
    try { await remove(mode, id); reset(); await load(); }
    catch (e) { setError(String(e)); }
  };

  const totals = (key: string) => reviews.reduce((sum, r) => sum + Number(r[key] || 0), 0);
  const opponent = (id: unknown) => String(matches.find(m => m.id === id)?.opponent ?? 'Match');

  return (
    <div className="wellness-page">
      <h1 className="page-title"><Icon size={24} /> {title}</h1>

      {(mode === 'matches' || mode === 'matchReviews') && <div className="metric-grid">
        {[['Reviewed Matches', reviews.length], ['Minutes', totals('minutes')],
          ['Goals', totals('goals')], ['Assists', totals('assists')]].map(([label, value]) =>
          <div className="metric-card" key={label}><span className="muted">{label}</span><strong>{value}</strong></div>)}
      </div>}

      <form className="panel" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <h3>{editing ? 'Edit Entry' : 'New Entry'}</h3>
        <div className="wellness-grid">
          <label>Date<input type="date" required value={date} onChange={e => setDate(e.target.value)} /></label>

          {mode !== 'matches' && <label>Match
            <select required disabled={!!editing && mode === 'matchReviews'} value={matchId} onChange={e => {
              const id = e.target.value;
              setMatchId(id);
              const review = mode === 'matchReviews' ? rows.find(r => r.matchId === id) : undefined;
              if (review) edit(review);
              else if (mode === 'matchReviews') { setEditing(''); setValues({}); setNotes(''); }
            }}>
              <option value="">Select match</option>
              {matches.map(m => <option key={m.id} value={m.id}>{String(m.date)} · {String(m.opponent)}</option>)}
            </select>
          </label>}

          {fields.map(f => <label key={f.key}>{f.label}
            {f.options ? <select required value={values[f.key] ?? ''} onChange={e => change(f.key, e.target.value)}>
              <option value="">Select</option>{f.options.map(o => <option key={o}>{o}</option>)}
            </select> : <input type={f.type || 'text'} required={f.required} min={f.type === 'number' ? 0 : undefined}
              max={f.max} value={values[f.key] ?? ''} onChange={e => change(f.key, e.target.value)} />}
          </label>)}
        </div>

        <label className="wellness-notes">Notes
          <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} />
        </label>
        <div className="settings-actions">
          <button className="btn btn-primary" type="submit">Save Entry</button>
          {editing && <button className="btn" type="button" onClick={reset}>Cancel</button>}
        </div>
        {error && <p role="alert">{error}</p>}
      </form>

      <section className="panel">
        <h3>History</h3>
        {!rows.length && <p className="muted">No entries yet.</p>}
        {rows.map(r => <div className="wellness-entry" key={r.id}>
          <div>
            <strong>{mode === 'matches' ? String(r.opponent) : opponent(r.matchId)}</strong>
            <p className="muted">{String(r.date)}</p>
            <div className="tags">
              {fields.filter(f => r[f.key] !== undefined && f.key !== 'url').map(f =>
                <span className="tag" key={f.key}>{f.label}: {f.key === 'home' ? (r.home ? 'Home' : 'Away') : String(r[f.key])}</span>)}
            </div>
            {!!r.notes && <p className="muted">{String(r.notes)}</p>}
            {mode === 'media' && /^https?:\/\//i.test(String(r.url)) &&
              <a className="btn" href={String(r.url)} target="_blank" rel="noopener noreferrer">Watch Video</a>}
          </div>
          <div className="wellness-actions">
            <button className="btn" onClick={() => edit(r)}>Edit</button>
            {mode !== 'matches' && <button className="icon-btn" aria-label="Delete" onClick={() => deleteEntry(r.id)}>
              <Trash2 size={16} />
            </button>}
          </div>
        </div>)}
      </section>
    </div>
  );
}