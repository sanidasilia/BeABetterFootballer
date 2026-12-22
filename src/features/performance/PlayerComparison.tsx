import { useEffect, useState } from 'react';
import { Users, BookOpen } from 'lucide-react';
import { getAll } from '../../db';
import type { Row } from '../../db';
import '../../styles/performance.css';

type Reference={
  metric:string;unit:string;group:string;n?:number;
  mean:number;sd:number;protocol:string;source:string;
  url:string;testId?:string;aliases?:string[];
};

const greek='Semaltianou et al. (2025)';
const greekUrl='https://opensportssciencesjournal.com/contents/volumes/V18/e1875399X424840/e1875399X424840.pdf';
const norwegian='Haugen et al. (2012)';
const norwegianUrl='https://doi.org/10.1123/ijspp.7.4.340';
const spanish='Spanish professional players study (2025)';
const spanishUrl='https://doi.org/10.3390/jfmk10010079';

const references:Reference[]=[
  ...([
    ['Greek 3rd Division',21,51.87,5.36,12.95,1.32],
    ['Greek 2nd Division',17,48.41,5.73,11.52,1.46],
    ['Greek 1st Division',19,54.17,4.35,13.15,1.25],
    ['Greek National Team',10,53.66,4.42,13.40,.96],
    ['Greek Midfielders',22,52.84,5.49,13.13,1.39]
  ] as const).flatMap(([group,n,vo2,sd,vvo2,vsd])=>[
    {metric:'VO₂max',unit:'ml/kg/min',group,n,mean:vo2,sd,
      protocol:'Laboratory treadmill test with direct gas analysis',
      source:greek,url:greekUrl,aliases:['VO2max','VO₂max']},
    {metric:'vVO₂max',unit:'km/h',group,n,mean:vvo2,sd:vsd,
      protocol:'Running velocity at VO₂max, laboratory treadmill',
      source:greek,url:greekUrl,aliases:['vVO2max','vVO₂max']}
  ]),
  {metric:'10m Sprint',unit:'sec',group:'Norwegian Midfielders',n:62,mean:1.70,sd:.07,
    protocol:'10m split of indoor 40m sprint, electronic timing with start pad',
    source:norwegian,url:norwegianUrl,testId:'perf-sprint10'},
  {metric:'CMJ',unit:'cm',group:'Norwegian Midfielders',n:50,mean:28.4,sd:3.9,
    protocol:'Hands on hips, force platform, best jump',
    source:norwegian,url:norwegianUrl,testId:'perf-cmj'},
  {metric:'CMJ',unit:'cm',group:'Spanish Professional Midfielders',mean:24.46,sd:2.78,
    protocol:'Hands on hips, contact platform, mean of three jumps',
    source:spanish,url:spanishUrl,testId:'perf-cmj'},
  {metric:'Yo-Yo IR1',unit:'m',group:'Spanish Professional Midfielders',mean:1366.67,sd:355.45,
    protocol:'Official Yo-Yo IR1 protocol, total completed distance',
    source:spanish,url:spanishUrl,testId:'perf-yoyo'}
];

type Result=Row&{testId:string;date:string;value:number;protocol?:string};
type Measurement=Row&{metric:string;date:string;value:number|string;unit?:string};

const normalize=(s:string)=>s.toLowerCase().replace(/₂/g,'2').replace(/[^a-z0-9]/g,'');
const number=(v:number|string)=>typeof v==='number'?v:v.trim()?Number(v.replace(',','.')):NaN;

