const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
test('UI script initializes, updates ranking, opens detail, simulates refresh (DOM stub)',async()=>{
 const nodes=new Map();
 function stub(s){if(!nodes.has(s))nodes.set(s,{innerHTML:'',textContent:'',value:'',open:false,disabled:false,classList:{add(){},remove(){},toggle(){}},showModal(){this.open=true},close(){this.open=false}});return nodes.get(s)}
 const ctx=vm.createContext({document:{querySelector:stub,querySelectorAll:(s)=>s==='[data-n]'?Array.from({length:5},(_,i)=>Object.assign(stub('#p'+i),{dataset:{n:String(i)}})):[]},localStorage:{getItem:()=>null,setItem(){}},setTimeout:f=>{f();return 1},clearTimeout(){},console});
 const script=fs.readFileSync(__dirname+'/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];vm.runInContext(script,ctx);
 assert.equal((stub('#rows').innerHTML.match(/data-id=/g)||[]).length,10);
 vm.runInContext("openCompany('atg')",ctx);assert.equal(stub('#companyDialog').open,true);assert.match(stub('#companyContent').innerHTML,/Баллы по критериям/);
 stub('#p0').value='4';stub('#p0').oninput();assert.match(stub('#scoreHero').innerHTML,/<strong>20<\/strong>/);assert.match(stub('#draftTotal').textContent,/20\/100/);
 stub('#p1').value='5';stub('#p1').oninput();assert.match(stub('#scoreHero').innerHTML,/<strong>40<\/strong>/);assert.match(stub('#rows').innerHTML,/<b>40<\/b>/);
 vm.runInContext("filters.status='watchlist';render()",ctx);assert.equal((stub('#rows').innerHTML.match(/data-id=/g)||[]).length,3);
 vm.runInContext("var old=JSON.stringify(catalog.find(c=>c.id==='atg').ratings)",ctx);
 await vm.runInContext('refresh()',ctx);assert.match(stub('#lastSync').textContent,/Последнее обновление: \d/);assert.match(stub('#syncLog').textContent,/6 из 6/);
 assert.equal(vm.runInContext("JSON.stringify(catalog.find(c=>c.id==='atg').ratings)===old",ctx),true);
 assert.equal(vm.runInContext('catalog.length',ctx),10);
});
