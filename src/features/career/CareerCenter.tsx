import { useEffect, useState } from 'react';
import { Globe, FileText, Video, Trophy, Trash2, Printer } from 'lucide-react';
import { get, getAll, save, remove } from '../../db';
import type { Row } from '../../db';
import { definitions } from '../performance/PerformanceCenter';
import '../../styles/wellness.css';

type Mode = 'cv' | 'portfolio' | 'highlights' | 'clubs';
type Section = 'history' | 'milestones' | 'highlights' | 'clubs' | 'contacts' | 'trials';
type Field = { key: string; label: string; type?: string; options?: string[]; required?: boolean };

const stores = ['careerHistory', 'portfolio', 'media', 'clubs', 'contacts', 'trials', 'matchReviews', 'testResults'] as const;
type Data = Record<typeof stores[number], Row[]>;

const txt = (key: string, label: string, required = false): Field => ({ key, label, required });
const field = (key: string, label: string, type: string, required = false): Field => ({ key, label, type, required });
const select = (key: string, label: string, options: string[]): Field => ({ key, label, options });

const config = {
  history: { store: 'careerHistory', title: 'Career History', fields: [
    txt('club', 'Club', true), txt('league', 'League'), txt('position', 'Position'),
    field('startDate', 'Start Date', 'date', true), field('endDate', 'End Date', 'date')
  ] },
  milestones: { store: 'portfolio', category: 'career-milestone', title: 'Career Roadmap', fields: [
    txt('name', 'Career Milestone', true), field('date', 'Target Date', 'date'),
    select('status', 'Status', ['Planned', 'In Progress', 'Completed'])
  ] },
  highlights: { store: 'media', category: 'career-highlight', title: 'Highlights', fields: [
    txt('title', 'Video Title', true), field('url', 'Video URL', 'url', true),
    field('date', 'Match Date', 'date'), txt('timestamp', 'Timestamp'),
    select('skill', 'Skill', ['Passing', 'Finishing', 'Dribbling', 'Scanning', 'Movement', 'Duels', 'Defending', 'Other'])
  ] },
  clubs: { store: 'clubs', title: 'Target Clubs', fields: [
    txt('name', 'Club Name', true), txt('country', 'Country', true), txt('league', 'League'),
    field('website', 'Website', 'url'),
    select('status', 'Status', ['Researching', 'Interested', 'Contacted', 'Trial Offered', 'Closed'])
  ] },
  contacts: { store: 'contacts', title: 'Club Contacts', fields: [
    { ...txt('clubId', 'Club', true), type: 'club' }, txt('name', 'Contact Name', true),
    txt('role', 'Role'), field('email', 'Email', 'email'), txt('phone', 'Phone'),
    field('date', 'Contact Date', 'date'), field('followUp', 'Follow-up Date', 'date')
  ] },
  trials: { store: 'trials', title: 'Trials', fields: [
    { ...txt('clubId', 'Club', true), type: 'club' }, field('date', 'Trial Date', 'date', true),
    txt('location', 'Location'), select('status', 'Status', ['Scheduled', 'Completed', 'Cancelled']),
    txt('feedback', 'Feedback')
  ] }
} satisfies Record<Section, { store: typeof stores[number]; category?: string; title: string; fields: Field[] }>;

const cvText = { name: '', club: 'Marko FC', league: "Greek Women's Third Division",
  positions: 'CAM / CM / CDM', foot: 'Right', height: '165 cm', nationality: '',
  email: '', phone: '', bio: '', strengths: 'Passing, technique, shooting, spatial awareness' };

const defaultCV = { ...cvText, showHistory: true, showStats: false, showTests: false, showHighlights: false };
type CV = typeof defaultCV;

const cvFields: [keyof typeof cvText, string][] = [
  ['name', 'Full Name'], ['club', 'Current Club'], ['league', 'League'], ['positions', 'Positions'],
  ['foot', 'Dominant Foot'], ['height', 'Height'], ['nationality', 'Nationality'],
  ['email', 'Email'], ['phone', 'Phone'], ['strengths', 'Strengths'], ['bio', 'Player Profile']
];

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const titles = { cv: 'Football CV', portfolio: 'Player Portfolio', highlights: 'Highlights', clubs: 'Clubs & Trials' };

