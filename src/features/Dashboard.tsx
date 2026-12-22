import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Droplets, Dumbbell, Flame, Trophy, Activity, ArrowUpRight, Target, UserRound } from 'lucide-react';
import { get, getAll } from '../db';
import type { Row } from '../db';
import '../styles/dashboard.css';

const dateKey = (date: Date) => new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Athens', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(date);

const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

const eventLabels: Record<string, string> = {
  teamTraining: 'Team Training', match: 'Match Day', holiday: 'Holiday',
  rest: 'Rest Day', gym: 'Gym Session', individual: 'Individual Training',
  mobility: 'Mobility', recovery: 'Recovery', test: 'Performance Test'
};

export default function Dashboard() {
  const [data, setData] = useState<{
    profile?: Row; calendar: Row[]; matches: Row[]; measurements: Row[];
    hydration: Row[]; workouts: Row[]; challenges: Row[]; phases: Row[];
  }>();
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      get('profile', 'me'), getAll('calendar'), getAll('matches'),
      getAll('measurements'), getAll('hydration'), getAll('workouts'),
      getAll('challenges'), getAll('phases')
    ]).then(([profile, calendar, matches, measurements, hydration, workouts, challenges, phases]) =>
      setData({ profile, calendar, matches, measurements, hydration, workouts, challenges, phases })
    ).catch(e => setError(String(e)));
  }, []);

  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p className="muted">Loading dashboard...</p>;

  const today = dateKey(new Date());
  const start = String(data.profile?.startDate ?? '2027-01-01');
  const end = '2027-06-30';
  const totalDays = daysBetween(start, end) + 1;
  const journeyDay = Math.max(0, daysBetween(start, today) + 1);
  const journeyProgress = Math.min(100, journeyDay / Math.max(1, totalDays) * 100);
  const events = data.calendar.filter(e => e.date === today && e.status !== 'cancelled')
    .sort((a, b) => String(a.time ?? '').localeCompare(String(b.time ?? '')));
  const nextMatch = data.matches.filter(m => String(m.date) >= today && m.status === 'planned')
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))[0];
  const phase = data.phases.find(p => String(p.startDate) <= today && String(p.endDate) >= today);
  const water = data.hydration.filter(h => h.date === today).reduce((sum, h) => sum + Number(h.amountMl || 0), 0);
  const workouts = data.workouts.filter(w => w.status === 'completed').length;
  const challenge = data.challenges.find(c => c.status !== 'cancelled' &&
    String(c.startDate) <= today && String(c.endDate) >= today);
  const metric = (name: string) => data.measurements.filter(m => m.metric === name)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0]?.value ?? '—';

  const stats = [
    { icon: CalendarDays, label: "Today's Schedule", value: events.length ? `${events.length} scheduled` : 'No events', color: '#78aee8', path: '/calendar' },
    { icon: Droplets, label: 'Hydration', value: `${(water / 1000).toFixed(2)} L`, color: '#64c5ed', path: '/hydration' },
    { icon: Dumbbell, label: 'Workouts', value: `${workouts} completed`, color: '#8acb57', path: '/history' },
    { icon: Flame, label: 'Challenge', value: challenge ? `Day ${daysBetween(String(challenge.startDate), today) + 1}` : 'Explore', color: '#e8a65b', path: '/30-days' }
  ];

  return (
    <section className="dashboard">
      <div className="dashboard-heading">
        <div>
          <span className="eyebrow">YOUR FOOTBALL JOURNEY</span>
          <h1>Hello, {String(data.profile?.name ?? 'Player')}!</h1>
          <p>{new Date().toLocaleDateString('en-GB', { timeZone: 'Europe/Athens', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <Link className="dashboard-avatar" to="/profile" aria-label="Player profile"><UserRound size={23} /></Link>
      </div>

      <div className="dashboard-hero">
        <div className="hero-content">
          <span className="eyebrow">ROAD TO ABROAD · 2027</span>
          <h2>Better than yesterday.</h2>
          <p>Train. Recover. Measure. Improve.</p>
          <div className="hero-meta">
            <span className="hero-badge">{String(phase?.name ?? 'Road to Summer')}</span>
            <span>{journeyDay === 0 ? 'Starts 1 Jan 2027' : `Day ${Math.min(journeyDay, totalDays)} / ${totalDays}`}</span>
          </div>
          <div className="hero-progress"><span style={{ width: `${journeyProgress}%` }} /></div>
        </div>
      </div>

      <div className="dashboard-stats">
        {stats.map(({ icon: Icon, label, value, color, path }) => (
          <Link className="dashboard-stat" to={path} key={label}>
            <div className="stat-top"><Icon size={22} style={{ color }} /><ArrowUpRight size={15} /></div>
            <span>{label}</span><strong>{value}</strong>
          </Link>
        ))}
      </div>

      <div className="dashboard-columns">
        <div className="panel dashboard-panel">
          <div className="dashboard-panel-title"><h3><Trophy size={18} /> Next Match</h3><Link to="/matches">View all <ArrowUpRight size={13} /></Link></div>
          {nextMatch ? (
            <>
              <div className="match-preview">
                <div><div className="club-emblem home-emblem">M</div><strong>Marko FC</strong></div>
                <div className="match-vs"><span>VS</span><small>{String(nextMatch.time ?? 'TBD')}</small></div>
                <div><div className="club-emblem">{String(nextMatch.opponent).charAt(0)}</div><strong>{String(nextMatch.opponent)}</strong></div>
              </div>
              <div className="match-meta">
                <span>{new Date(`${nextMatch.date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} · Round {String(nextMatch.round ?? '—')}</span>
                <span className="tag">{nextMatch.home ? 'Home' : 'Away'} · {daysBetween(today, String(nextMatch.date))} days</span>
              </div>
            </>
          ) : <p className="muted">No upcoming match.</p>}
        </div>

        <div className="panel dashboard-panel">
          <div className="dashboard-panel-title"><h3><CalendarDays size={18} /> Today's Plan</h3><Link to="/calendar">Calendar <ArrowUpRight size={13} /></Link></div>
          {events.length ? events.map(e => (
            <div className="dashboard-event" key={e.id}>
              <CalendarDays size={19} />
              <div><strong>{String(e.title ?? eventLabels[String(e.type)] ?? e.type)}</strong>
                <small>{String(e.time ?? 'All day')}</small></div>
              <span className="tag">{String(e.status ?? 'planned')}</span>
            </div>
          )) : <div className="dashboard-empty"><CalendarDays size={28} /><p>No activities scheduled today.</p></div>}
        </div>
      </div>

      <div className="panel dashboard-panel">
        <div className="dashboard-panel-title"><h3><Activity size={18} /> Performance Overview</h3><Link to="/assessments">Assessments <ArrowUpRight size={13} /></Link></div>
        <div className="performance-stats">
          {[['VO₂max', metric('VO2max'), 'ml/kg/min'], ['CMJ', metric('CMJ'), 'cm'], ['HRmax', metric('HRmax'), 'bpm']].map(([label, value, unit]) => (
            <div key={String(label)}><span>{String(label)}</span><strong>{String(value)}</strong><small>{String(unit)}</small></div>
          ))}
        </div>
      </div>

      <Link to="/goals" className="dashboard-goal">
        <Target size={25} /><div><strong>Your next level starts today.</strong><small>Review your personal development goals.</small></div><ArrowUpRight size={19} />
      </Link>
    </section>
  );
}