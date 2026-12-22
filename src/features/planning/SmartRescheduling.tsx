import { useState } from 'react';
import { Brain, ArrowRight, Check } from 'lucide-react';
import { getAll, save } from '../../db';
import type { Row } from '../../db';
import type { Workout, WorkoutTemplate } from '../../types/workout';

type Event = Row & {
  date:string; type:string; title?:string; status:string; templateId?:string;
};

type Props = {
  events:Event[]; templates:WorkoutTemplate[];
  workouts:Workout[]; onMoved:()=>Promise<void>;
};

const dateKey=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const shift=(date:string,n:number)=>{const d=new Date(`${date}T12:00:00`);d.setDate(d.getDate()+n);return dateKey(d);};
const blockers=['match','teamTraining','rest','holiday'];

function suggestions(events:Event[],templates:WorkoutTemplate[],workouts:Workout[]){
  const active=events.filter(e=>e.status!=='cancelled');
  const today=dateKey(new Date());

  return active.filter(e=>e.templateId&&e.status==='planned'&&e.date>=today&&
    !workouts.some(w=>w.calendarId===e.id&&w.status!=='cancelled')
  ).flatMap(e=>{
    const t=templates.find(x=>x.id===e.templateId);
    if(!t)return [];

    const nearbyMatch=(date:string)=>active.some(x=>x.type==='match'&&
      [shift(date,-1),shift(date,1)].includes(x.date));

    const conflict=active.some(x=>x.id!==e.id&&x.date===e.date&&blockers.includes(x.type))
      ||(t.intensity==='High'&&nearbyMatch(e.date));

    if(!conflict)return [];

    const next=Array.from({length:7},(_,i)=>shift(e.date,i+1)).find(date=>
      !active.some(x=>x.id!==e.id&&x.date===date)&&
      !(t.intensity==='High'&&nearbyMatch(date))
    );

    return [{event:e,next,reason:'Review team, match and recovery schedule.'}];
  });
}

export default function SmartRescheduling({events,templates,workouts,onMoved}:Props){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const items=suggestions(events,templates,workouts);

  const move=async(id:string,next:string)=>{
    setBusy(true);setError('');
    try{
      const [e,t,w]=await Promise.all([
        getAll<Event>('calendar'),getAll<WorkoutTemplate>('workoutTemplates'),
        getAll<Workout>('workouts')
      ]);
      const item=suggestions(e,t,w).find(x=>x.event.id===id&&x.next===next);
      if(!item)throw Error('Schedule changed. Review the new suggestions.');
      await save('calendar',{...item.event,date:next});
      await onMoved();
    }catch(e){setError(String(e));}
    finally{setBusy(false);}
  };

  return <section className="panel tp-form">
    <h3><Brain size={19}/> Smart Rescheduling</h3>
    {error&&<small className="tp-error">{error}</small>}
    {!items.length&&<small className="muted"><Check size={14}/> No scheduling conflicts detected.</small>}
    {items.map(({event,next,reason})=>
      <div className="tp-event" key={event.id}>
        <div className="tp-info">
          <strong>{event.title}</strong>
          <small>{event.date} {next?`→ ${next}`:'· No available date'}</small>
          <small>{reason}</small>
        </div>
        {next&&<button className="btn btn-primary" disabled={busy}
          onClick={()=>move(event.id,next)}><ArrowRight size={15}/> Move</button>}
      </div>
    )}
    <small className="muted">Calendar suggestions only. Confirm recovery before training.</small>
  </section>;
}