export default function PlayerComparison(){
  const [results,setResults]=useState<Result[]>([]);
  const [measurements,setMeasurements]=useState<Measurement[]>([]);
  const [selected,setSelected]=useState(0);
  const [record,setRecord]=useState('');
  const [confirmed,setConfirmed]=useState(false);
  const [error,setError]=useState('');

  useEffect(()=>{
    Promise.all([getAll<Result>('testResults'),getAll<Measurement>('measurements')])
      .then(([r,m])=>{setResults(r);setMeasurements(m);})
      .catch(e=>setError(String(e)));
  },[]);

  const ref=references[selected];

  const candidates=(ref.testId
    ?results.filter(x=>x.testId===ref.testId)
    :measurements.filter(x=>ref.aliases?.some(a=>normalize(a)===normalize(String(x.metric)))&&
      normalize(x.unit??'')===normalize(ref.unit))
  ).filter(x=>Number.isFinite(number(x.value)))
    .sort((a,b)=>b.date.localeCompare(a.date));

  const actual=candidates.find(x=>x.id===record);
  const value=actual?number(actual.value):undefined;

  const difference=confirmed&&value!==undefined
    ?Number((value-ref.mean).toFixed(2)):undefined;

  return <div className="pf-page">
    <h1 className="page-title">Player Comparison</h1>
    {error&&<div className="pf-error">{error}</div>}

    <section className="panel pf-form">
      <h3><Users size={19}/> Research Reference</h3>

      <label>Metric & comparison group
        <select value={selected} onChange={e=>{
          setSelected(+e.target.value);setRecord('');setConfirmed(false);
        }}>
          {references.map((x,i)=><option key={i} value={i}>{x.metric} · {x.group}</option>)}
        </select>
      </label>

      <div className="pf-stats">
        <div className="panel pf-stat"><small>Group mean</small><strong>{ref.mean}</strong></div>
        <div className="panel pf-stat"><small>Standard deviation</small><strong>{ref.sd}</strong></div>
        <div className="panel pf-stat"><small>Sample size</small><strong>{ref.n??'—'}</strong></div>
        <div className="panel pf-stat"><small>Unit</small><strong>{ref.unit}</strong></div>
      </div>

      <small className="muted">{ref.protocol}</small>
      <a className="btn" href={ref.url} target="_blank" rel="noopener noreferrer">
        <BookOpen size={16}/> {ref.source}
      </a>
    </section>

    <section className="panel pf-form">
      <h3>Your Performance</h3>

      <label>Select recorded result
        <select value={record} onChange={e=>{setRecord(e.target.value);setConfirmed(false);}}>
          <option value="">Select measurement...</option>
          {candidates.map(x=><option key={x.id} value={x.id}>
            {x.date} · {x.value} {ref.unit}
          </option>)}
        </select>
      </label>

      {!candidates.length&&<small className="muted">No matching recorded results.</small>}

      {actual&&<>
        <small className="muted">Recorded protocol: {String(actual.protocol??'Not recorded')}</small>

        <label className="pf-confirm">
          <input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>
          I have verified that the test protocol and measurement method are comparable.
        </label>

        <div className="pf-stats">
          <div className="panel pf-stat"><small>Your result</small><strong>{value}</strong></div>
          <div className="panel pf-stat"><small>Reference mean</small><strong>{ref.mean}</strong></div>
          <div className="panel pf-stat"><small>Difference</small><strong>{difference??'—'}</strong></div>
        </div>

        {!confirmed&&<small className="muted">Confirm protocol comparability before calculating differences.</small>}
      </>}
    </section>

    <small className="muted">Published sample statistics are not qualification standards or required performance targets.</small>
  </div>;
}
export const testGuides:Record<string,string>={
  'perf-sprint5':'Measure 5m, use a fixed standing start and consistent timing method. Record seconds.',
  'perf-sprint10':'Measure 10m. Keep starting position, surface and timing equipment consistent.',
  'perf-sprint20':'Measure 20m and allow sufficient space for safe deceleration.',
  'perf-sprint30':'Measure 30m on the same surface with identical timing and starting conditions.',
  'perf-cmj':'Record jump height. Specify arm swing or hands on hips, measurement device and best or mean result.',
  'perf-sj':'Begin from a controlled stationary squat without countermovement. Record jump height.',
  'perf-broad':'Measure from the take-off line to the nearest landing mark. Use consistent arm technique.',
  'perf-yoyo':'Use the official IR1 audio, 20m shuttle layout and standardized recovery zone. Record completed distance.',
  'perf-beep':'Use official progressive 20m shuttle audio. Record total completed shuttles, not decimal levels.',
  'perf-cooper':'Use a measured track and record distance covered in 12 minutes.',
  'perf-rsa':'Keep sprint distance, number of repetitions and recovery interval identical. Record mean sprint time.',
  'perf-505':'Use a measured approach and timed 5m out-and-back section. Record left and right turns separately.',
  'perf-ttest':'Use the standard T-shaped layout with forward, lateral and backward movement.',
  'perf-illinois':'Use the standard 10 × 5m layout and identical starting position.',
  'perf-pushups':'Use consistent range of motion and count technically valid repetitions only.',
  'perf-grip':'Use the same dynamometer and hand position. Record left and right separately.',
  'perf-plank':'Keep the same posture and stop when correct alignment cannot be maintained.',
  'perf-passing':'Select a fixed target, distance and number of attempts. Record successful attempts as a percentage.',
  'perf-weakfoot':'Repeat an identical passing or shooting task with the non-dominant foot.',
  'perf-shooting':'Use fixed shooting distances, target zones and number of attempts.',
  'perf-dribbling':'Keep cone spacing, course length and timing method identical.',
  'perf-juggling':'Count consecutive controlled touches using predefined rules.',
  'perf-reach':'Use the same sit-and-reach box, zero reference and measurement method.',
  'perf-ankle':'Measure knee-to-wall distance while keeping the heel grounded. Test both sides separately.'
};