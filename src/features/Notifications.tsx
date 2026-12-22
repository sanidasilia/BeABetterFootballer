import { useEffect, useState } from 'react';
import { Bell, CalendarDays, Download, Check, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { get, getAll, save } from '../db';
import type { Row } from '../db';
import '../styles/wellness.css';

type Rule = {
  id: string; title: string; path: string; enabled: boolean;
  time: string; days: 'daily' | 'weekdays' | 'sunday';
  types?: string[]; lead?: number;
};

type Due = { id: string; title: string; path: string; scheduledAt: string };
type Notice = Row & Due & { status: string; category: string };

const defaults: Rule[] = [
  { id: 'readiness', title: 'Morning Readiness', path: '/readiness', time: '09:00', days: 'daily', enabled: false },
  { id: 'water-am', title: 'Hydration Reminder', path: '/hydration', time: '11:00', days: 'daily', enabled: false },
  { id: 'water-pm', title: 'Hydration Reminder', path: '/hydration', time: '17:00', days: 'daily', enabled: false },
  { id: 'nutrition', title: 'Nutrition Check', path: '/nutrition', time: '14:00', days: 'daily', enabled: false },
  { id: 'mobility', title: 'Mobility or Recovery', path: '/recovery', time: '12:00', days: 'daily', enabled: false },
  { id: 'challenge', title: '30 Days Better Check-In', path: '/30-days', time: '22:30', days: 'daily', enabled: false },
  { id: 'sleep', title: 'Sleep and Recovery Check', path: '/sleep', time: '23:45', days: 'daily', enabled: false },
  { id: 'journal', title: 'Daily Reflection', path: '/journal', time: '23:30', days: 'daily', enabled: false },
  { id: 'weekly', title: 'Weekly Report', path: '/weekly-reports', time: '18:00', days: 'sunday', enabled: false },
  { id: 'training', title: 'Upcoming Training', path: '/calendar', time: '', days: 'daily', enabled: false,
    types: ['teamTraining', 'gym', 'individual'], lead: 60 },
  { id: 'match', title: 'Upcoming Match', path: '/matches', time: '', days: 'daily', enabled: false,
    types: ['match'], lead: 120 },
  { id: 'test', title: 'Performance Test', path: '/tests', time: '', days: 'daily', enabled: false,
    types: ['test'], lead: 60 }
];

const localDate = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

async function getRules(): Promise<Rule[]> {
  const saved = await get('settings', 'reminder-preferences');
  const rules = (saved?.rules ?? []) as Rule[];
  return defaults.map(r => ({ ...r, ...rules.find(x => x.id === r.id) }));
}

function schedule(rules: Rule[], events: Row[], from: Date, until: Date): Due[] {
  const due: Due[] = [];

  for (const r of rules.filter(x => x.enabled)) {
    const add = (d: Date, key: string) => {
      if (!Number.isFinite(d.getTime()) || d < from || d > until) return;
      due.push({ id: `rem-${r.id}-${key}-${d.getTime()}`, title: r.title, path: r.path, scheduledAt: d.toISOString() });
    };

    if (r.types) {
      for (const e of events.filter(e => e.status === 'planned' && r.types?.includes(String(e.type)) && !!e.time)) {
        const d = new Date(`${e.date}T${e.time}`);
        d.setMinutes(d.getMinutes() - (r.lead ?? 60));
        add(d, e.id);
      }
    } else {
      const cursor = new Date(from); cursor.setHours(12, 0, 0, 0);

      while (localDate(cursor) <= localDate(until)) {
        const day = cursor.getDay();
        if (r.days === 'daily' || (r.days === 'weekdays' && day >= 1 && day <= 5) || (r.days === 'sunday' && day === 0))
          add(new Date(`${localDate(cursor)}T${r.time}`), localDate(cursor));
        cursor.setDate(cursor.getDate() + 1);
      }
    }
  }

  return due.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
}

async function systemNotification(title: string, body: string, path = '/notifications') {
  if (!('Notification' in window) || Notification.permission !== 'granted' || !('serviceWorker' in navigator)) return false;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration?.active) return false;

  await registration.showNotification(title, {
    body, tag: `bbf-${path}`, data: { path }
  });

  return true;
}