export default function CareerCenter({ mode }: { mode: Mode }) {
  return <Center key={mode} mode={mode} />;
}

function Center({ mode }: { mode: Mode }) {
  const [data, setData] = useState<Data | null>(null);
  const [section, setSection] = useState<Section>(mode === 'highlights' ? 'highlights' : mode === 'clubs' ? 'clubs' : 'history');
  const [values, setValues] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState('');
  const [notes, setNotes] = useState('');
  const [cv, setCV] = useState<CV>(defaultCV);
  const [testId, setTestId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async (initial = false) => {
    const d = Object.fromEntries(await Promise.all(stores.map(async s => [s, await getAll(s)]))) as Data;
    setData(d);
    if (initial) {
      const p = await get('profile', 'me');
      const stored = d.portfolio.find(r => r.id === 'career-cv');
      setCV({ ...defaultCV, name: String(p?.fullName ?? p?.name ?? ''),
        ...((stored?.data ?? {}) as Partial<CV>) });
    }
  };

  useEffect(() => { load(true).catch(e => setError(String(e))); }, []);

  if (!data) return <p className="muted">{error || 'Loading career profile...'}</p>;

  const cfg: { store: typeof stores[number]; category?: string; title: string; fields: Field[] } = config[section];
  const rows = data[cfg.store].filter(r => !cfg.category || r.category === cfg.category);
  const highlights = data.media.filter(r => r.category === 'career-highlight');
  const evidence = data.portfolio.filter(r => r.category === 'career-evidence');
  const clubName = (id: unknown) => String(data.clubs.find(c => c.id === id)?.name ?? 'Unknown club');

  const reset = () => { setEditing(''); setValues({}); setNotes(''); };
  const switchSection = (s: Section) => { setSection(s); reset(); };
  const change = (key: string, value: string) => setValues(v => ({ ...v, [key]: value }));

  const edit = (r: Row) => {
    setEditing(r.id); setNotes(String(r.notes ?? ''));
    setValues(Object.fromEntries(cfg.fields.map(f => [f.key, String(r[f.key] ?? '')])));
  };

  const submit = async () => {
    try {
      setError('');
      for (const f of cfg.fields)
        if (f.type === 'url' && values[f.key] && !/^https?:\/\//i.test(values[f.key])) throw new Error('Use an HTTP/HTTPS URL.');
      if (section === 'history' && values.endDate && values.endDate < values.startDate) throw new Error('Invalid career dates.');

      await save(cfg.store, { ...rows.find(r => r.id === editing), ...values,
        id: editing || crypto.randomUUID(), notes, ...(cfg.category ? { category: cfg.category } : {}) });
      reset(); await load();
    } catch (e) { setError(String(e)); }
  };

  const deleteEntry = async (store: typeof stores[number], id: string) => {
    if (!confirm('Delete entry?')) return;
    try {
      if (store === 'clubs' && [...data.contacts, ...data.trials].some(r => r.clubId === id))
        throw new Error('Remove linked contacts and trials first.');
      await remove(store, id); reset(); await load();
    } catch (e) { setError(String(e)); }
  };

  const addEvidence = async () => {
    try {
      const r = data.testResults.find(t => t.id === testId);
      if (!r) return;
      const d = definitions.find(t => t.id === r.testId);
      if (!d) return;
      await save('portfolio', { id: `evidence-${r.id}`, category: 'career-evidence',
        title: d.name, value: r.value, unit: d.unit, date: r.date, protocol: r.protocol });
      setTestId(''); await load();
    } catch (e) { setError(String(e)); }
  };

  const saveCV = async () => {
    try {
      await save('portfolio', { id: 'career-cv', category: 'football-cv', data: cv, date: today() });
      setMessage('CV saved successfully.');
    } catch (e) { setError(String(e)); }
  };

  const recordedTotal = (key: string) => {
    const v = data.matchReviews.filter(r => r[key] != null && Number.isFinite(Number(r[key])));
    return v.length ? String(v.reduce((sum, r) => sum + Number(r[key]), 0)) : 'Not recorded';
  };

  const blocks: [string, string[]][] = [
    ['Player Information', [
      cv.club && `Club: ${cv.club}`, cv.league && `League: ${cv.league}`,
      cv.positions && `Positions: ${cv.positions}`, cv.foot && `Dominant foot: ${cv.foot}`,
      cv.height && `Height: ${cv.height}`, cv.nationality && `Nationality: ${cv.nationality}`,
      cv.email && `Email: ${cv.email}`, cv.phone && `Phone: ${cv.phone}`
    ].filter(Boolean)],
    ['Player Profile', [cv.bio, cv.strengths && `Strengths: ${cv.strengths}`].filter(Boolean)],
    ['Career History', cv.showHistory ? data.careerHistory.map(r =>
      `${r.club} | ${r.league ?? ''} | ${r.startDate} – ${r.endDate || 'Present'}`) : []],
    ['Recorded Match Statistics', cv.showStats && data.matchReviews.length ? [
      `Reviewed matches: ${data.matchReviews.length}`, `Recorded minutes: ${recordedTotal('minutes')}`,
      `Recorded goals: ${recordedTotal('goals')}`, `Recorded assists: ${recordedTotal('assists')}`
    ] : []],
    ['Selected Performance Tests', cv.showTests ? evidence.map(r =>
      `${r.title}: ${r.value} ${r.unit} (${r.date})${r.protocol ? ` · ${r.protocol}` : ''}`) : []],
    ['Highlights', cv.showHighlights ? highlights.map(r => `${r.title}: ${r.url}`) : []]
  ];

  const printCV = () => {
    const w = window.open('', '_blank', 'width=850,height=1000');
    if (!w) { setError('Allow pop-ups to print your CV.'); return; }

    w.document.title = `${cv.name || 'Player'} - Football CV`;
    const style = w.document.createElement('style');
    style.textContent = '@page{size:A4;margin:16mm}body{font-family:Arial,sans-serif;color:#17241b;line-height:1.55;padding:20px}h1{font-size:30px;margin:0}h2{font-size:16px;border-bottom:1px solid #36742b;margin-top:24px}p{font-size:13px;margin:5px 0;white-space:pre-wrap;overflow-wrap:anywhere}';
    w.document.head.append(style);
    const add = (tag: string, text: string) => { const el = w.document.createElement(tag); el.textContent = text; w.document.body.append(el); };
    add('h1', cv.name || 'Football CV'); add('p', 'Football Player Profile');
    blocks.filter(([, lines]) => lines.length).forEach(([heading, lines]) => {
      add('h2', heading); lines.forEach(line => add('p', line));
    });
    w.focus(); w.print();
  };

  return (
    <div className="wellness-page">
      <h1 className="page-title"><Globe size={24} /> {titles[mode]}</h1>
      {error && <p role="alert">{error}</p>}

      {mode === 'cv' ? <>
        <section className="panel">
          <h3><FileText size={18} /> CV Details</h3>
          <div className="wellness-grid">{cvFields.map(([key, label]) => <label key={key}>{label}
            <input value={cv[key]} onChange={e => setCV(v => ({ ...v, [key]: e.target.value }))} /></label>)}</div>
          <div style={{ display: 'grid', gap: 8, margin: '16px 0' }}>
            {([['showHistory', 'Career History'], ['showStats', 'Recorded Match Statistics'],
              ['showTests', 'Selected Performance Tests'], ['showHighlights', 'Highlight Links']] as const).map(([k, label]) =>
              <button key={k} className={`btn ${cv[k] ? 'btn-primary' : ''}`} onClick={() => setCV(v => ({ ...v, [k]: !v[k] }))}>
                {cv[k] ? '✓ ' : ''}{label}</button>)}
          </div>
          <div className="settings-actions">
            <button className="btn btn-primary" onClick={saveCV}>Save CV</button>
            <button className="btn" onClick={printCV}><Printer size={16} /> Print / Save PDF</button>
          </div>
          {message && <p className="muted">{message}</p>}
        </section>

        <section className="panel">
          <div className="player-hero"><div className="player-avatar"><Trophy size={30} /></div>
            <div><h2>{cv.name || 'Your Name'}</h2><p>{cv.positions} · {cv.club}</p></div></div>
          {blocks.filter(([, lines]) => lines.length).map(([heading, lines]) =>
            <div key={heading}><h3 style={{ marginTop: 20 }}>{heading}</h3>
              {lines.map((line, i) => <p className="muted" key={i}>{line}</p>)}</div>)}
        </section>
      </> : <>
        {mode !== 'highlights' && <div className="settings-actions">
          {(mode === 'portfolio' ? ['history', 'milestones'] as const : ['clubs', 'contacts', 'trials'] as const)
            .map(s => <button key={s} onClick={() => switchSection(s)} className={`btn ${section === s ? 'btn-primary' : ''}`}>{config[s].title}</button>)}
        </div>}

        <form className="panel" onSubmit={e => { e.preventDefault(); void submit(); }}>
          <h3>{editing ? `Edit ${cfg.title}` : `New Entry · ${cfg.title}`}</h3>
          <div className="wellness-grid">{cfg.fields.map(f => <label key={f.key}>{f.label}
            {f.type === 'club' ? <select required value={values[f.key] ?? ''} onChange={e => change(f.key, e.target.value)}>
              <option value="">Select Club</option>{data.clubs.map(c => <option key={c.id} value={c.id}>{String(c.name)}</option>)}
            </select> : f.options ? <select value={values[f.key] ?? ''} onChange={e => change(f.key, e.target.value)}>
              <option value="">Select</option>{f.options.map(o => <option key={o}>{o}</option>)}
            </select> : <input required={f.required} type={f.type || 'text'} value={values[f.key] ?? ''} onChange={e => change(f.key, e.target.value)} />}
          </label>)}</div>
          <label className="wellness-notes">Notes<textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} /></label>
          <div className="settings-actions" style={{ marginTop: 12 }}>
            <button className="btn btn-primary">Save Entry</button>
            {editing && <button className="btn" type="button" onClick={reset}>Cancel</button>}
          </div>
        </form>

        <section className="panel">
          <h3>{cfg.title}</h3>
          {!rows.length && <p className="muted">No entries yet.</p>}
          {rows.map(r => <div className="wellness-entry" key={r.id}>
            <div>
              <strong>{String(r.name ?? r.title ?? r.club ?? (r.clubId ? clubName(r.clubId) : 'Entry'))}</strong>
              <div className="tags">{cfg.fields.filter(f => r[f.key] && f.type !== 'url').map(f =>
                <span className="tag" key={f.key}>{f.label}: {f.key === 'clubId' ? clubName(r[f.key]) : String(r[f.key])}</span>)}</div>
              {!!r.notes && <p className="muted">{String(r.notes)}</p>}
              {/^https?:\/\//i.test(String(r.url ?? r.website)) &&
                <a className="btn" href={String(r.url ?? r.website)} target="_blank" rel="noopener noreferrer">
                  {section === 'highlights' ? <><Video size={16} /> Watch</> : 'Visit Website'}</a>}
            </div>
            <div className="wellness-actions">
              <button className="btn" onClick={() => edit(r)}>Edit</button>
              <button className="icon-btn" aria-label="Delete entry" onClick={() => deleteEntry(cfg.store, r.id)}><Trash2 size={16} /></button>
            </div>
          </div>)}
        </section>

        {mode === 'portfolio' && <section className="panel">
          <h3>Selected Performance Evidence</h3>
          <label>Performance Test<select value={testId} onChange={e => setTestId(e.target.value)}>
            <option value="">Select result</option>
            {data.testResults.filter(r => definitions.some(d => d.id === r.testId)).map(r =>
              <option key={r.id} value={r.id}>{definitions.find(d => d.id === r.testId)?.name} · {String(r.value)} · {String(r.date)}</option>)}
          </select></label>
          <button className="btn btn-primary" disabled={!testId} style={{ marginTop: 10 }} onClick={addEvidence}>Add to Portfolio</button>

          {evidence.map(r => <div className="wellness-entry" key={r.id}>
            <div><strong>{String(r.title)}</strong><p className="muted">{String(r.value)} {String(r.unit)} · {String(r.date)}</p></div>
            <button className="icon-btn" aria-label="Remove evidence" onClick={() => deleteEntry('portfolio', r.id)}><Trash2 size={16} /></button>
          </div>)}
        </section>}
      </>}
    </div>
  );
}