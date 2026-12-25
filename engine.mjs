export const DIMENSIONS=['team','technology','business','market','risk'];
export const LABELS=['Команда','Технология и продукт','Бизнес-модель и финансы','Размер рынка и потенциал роста','Конкуренция и риски'];
export const EXPLANATIONS=['Подтверждённый экзит, опыт в отрасли и компетенции команды','Подтверждённый спрос, технологическое преимущество и защищённость продукта','Выручка, удержание клиентов, маржинальность, unit-экономика и запас средств','Доступный рынок США, темпы роста и возможности масштабирования','Конкурентная позиция, барьеры входа, регуляторные и операционные риски; 5 = более сильная позиция и управляемые риски'];
export const DEFAULT_WEIGHTS=[25,20,20,20,15];
export const THRESHOLD=50000000;
export function redistribute(weights,index,value){
 value=Math.max(0,Math.min(100,Math.round(Number(value)||0)));
 const old=weights.map((w,i)=>i===index?0:w), sum=old.reduce((a,b)=>a+b,0);
 const remain=100-value, indices=old.map((_,i)=>i).filter(i=>i!==index);
 const exact=indices.map(i=>sum?remain*old[i]/sum:remain/indices.length);
 const floors=exact.map(Math.floor);let left=remain-floors.reduce((a,b)=>a+b,0);
 const order=indices.map((_,j)=>j).sort((a,b)=>(exact[b]-floors[b])-(exact[a]-floors[a])||a-b);
 for(let j=0;j<left;j++)floors[order[j]]++;
 const result=weights.map(()=>0);result[index]=value;indices.forEach((i,j)=>result[i]=floors[j]);return result;
}
export function valuation(c){
 if(Number.isFinite(c.preMoney)&&c.preMoney>0)return {amount:c.preMoney,basis:'pre-money'};
 if(Number.isFinite(c.postMoney)&&c.postMoney>0)return {amount:c.postMoney,basis:'post-money'};
 return {amount:null,basis:null};
}
export function screeningStatus(c){
 const v=valuation(c).amount;
 const g={exit:c.exitVerified,us:c.usVerified,valuation:v===null?null:v<=THRESHOLD,round:c.roundOpen};
 const values=Object.values(g);
 return {gates:g,status:values.includes(false)?'excluded':values.includes(null)||values.includes(undefined)?'watchlist':'eligible'};
}
const round=x=>Math.round(x*100)/100;
export function assessment(c,weights){
 const ratings=DIMENSIONS.map(k=>Number.isFinite(c.ratings?.[k])?Math.max(0,Math.min(5,c.ratings[k])):null);
 const points=ratings.map((r,i)=>r===null?null:round(r/5*weights[i]));
 const entered=ratings.filter(r=>r!==null).length;
 const complete=ratings.every((r,i)=>r!==null||weights[i]===0);
 const score=entered?round(points.reduce((sum,p)=>sum+(p??0),0)):null;
 return {ratings,points,entered,complete,score,total:score,tier:score===null||!complete?null:score>=85?'priority':score>=70?'review':'monitor'};
}
export function sectorTags(sector){
 const tags=String(sector||'').split(/[\/\\,;|]+/).map(x=>x.trim()).filter(Boolean);
 if(tags.some(t=>/(^|\s)AI(\s|$)/i.test(t))&&!tags.some(t=>t.toLowerCase()==='ai'))tags.push('AI');
 return tags;
}
export function sectorMatches(sector,filter){
 return !filter||filter==='all'||sectorTags(sector).some(t=>t.toLowerCase()===filter.toLowerCase());
}
export function list(catalog,weights,filters={}){
 const q=(filters.query||'').trim().toLowerCase();
 const byScore=(a,b)=>a.score===null?(b.score===null?0:1):b.score===null?-1:(filters.sort==='scoreAsc'?a.score-b.score:b.score-a.score);
 return catalog.map(c=>({...c,...screeningStatus(c),...assessment(c,weights)}))
 .filter(c=>!q||[c.name,c.founder,c.sector,c.channel].join(' ').toLowerCase().includes(q))
 .filter(c=>!filters.status||filters.status==='all'||c.status===filters.status)
 .filter(c=>sectorMatches(c.sector,filters.sector))
 .filter(c=>!filters.tier||c.tier===filters.tier)
 .sort((a,b)=>filters.sort==='name'?a.name.localeCompare(b.name):filters.sort==='nameDesc'?b.name.localeCompare(a.name):filters.sort==='valuation'?(valuation(a).amount??Infinity)-(valuation(b).amount??Infinity)||a.name.localeCompare(b.name):byScore(a,b)||a.name.localeCompare(b.name));
}
