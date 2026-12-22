import { getAll, save } from '../db';
import type { Row } from '../db';

export type Food=Row&{
  name:string;category:string;kcal100:number;
  protein100:number;carbs100:number;fat100:number;
};

export const foodCatalog:Food[]=([
  ['chicken','Chicken Breast (grilled)','Protein',148,32,0,2.2],
  ['salmon','Salmon (grilled)','Fish',239,24.6,0,15.6],
  ['tuna','Tuna (spring water, drained)','Fish',117,26.6,0,1],
  ['eggs','Boiled Eggs','Protein',143,14.1,0,9.6],
  ['oats','Oats (dry)','Grains',381,10.9,70.7,8.1],
  ['bread','Wholemeal Bread','Grains',217,9.4,42,2.5],
  ['rice','Basmati Rice (cooked)','Grains',117,2.8,26.5,.7],
  ['pasta','Pasta (cooked)','Grains',135,5.05,25.4,.8],
  ['potatoes','Boiled Potatoes','Vegetables',74,1.8,17.5,.1],
  ['banana','Banana','Fruit',81,1.2,20.3,.1],
  ['peanut','Peanut Butter','Nuts',607,22.8,13.1,51.8],
  ['olive','Olive Oil','Fats',899,0,0,99.9]
] as const).map(([id,name,category,kcal100,protein100,carbs100,fat100])=>({
  id:`food-${id}`,name,category,kcal100,protein100,carbs100,fat100,
  source:'Generic food composition reference'
}));

let pending:Promise<void>|undefined;

export function seedFoods(){
  return pending??=(async()=>{
    const ids=new Set((await getAll<Food>('foods')).map(x=>x.id));
    for(const food of foodCatalog)if(!ids.has(food.id))await save('foods',food);
  })().finally(()=>{pending=undefined;});
}