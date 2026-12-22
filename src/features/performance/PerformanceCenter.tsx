import { useEffect, useState } from 'react';
import { Activity, Trophy, TrendingUp, Save, ClipboardList } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { getAll, save, newId } from '../../db';
import type { Row } from '../../db';
import '../../styles/performance.css';
import { testGuides } from './PlayerComparison';

type Mode='tests'|'lab'|'records';
type Direction='higher'|'lower'|'neutral';
type Definition=Row&{name:string;category:string;unit:string;direction:Direction};
type Result=Row&{testId:string;date:string;value:number;protocol?:string;notes?:string};
type Measurement=Row&{metric:string;date:string;value:number|string;unit?:string;assessmentId?:string;notes?:string};
type Assessment=Row&{date:string;name?:string};

const definitions:Definition[]=([
  ['sprint5','5m Sprint','Speed','sec','lower'],
  ['sprint10','10m Sprint','Speed','sec','lower'],
  ['sprint20','20m Sprint','Speed','sec','lower'],
  ['sprint30','30m Sprint','Speed','sec','lower'],
  ['cmj','Countermovement Jump','Power','cm','higher'],
  ['sj','Squat Jump','Power','cm','higher'],
  ['broad','Standing Broad Jump','Power','cm','higher'],
  ['yoyo','Yo-Yo IR1','Endurance','m','higher'],
  ['beep','Beep Test – Total Shuttles','Endurance','shuttles','higher'],
  ['cooper','Cooper Test','Endurance','m','higher'],
  ['rsa','Repeated Sprint – Mean Time','Endurance','sec','lower'],
  ['505','505 Agility Test','Agility','sec','lower'],
  ['ttest','T-Test','Agility','sec','lower'],
  ['illinois','Illinois Agility Test','Agility','sec','lower'],
  ['pushups','Push-ups','Strength','reps','higher'],
  ['grip','Grip Strength','Strength','kg','higher'],
  ['plank','Plank Hold','Core','sec','higher'],
  ['passing','Passing Accuracy','Technical','%','higher'],
  ['weakfoot','Weak Foot Accuracy','Technical','%','higher'],
  ['shooting','Shooting Accuracy','Technical','%','higher'],
  ['dribbling','Dribbling Test','Technical','sec','lower'],
  ['juggling','Ball Juggling','Technical','touches','higher'],
  ['reach','Sit and Reach','Mobility','cm','higher'],
  ['ankle','Knee to Wall','Mobility','cm','neutral']
] as const).map(([id,name,category,unit,direction])=>({
  id:`perf-${id}`,name,category,unit,direction
}));

const labMetrics=[
  ['VO₂max','ml/kg/min'],['HRmax','bpm'],['vVO₂max','km/h'],
  ['VLT','km/h'],['Max Speed','km/h'],['Body Mass','kg'],
  ['Body Fat','%'],['Fat Mass','kg'],['Lean Mass','kg'],
  ['BMI','kg/m²'],['CMJ','cm'],['Flexibility','cm']
];

