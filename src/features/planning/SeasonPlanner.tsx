import { useEffect, useState } from 'react';
import { CalendarDays, Target, Plus, Trash2, Pencil } from 'lucide-react';
import { getAll, save, remove, newId } from '../../db';
import type { Row } from '../../db';
import '../../styles/planner.css';

type Season=Row&{name:string;startDate:string;endDate:string};
type Phase=Row&{seasonId:string;name:string;startDate:string;endDate:string;goal:string};

const initialSeason={name:'Development 2027',startDate:'2027-01-01',endDate:'2027-06-30'};
const emptyPhase={name:'',startDate:'',endDate:'',goal:''};
const today=()=>{
  const d=new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

export default function SeasonPlanner(){
  const [seasons,setSeasons]=useState<Season[]>([]);
  const [phases,setPhases]=useState<Phase[]>([]);
  const [selected,setSelected]=useState('');
  const [season,setSeason]=useState(initialSeason);
  const [phase,setPhase]=useState(emptyPhase);
  const [editing,setEditing]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);

  const refresh=async()=>{
    setSeasons(await getAll<Season>('seasons'));
    setPhases(await getAll<Phase>('phases'));
  };

  useEffect(()=>{
    Promise.all([getAll<Season>('seasons'),getAll<Phase>('phases')])
      .then(([s,p])=>{setSeasons(s);setPhases(p);setSelected(s[0]?.id??'');})
      .catch(e=>setError(String(e)));
  },[]);

  const active=seasons.find(x=>x.id===selected);
  const list=phases.filter(x=>x.seasonId===selected).sort((a,b)=>a.startDate.localeCompare(b.startDate));

  const run=async(action:()=>Promise<void>)=>{
    setBusy(true);setError('');
    try{await action();await refresh();}
    catch(e){setError(String(e));}
    finally{setBusy(false);}
  };

  const createSeason=()=>run(async()=>{
    if(!season.name.trim()||!season.startDate||!season.endDate||season.startDate>season.endDate)
      throw Error('Enter valid season details.');
    const id=newId();
    await save<Season>('seasons',{id,...season});
    setSelected(id);setPhase(emptyPhase);setEditing('');
  });

  const addPhase=()=>run(async()=>{
    if(!active||!phase.name.trim()||!phase.startDate||!phase.endDate||phase.startDate>phase.endDate)
      throw Error('Enter valid phase details.');
    if(phase.startDate<active.startDate||phase.endDate>active.endDate)
      throw Error('Phase must be inside the season.');
    if(list.some(x=>x.id!==editing&&phase.startDate<=x.endDate&&phase.endDate>=x.startDate))
      throw Error('Training phases cannot overlap.');

    await save<Phase>('phases',{
      ...list.find(x=>x.id===editing),id:editing||newId(),seasonId:selected,...phase
    });
    setPhase(emptyPhase);setEditing('');
  });

  const edit=(p:Phase)=>{
    setEditing(p.id);setPhase({name:p.name,startDate:p.startDate,endDate:p.endDate,goal:p.goal??''});
  };

  const deletePhase=(id:string)=>run(async()=>{
    if(!window.confirm('Delete this training phase?'))return;
    await remove('phases',id);
    if(editing===id){setEditing('');setPhase(emptyPhase);}
  });

  return <div className="tp-page">
    <h1 className="page-title">Season Planner</h1>
    {error&&<div className="tp-error">{error}</div>}

    <div className="panel tp-form">
      <h3><CalendarDays size={18}/> Create Season</h3>
      <div className="tp-fields">
        <label className="tp-full">Name<input value={season.name} onChange={e=>setSeason({...season,name:e.target.value})}/></label>
        <label>Start<input type="date" value={season.startDate} onChange={e=>setSeason({...season,startDate:e.target.value})}/></label>
        <label>End<input type="date" value={season.endDate} onChange={e=>setSeason({...season,endDate:e.target.value})}/></label>
      </div>
      <button className="btn btn-primary" disabled={busy} onClick={createSeason}><Plus size={16}/> Create season</button>
    </div>

    <div className="panel tp-form">
      <h3>My Seasons</h3>
      <div className="tp-fields"><label className="tp-full">Season
        <select value={selected} onChange={e=>{setSelected(e.target.value);setEditing('');setPhase(emptyPhase);}}>
          <option value="">Select season</option>
          {seasons.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </label></div>
      {active&&<small className="muted">{active.startDate} – {active.endDate} · {list.length} phases</small>}
    </div>

    {active&&<>
      <div className="panel tp-form">
        <h3><Target size={18}/> {editing?'Edit Phase':'Add Training Phase'}</h3>
        <div className="tp-fields">
          <label className="tp-full">Phase name<input value={phase.name} onChange={e=>setPhase({...phase,name:e.target.value})}/></label>
          <label>Start<input type="date" min={active.startDate} max={active.endDate} value={phase.startDate} onChange={e=>setPhase({...phase,startDate:e.target.value})}/></label>
          <label>End<input type="date" min={active.startDate} max={active.endDate} value={phase.endDate} onChange={e=>setPhase({...phase,endDate:e.target.value})}/></label>
          <label className="tp-full">Development goals<input value={phase.goal} onChange={e=>setPhase({...phase,goal:e.target.value})}/></label>
        </div>
        <div className="tp-actions">
          {editing&&<button className="btn" onClick={()=>{setEditing('');setPhase(emptyPhase);}}>Cancel</button>}
          <button className="btn btn-primary" disabled={busy} onClick={addPhase}>{editing?'Save changes':'Add phase'}</button>
        </div>
      </div>

      <div className="panel tp-form">
        <h3>Season Timeline</h3>
        {!list.length&&<small className="muted">No training phases yet.</small>}
        {list.map((p,i)=>
          <div className="tp-event" key={p.id}>
            <strong className="sp-number">{i+1}</strong>
            <div className="tp-info">
              <strong>{p.name}</strong>
              <small>{p.startDate} – {p.endDate}</small>
              <small>{p.goal}</small>
              <span className="tag">{today()>p.endDate?'Past':today()<p.startDate?'Upcoming':'Active'}</span>
            </div>
            <button className="icon-btn" aria-label="Edit phase" onClick={()=>edit(p)}><Pencil size={16}/></button>
            <button className="icon-btn" aria-label="Delete phase" disabled={busy} onClick={()=>deletePhase(p.id)}><Trash2 size={16}/></button>
          </div>
        )}
      </div>
    </>}
  </div>;
}