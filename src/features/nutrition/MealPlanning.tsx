import { useEffect, useRef, useState } from 'react';
import { Utensils, ShoppingCart, Plus, Trash2, Check } from 'lucide-react';
import { getAll, save, remove, newId } from '../../db';
import type { Row } from '../../db';
import { seedFoods } from '../../data/foods';
import type { Food } from '../../data/foods';
import '../../styles/nutrition.css';

type Ingredient={foodId:string;grams:number};
type Recipe=Row&{name:string;category:string;ingredients:Ingredient[];instructions:string;custom?:boolean};
type Plan=Row&{date:string;name:string;plannedRecipeId:string;servings:number;status:string};
type ShoppingItem=Row&{listId:string;name:string;grams?:number;checked:boolean};
type Mode='meals'|'recipes'|'shopping';

const recipes:Recipe[]=([
  ['oats','Banana Power Oats','Breakfast',[['oats',60],['banana',120],['peanut',20]],'Cook oats with water or lactose-free milk. Add banana and peanut butter.'],
  ['salmon','Salmon Rice Bowl','Lunch',[['salmon',150],['rice',200],['olive',10]],'Combine grilled salmon with cooked rice and olive oil. Add vegetables of your choice.'],
  ['tuna','Tuna Pasta','Lunch',[['tuna',120],['pasta',250],['olive',15]],'Combine cooked pasta, drained tuna and olive oil. Add herbs and vegetables.'],
  ['eggs','Egg Toast','Breakfast',[['eggs',100],['bread',100],['olive',10]],'Serve boiled eggs with wholemeal toast and olive oil.'],
  ['chicken','Chicken Rice Bowl','Lunch',[['chicken',150],['rice',200],['olive',15]],'Serve grilled chicken with cooked rice, olive oil and vegetables.'],
  ['potato','Salmon & Potatoes','Dinner',[['salmon',150],['potatoes',300],['olive',15]],'Serve grilled salmon with boiled potatoes and olive oil.']
] as [string,string,string,[string,number][],string][]).map(([id,name,category,ingredients,instructions])=>({
  id:`recipe-${id}`,name,category,instructions,
  ingredients:ingredients.map(([foodId,grams])=>({foodId:`food-${foodId}`,grams}))
}));