const today=()=>{
  const d=new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

const numeric=(v:number|string)=>{
  if(typeof v==='number')return v;
  return v.trim()===''?NaN:Number(v.replace(',','.'));
};

const metricKey=(name:string,unit:string)=>JSON.stringify([name,unit]);
const fmt=(n:number)=>Number(n.toFixed(2));

let pending:Promise<void>|undefined;
function seedTests(){
  return pending??=(async()=>{
    const ids=new Set((await getAll<Definition>('testDefinitions')).map(x=>x.id));
    for(const d of definitions)if(!ids.has(d.id))await save('testDefinitions',d);
  })().finally(()=>{pending=undefined;});
}

export default function PerformanceCenter({mode='tests'}:{mode?:Mode}){
  const lab=mode==='lab',records=mode==='records';
  const [results,setResults]=useState<Result[]>([]);
  const [measurements,setMeasurements]=useState<Measurement[]>([]);
  const [selected,setSelected]=useState(definitions[0].id);
  const [labSelected,setLabSelected]=useState(metricKey(...['VO₂max','ml/kg/min'] as [string,string]));
  const [date,setDate]=useState(today);
  const [value,setValue]=useState('');
  const [protocol,setProtocol]=useState('');
  const [notes,setNotes]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);

  const refresh=async()=>{
    const [r,m]=await Promise.all([
      getAll<Result>('testResults'),getAll<Measurement>('measurements')
    ]);
    setResults(r);setMeasurements(m);
  };

  useEffect(()=>{
    seedTests().then(refresh).catch(e=>setError(String(e))).finally(()=>setLoading(false));
  },[]);

  const def=definitions.find(x=>x.id===selected)??definitions[0];

  const options=[...new Map([
    ...labMetrics.map(([name,unit])=>({name,unit})),
    ...measurements.map(x=>({name:String(x.metric),unit:String(x.unit??'')}))
  ].map(x=>[metricKey(x.name,x.unit),x])).values()];

  const metric=options.find(x=>metricKey(x.name,x.unit)===labSelected)??options[0];
  const unit=lab?metric.unit:def.unit;
  const direction:Direction=lab?'neutral':def.direction;

  const protocols=[...new Set(results.filter(x=>x.testId===selected)
    .map(x=>x.protocol??''))].sort();

  const history=(lab
    ?measurements.filter(x=>metricKey(String(x.metric),String(x.unit??''))===labSelected)
    :results.filter(x=>x.testId===selected&&(x.protocol??'')===protocol.trim())
  ).map(x=>({...x,value:numeric(x.value)}))
    .filter(x=>Number.isFinite(x.value))
    .sort((a,b)=>a.date.localeCompare(b.date)||(a.createdAt??'').localeCompare(b.createdAt??''));

  const first=history[0]?.value,last=history.at(-1)?.value;
  const best=history.length&&direction!=='neutral'
    ?direction==='lower'?Math.min(...history.map(x=>x.value)):Math.max(...history.map(x=>x.value))
    :undefined;

  const change=first!==undefined&&last!==undefined&&first!==0
    ?fmt((last-first)/Math.abs(first)*100):undefined;

  const add=async()=>{
    setError('');
    const v=numeric(value);
    if(!date||!Number.isFinite(v)||date>today()){setError('Enter a valid measurement and date.');return;}
    if(v<0&&(lab||selected!=='perf-reach')){setError('Invalid negative value.');return;}
    if(!lab&&!protocol.trim()){setError('Enter the test protocol or setup.');return;}
    if(!lab&&unit==='%'&&v>100){setError('Accuracy must be between 0 and 100.');return;}

    setBusy(true);
    try{
      if(lab){
        const id=`lab-${date}`;
        const existing=await getAll<Assessment>('assessments');
        if(!existing.some(x=>x.id===id))
          await save<Assessment>('assessments',{id,date,name:'Laboratory Assessment'});

        await save<Measurement>('measurements',{
          id:newId(),assessmentId:id,date,metric:metric.name,unit,value:v,notes
        });
      }else{
        await save<Result>('testResults',{
          id:newId(),testId:selected,date,value:v,protocol:protocol.trim(),notes
        });
      }
      setValue('');setNotes('');await refresh();
    }catch(e){setError(String(e));}
    finally{setBusy(false);}
  };

  const stats=[
    {label:'Baseline',value:first},
    {label:'Latest',value:last},
    {label:direction==='neutral'?'Measurements':'Personal Best',value:direction==='neutral'?history.length:best},
    {label:'Change',value:change}
  ];

  if(loading)return <div className="panel">Loading performance data...</div>;

  return <div className="pf-page">
    <h1 className="page-title">{lab?'Laboratory Assessments':records?'Personal Records':'Performance Tests'}</h1>
    {error&&<div className="pf-error">{error}</div>}

    <section className="panel pf-form">
      <label>{lab?'Measurement':'Performance Test'}
        {lab?<select value={labSelected} onChange={e=>setLabSelected(e.target.value)}>
          {options.map(x=><option key={metricKey(x.name,x.unit)} value={metricKey(x.name,x.unit)}>{x.name} ({x.unit||'unit unknown'})</option>)}
        </select>:<select value={selected} onChange={e=>{setSelected(e.target.value);setProtocol('');}}>
          {[...new Set(definitions.map(x=>x.category))].map(c=><optgroup key={c} label={c}>
            {definitions.filter(x=>x.category===c).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}
          </optgroup>)}
        </select>}
      </label>

      {!lab&&<label>Test protocol / equipment / conditions
        <input list="pf-protocols" value={protocol}
          placeholder="e.g. 10m, electronic timing, standing start"
          onChange={e=>setProtocol(e.target.value)}/>
        <datalist id="pf-protocols">{protocols.filter(Boolean).map(p=><option key={p} value={p}/>)}</datalist>
      </label>}

      {!lab&&!records&&<div className="pf-guide">
  <strong>Testing Protocol</strong>
  <p>{testGuides[selected]}</p>
  <small className="muted">Maximal performance tests should be supervised by a qualified professional.</small>
</div>}

      {!records&&<>
        <div className="pf-fields">
          <label>Date<input type="date" max={today()} value={date} onChange={e=>setDate(e.target.value)}/></label>
          <label>Result ({unit})<input type="number" step="any" value={value} onChange={e=>setValue(e.target.value)}/></label>
        </div>
        <textarea placeholder="Notes / test conditions..." rows={2} value={notes} onChange={e=>setNotes(e.target.value)}/>
        <button className="btn btn-primary" disabled={busy||!value} onClick={add}><Save size={16}/> Save result</button>
      </>}
    </section>

    <div className="pf-stats">{stats.map(({label,value:v})=>
      <div className="panel pf-stat" key={label}>
        <small>{label}</small>
        <strong>{v===undefined?'—':`${fmt(v)}${label==='Change'?'%':label==='Measurements'?'':` ${unit}`}`}</strong>
      </div>
    )}</div>

    <section className="panel pf-form">
      <h3><TrendingUp size={18}/> Performance Trend</h3>
      {history.length?<ResponsiveContainer width="100%" height={250}>
        <LineChart data={history}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3"/>
          <XAxis dataKey="date" fontSize={10} stroke="var(--muted)"/>
          <YAxis width={48} fontSize={11} stroke="var(--muted)" domain={['auto','auto']}/>
          <Tooltip contentStyle={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:8}}/>
          <Line dataKey="value" stroke="var(--primary)" strokeWidth={3} dot={{r:4}}/>
        </LineChart>
      </ResponsiveContainer>:<div className="pf-empty">No measurements for this test or protocol.</div>}
      <small className="muted">Compare results using the same measurement method and equipment.</small>
    </section>

    {records&&<section className="panel pf-form">
      <h3><Trophy size={18}/> All Personal Records</h3>
      {definitions.filter(d=>d.direction!=='neutral').flatMap(d=>{
        const list=results.filter(r=>r.testId===d.id&&Number.isFinite(r.value));
        return [...new Set(list.map(r=>r.protocol??''))].map(p=>{
          const values=list.filter(r=>(r.protocol??'')===p).map(r=>r.value);
          const best=d.direction==='lower'?Math.min(...values):Math.max(...values);
          return <div className="pf-record" key={`${d.id}:${p}`}>
            <div><strong>{d.name}</strong><small>{p||'Protocol unknown'}</small></div>
            <strong>{fmt(best)} {d.unit}</strong>
          </div>;
        });
      })}
      {!results.length&&<div className="pf-empty">No personal records yet.</div>}
    </section>}

    <section className="panel pf-form">
      <h3><ClipboardList size={18}/> Measurement History</h3>
      {!history.length&&<div className="pf-empty">No recorded results.</div>}
      {[...history].reverse().map(x=><div className="pf-record" key={x.id}>
        <div><strong>{x.date}</strong><small>{x.notes||'Recorded result'}</small></div>
        <strong><Activity size={14}/> {fmt(x.value)} {unit}</strong>
      </div>)}
    </section>
  </div>;
}
export { definitions };