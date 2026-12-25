const mealNames=['早餐','午餐','晚餐','加餐']
const mealTime=()=>mealNames[[11,15,21,25].findIndex(h=>new Date().getHours()<h)]
const findFood=id=>foods.find(f=>f.id===id)
const portion=(id,q)=>({f:findFood(id),q,u:'g',r:1})
function nutText(a,j){let {a:r,miss}=total(a,j);return (r?'约 '+fmt(r)+' '+units[j]:'待补')+(miss?' · '+miss+' 项未知':'')}
function nutTable(a){return names.map((n,j)=>row(n,nutText(a,j))).join('')}
let lastTap=0
function instant(x){
 if(Date.now()-lastTap<850)return
 lastTap=Date.now();save(fresh('饮食',{meal:x.meal,items:copy(x.items),source:x.name,note:x.note}))
}
function templates(){
 modal('常用组合',B('新建组合',()=>mealEditor(fresh('饮食',{meal:mealTime(),items:[],template:true})),'blue full')+mealNames.map(m=>'<h3>'+m+'</h3>'+S.templates.filter(t=>t.meal===m).map(x=>row(esc(x.name),wrap(B(x.hide?'显示':'隐藏',()=>change(()=>x.hide=!x.hide)),B('置顶',()=>change(()=>S.templates=[x,...S.templates.filter(t=>t!==x)])),B('修改',()=>mealEditor({...fresh('饮食'),...copy(x),template:true})) ))).join('')).join(''))
}
function copyMeal(){
 let t=S.rows.filter(t=>t.type==='饮食'&&!t.plan&&t.day<=day).sort((a,b)=>(b.day+b.time).localeCompare(a.day+a.time))[0]
 if(!t)return pick()
 mealEditor({...duplicate(t),meal:t.meal==='午餐'?'晚餐':mealTime()})
}
function splitPot(t){
 let o={other:t.day,next:'晚餐',first:'1/2',second:'1/2'}
 function preview(){
 let a=range(o.first),b=range(o.second)
 if(!a||!b||a[1]+b[1]>1.00000001){$('#left').textContent='请检查分配比例，总量不能超过整锅';return false}
 $('#left').textContent='剩余 '+fmt([Math.max(0,1-a[1]-b[1]),1-a[0]-b[0]])+' 锅'
 return true
 }
 modal('整锅分两餐',sm('以本餐各项当前数量为整锅原料，统一替换实吃比例。原餐保留在 '+t.day+'。')+eq(field(o,'first',t.meal+'比例','text',preview),field(o,'second','第二餐比例','text',preview))+eq(field(o,'other','第二餐日期','date'),field(o,'next','第二餐',mealNames))+'<p id=left></p>'+B('保存两餐',()=>{
 if(!preview()||!o.other||!t.day||!t.time)return
 let b=duplicate(t),pot=uid()
 b.day=o.other;b.meal=o.next
 for(let [x,r] of [[t,o.first],[b,o.second]]){x.items.forEach(i=>i.r=r);x.pot=pot;x.note=(x.note||'')+' · 分锅时'+$('#left').textContent}
 change(()=>{put(t);put(b)},'已分两餐')
 },'blue full')+B('返回',()=>mealEditor(t),'link full'))
 preview()
}
function mealEditor(t){
 let draw=()=>mealEditor(t)
 modal((t.template?'编辑组合':'记餐')+' · '+t.day,eq(field(t,'meal','餐次',mealNames),t.template?field(t,'name','组合名'):check(t,'plan','仅计划'))+t.items.map((i,k)=>'<hr>'+row('<b>'+esc(i.f.name.split('｜')[0])+' '+esc(i.q+i.u)+'</b>',wrap(B('调整',()=>foodEdit(copy(i),t,k),'link'),B('×',()=>{t.items.splice(k,1);draw()})))+eq(...['0','1/4','1/2','3/4','1'].map((r,j)=>B(['没吃','¼','半份','¾','全份'][j],()=>{i.r=r;draw()},i.r==r?'soft':'')),B('自定',()=>{let v=prompt('实吃比例，如 1/5 或 0.2-0.4',i.r);if(range(v)){i.r=v;draw()}}))+sm('实吃 '+esc(i.r)+' · '+nutText([i],0))+(i.f.id===173617?B('鸡腿去皮',()=>{i.f=findFood(172380);draw()},'link'):'')).join('')+B('＋ 加一道',()=>{t.batch=true;pick(t)},'soft full')+(!t.template?meta(t)+wrap(...['少油','偏油','未喝汤','酱料未用完，实际摄入不确定'].map(v=>B(v,()=>{t.note=(t.note||'')+' '+v;draw()})))+(S.photo?photo(t):''):'')+(!t.template&&!t.plan&&t.items.length&&!t.pot?B('整锅分两餐',()=>splitPot(t),'link full'):'')+'<details><summary>全餐成分</summary>'+nutTable(t.items)+'</details>'+eq(B(t.template?'另存':'存组合',()=>storeTemplate(true)),B('保存',()=>t.template?storeTemplate(false):t.items.length||t.photo?save(t):alert('请添加食物或照片'),'blue')))
 function storeTemplate(asNew){let name=asNew?prompt('组合名',t.name||''):t.name;if(!name||!t.items.length)return
 let x={name,meal:t.meal,items:t.items,id:asNew?uid():t.id}
 change(()=>S.templates=[x,...S.templates.filter(v=>v.id!==x.id)],'已存组合')}
}
async function upgrade(){
 try{
 if(!S.schema){
 let next=copy(S);next.schema=2
 let old=await caches.match('./foods.gz')
 if(old&&Object.keys(S.cal).length){
 let a=await new Response(old.body.pipeThrough(new DecompressionStream('gzip'))).json()
 next.references=a.filter(([id])=>S.cal[id]).map(([id,name,cat,key,n,port])=>({id,name,cat,key,n,port,base:'100 g',src:'USDA SR Legacy 2018 · '+id}))
 }
 await new Promise((ok,no)=>{let tx=db.transaction('journal','readwrite'),st=tx.objectStore('journal')
 if(S.rows.length||S.mine.length||S.templates.length||S.goals.length||Object.keys(S.cal).length)st.put(S,'pre-v2')
 st.put(next,'v1');tx.oncomplete=ok;tx.onabort=no})
 S=next
 }
 render()
 for(let k of await caches.keys())if(k.startsWith('richang-')&&await (await caches.open(k)).match('./foods.gz'))await caches.delete(k)
 }catch(e){main.textContent='升级未完成，请保留站点数据。'+e}
}
function goal(){
 let old=S.goals.filter(x=>x.key==='营养'&&x.from<=day).sort((a,b)=>b.from.localeCompare(a.from))[0]
 let o={...copy(old||{}),from:day,key:'营养'}
 function draw(){
 modal('目标设置',field(o,'key','目标',['营养','体重','最大腹围','力量','篮球','攀岩'],draw)+field(o,'from','生效日期','date')+(o.key==='营养'?field(o,0,'能量 kcal（单值或区间）')+sm('每项可选固定克数或按体重计算。系数由你填写。')+[1,2,3].map(j=>eq(field(o,'mode'+j,names[j],['固定 g','按体重'],draw),o['mode'+j]==='按体重'?N(o,'kg'+j,'下限 g/kg/天'):field(o,j,'下限或区间 g'))).join(''):field(o,'mode','方式',['单值','区间','保持','逐步提升','只观察'])+field(o,'value','目标值与单位')+field(o,'device','设备'))+field(o,'review','复盘日','date')+B('保存',()=>{if(o.from&&[0,1,2,3].every(j=>!o[j]||range(o[j])))change(()=>S.goals.unshift(o));else alert('检查日期与数值')},'blue full'))
 }
 draw()
}
function target(j,d=day){
 let g=S.goals.filter(x=>x.key==='营养'&&x.from<=d).sort((x,y)=>y.from.localeCompare(x.from))[0]
 if(g?.['mode'+j]==='按体重'&&+g['kg'+j]>0){
 let w=measurements(d).find(x=>x.raw&&kilos(x)>0)
 return w?{v:kilos(w)*g['kg'+j],why:w.day+' · '+num(kilos(w))+' kg × '+g['kg'+j]+' g/kg/天'}:{need:true}
 }
 let r=range(g?.[j])
 return g?.['mode'+j]!=='按体重'&&r?.[0]?{v:r[0],why:'固定目标 '+fmt(r)+' '+units[j]}:{}
}
function nutrition(){
 function line(j){
 let {a,miss}=total(items(),j),{v,need}=target(j)
 let val=a?'约 '+fmt(a):miss?'待补':'—',hint=''
 if(a&&v)hint=a[0]>=v?'已达下限':'还差 '+fmt([Math.max(0,v-a[1]),v-a[0]])+' '+units[j]
 let text=val+(v?' / '+num(v):'')+' '+units[j]
 let action=need?'记录体重':!v?'设置下限':''
 return B((j?row(names[j],text,(action||hint)):row('<strong>'+val+' <small style="display:inline">kcal</small></strong>',v?'目标 '+num(v)+' '+hint:action))+bar(a&&v?100*a[0]/v:0)+(miss?sm((a?'部分已知 · ':'')+miss+' 项待补'):''),()=>contribution(j),'flat metric')
 }
 return card(title(when()+'饮食',B('设置目标',goal,'link'))+[0,1,2,3].map(line).join(''))
}
function contribution(j){
 let {why,need}=target(j)
 modal('各餐贡献',field({j:names[j]},'j','成分',names,e=>contribution(names.indexOf(e.value)))+(why?sm(why):B(need?'记录体重':'设置下限',()=>need?bodyForm():goal(),'link'))+nutText(items(),j)+meals().map(t=>'<h3>'+t.meal+' · '+nutText(t.items,j)+'</h3>'+t.items.map(i=>B(esc(i.f.name)+'<br>'+nutText([i],j),()=>mealEditor(copy(t)),'line')).join('')).join(''))
}
function diet(){
 return card(B('＋ 添加食物',()=>pick(),'blue full')+gap+eq(B('组合模板',templates),B('饮食报表',()=>report('饮食')),B(S.complete.includes(day)?'已记完 ✓':'今天已记完',()=>change(()=>S.complete=S.complete.includes(day)?S.complete.filter(d=>d!==day):[...S.complete,day]),'green')))+nutrition()+timeline(rows().filter(t=>['饮食','饮水'].includes(t.type)))
}
function common(){
 let a=S.rows.filter(x=>x.type==='饮食'&&!x.plan).sort((a,b)=>(b.day+b.time).localeCompare(a.day+a.time)||b.updated-a.updated).flatMap(t=>t.items.filter(i=>range(i.q)?.[1]>0&&range(i.r??1)?.[1]>0).map(i=>S.mine.find(f=>f.id===i.f.id)||i.f))
 let index=new Map();for(let f of [...a,...foods])if(!index.has(f.id))index.set(f.id,f);return [...index.values()]
}
function pick(t=fresh('饮食',{meal:mealTime(),items:[]}),recipe=null,tab='常见',query=''){
 let o={q:query},a=tab==='常见'?common():S.mine.filter(f=>!f.archived)
 let create=()=>foodEdit({f:{name:o.q,base:'份',n:[]},u:'份',q:1,r:1},t,-1,recipe,true)
 modal(recipe?'选择原料':t.day+' · 添加食物',field(t,'meal','餐次',mealNames)+'<input id=search placeholder="搜索名称或品牌" value="'+esc(query)+'" oninput="'+bind(e=>{o.q=e.value;show()})+'">'+eq(...['常见','我的食物'].map(x=>B(x,()=>pick(t,recipe,x,o.q),x===tab?'blue':'')),B('＋ 新建',create,'soft'))+'<div id=results></div>'+B('返回',()=>recipe?recipe.back():mealEditor(t),'link full'))
 function show(){
 let list=a.filter(f=>[f.name,f.brand,f.key,f.cat].join(' ').toLowerCase().includes(o.q.trim().toLowerCase()))
 $('#results').innerHTML=list.map(f=>B(esc((f.brand||'')+' '+f.name)+sm('每 '+f.base+' · '+(f.n[0]??'待补')+' kcal'),()=>{
 let u=S.defaults?.[f.id]||f.unit||f.base.replace('100 ','')
 foodEdit({f:copy(f),u,q:['g','mL'].includes(u)?100:1,r:1,cal:S.cal[f.id]?.[u]},t,-1,recipe)
 },'line')).join('')||B('新建「'+esc(o.q)+'」',create,'full soft')
 }
 show()
}
