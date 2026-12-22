import { useEffect, useState } from 'react';
import { Routes, Route, useLocation, useMatch } from 'react-router-dom';
import { openDB } from './db';
import AppLayout from './layouts/AppLayout';
import './styles/layout.css';
import Settings from './features/Settings';
import PlayerProfile from './features/PlayerProfile';
import Dashboard from './features/Dashboard';
import Calendar from './features/Calendar';
import ExerciseLibrary from './features/exercises/ExerciseLibrary';
import WorkoutBuilder from './features/workouts/WorkoutBuilder';
import LiveWorkout from './features/workouts/LiveWorkout';
import GymTracker from './features/workouts/GymTracker';
import WorkoutHistory from './features/workouts/WorkoutHistory';
import TrainingPlanner from './features/planning/TrainingPlanner';
import SeasonPlanner from './features/planning/SeasonPlanner';
import ExerciseTimers from './features/workouts/ExerciseTimers';
import PerformanceCenter from './features/performance/PerformanceCenter';
import PlayerComparison from './features/performance/PlayerComparison';
import NutritionCenter from './features/nutrition/NutritionCenter';
import MealPlanning from './features/nutrition/MealPlanning';
import WellnessCenter from './features/wellness/WellnessCenter';
import MatchCenter from './features/matches/MatchCenter';
import FootballAcademy from './features/academy/FootballAcademy';
import ChallengeCenter from './features/challenges/ChallengeCenter';
import DevelopmentCenter from './features/development/DevelopmentCenter';
import ReportsCenter from './features/reports/ReportsCenter';
import CareerCenter from './features/career/CareerCenter';
import PersonalGrowth from './features/personal/PersonalGrowth';
import Notifications from './features/Notifications';

function ComingSoon() {
  const location = useLocation();
  const match = useMatch('/:section');
  const section = match?.params.section || location.pathname.slice(1);
  const title = section.replace(/-/g, ' ');

  return (
    <div>
      <h1 style={{ textTransform: 'capitalize' }}>{title}</h1>
      <p style={{ color: 'var(--muted)' }}>Under development.</p>
    </div>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    openDB()
      .then(() => setReady(true))
      .catch(err => setError(String(err)));
  }, []);

  if (!ready) {
    return (
      <main className="startup">
        <h1>BeABetterFootballer</h1>
        <p>{error || 'Initializing database...'}</p>
      </main>
    );
  }

  return (
  <Routes>
    <Route element={<AppLayout />}>
      <Route index element={<Dashboard />} />
      <Route path="settings" element={<Settings />} />
      <Route path="profile" element={<PlayerProfile />} />
      <Route path="calendar" element={<Calendar />} />
      <Route path="exercises" element={<ExerciseLibrary />} />
      <Route path="programs" element={<WorkoutBuilder />} />
      <Route path="workout" element={<LiveWorkout />} />
      <Route path="gym" element={<GymTracker />} />
      <Route path="history" element={<WorkoutHistory />} />
      <Route path="planner" element={<TrainingPlanner />} />
      <Route path="seasons" element={<SeasonPlanner />} />
      <Route path="timers" element={<ExerciseTimers />} />
      <Route path="tests" element={<PerformanceCenter key="tests" mode="tests"/>}/>
<Route path="assessments" element={<PerformanceCenter key="lab" mode="lab"/>}/>
<Route path="records" element={<PerformanceCenter key="records" mode="records"/>}/>
<Route path="nutrition" element={<NutritionCenter key="food" mode="food"/>}/>
<Route path="macros" element={<NutritionCenter key="macros" mode="macros"/>}/>
<Route path="hydration" element={<NutritionCenter key="water" mode="water"/>}/>
<Route path="meals" element={<MealPlanning key="meals" mode="meals"/>}/>
<Route path="recipes" element={<MealPlanning key="recipes" mode="recipes"/>}/>
<Route path="shopping" element={<MealPlanning key="shopping" mode="shopping"/>}/>
<Route path="comparison" element={<PlayerComparison/>}/>
<Route path="readiness" element={<WellnessCenter mode="readiness" />} />
<Route path="sleep" element={<WellnessCenter mode="sleep" />} />
<Route path="recovery" element={<WellnessCenter mode="recovery" />} />
<Route path="training-load" element={<WellnessCenter mode="trainingLoad" />} />
<Route path="injuries" element={<WellnessCenter mode="injuries" />} />
<Route path="female-athlete" element={<WellnessCenter mode="cycleLogs" />} />
<Route path="matches" element={<MatchCenter mode="matches" />} />
<Route path="match-analysis" element={<MatchCenter mode="matchReviews" />} />
<Route path="feedback" element={<MatchCenter mode="coachFeedback" />} />
<Route path="video-analysis" element={<MatchCenter mode="media" />} />
<Route path="football-iq" element={<FootballAcademy mode="iq" />} />
<Route path="tactics" element={<FootballAcademy mode="tactics" />} />
<Route path="quizzes" element={<FootballAcademy mode="quizzes" />} />
<Route path="videos" element={<FootballAcademy mode="videos" />} />
<Route path="positions" element={<FootballAcademy mode="positions" />} />
<Route path="30-days" element={<ChallengeCenter mode="30-days" />} />
<Route path="challenges" element={<ChallengeCenter mode="active" />} />
<Route path="challenge-library" element={<ChallengeCenter mode="library" />} />
<Route path="habits" element={<ChallengeCenter mode="habits" />} />
<Route path="achievements" element={<ChallengeCenter mode="achievements" />} />
<Route path="goals" element={<DevelopmentCenter mode="goals" />} />
<Route path="ratings" element={<DevelopmentCenter mode="ratings" />} />
<Route path="progress" element={<DevelopmentCenter mode="progress" />} />
<Route path="weekly-reports" element={<ReportsCenter mode="weekly" />} />
<Route path="monthly-reports" element={<ReportsCenter mode="monthly" />} />
<Route path="insights" element={<ReportsCenter mode="insights" />} />
<Route path="football-cv" element={<CareerCenter mode="cv" />} />
<Route path="portfolio" element={<CareerCenter mode="portfolio" />} />
<Route path="highlights" element={<CareerCenter mode="highlights" />} />
<Route path="clubs" element={<CareerCenter mode="clubs" />} />
<Route path="mental" element={<PersonalGrowth mode="mental" />} />
<Route path="journal" element={<PersonalGrowth mode="journal" />} />
<Route path="personal-goals" element={<PersonalGrowth mode="personal-goals" />} />
<Route path="notifications" element={<Notifications />} />
      <Route path="*" element={<ComingSoon />} />
    </Route>
  </Routes>
);
}