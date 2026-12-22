import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, CalendarDays, Clock, Pencil, Trash2, Check, X } from 'lucide-react';
import { getAll, save, remove, newId } from '../db';
import type { Row } from '../db';
import '../styles/calendar.css';

const types = {
  teamTraining: ['Team Training', '#70a9e3'],
  match: ['Match Day', '#8acb57'],
  gym: ['Gym Session', '#e9a65a'],
  individual: ['Individual Training', '#a88ce5'],
  mobility: ['Mobility', '#dc91b5'],
  test: ['Performance Test', '#e77575'],
  rest: ['Rest Day', '#d2b368'],
  recovery: ['Recovery', '#65b9b1'],
  holiday: ['Holiday', '#bf86d8'],
  academy: ['Football Academy', '#659fd0']
} as const;

const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseDate = (d: string) => new Date(`${d}T12:00:00`);
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const monday = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
const todayKey = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

type EventType = keyof typeof types;
type CalendarEvent = Row & {
  date: string; type: EventType; title?: string; time?: string;
  duration?: number; notes?: string; status: string;
};

const emptyEvent = (date: string): CalendarEvent => ({
  id: newId(), date, type: 'individual', title: '', time: '', duration: 45, notes: '', status: 'planned'
});

export default function Calendar() {
  const [selected, setSelected] = useState(todayKey);
  const [cursor, setCursor] = useState(() => parseDate(todayKey()));
  const [view, setView] = useState<'month' | 'week'>('month');
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [draft, setDraft] = useState<CalendarEvent | null>(null);
  const [error, setError] = useState('');

  const load = () => getAll<CalendarEvent>('calendar')
    .then(setEvents).catch(e => setError(String(e)));

  useEffect(() => { void load(); }, []);

  const first = view === 'week' ? monday(cursor) : monday(new Date(cursor.getFullYear(), cursor.getMonth(), 1));
  const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
  const count = view === 'week' ? 7 : Math.ceil((Math.round((Date.UTC(monthEnd.getFullYear(), monthEnd.getMonth(), monthEnd.getDate()) - Date.UTC(first.getFullYear(), first.getMonth(), first.getDate())) / 86400000) + 1) / 7) * 7;
  const days = Array.from({ length: count }, (_, i) => addDays(first, i));

  const dailyEvents = events.filter(e => e.date === selected && e.status !== 'cancelled')
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));

  const update = (patch: Partial<CalendarEvent>) => setDraft(d => d ? { ...d, ...patch } : null);

  const navigate = (direction: number) => {
    const next = view === 'month'
      ? new Date(cursor.getFullYear(), cursor.getMonth() + direction, 1)
      : addDays(cursor, direction * 7);
    setCursor(next); setSelected(dateKey(next));
  };

  const persist = async () => {
    if (!draft?.date) return;
    try {
      await save('calendar', { ...draft, title: draft.title?.trim() || types[draft.type][0] });
      setSelected(draft.date); setCursor(parseDate(draft.date)); setDraft(null);
      await load();
    } catch (e) { setError(String(e)); }
  };

  const deleteEvent = async (id: string) => {
    if (!window.confirm('Delete this activity?')) return;
    try { await remove('calendar', id); await load(); }
    catch (e) { setError(String(e)); }
  };

  const complete = async (event: CalendarEvent) => {
    try {
      await save('calendar', { ...event, status: event.status === 'completed' ? 'planned' : 'completed' });
      await load();
    } catch (e) { setError(String(e)); }
  };

  return (
    <section className="calendar-page">
      <div className="section-header">
        <div><span className="calendar-eyebrow">PLAN YOUR PROGRESS</span><h1 className="page-title">Training Calendar</h1></div>
        <button className="btn btn-primary" onClick={() => setDraft(emptyEvent(selected))}><Plus size={17} /> Add</button>
      </div>

      <div className="panel calendar-panel">
        <div className="calendar-toolbar">
          <div className="calendar-navigation">
            <button className="icon-btn" onClick={() => navigate(-1)} aria-label="Previous period"><ChevronLeft size={20} /></button>
            <strong>{cursor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</strong>
            <button className="icon-btn" onClick={() => navigate(1)} aria-label="Next period"><ChevronRight size={20} /></button>
          </div>
          <div className="calendar-controls">
            <button className="btn" onClick={() => { setSelected(todayKey()); setCursor(parseDate(todayKey())); }}>Today</button>
            <div className="calendar-switch">
              {(['month', 'week'] as const).map(v => <button key={v} className={view === v ? 'active' : ''} onClick={() => setView(v)}>{v}</button>)}
            </div>
          </div>
        </div>

        <div className="calendar-grid">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <span className="calendar-weekday" key={d}>{d}</span>)}
          {days.map(d => {
            const key = dateKey(d);
            const items = events.filter(e => e.date === key && e.status !== 'cancelled');
            return (
              <button key={key} onClick={() => { setSelected(key); setCursor(d); }}
                className={`calendar-day ${key === selected ? 'selected' : ''} ${key === todayKey() ? 'today' : ''} ${d.getMonth() !== cursor.getMonth() && view === 'month' ? 'outside' : ''}`}>
                <span>{d.getDate()}</span>
                <div className="calendar-dots">
                  {items.slice(0, 4).map(e => <i key={e.id} style={{ background: types[e.type]?.[1] ?? '#999' }} />)}
                </div>
                {items.length > 4 && <small>+{items.length - 4}</small>}
              </button>
            );
          })}
        </div>

        <div className="calendar-legend">
          {Object.entries(types).map(([key, [label, color]]) => <span key={key}><i style={{ background: color }} />{label}</span>)}
        </div>
      </div>

      <div className="section-header">
        <h2 className="calendar-date-title">{parseDate(selected).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
        <span className="tag">{dailyEvents.length} activities</span>
      </div>

      {dailyEvents.length ? dailyEvents.map(event => (
        <div className={`panel calendar-event ${event.status === 'completed' ? 'completed' : ''}`} key={event.id}>
          <div className="event-accent" style={{ background: types[event.type]?.[1] ?? '#999' }} />
          <div className="event-info">
            <span className="event-category" style={{ color: types[event.type]?.[1] }}>{types[event.type]?.[0] ?? event.type}</span>
            <strong>{event.title || types[event.type]?.[0] || event.type}</strong>
            <small><Clock size={12} /> {event.time || 'All day'} {event.duration ? `· ${event.duration} min` : ''}</small>
            {event.notes && <p>{event.notes}</p>}
          </div>
          <div className="event-actions">
            <button className="icon-btn" onClick={() => complete(event)} title="Toggle completion"><Check size={17} /></button>
            <button className="icon-btn" onClick={() => setDraft(event)} title="Edit"><Pencil size={16} /></button>
            <button className="icon-btn delete-btn" onClick={() => deleteEvent(event.id)} title="Delete"><Trash2 size={16} /></button>
          </div>
        </div>
      )) : (
        <div className="panel calendar-empty"><CalendarDays size={30} /><strong>No scheduled activities</strong><span>Plan your next training session.</span><button className="btn" onClick={() => setDraft(emptyEvent(selected))}><Plus size={16} /> Add activity</button></div>
      )}

      {draft && (
        <div className="calendar-modal-overlay" onClick={() => setDraft(null)}>
          <div className="calendar-modal panel" role="dialog" aria-modal="true" aria-label="Activity editor" onClick={e => e.stopPropagation()}>
            <div className="section-header"><h3>Training Activity</h3><button className="icon-btn" onClick={() => setDraft(null)} aria-label="Close"><X size={20} /></button></div>
            <form className="calendar-form" onSubmit={e => { e.preventDefault(); void persist(); }}>
              <label>Activity Type<select value={draft.type} onChange={e => update({ type: e.target.value as EventType })}>{Object.entries(types).map(([key, [label]]) => <option value={key} key={key}>{label}</option>)}</select></label>
              <label>Title<input value={draft.title ?? ''} onChange={e => update({ title: e.target.value })} placeholder="e.g. Upper Body Strength" /></label>
              <div className="calendar-form-grid">
                <label>Date<input type="date" required value={draft.date} onChange={e => update({ date: e.target.value })} /></label>
                <label>Time<input type="time" value={draft.time ?? ''} onChange={e => update({ time: e.target.value })} /></label>
              </div>
              <label>Duration (min)<input type="number" min="0" value={draft.duration ?? ''} onChange={e => update({ duration: Number(e.target.value) })} /></label>
              <label>Notes<textarea rows={3} value={draft.notes ?? ''} onChange={e => update({ notes: e.target.value })} /></label>
              <button className="btn btn-primary" type="submit"><Check size={17} /> Save activity</button>
            </form>
            {error && <p role="alert">{error}</p>}
          </div>
        </div>
      )}
      {!draft && error && <p role="alert">{error}</p>}
    </section>
  );
}