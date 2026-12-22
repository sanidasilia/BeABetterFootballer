import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Menu, X, House, CalendarDays, Dumbbell, Activity, Brain, Utensils, HeartPulse, Trophy, Flame, TrendingUp, Globe, UserRound, Settings, Bell, ChevronDown, Sun, Moon } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { ReminderEngine } from '../features/Notifications';

const navigation = [
  { icon: House, label: 'Dashboard', path: '/' },
  { icon: CalendarDays, label: 'Planning', children: [
    ['Calendar', '/calendar'], ['Training Planner', '/planner'], ['Season Planner', '/seasons']
  ] },
  { icon: Dumbbell, label: 'Training', children: [
    ['Workout Programs', '/programs'], ['Gym & Strength', '/gym'], ['Exercise Library', '/exercises'],
    ['Live Workout', '/workout'], ['Workout History', '/history'], ['Timers', '/timers']
  ] },
  { icon: Activity, label: 'Performance', children: [
    ['Performance Tests', '/tests'], ['Laboratory Assessments', '/assessments'],
    ['Personal Records', '/records'], ['Player Comparison', '/comparison']
  ] },
  { icon: Brain, label: 'Football Academy', children: [
    ['Football IQ', '/football-iq'], ['Tactical Lessons', '/tactics'], ['Quizzes', '/quizzes'],
    ['Video Library', '/videos'], ['Position Development', '/positions']
  ] },
  { icon: Utensils, label: 'Nutrition', children: [
    ['Food Diary', '/nutrition'], ['Macronutrients', '/macros'], ['Hydration', '/hydration'],
    ['Meal Planner', '/meals'], ['Recipes', '/recipes'], ['Shopping List', '/shopping']
  ] },
  { icon: HeartPulse, label: 'Wellness', children: [
    ['Readiness', '/readiness'], ['Sleep', '/sleep'], ['Recovery', '/recovery'],
    ['Training Load', '/training-load'], ['Injury History', '/injuries'], ['Female Athlete', '/female-athlete']
  ] },
  { icon: Trophy, label: 'Matches', children: [
    ['Match Schedule', '/matches'], ['Match Analysis', '/match-analysis'],
    ['Coach Feedback', '/feedback'], ['Video Analysis', '/video-analysis']
  ] },
  { icon: Flame, label: 'Challenges', children: [
    ['30 Days Better', '/30-days'], ['Active Challenges', '/challenges'],
    ['Challenge Library', '/challenge-library'], ['Habit Tracker', '/habits'], ['Achievements', '/achievements']
  ] },
  { icon: TrendingUp, label: 'Development', children: [
    ['Goals', '/goals'], ['Skill Ratings', '/ratings'], ['Progress Center', '/progress'],
    ['Weekly Reports', '/weekly-reports'], ['Monthly Reports', '/monthly-reports'], ['Smart Insights', '/insights']
  ] },
  { icon: Globe, label: 'Road to Abroad', children: [
    ['Football CV', '/football-cv'], ['Player Portfolio', '/portfolio'],
    ['Highlights', '/highlights'], ['Clubs & Trials', '/clubs']
  ] },
  { icon: UserRound, label: 'Personal Growth', children: [
    ['Mental Performance', '/mental'], ['Journal', '/journal'], ['Personal Goals', '/personal-goals']
  ] },
  { icon: UserRound, label: 'My Profile', path: '/profile' },
  { icon: Settings, label: 'Settings', path: '/settings' }
];export default function AppLayout() {
  const [sidebar, setSidebar] = useState(() => window.innerWidth > 900);
  const [expanded, setExpanded] = useState<string[]>([]);
  const { theme, toggleTheme } = useTheme();

  const toggle = (label: string) => setExpanded(prev =>
    prev.includes(label) ? prev.filter(x => x !== label) : [...prev, label]
  );

  const closeMobile = () => {
    if (window.innerWidth <= 900) setSidebar(false);
  };

  return (
    <div className={`app-layout ${sidebar ? 'sidebar-open' : ''}`}>
      <ReminderEngine />

      {sidebar && <div className="sidebar-overlay" onClick={() => setSidebar(false)} />}

      <aside className="sidebar" inert={!sidebar}>
        <div className="sidebar-brand">
          <div className="brand-logo">BF</div>
          <div><strong>BeABetterFootballer</strong><small>Better every day.</small></div>
          <button className="icon-btn mobile-close" onClick={() => setSidebar(false)} aria-label="Close menu"><X size={20} /></button>
        </div>

        <nav className="sidebar-nav">
          {navigation.map(({ icon: Icon, label, path, children }) => (
            <div className="nav-group" key={label}>
              {path ? (
                <NavLink to={path} end={path === '/'} className="nav-item" onClick={closeMobile}>
                  <Icon size={19} /><span>{label}</span>
                </NavLink>
              ) : (
                <>
                  <button className="nav-item" onClick={() => toggle(label)} aria-expanded={expanded.includes(label)}>
                    <Icon size={19} /><span>{label}</span>
                    <ChevronDown size={15} className={`chevron ${expanded.includes(label) ? 'rotated' : ''}`} />
                  </button>
                  {expanded.includes(label) && (
                    <div className="nav-children">
                      {children?.map(([name, url]) => (
                        <NavLink key={url} to={url} onClick={closeMobile}>{name}</NavLink>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="avatar">S</div>
          <div><strong>Silia</strong><small>CAM · Road to Abroad</small></div>
        </div>
      </aside>

      <div className="main-layout">
        <header className="topbar">
          <button className="icon-btn" onClick={() => setSidebar(!sidebar)} aria-label="Toggle menu" aria-expanded={sidebar}>
            <Menu size={23} />
          </button>
          <span className="topbar-title">BeABetterFootballer</span>
          <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun size={21} /> : <Moon size={21} />}
          </button>
          <NavLink className="icon-btn" to="/notifications" aria-label="Notifications">
            <Bell size={21} />
          </NavLink>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  );
}