export function ReminderEngine() {
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    let running = false, disposed = false;

    const check = async () => {
      if (running || disposed || document.visibilityState === 'hidden') return;
      running = true;

      try {
        const [rules, events, previous] = await Promise.all([getRules(), getAll('calendar'), getAll('notifications')]);
        if (disposed) return;

        const now = new Date(), from = new Date(now);
        from.setHours(0, 0, 0, 0);
        const existing = new Set(previous.map(n => n.id));

        for (const d of schedule(rules, events, from, now)) {
          if (existing.has(d.id) || disposed) continue;
          const item: Notice = { ...d, category: 'reminder', status: 'unread' };
          await save('notifications', item);

          if (!disposed && now.getTime() - Date.parse(d.scheduledAt) <= 600000) {
            setNotice(item);
            await systemNotification(d.title, 'BeABetterFootballer reminder', d.path).catch(() => false);
          }
          window.dispatchEvent(new Event('reminders-updated'));
        }
      } catch (e) { console.error('Reminder check:', e); }
      finally { running = false; }
    };

    void check();
    const timer = window.setInterval(check, 30000);
    window.addEventListener('focus', check);
    window.addEventListener('reminders-changed', check);
    document.addEventListener('visibilitychange', check);

    return () => {
      disposed = true; clearInterval(timer);
      window.removeEventListener('focus', check);
      window.removeEventListener('reminders-changed', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  if (!notice) return null;

  return (
    <div className="panel" role="status" style={{
      position: 'fixed', bottom: 20, right: 16, left: 'auto', zIndex: 9999,
      width: 'min(340px, calc(100vw - 32px))', boxShadow: '0 10px 40px #0005'
    }}>
      <div className="section-header">
        <h3><Bell size={18} /> {notice.title}</h3>
        <button className="icon-btn" onClick={() => setNotice(null)} aria-label="Close reminder"><X size={18} /></button>
      </div>
      <Link className="btn btn-primary" to={notice.path} onClick={() => setNotice(null)}>Open</Link>
    </div>
  );
}

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const escapeICS = (v: string) => v.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, '\\$&');

async function exportCalendar(rules: Rule[]) {
  const now = new Date(), until = new Date(now);
  until.setDate(until.getDate() + 30);
  const items = schedule(rules, await getAll('calendar'), now, until);
  if (!items.length) throw new Error('No enabled reminders within the next 30 days.');

  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BeABetterFootballer//Reminders//EN', 'CALSCALE:GREGORIAN'];

  for (const i of items) {
    const d = new Date(i.scheduledAt);
    lines.push('BEGIN:VEVENT', `UID:${escapeICS(i.id)}@bbf.local`, `DTSTAMP:${icsDate(now)}`,
      `DTSTART:${icsDate(d)}`, `DTEND:${icsDate(new Date(d.getTime() + 300000))}`,
      `SUMMARY:${escapeICS(i.title)}`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY',
      `DESCRIPTION:${escapeICS(i.title)}`, 'END:VALARM', 'END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  const content = lines.map(l => l.match(/.{1,70}/g)?.join('\r\n ') ?? '').join('\r\n') + '\r\n';
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'BeABetterFootballer-Reminders.ics';
  a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Notifications() {
  const [rules, setRules] = useState<Rule[]>(defaults);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [permission, setPermission] = useState('Notification' in window ? Notification.permission : 'unavailable');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadNotices = async () => setNotices((await getAll<Notice>('notifications'))
    .filter(n => n.category === 'reminder').sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt)));

  useEffect(() => {
    getRules().then(setRules).catch(e => setError(String(e)));
    const refresh = () => { loadNotices().catch(e => setError(String(e))); };
    refresh();
    window.addEventListener('reminders-updated', refresh);
    return () => window.removeEventListener('reminders-updated', refresh);
  }, []);

  const update = (id: string, patch: Partial<Rule>) =>
    setRules(r => r.map(x => x.id === id ? { ...x, ...patch } : x));

  const saveRules = async () => {
    try {
      setError('');
      if (rules.some(r => r.enabled && !r.types && !r.time)) throw new Error('Set a reminder time.');
      await save('settings', { id: 'reminder-preferences', rules });
      setMessage('Reminder preferences saved.');
      window.dispatchEvent(new Event('reminders-changed'));
    } catch (e) { setError(String(e)); }
  };

  const enableNotifications = async () => {
    try {
      if (!('Notification' in window)) throw new Error('Notifications are unavailable in this browser.');
      setPermission(await Notification.requestPermission());
    } catch (e) { setError(String(e)); }
  };

  const test = async () => {
    try {
      const sent = await systemNotification('BeABetterFootballer', 'Test notification');
      setMessage(sent ? 'Test notification requested.' : 'Notification permission or an active Service Worker is missing.');
    } catch (e) { setError(String(e)); }
  };

  const read = async (n: Notice) => {
    try { await save('notifications', { ...n, status: 'read' }); await loadNotices(); }
    catch (e) { setError(String(e)); }
  };

  return (
    <div className="wellness-page">
      <h1 className="page-title"><Bell size={24} /> Notifications</h1>

      <div className="metric-grid">
        <div className="metric-card"><span className="muted">Enabled Reminders</span><strong>{rules.filter(r => r.enabled).length}</strong></div>
        <div className="metric-card"><span className="muted">Unread</span><strong>{notices.filter(n => n.status === 'unread').length}</strong></div>
      </div>

      <section className="panel">
        <h3>Device Notifications</h3>
        <p className="muted">Permission: {permission}</p>
        <div className="settings-actions">
          <button className="btn btn-primary" onClick={enableNotifications}>Enable Notifications</button>
          <button className="btn" onClick={test}>Test Notification</button>
        </div>
      </section>

      <section className="panel">
        <h3>Reminder Preferences</h3>

        {rules.map(r => <div className="wellness-entry" key={r.id}>
          <div style={{ flex: 1 }}>
            <strong>{r.title}</strong>
            <div className="wellness-grid" style={{ marginTop: 8 }}>
              {r.types ? <label>Minutes Before<input type="number" min={0} max={1440} value={r.lead ?? 60}
                onChange={e => update(r.id, { lead: Math.max(0, Math.min(1440, Number(e.target.value))) })} /></label>
                : <>
                  <label>Time<input type="time" value={r.time} onChange={e => update(r.id, { time: e.target.value })} /></label>
                  <label>Frequency<select value={r.days} onChange={e => update(r.id, { days: e.target.value as Rule['days'] })}>
                    <option value="daily">Daily</option><option value="weekdays">Weekdays</option><option value="sunday">Sunday</option>
                  </select></label>
                </>}
            </div>
          </div>
          <button className={`btn ${r.enabled ? 'btn-primary' : ''}`} onClick={() => update(r.id, { enabled: !r.enabled })}>
            {r.enabled ? 'On' : 'Off'}
          </button>
        </div>)}

        <button className="btn btn-primary" onClick={saveRules}>Save Preferences</button>
      </section>

      <section className="panel">
        <h3><CalendarDays size={18} /> Apple Calendar Reminders</h3>
        <p className="muted">Export enabled reminders for the next 30 days.</p>
        <button className="btn" onClick={() => exportCalendar(rules).catch(e => setError(String(e)))}>
          <Download size={16} /> Export Calendar (.ics)
        </button>
        <p className="muted">Calendar reminders operate separately from the app.</p>
      </section>

      {message && <p className="muted">{message}</p>}
      {error && <p role="alert">{error}</p>}

      <section className="panel">
        <h3>Notification History</h3>
        {!notices.length && <p className="muted">No notifications yet.</p>}
        {notices.map(n => <div className="wellness-entry" key={n.id}>
          <div><strong>{n.title}</strong>
            <p className="muted">{new Date(n.scheduledAt).toLocaleString('en-GB')}</p>
            <Link to={n.path} className="btn" onClick={() => read(n)}>Open</Link></div>
          {n.status === 'unread' && <button className="icon-btn" aria-label="Mark as read" onClick={() => read(n)}><Check size={18} /></button>}
        </div>)}
      </section>
    </div>
  );
}