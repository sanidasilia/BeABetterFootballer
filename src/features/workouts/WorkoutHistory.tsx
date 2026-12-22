import { useEffect, useState } from 'react';
import { Clock, Dumbbell, Activity, Trophy, Search } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { getAll } from '../../db';
import { workoutService } from '../../services/workoutService';
import { sessionLoad } from '../../utils/workoutMetrics';
import type { Workout, WorkoutSet } from '../../types/workout';
import type { Exercise } from '../../types/exercise';
import '../../styles/history.css';

const dateLabel = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB');
const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
const load = (w: Workout) => w.duration !== undefined && w.sessionRpe !== undefined
  ? sessionLoad(w.duration, w.sessionRpe) : null;

function summarize(w: Workout[], s: WorkoutSet[]) {
  const ids = new Set(w.map(x => x.id)), records = s.filter(x => ids.has(x.workoutId));
  const rpes = w.map(x => x.sessionRpe).filter((x): x is number => x !== undefined);
  const loads = w.map(load).filter((x): x is number => x !== null);
  return {
    sessions: w.length, minutes: w.reduce((a,x) => a+(x.duration??0),0),
    sets: records.filter(x=>x.completed).length, skipped: records.filter(x=>!x.completed).length,
    load: loads.length ? loads.reduce((a,x)=>a+x,0) : '—',
    rpe: rpes.length ? (rpes.reduce((a,x)=>a+x,0)/rpes.length).toFixed(1) : '—'
  };
}

