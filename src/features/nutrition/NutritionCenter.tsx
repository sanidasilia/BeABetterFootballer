import { useEffect, useRef, useState } from 'react';
import { Utensils, Droplets, Plus, Trash2, Save, Flame } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { getAll, save, remove, newId } from '../../db';
import type { Row } from '../../db';
import '../../styles/nutrition.css';
import { seedFoods } from '../../data/foods';

type Mode='food'|'macros'|'water';
type Food=Row&{name:string;category:string;kcal100:number;protein100:number;carbs100:number;fat100:number};
type Meal=Row&{date:string;name:string};
type Item=Row&{mealId:string;foodId:string;name:string;grams:number;kcal:number;protein:number;carbs:number;fat:number};
type Water=Row&{date:string;amountMl:number};
type Target=Row&{dayType:string;protein?:number;carbs?:number;fat?:number;water?:number};

const today=()=>{
  const d=new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

const emptyFood={name:'',category:'General',kcal100:'',protein100:'',carbs100:'',fat100:''};
const emptyTarget={protein:'',carbs:'',fat:'',water:''};
const mealNames=['Breakfast','Morning Snack','Lunch','Pre-Training','Post-Training','Dinner','Snack'];
const fmt=(n:number)=>Math.round(n*10)/10;

export default function NutritionCenter({mode='food'}:{mode?:Mode}){
  const [date,setDate]=useState(today);
  const [foods,setFoods]=useState<Food[]>([]);
  const [meals,setMeals]=useState<Meal[]>([]);
  const [items,setItems]=useState<Item[]>([]);
  const [water,setWater]=useState<Water[]>([]);
  const [targets,setTargets]=useState<Target[]>([]);
  const [food,setFood]=useState(emptyFood);
  const [selected,setSelected]=useState('');
  const [meal,setMeal]=useState('Breakfast');
  const [grams,setGrams]=useState('100');
  const [amount,setAmount]=useState('');
  const [dayType,setDayType]=useState('training');
  const [target,setTarget]=useState(emptyTarget);
  const [showFood,setShowFood]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const lock=useRef(false);

  const refresh=async()=>{
    const [f,m,i,w,t]=await Promise.all([
      getAll<Food>('foods'),getAll<Meal>('meals'),getAll<Item>('mealItems'),
      getAll<Water>('hydration'),getAll<Target>('nutritionTargets')
    ]);
    setFoods(f);setMeals(m);setItems(i);setWater(w);setTargets(t);
  };

useEffect(()=>{
  seedFoods().then(refresh).catch(e=>setError(String(e)));
},[]);
  const savedTarget=targets.find(x=>x.id===`nutrition-${dayType}`);

  useEffect(()=>{
    setTarget({
      protein:savedTarget?.protein?.toString()??'',
      carbs:savedTarget?.carbs?.toString()??'',
      fat:savedTarget?.fat?.toString()??'',
      water:savedTarget?.water?.toString()??''
    });
  },[savedTarget]);

  const run=async(action:()=>Promise<void>)=>{
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');
    try{await action();await refresh();}
    catch(e){setError(String(e));}
    finally{lock.current=false;setBusy(false);}
  };

  const dayMeals=meals.filter(x=>x.date===date&&!x.plannedRecipeId);
  const daily=items.filter(x=>dayMeals.some(m=>m.id===x.mealId));
  const totals=daily.reduce((a,x)=>({
    kcal:a.kcal+(x.kcal||0),protein:a.protein+(x.protein||0),
    carbs:a.carbs+(x.carbs||0),fat:a.fat+(x.fat||0)
  }),{kcal:0,protein:0,carbs:0,fat:0});

  const drinks=water.filter(x=>x.date===date);
  const ml=drinks.reduce((a,x)=>a+Number(x.amountMl||0),0);

  const addFood=()=>run(async()=>{
    const {name,category,...values}=food;
    if(!name.trim()||Object.values(values).some(x=>x.trim()===''||!Number.isFinite(+x)||+x<0))
      throw Error('Enter valid nutrition label values.');

    const entry:Food={id:newId(),name:name.trim(),category,
      kcal100:+food.kcal100,protein100:+food.protein100,
      carbs100:+food.carbs100,fat100:+food.fat100};

    await save('foods',entry);
    setFood(emptyFood);setSelected(entry.id);setShowFood(false);
  });

  const logFood=()=>run(async()=>{
    const f=foods.find(x=>x.id===selected),g=Number(grams);
    if(!f||!date||date>today()||!Number.isFinite(g)||g<=0)throw Error('Invalid food entry.');

    const id=`meal-${date}-${meal}`;
    if(!meals.some(x=>x.id===id))await save<Meal>('meals',{id,date,name:meal});

    await save<Item>('mealItems',{
      id:newId(),mealId:id,foodId:f.id,name:f.name,grams:g,
      kcal:fmt(f.kcal100*g/100),protein:fmt(f.protein100*g/100),
      carbs:fmt(f.carbs100*g/100),fat:fmt(f.fat100*g/100)
    });
  });

  const addWater=(n:number)=>run(async()=>{
    if(!date||date>today()||!Number.isFinite(n)||n<=0)throw Error('Invalid water amount.');
    await save<Water>('hydration',{id:newId(),date,amountMl:n});
    setAmount('');
  });

  const saveTarget=()=>run(async()=>{
    const values=Object.values(target);
    if(values.some(x=>x!==''&&(!Number.isFinite(+x)||+x<=0)))throw Error('Invalid target.');
    const val=(x:string)=>x.trim()===''?undefined:Number(x);

    await save<Target>('nutritionTargets',{
      id:`nutrition-${dayType}`,dayType,protein:val(target.protein),
      carbs:val(target.carbs),fat:val(target.fat),water:val(target.water)
    });
  });

  const deleteItem=(store:'mealItems'|'hydration',id:string)=>run(async()=>{
    if(window.confirm('Remove this entry?'))await remove(store,id);
  });

  const chart=[
    {name:'Protein',value:totals.protein*4,color:'#b4ef78'},
    {name:'Carbohydrates',value:totals.carbs*4,color:'#60a5fa'},
    {name:'Fat',value:totals.fat*9,color:'#eab75c'}
  ];

  return <div className="nt-page">
    <h1 className="page-title">{mode==='food'?'Food Diary':mode==='macros'?'Macronutrients':'Hydration'}</h1>
    {error&&<div className="nt-error">{error}</div>}

    <div className="panel nt-fields">
      <label>Date<input type="date" max={today()} value={date} onChange={e=>setDate(e.target.value)}/></label>
      <label>Day Type<select value={dayType} onChange={e=>setDayType(e.target.value)}>
        <option value="training">Training Day</option>
        <option value="match">Match Day</option>
        <option value="rest">Recovery / Rest</option>
      </select></label>
    </div>

    {mode!=='water'&&<>
      <div className="nt-stats">{([
        ['Energy',totals.kcal,'kcal'],['Protein',totals.protein,'g'],
        ['Carbs',totals.carbs,'g'],['Fat',totals.fat,'g']
      ] as const).map(([label,v,u])=>
        <div className="panel nt-stat" key={label}>
          <small>{label}</small><strong>{fmt(v)} <small>{u}</small></strong>
        </div>
      )}</div>

      {mode==='food'&&<section className="panel nt-form">
        <h3><Utensils size={18}/> Log Food</h3>

        <label>Meal<select value={meal} onChange={e=>setMeal(e.target.value)}>
          {mealNames.map(x=><option key={x}>{x}</option>)}
        </select></label>

        <label>Food<select value={selected} onChange={e=>setSelected(e.target.value)}>
          <option value="">Select food...</option>
          {foods.filter(x=>Number.isFinite(x.kcal100)).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}
        </select></label>

        <label>Quantity (g)<input type="number" min="1" value={grams} onChange={e=>setGrams(e.target.value)}/></label>

        <div className="nt-actions">
          <button className="btn" onClick={()=>setShowFood(!showFood)}><Plus size={16}/> New food</button>
          <button className="btn btn-primary" disabled={busy||!selected} onClick={logFood}>Log food</button>
        </div>

        {showFood&&<div className="nt-fields">
          <label className="nt-full">Food name<input value={food.name} onChange={e=>setFood({...food,name:e.target.value})}/></label>
          {([
            ['kcal100','Energy (kcal)'],['protein100','Protein (g)'],
            ['carbs100','Carbs (g)'],['fat100','Fat (g)']
          ] as const).map(([key,label])=><label key={key}>{label} / 100g
            <input type="number" min="0" step="any" value={food[key]} onChange={e=>setFood({...food,[key]:e.target.value})}/>
          </label>)}
          <button className="btn btn-primary nt-full" disabled={busy} onClick={addFood}><Save size={16}/> Save to food library</button>
        </div>}
      </section>}

      {mode==='macros'&&<section className="panel nt-form">
        <h3><Flame size={18}/> Macro Distribution</h3>
        {chart.some(x=>x.value>0)?<ResponsiveContainer width="100%" height={230}>
          <PieChart>
            <Pie data={chart} dataKey="value" nameKey="name" innerRadius={55} outerRadius={88}>
              {chart.map(x=><Cell key={x.name} fill={x.color}/>)}
            </Pie>
            <Tooltip/>
          </PieChart>
        </ResponsiveContainer>:<p className="muted">No foods logged yet.</p>}
        {chart.map(x=><div className="nt-record" key={x.name}>
          <span style={{color:x.color}}>{x.name}</span><strong>{fmt(x.value)} kcal</strong>
        </div>)}

        {(['protein','carbs','fat'] as const).map(key=>
          <div className="nt-record" key={key}>
            <span>{key.toUpperCase()}</span>
            <strong>{fmt(totals[key])} g {savedTarget?.[key]?`/ ${savedTarget[key]} g reference`:''}</strong>
          </div>
        )}
      </section>}

      {mode==='food'&&<section className="panel nt-form">
        <h3>Daily Meals</h3>
        {!daily.length&&<small className="muted">No meals recorded.</small>}
        {dayMeals.map(m=><div className="nt-meal" key={m.id}>
          <strong>{m.name}</strong>
          {daily.filter(x=>x.mealId===m.id).map(x=>
            <div className="nt-record" key={x.id}>
              <div><strong>{x.name}</strong><small>{x.grams} g · {x.kcal} kcal</small></div>
              <button className="icon-btn" disabled={busy} aria-label="Remove food" onClick={()=>deleteItem('mealItems',x.id)}><Trash2 size={16}/></button>
            </div>
          )}
        </div>)}
      </section>}
    </>}

    {mode==='water'&&<section className="panel nt-form">
      <h3><Droplets size={20}/> Water Intake</h3>
      <div className="nt-water">
        <strong>{fmt(ml/1000)} L</strong>
        <small>{ml} ml logged</small>
        {savedTarget?.water&&<span className="muted">Daily reference: {savedTarget.water/1000} L</span>}
      </div>

      <div className="nt-quick">{[150,250,330,500,750,1000].map(n=>
        <button className="btn" disabled={busy} key={n} onClick={()=>addWater(n)}><Droplets size={16}/> +{n} ml</button>
      )}</div>

      <div className="nt-actions">
        <input type="number" min="1" placeholder="Custom ml" value={amount} onChange={e=>setAmount(e.target.value)}/>
        <button className="btn btn-primary" disabled={busy||!amount} onClick={()=>addWater(+amount)}><Plus size={17}/> Add</button>
      </div>

      {drinks.map(x=><div className="nt-record" key={x.id}>
        <span><Droplets size={15}/> {x.amountMl} ml</span>
        <button className="icon-btn" disabled={busy} aria-label="Remove water" onClick={()=>deleteItem('hydration',x.id)}><Trash2 size={16}/></button>
      </div>)}
    </section>}

    {mode!=='food'&&<section className="panel nt-form">
      <h3>Daily Reference Targets</h3>
      <small className="muted">Use individualized sports nutrition targets, not intake limits.</small>

      <div className="nt-fields">
        {([
          ['protein','Protein (g)'],['carbs','Carbohydrates (g)'],
          ['fat','Fat (g)'],['water','Water (ml)']
        ] as const).filter(([key])=>mode==='water'?key==='water':key!=='water')
        .map(([key,label])=><label key={key}>{label}
          <input type="number" min="1" value={target[key]} onChange={e=>setTarget({...target,[key]:e.target.value})}/>
        </label>)}
      </div>

      <button className="btn btn-primary" disabled={busy} onClick={saveTarget}><Save size={16}/> Save references</button>
    </section>}
  </div>;
}