const day=()=>{
  const d=new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

const fmt=(n:number)=>Math.round(n*10)/10;
let pending:Promise<void>|undefined;

function seedRecipes(){
  return pending??=(async()=>{
    const ids=new Set((await getAll<Recipe>('recipes')).map(x=>x.id));
    for(const r of recipes)if(!ids.has(r.id))await save('recipes',r);
  })().finally(()=>{pending=undefined;});
}

export default function MealPlanning({mode='recipes'}:{mode?:Mode}){
  const [date,setDate]=useState(day);
  const [library,setLibrary]=useState<Recipe[]>([]);
  const [foods,setFoods]=useState<Food[]>([]);
  const [plans,setPlans]=useState<Plan[]>([]);
  const [shopping,setShopping]=useState<ShoppingItem[]>([]);
  const [selected,setSelected]=useState('');
  const [meal,setMeal]=useState('Lunch');
  const [servings,setServings]=useState(1);
  const [search,setSearch]=useState('');
  const [name,setName]=useState('');
  const [instructions,setInstructions]=useState('');
  const [ingredients,setIngredients]=useState<Ingredient[]>([]);
  const [foodId,setFoodId]=useState('');
  const [grams,setGrams]=useState(100);
  const [manual,setManual]=useState('');
  const [creating,setCreating]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const lock=useRef(false);

  const refresh=async()=>{
    const [r,f,p,s]=await Promise.all([
      getAll<Recipe>('recipes'),getAll<Food>('foods'),
      getAll<Plan>('meals'),getAll<ShoppingItem>('shoppingItems')
    ]);
    setLibrary(r.filter(x=>Array.isArray(x.ingredients)));setFoods(f);
    setPlans(p.filter(x=>x.plannedRecipeId));setShopping(s);
  };

  useEffect(()=>{
    Promise.all([seedFoods(),seedRecipes()]).then(refresh).catch(e=>setError(String(e)));
  },[]);

  const run=async(action:()=>Promise<void>)=>{
    if(lock.current)return;
    lock.current=true;setBusy(true);setError('');
    try{await action();await refresh();}
    catch(e){setError(String(e));}
    finally{lock.current=false;setBusy(false);}
  };

  const daily=plans.filter(x=>x.date===date);
  const listId=`shopping-${date}`;
  const list=shopping.filter(x=>x.listId===listId);

  const foodName=(id:string)=>foods.find(x=>x.id===id)?.name??id;
  const recipeName=(id:string)=>library.find(x=>x.id===id)?.name??'Recipe';

  const nutrition=(r:Recipe,n=1)=>r.ingredients.reduce((a,x)=>{
    const f=foods.find(f=>f.id===x.foodId),g=x.grams*n/100;
    return f?{kcal:a.kcal+f.kcal100*g,protein:a.protein+f.protein100*g,
      carbs:a.carbs+f.carbs100*g,fat:a.fat+f.fat100*g}:a;
  },{kcal:0,protein:0,carbs:0,fat:0});

  const createRecipe=()=>run(async()=>{
    if(!name.trim()||!ingredients.length)throw Error('Enter recipe name and ingredients.');
    await save<Recipe>('recipes',{
      id:newId(),name:name.trim(),category:'Custom',ingredients,instructions,custom:true
    });
    setName('');setIngredients([]);setInstructions('');setCreating(false);
  });

  const schedule=()=>run(async()=>{
    if(!selected||!date||!Number.isFinite(servings)||servings<=0)throw Error('Invalid meal plan.');
    await save<Plan>('meals',{id:newId(),date,name:meal,plannedRecipeId:selected,servings,status:'planned'});
  });

  const logMeal=(p:Plan)=>run(async()=>{
    if(p.date>day()||p.status==='completed')return;

    const r=library.find(x=>x.id===p.plannedRecipeId);
    if(!r)throw Error('Recipe not found.');

    const mealId=`meal-${p.date}-${p.name}`;
    const existing=await getAll('meals');
    if(!existing.some(x=>x.id===mealId))await save('meals',{id:mealId,date:p.date,name:p.name});

    for(const [i,x] of r.ingredients.entries()){
      const f=foods.find(f=>f.id===x.foodId);
      if(!f)throw Error('Food missing from library.');
      const g=x.grams*p.servings/100;
      await save('mealItems',{
        id:`logged-${p.id}-${i}`,mealId,foodId:f.id,name:f.name,grams:x.grams*p.servings,
        kcal:fmt(f.kcal100*g),protein:fmt(f.protein100*g),
        carbs:fmt(f.carbs100*g),fat:fmt(f.fat100*g)
      });
    }
    await save('meals',{...p,status:'completed'});
  });

  const ensureList=()=>save('shoppingLists',{id:listId,date,name:'Shopping List'});

  const generateShopping=()=>run(async()=>{
    await ensureList();
    const existing=await getAll<ShoppingItem>('shoppingItems');

    for(const p of daily.filter(x=>x.status==='planned')){
      const r=library.find(x=>x.id===p.plannedRecipeId);
      if(!r)continue;
      for(const [i,x] of r.ingredients.entries()){
        const id=`${listId}-${p.id}-${i}`;
        if(!existing.some(s=>s.id===id))
          await save<ShoppingItem>('shoppingItems',{
            id,listId,name:foodName(x.foodId),grams:x.grams*p.servings,checked:false
          });
      }
    }
  });

  const addShopping=()=>run(async()=>{
    if(!manual.trim())return;
    await ensureList();
    await save<ShoppingItem>('shoppingItems',{id:newId(),listId,name:manual.trim(),checked:false});
    setManual('');
  });

  const del=(store:'meals'|'shoppingItems',id:string)=>run(async()=>{
    if(window.confirm('Remove this entry?'))await remove(store,id);
  });

  return <div className="nt-page">
    <h1 className="page-title">{mode==='recipes'?'Recipe Library':mode==='meals'?'Meal Planner':'Shopping List'}</h1>
    {error&&<div className="nt-error">{error}</div>}

    {mode==='recipes'&&<>
      <div className="nt-actions">
        <input placeholder="Search recipes..." value={search} onChange={e=>setSearch(e.target.value)}/>
        <button className="btn btn-primary" onClick={()=>setCreating(!creating)}><Plus size={16}/> New recipe</button>
      </div>

      {creating&&<section className="panel nt-form">
        <input placeholder="Recipe name" value={name} onChange={e=>setName(e.target.value)}/>
        <div className="nt-fields">
          <select value={foodId} onChange={e=>setFoodId(e.target.value)}>
            <option value="">Select ingredient</option>
            {foods.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
          <input type="number" min="1" value={grams} onChange={e=>setGrams(+e.target.value)}/>
        </div>
        <button className="btn" disabled={!foodId||!Number.isFinite(grams)||grams<=0}
          onClick={()=>setIngredients([...ingredients,{foodId,grams}])}>Add ingredient (g)</button>

        {ingredients.map((x,i)=><div className="nt-record" key={i}>
          <span>{foodName(x.foodId)} · {x.grams} g</span>
          <button className="icon-btn" onClick={()=>setIngredients(ingredients.filter((_,j)=>i!==j))}><Trash2 size={15}/></button>
        </div>)}

        <textarea placeholder="Preparation instructions" value={instructions} onChange={e=>setInstructions(e.target.value)}/>
        <button className="btn btn-primary" disabled={busy} onClick={createRecipe}>Save recipe</button>
      </section>}

      <div className="nt-recipes">{library.filter(x=>x.name.toLowerCase().includes(search.toLowerCase())).map(r=>{
        const n=nutrition(r);
        return <details className="panel nt-form" key={r.id}>
          <summary><strong>{r.name}</strong> · {r.category}</summary>
          <div className="tags">
            <span className="tag">{fmt(n.kcal)} kcal</span>
            <span className="tag">P {fmt(n.protein)}g</span>
            <span className="tag">C {fmt(n.carbs)}g</span>
            <span className="tag">F {fmt(n.fat)}g</span>
          </div>
          {r.ingredients.map((x,i)=><small key={i}>{foodName(x.foodId)} · {x.grams} g</small>)}
          <p className="muted">{r.instructions}</p>
        </details>;
      })}</div>
    </>}

    {mode!=='recipes'&&<div className="panel nt-form">
      <label>Date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
    </div>}

    {mode==='meals'&&<>
      <section className="panel nt-form">
        <h3><Utensils size={18}/> Plan Meal</h3>

        <select value={selected} onChange={e=>setSelected(e.target.value)}>
          <option value="">Select recipe...</option>
          {library.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
        </select>

        <div className="nt-fields">
          <label>Meal<select value={meal} onChange={e=>setMeal(e.target.value)}>
            {['Breakfast','Morning Snack','Lunch','Pre-Training','Post-Training','Dinner','Snack'].map(x=><option key={x}>{x}</option>)}
          </select></label>
          <label>Servings<input type="number" min=".25" step=".25" value={servings} onChange={e=>setServings(+e.target.value)}/></label>
        </div>

        <button className="btn btn-primary" disabled={busy||!selected} onClick={schedule}><Plus size={16}/> Schedule meal</button>
      </section>

      <section className="panel nt-form">
        <h3>Planned Meals</h3>
        {!daily.length&&<small className="muted">No planned meals.</small>}
        {daily.map(p=><div className="nt-record" key={p.id}>
          <div><strong>{recipeName(p.plannedRecipeId)}</strong><small>{p.name} · {p.servings} serving(s)</small></div>
          {p.status==='completed'?<Check size={18}/>:<>
            <button className="btn" disabled={busy||p.date>day()} onClick={()=>logMeal(p)}>Log consumed</button>
            <button className="icon-btn" disabled={busy} onClick={()=>del('meals',p.id)}><Trash2 size={16}/></button>
          </>}
        </div>)}
      </section>
    </>}

    {mode==='shopping'&&<section className="panel nt-form">
      <h3><ShoppingCart size={18}/> Shopping Checklist</h3>

      <button className="btn btn-primary" disabled={busy} onClick={generateShopping}>Add ingredients from meal plan</button>

      <div className="nt-actions">
        <input placeholder="Add shopping item..." value={manual} onChange={e=>setManual(e.target.value)}/>
        <button className="btn" disabled={busy||!manual.trim()} onClick={addShopping}><Plus size={18}/></button>
      </div>

      {list.map(x=><div className="nt-record" key={x.id}>
        <label className="nt-check">
          <input type="checkbox" checked={x.checked} disabled={busy}
            onChange={()=>run(async()=>{await save('shoppingItems',{...x,checked:!x.checked});})}/>
          <span style={{textDecoration:x.checked?'line-through':'none'}}>{x.name} {x.grams!==undefined?`· ${fmt(x.grams)} g`:''}</span>
        </label>
        <button className="icon-btn" disabled={busy} onClick={()=>del('shoppingItems',x.id)}><Trash2 size={16}/></button>
      </div>)}

      <small className="muted">{list.filter(x=>x.checked).length}/{list.length} items purchased</small>
      <small className="muted">Quantities reflect recipe ingredients, including cooked weights where specified.</small>
    </section>}
  </div>;
}