export default function WorkoutHistory() {
  const [workouts,setWorkouts] = useState<Workout[]>([]);
  const [sets,setSets] = useState<WorkoutSet[]>([]);
  const [exercises,setExercises] = useState<Exercise[]>([]);
  const [search,setSearch] = useState('');
  const [period,setPeriod] = useState('all');
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');

  useEffect(()=>{
    Promise.all([workoutService.workouts(),workoutService.sets(),getAll<Exercise>('exercises')])
      .then(([w,s,e])=>{setWorkouts(w.filter(x=>x.status==='completed'));setSets(s);setExercises(e);})
      .catch(e=>setError(String(e))).finally(()=>setLoading(false));
  },[]);

  const n=Number(period), named=workouts.filter(x=>x.name.toLowerCase().includes(search.toLowerCase()));
  const visible=named.filter(x=>period==='all'||(x.date>=daysAgo(n-1)&&x.date<=daysAgo(0)))
    .sort((a,b)=>b.date.localeCompare(a.date));
  const previous=period==='all'?[]:named.filter(x=>x.date>=daysAgo(2*n-1)&&x.date<=daysAgo(n));
  const stats=summarize(visible,sets), before=summarize(previous,sets);
  const daily=new Map<string,number>();

  visible.forEach(w=>{const l=load(w);if(l!==null)daily.set(w.date,(daily.get(w.date)??0)+l);});
  const chart=[...daily.entries()].sort(([a],[b])=>a.localeCompare(b))
    .map(([date,load])=>({date:dateLabel(date),load}));

  const cards=[
    {icon:Trophy,label:'Workouts',value:stats.sessions},
    {icon:Clock,label:'Training Hours',value:(stats.minutes/60).toFixed(1)},
    {icon:Dumbbell,label:'Completed Sets',value:stats.sets},
    {icon:Activity,label:'Average RPE',value:stats.rpe}
  ];

  if(loading)return <div className="panel">Loading history...</div>;

  return <div className="wh-page">
    <h1 className="page-title">Workout History</h1>
    {error&&<div className="wh-error">{error}</div>}

    <div className="wh-toolbar">
      <div className="wh-search"><Search size={18}/><input placeholder="Search..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
      <select value={period} onChange={e=>setPeriod(e.target.value)}>
        <option value="all">All time</option>
        {[7,30,90].map(x=><option key={x} value={x}>Last {x} days</option>)}
      </select>
    </div>

    <div className="wh-stats">{cards.map(({icon:Icon,label,value})=>
      <div className="panel wh-stat" key={label}><Icon size={20}/><strong>{value}</strong><small>{label}</small></div>
    )}</div>

    <div className="panel wh-chart">
      <h3><Activity size={18}/> Training Load</h3>
      <strong className="wh-load">{stats.load}</strong>
      {chart.length?<ResponsiveContainer width="100%" height={240}>
        <BarChart data={chart}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3"/>
          <XAxis dataKey="date" fontSize={10} stroke="var(--muted)"/>
          <YAxis width={45} fontSize={11} stroke="var(--muted)"/>
          <Tooltip contentStyle={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:8}}/>
          <Bar dataKey="load" fill="var(--primary)" radius={[5,5,0,0]}/>
        </BarChart>
      </ResponsiveContainer>:<div className="wh-empty">No recorded training load.</div>}
      <small className="muted">Recorded session duration × RPE</small>
    </div>

    {period!=='all'&&<div className="panel">
      <h3>Period Comparison</h3>
      <table className="wh-table">
        <thead><tr><th>Metric</th><th>Previous</th><th>Current</th></tr></thead>
        <tbody>{([
          ['Workouts','sessions'],['Minutes','minutes'],['Completed sets','sets'],
          ['Skipped sets','skipped'],['Average RPE','rpe'],['Load','load']
        ] as const).map(([label,key])=>
          <tr key={key}><td>{label}</td><td>{before[key]}</td><td>{stats[key]}</td></tr>
        )}</tbody>
      </table>
    </div>}

    <div className="section-header"><h3>Training Sessions</h3><span className="tag">{visible.length} workouts</span></div>

    {!visible.length&&<div className="panel wh-empty">No workouts found.</div>}

    {visible.map(w=>{
      const records=sets.filter(s=>s.workoutId===w.id), done=records.filter(s=>s.completed).length;
      const planned=w.exercises.reduce((a,x)=>a+x.sets,0), progress=planned?Math.round(done/planned*100):0;
      return <details className="panel wh-session" key={w.id}>
        <summary>
          <div className="wh-session-icon"><Dumbbell size={22}/></div>
          <div className="wh-session-info"><strong>{w.name}</strong><small>{dateLabel(w.date)} · {w.duration??'—'} min</small></div>
          <span className="tag">RPE {w.sessionRpe??'—'}</span>
        </summary>
        <div className="wh-session-body">
          <div className="section-header"><small>{done}/{planned} completed</small><span>{progress}%</span></div>
          <div className="wh-progress"><div style={{width:`${Math.min(100,progress)}%`}}/></div>
          <small className="muted">Session load: {load(w)??'—'}</small>
          {w.notes&&<p className="wh-notes">{w.notes}</p>}

          {[...w.exercises].sort((a,b)=>a.order-b.order).map(x=>
            <div className="wh-exercise" key={x.id}>
              <div className="section-header">
                <strong>{exercises.find(e=>e.id===x.exerciseId)?.name??x.exerciseId}</strong>
                <span className="tag">{x.block}</span>
              </div>
              <div className="wh-table-wrap"><table className="wh-table">
                <thead><tr>{['Set','Kg','Reps','Sec','Metres','RPE','RIR','Status'].map(h=><th key={h}>{h}</th>)}</tr></thead>
                <tbody>{Array.from({length:x.sets},(_,i)=>{
                  const s=records.find(s=>s.workoutExerciseId===x.id&&s.setNumber===i+1);
                  return <tr key={i}>
                    {[i+1,s?.weight,s?.reps,s?.duration,s?.distance,s?.rpe,s?.rir].map((v,j)=><td key={j}>{v??'—'}</td>)}
                    <td className={s?.completed?'wh-done':'muted'}>{s?s.completed?'Done':'Skipped':'Not logged'}</td>
                  </tr>;
                })}</tbody>
              </table></div>
              {records.filter(s=>s.workoutExerciseId===x.id&&s.notes).map(s=>
                <small className="muted" key={s.id}>Set {s.setNumber}: {s.notes}</small>
              )}
            </div>
          )}
        </div>
      </details>;
    })}
  </div>;
}