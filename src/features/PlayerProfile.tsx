import { useEffect, useState } from 'react';
import { UserRound, Save, Pencil, Target, Activity } from 'lucide-react';
import { get, getAll, save } from '../db';
import type { Row } from '../db';

const fields = [
  ['name', 'Name', 'text'], ['age', 'Age', 'number'],
  ['heightCm', 'Height (cm)', 'number'], ['weightKg', 'Weight (kg)', 'number'],
  ['team', 'Club', 'text'], ['league', 'League', 'text'],
  ['primaryPosition', 'Primary Position', 'text'], ['preferredFoot', 'Preferred Foot', 'text'],
  ['experienceYears', 'Years of Experience', 'number'],
  ['teamSessionsPerWeek', 'Weekly Team Sessions', 'number'],
  ['usualTrainingTime', 'Training Time', 'time'], ['careerGoal', 'Career Goal', 'text']
] as const;

export default function PlayerProfile() {
  const [profile, setProfile] = useState<Row>({ id: 'me' });
  const [metrics, setMetrics] = useState<Row[]>([]);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    Promise.all([get('profile', 'me'), getAll('measurements')])
      .then(([p, m]) => { if (p) setProfile(p); setMetrics(m); })
      .catch(e => setMessage(String(e)))
      .finally(() => setLoading(false));
  }, []);

  const update = (key: string, value: unknown) =>
    setProfile(p => ({ ...p, [key]: value }));

  const list = (key: string) =>
    Array.isArray(profile[key]) ? (profile[key] as string[]) : [];

  const saveProfile = async () => {
    try {
      await save('profile', profile);
      setEditing(false);
      setMessage('Profile saved successfully.');
    } catch (e) { setMessage(String(e)); }
  };

  if (loading) return <p className="muted">Loading profile...</p>;

  return (
    <section className="profile-page">
      <div className="section-header">
        <h1 className="page-title">Player Profile</h1>
        <button className="btn" onClick={() => editing ? void saveProfile() : setEditing(true)}>
          {editing ? <Save size={16} /> : <Pencil size={16} />}
          {editing ? 'Save' : 'Edit'}
        </button>
      </div>

      <div className="panel player-hero">
        <div className="player-avatar"><UserRound size={36} /></div>
        <div>
          <span className="muted">PLAYER PROFILE</span>
          <h2>{String(profile.name || 'Player')}</h2>
          <p>{String(profile.team || 'No club')}</p>
          <div className="tags">
            {[String(profile.primaryPosition || '—'), ...list('secondaryPositions')]
              .map((p, i) => <span className="tag" key={i}>{p}</span>)}
          </div>
        </div>
      </div>

      <div className="panel">
        <h3><UserRound size={18} /> Personal Information</h3>
        <div className="profile-grid">
          {fields.map(([key, label, type]) => (
            <label className="field" key={key}>
              <span>{label}</span>
              {editing ? (
                <input type={type} value={String(profile[key] ?? '')}
                  onChange={e => update(key, type === 'number' && e.target.value !== '' 
                    ? Number(e.target.value) : e.target.value)} />
              ) : <strong>{String(profile[key] ?? '—')}</strong>}
            </label>
          ))}
        </div>
      </div>

      <div className="panel">
        <h3><Target size={18} /> Football Characteristics</h3>
        {['secondaryPositions', 'strengths', 'weaknesses'].map((key, i) => (
          <div className="characteristic" key={key}>
            <span className="muted">{['Secondary Positions', 'Strengths', 'Development Areas'][i]}</span>
            {editing ? (
              <input value={list(key).join(', ')}
                onChange={e => update(key, e.target.value.split(','))} />
            ) : (
              <div className="tags">
                {list(key).map((v, j) => <span className={`tag ${i === 2 ? 'tag-warning' : ''}`} key={j}>{v}</span>)}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="panel">
        <h3><Activity size={18} /> Laboratory Measurements</h3>
        <div className="metric-grid">
          {metrics.map(m => (
            <div className="metric-card" key={m.id}>
              <span className="muted">{String(m.metric)}</span>
              <strong>{String(m.value)} <small>{String(m.unit ?? '')}</small></strong>
              <small className="muted">{String(m.date ?? '')}</small>
              {m.interpretationConfirmed === false && <small className="muted">Needs confirmation</small>}
            </div>
          ))}
        </div>
      </div>
      {message && <p className="muted" role="status">{message}</p>}
    </section>
  );
}