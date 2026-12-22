import { useEffect, useRef, useState } from 'react';
import { Timer, Play, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import '../../styles/timers.css';

type Mode='Stopwatch'|'Countdown'|'HIIT'|'Tabata'|'EMOM'|'Beep';
const modes:Mode[]=['Stopwatch','Countdown','HIIT','Tabata','EMOM','Beep'];
const format=(s:number)=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;

export default function ExerciseTimers(){
  const [mode,setMode]=useState<Mode>('HIIT');
  const [work,setWork]=useState(30);
  const [rest,setRest]=useState(30);
  const [rounds,setRounds]=useState(8);
  const [elapsed,setElapsed]=useState(0);
  const [running,setRunning]=useState(false);
  const [sound,setSound]=useState(true);
  const [done,setDone]=useState(false);

  const started=useRef(0),base=useRef(0),lastPhase=useRef(0);
  const audio=useRef<AudioContext|null>(null);

  const w=Math.min(3600,Math.max(1,Math.floor(work||1)));
  const r=Math.min(3600,Math.max(0,Math.floor(rest||0)));
  const count=Math.min(100,Math.max(1,Math.floor(rounds||1)));
  const phases:{label:string;seconds:number;round:number}[]=[];

  if(mode==='Countdown')phases.push({label:'COUNTDOWN',seconds:w,round:1});
  else if(mode!=='Stopwatch'){
    for(let i=1;i<=count;i++){
      phases.push({label:mode==='EMOM'?'MINUTE':mode==='Beep'?'INTERVAL':'WORK',
        seconds:mode==='Tabata'?20:mode==='EMOM'?60:w,round:i});
      if(mode==='Tabata'||(mode==='HIIT'&&r>0&&i<count))
        phases.push({label:'REST',seconds:mode==='Tabata'?10:r,round:i});
    }
  }

  let total=0;
  const timeline=phases.map(p=>{
    const start=total;total+=p.seconds*1000;
    return {...p,start,end:total};
  });

  const phaseIndex=timeline.findIndex(p=>elapsed<p.end);
  const phase=timeline[phaseIndex];
  const remaining=phase?Math.max(0,Math.ceil((phase.end-elapsed)/1000)):0;
  const shown=mode==='Stopwatch'?Math.floor(elapsed/1000):remaining;
  const progress=phase?Math.max(0,(phase.end-elapsed)/(phase.seconds*1000)):0;

  const beep=()=>{
    if(!sound||!audio.current||audio.current.state!=='running')return;
    const ctx=audio.current,o=ctx.createOscillator(),g=ctx.createGain();
    o.type='sine';o.frequency.value=880;
    g.gain.setValueAtTime(.15,ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.25);
    o.connect(g);g.connect(ctx.destination);
    o.start();o.stop(ctx.currentTime+.25);
  };

  const start=()=>{
    if(sound&&typeof AudioContext!=='undefined'){
      try{
        audio.current??=new AudioContext();
        void audio.current.resume().catch(()=>{});
      }catch{/* Timer remains functional without audio */}
    }
    if(done){base.current=0;setElapsed(0);setDone(false);lastPhase.current=0;}
    started.current=Date.now();setRunning(true);
  };

  const pause=()=>{
    base.current+=Date.now()-started.current;
    setElapsed(base.current);setRunning(false);
  };

  const reset=()=>{
    setRunning(false);setDone(false);setElapsed(0);
    base.current=0;lastPhase.current=0;
  };

  const changeMode=(m:Mode)=>{
    reset();setMode(m);
    setWork(m==='Countdown'?60:m==='Beep'?10:30);
    setRest(30);setRounds(8);
  };

  useEffect(()=>{
    if(!running)return;
    const tick=()=>{
      const next=base.current+Date.now()-started.current;
      if(mode!=='Stopwatch'&&next>=total){
        setElapsed(total);base.current=total;
        setRunning(false);setDone(true);beep();return;
      }
      setElapsed(next);
      if(mode!=='Stopwatch'){
        const index=timeline.findIndex(p=>next<p.end);
        if(index!==lastPhase.current){lastPhase.current=index;beep();}
      }
    };
    tick();
    const id=window.setInterval(tick,100);
    return ()=>clearInterval(id);
  },[running,mode,total,work,rest,rounds,sound]);

  useEffect(()=>()=>{void audio.current?.close();audio.current=null;},[]);

  const locked=running||elapsed>0;

  return <div className="tm-page">
    <h1 className="page-title">Exercise Timers</h1>

    <div className="tm-tabs">{modes.map(m=>
      <button key={m} className={mode===m?'active':''} onClick={()=>changeMode(m)}>{m}</button>
    )}</div>

    <section className="panel tm-display">
      <div className="section-header">
        <span className="tag">{mode}</span>
        <button className="icon-btn" aria-label="Toggle sound" onClick={()=>setSound(!sound)}>
          {sound?<Volume2 size={21}/>:<VolumeX size={21}/>}
        </button>
      </div>

      <div className="tm-clock" style={{
        background:`conic-gradient(var(--primary) ${progress*360}deg,var(--surface-hover) 0deg)`
      }}>
        <div className="tm-clock-inner">
          <small>{done?'COMPLETED':mode==='Stopwatch'?'ELAPSED':phase?.label??'READY'}</small>
          <strong>{format(shown)}</strong>
          {mode!=='Stopwatch'&&mode!=='Countdown'&&
            <span>Round {done?count:phase?.round??1} / {count}</span>}
        </div>
      </div>

      <div className="tm-controls">
        <button className="btn" aria-label="Reset" onClick={reset}><RotateCcw size={21}/></button>
        <button className="btn btn-primary" onClick={running?pause:start}>
          {running?<Pause size={23}/>:<Play size={23}/>}
          {running?'Pause':done?'Restart':elapsed?'Resume':'Start'}
        </button>
      </div>

      {done&&<strong className="tm-success">Timer completed!</strong>}
    </section>

    {mode!=='Stopwatch'&&<section className="panel tm-settings">
      <h3><Timer size={18}/> Timer Settings</h3>

      {mode==='Tabata'&&<span className="muted">20 sec work / 10 sec rest</span>}
      {mode==='EMOM'&&<span className="muted">One interval every minute</span>}

      <div className="tm-fields">
        {['Countdown','HIIT','Beep'].includes(mode)&&<label>
          {mode==='HIIT'?'Work':mode==='Beep'?'Beep interval':'Duration'} (sec)
          <input type="number" min="1" max="3600" disabled={locked} value={work} onChange={e=>setWork(+e.target.value)}/>
        </label>}

        {mode==='HIIT'&&<label>Rest (sec)
          <input type="number" min="0" max="3600" disabled={locked} value={rest} onChange={e=>setRest(+e.target.value)}/>
        </label>}

        {mode!=='Countdown'&&<label>Rounds
          <input type="number" min="1" max="100" disabled={locked} value={rounds} onChange={e=>setRounds(+e.target.value)}/>
        </label>}
      </div>

      <span className="muted">Total duration: {format(total/1000)}</span>
    </section>}

    <small className="muted">Keep the app open for reliable sound alerts.</small>
  </div>;
}