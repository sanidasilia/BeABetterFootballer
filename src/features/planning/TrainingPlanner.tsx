import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Play, Trash2, Pencil } from 'lucide-react';
import { getAll, save, remove, newId } from '../../db';
import type { Row } from '../../db';
import { workoutService } from '../../services/workoutService';
import { seedWorkoutTemplates } from '../../data/workouts';
import type { Workout, WorkoutTemplate } from '../../types/workout';
import '../../styles/planner.css';
import SmartRescheduling from './SmartRescheduling';

type Event = Row & {
  date:string; type:string; title?:string; time?:string;
  duration?:number; notes?:string; status:string; templateId?:string;
};

const dateKey=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const shift=(date:string,n:number)=>{const d=new Date(`${date}T12:00:00`);d.setDate(d.getDate()+n);return dateKey(d);};
const monday=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return dateKey(d);};
const format=(d:string)=>new Date(`${d}T12:00:00`).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
const eventType=(t:WorkoutTemplate)=>t.category==='Recovery'?'recovery':t.category==='Mobility'?'mobility':t.location==='Gym'?'gym':'individual';

export default function TrainingPlanner(){
  const navigate=useNavigate();
  const [week,setWeek]=useState(monday);
  const [date,setDate]=useState(dateKey(new Date()));
  const [time,setTime]=useState('');
  const [templateId,setTemplateId]=useState('');
  const [editing,setEditing]=useState<Event|null>(null);
  const [events,setEvents]=useState<Event[]>([]);
  const [templates,setTemplates]=useState<WorkoutTemplate[]>([]);
  const [workouts,setWorkouts]=useState<Workout[]>([]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);

  const refresh=async()=>{
    const [e,t,w]=await Promise.all([getAll<Event>('calendar'),workoutService.templates(),workoutService.workouts()]);
    setEvents(e);setTemplates(t.filter(x=>x.exercises.length));setWorkouts(w);
  };

  useEffect(()=>{seedWorkoutTemplates().then(refresh).catch(e=>setError(String(e)));},[]);

  const run=async(action:()=>Promise<void>)=>{
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');
    try{await action();}catch(e){setError(String(e));}
    finally{lock.current=false;setBusy(false);}
  };

  const reset=()=>{setEditing(null);setTemplateId('');setTime('');};
  const moveWeek=(n:number)=>{const next=shift(week,n);setWeek(next);setDate(next);reset();};
  const selected=templates.find(x=>x.id===templateId);
  const linked=(id:string)=>workouts.find(x=>x.calendarId===id&&x.status!=='cancelled');

  const add=()=>run(async()=>{
    if(!selected||!date)return;
    if(editing&&linked(editing.id))throw Error('This workout has already started.');
    await save<Event>('calendar',{
      ...editing,id:editing?.id??newId(),date,time,type:eventType(selected),
      title:selected.name,templateId:selected.id,duration:selected.duration,status:'planned'
    });
    reset();await refresh();
  });

  const edit=(e:Event)=>{
    setEditing(e);setDate(e.date);setTime(e.time??'');setTemplateId(e.templateId??'');
  };

  const cancel=(e:Event)=>run(async()=>{
    if(linked(e.id)||!window.confirm(`Remove "${e.title}" from the calendar?`))return;
    await remove('calendar',e.id);await refresh();
    if(editing?.id===e.id)reset();
  });

  const start=(e:Event)=>run(async()=>{
    const latest=await workoutService.workouts();
    const active=latest.find(x=>x.status==='in-progress');
    if(active){
      if(active.calendarId===e.id){navigate('/workout');return;}
      throw Error('Finish your active workout first.');
    }
    if(latest.some(x=>x.calendarId===e.id&&x.status==='completed'))return;

    const template=templates.find(x=>x.id===e.templateId);
    if(!template)return;
    if(e.date!==dateKey(new Date())&&!window.confirm('Start this workout today instead of its planned date?'))return;

    await workoutService.saveWorkout({
      id:newId(),calendarId:e.id,templateId:template.id,name:template.name,
      date:dateKey(new Date()),status:'in-progress',
      startedAt:new Date().toISOString(),exercises:structuredClone(template.exercises)
    });

    navigate('/workout');
  });

  const days=Array.from({length:7},(_,i)=>shift(week,i));
  const conflict=events.some(x=>x.date===date&&x.status!=='cancelled'&&
    ['match','teamTraining'].includes(x.type));

  return <div className="tp-page">
    <h1 className="page-title">Training Planner</h1>
    {error&&<div className="tp-error">{error}</div>}

    <div className="panel tp-header">
      <button className="btn" aria-label="Previous week" onClick={()=>moveWeek(-7)}><ChevronLeft size={18}/></button>
      <strong><CalendarDays size={18}/> {format(week)} – {format(shift(week,6))}</strong>
      <button className="btn" aria-label="Next week" onClick={()=>moveWeek(7)}><ChevronRight size={18}/></button>
    </div>

    <div className="panel tp-form">
      <h3>{editing?'Edit scheduled workout':'Schedule workout'}</h3>
      <div className="tp-fields">
        <label>Date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
        <label>Time<input type="time" value={time} onChange={e=>setTime(e.target.value)}/></label>
        <label className="tp-full">Workout
          <select value={templateId} onChange={e=>setTemplateId(e.target.value)}>
            <option value="">Select workout...</option>
            {templates.map(x=><option key={x.id} value={x.id}>{x.name} · {x.duration} min</option>)}
          </select>
        </label>
      </div>
      {selected&&<div className="tags"><span className="tag">{selected.category}</span><span className="tag">{selected.intensity}</span><span className="tag">{selected.duration} min</span></div>}
      {conflict&&<small className="tp-warning">Team training or match scheduled on this date. Review the combined workload.</small>}
      <div className="tp-actions">
        {editing&&<button className="btn" onClick={reset}>Cancel</button>}
        <button className="btn btn-primary" disabled={busy||!selected||!date} onClick={add}><Plus size={17}/> {editing?'Save changes':'Schedule workout'}</button>
      </div>
    </div>

<SmartRescheduling events={events} templates={templates}
  workouts={workouts} onMoved={refresh}/>
  
    <div className="tp-week">{days.map(day=>{
      const list=events.filter(x=>x.date===day).sort((a,b)=>(a.time??'').localeCompare(b.time??''));
      return <div className="panel tp-day" key={day}>
        <div className="section-header"><strong>{format(day)}</strong>
          <button className="icon-btn" aria-label="Schedule on this date" onClick={()=>{reset();setDate(day);}}><Plus size={18}/></button>
        </div>
        {!list.length&&<small className="muted">No scheduled sessions</small>}
        {list.map(e=>{
          const w=linked(e.id), finished=w?.status==='completed'||e.status==='completed';
          return <div className={`tp-event ${e.type}`} key={e.id}>
            <div className="tp-info">
              <strong>{e.title??e.type}</strong>
              <small>{e.time||'Flexible'} · {e.duration?`${e.duration} min · `:''}{finished?'Completed':w?.status??e.status}</small>
            </div>
            {e.templateId&&!finished&&e.status!=='cancelled'&&<>
              <button className="icon-btn" disabled={busy} aria-label="Start workout" onClick={()=>start(e)}><Play size={17}/></button>
              {!w&&<>
                <button className="icon-btn" aria-label="Edit" onClick={()=>edit(e)}><Pencil size={16}/></button>
                <button className="icon-btn" disabled={busy} aria-label="Remove" onClick={()=>cancel(e)}><Trash2 size={16}/></button>
              </>}
            </>}
            {finished&&<span className="tag">Done</span>}
          </div>;
        })}
      </div>;
    })}</div>
  </div>;
}