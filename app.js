let db,S,foods,day=today(),page='首页',seq=0,events={},timer,undoState
const $=s=>document.querySelector(s),dlg=$('dialog'),main=$('main'),copy=structuredClone,uid=()=>crypto.randomUUID()
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
function bind(fn){events[++seq]=fn;return 'events['+seq+'](this)'}
const B=(s,fn,c='')=>'<button class="'+c+'" onclick="'+bind(fn)+'">'+s+'</button>'
const row=(...a)=>'<div class=row>'+a.map(v=>'<div>'+v+'</div>').join('')+'</div>',eq=(...a)=>'<div class=eq>'+a.join('')+'</div>',wrap=(...a)=>'<div class=wrap>'+a.join('')+'</div>',card=s=>'<section>'+s+'</section>',gap='<div class=gap></div>'
const title=(s,a='')=>row('<h2>'+s+'</h2>',a),sm=s=>'<small>'+s+'</small>',bar=(n,c='')=>'<div class=bar><i style="width:'+Math.max(0,Math.min(100,n||0))+'%;background-color:'+c+'"></i></div>'
function field(o,k,l,type='text',fn=()=>{},hint=''){
 let v=o[k],handler=bind(el=>{o[k]=type==='checkbox'?el.checked:el.value;fn?.(el)})
 return '<label>'+ (type==='checkbox'?'':l)+(Array.isArray(type)?'<select onchange="'+handler+'">'+type.map(a=>'<option '+(a===v?'selected':'')+'>'+esc(a)+'</option>').join('')+'</select>':'<input type="'+type+'" '+(type==='number'?'step="any" min="0" inputmode="decimal"':'')+' placeholder="'+esc(hint)+'" value="'+esc(v)+'" '+(type==='checkbox'&&v?'checked':'')+' oninput="'+handler+'">')+(type==='checkbox'?l:'')+'</label>'
}
const N=(o,k,l,fn,h)=>field(o,k,l,'number',fn,h),check=(o,k,l,fn)=>field(o,k,l,'checkbox',fn)
const paths=['M3 10L12 3L21 10V21H15V14H9V21H3Z','M3 9V15M6 6V18M18 6V18M21 9V15M6 12H18','M4 3V9Q8 14 12 9V3M8 3V21M20 21V3Q14 6 16 14H20','M9 5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M4 10H20M9 10L8 22M15 10L16 22','M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21M8 15H10','M4 20V12M12 20V4M20 20V8','M3 6H7M11 6H21M3 18H13M17 18H21M7 4H11V8H7ZM13 16H17V20H13Z','M12 2Q-2 20 12 22Q26 20 12 2Z']
const icon=i=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>'
function persist(){
 let tx=db.transaction('journal','readwrite')
 tx.objectStore('journal').put(S,'v1')
 tx.onabort=()=>alert('未能写入本地数据库，请导出备份并检查存储空间')
}
async function init(){
 try{
 if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js')
 let raw=await (await fetch('common.gz')).blob();let stream=raw.stream();if(new Uint8Array(await raw.slice(0,1).arrayBuffer())[0]===31)stream=stream.pipeThrough(new DecompressionStream('gzip'))
 foods=(await new Response(stream).json()).map(([id,name,cat,key,n,port])=>({id,name,cat,key,n,port,base:'100 g',src:'USDA SR Legacy 2018 · FDC '+id+' · 可食部估算'}))
 db=await new Promise((ok,no)=>{let r=indexedDB.open('richang',1);r.onupgradeneeded=()=>r.result.createObjectStore('journal');r.onsuccess=()=>ok(r.result);r.onerror=no})
 let q=db.transaction('journal').objectStore('journal').get('v1')
 q.onsuccess=()=>{S=q.result||{version:1,rows:[],mine:[],templates:[],cup:480,cal:{},fav:[],goals:[],plans:[],moves:[],complete:[],unit:'kg'};upgrade()}
 }catch(e){main.textContent='无法加载，请用 localhost 或 HTTPS 打开。'+e}
}
const rows=(d=day,type)=>S.rows.filter(t=>t.day===d&&(!type||t.type===type)).sort((a,b)=>b.time.localeCompare(a.time)||b.updated-a.updated)
const meals=d=>rows(d,'饮食').filter(t=>!t.plan),items=d=>meals(d).flatMap(t=>t.items)
function modal(s,html){
 $('aside').hidden=true
 dlg.oninput=null;dlg.innerHTML='<header><h2>'+s+'</h2>'+B('✕',closeSheet,'flat')+'</header>'+html
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0
}
function closeSheet(){dlg.close();dlg.oninput=null;dlg.innerHTML=''}
function notify(msg,t){
 clearTimeout(timer)
 let a=$('aside');a.hidden=false;a.innerHTML=row(msg,wrap(t?B('编辑',()=>edit(t),'link'):'',B('撤销',()=>{S=undoState;persist();closeSheet();render();a.hidden=true},'link')))
 timer=setTimeout(()=>a.hidden=true,5200)
}
function change(fn,msg='已保存',t){
 undoState=copy(S);fn();persist();closeSheet();render();notify(msg,t)
}
function fresh(type,props={}){return {type,id:uid(),day,time:new Date().toTimeString().slice(0,5),source:'手动',updated:Date.now(),...props}}
function put(t){t.updated=Date.now();S.rows=[copy(t),...S.rows.filter(a=>a.id!==t.id)]}
function save(t,extra=()=>{}){
 if(!t.day||!t.time)return alert('请填写日期和时间')
 change(()=>{extra();put(t)},'已记'+(t.meal||t.type),t)
}
function duplicate(t){return {...copy(t),...fresh(t.type),source:'复制'}}
function meta(t){return eq(field(t,'day','日期','date'),field(t,'time','时间','time'))+field(t,'note','备注')}
function edit(t){
 t=copy(t)
 if(t.type==='训练')return t.lines?training(t.name,t):legacy(t)
 if(t.type==="身体"&&!t.raw&&circumference.some(k=>t[k]))return girth(t)
 ;({'饮食':mealEditor,'训练':training,'饮水':water,'身体':bodyForm,'恢复':bodyForm,'休息':simple,'步数':simple})[t.type](t)
}
function simple(t){modal(t.type,meta(t)+(t.type==='步数'?N(t,'steps','步数'):'')+B('保存',()=>save(t),'blue full'))}
function go(p,d=day){page=p;day=d;closeSheet();render();window.scrollTo(0,0)}
function render(){
 if(dlg.open)closeSheet()
 events={};$('aside').hidden=true
 let nav=['首页','训练','饮食','身体']
 $('nav').innerHTML=nav.map((s,i)=>B(icon(i)+s,()=>go(s),s===page?'link':'flat')).join('')
 main.innerHTML='<header><h1>'+(page==='首页'?'日常':page)+'</h1><div>'+B(icon(4),()=>go('日历'),'flat')+B(icon(5),()=>report('总览'),'flat')+B(icon(6),()=>go('设置'),'flat')+'</div></header>'+(!['设置','报表','日历','训练'].includes(page)?'<div class="row date">'+B('‹',()=>go(page,shift(day,-1)),'flat')+'<input type=date value="'+day+'" onchange="'+bind(e=>e.value&&go(page,e.value))+'">'+B('›',()=>go(page,shift(day,1)),'flat')+B(day===today()?'今天':'回今天',()=>go(page,today()),'soft')+'</div>':'')+({'首页':home,'饮食':diet,'训练':gym,'身体':bodyPage,'日历':calendar,'报表':reports,'设置':settings})[page]()
}
const when=()=>day===today()?'今日':day.slice(5)+' '
function summary(t){
 switch(t.type){
 case '饮食':return (t.plan?'计划 · ':'')+t.meal+'　'+t.items.map(i=>esc(i.f.name.split('｜')[0])+' '+esc(i.q+i.u)+((i.r??1)!=1?' × '+esc(i.r):'')).join('、')
 case '饮水':return t.kind+' '+num(t.ml)+' mL'+(t.fix?' 修正':'')
 case '训练':return trainingText(t)
 case '步数':return esc(t.steps)+' 步'
 case '身体':return circumference.filter(k=>t[k]).map(k=>bodyKeys[k]+' '+num(t[k])).join(' ')+' '+(t.raw?(kilos(t)==null?'体重待修正 ':num(kilos(t))+' kg '+(t.deduct&&!Number(t.cut)?'（未扣衣物）':'')):'')+(t.waist?'腹围 '+t.waist+' cm ':'')+(t.fat?'体脂 '+t.fat+'% ':'')+esc(t.device)
 case '恢复':return '恢复 '+(t.sleep?t.sleep+' 小时 ':'')+esc(t.feel||'')
 default:return t.type
 }}
function timeline(list=rows()){return card(title(when()+'时间线',sm(list.length+' 条'))+(list.map(t=>B(sm(t.time+' · '+t.type)+summary(t)+sm(esc(t.note)),()=>detail(t),'line')).join('')||gap+sm('还没有记录，从上方添加第一笔。')))}
function detail(t){
 modal(t.day+' · '+t.time,'<b>'+summary(t)+'</b>'+sm(esc(t.note))+(t.lines?t.lines.map(x=>sm(esc(x.move)+' · '+(t.name==='有氧'?x.min+' min · '+(x.kcal?x.kcal+' kcal':'未记录'):(esc(x.kg)||'自重')+' × '+x.reps+' × '+x.count))).join(''):'')+(t.photo?'<img src="'+t.photo+'">':'')+(t.items?nutTable(t.items):'')+gap+eq(B(t.type==='训练'&&!t.lines?'查看旧记录':'编辑',()=>edit(t),'blue'),t.type==='训练'?'':B('复制',()=>edit(duplicate(t))),B('删除',()=>change(()=>S.rows=S.rows.filter(x=>x.id!==t.id),'已删除'),'red'))+(t.plan?B('已吃',()=>save({...t,plan:false}),'green full'):''))
}
function home(){return nutrition()+quick()+trainCard()+trends()+timeline()}
function quick(){
 let first=S.templates.filter(x=>!x.note?.includes('参考配方')).find(x=>!x.hide&&x.meal===mealTime())||S.templates.find(x=>!x.hide&&!x.note?.includes('参考配方'))
 let list=[...new Set([first,S.templates.find(x=>x.meal==='早餐'&&!x.hide&&!x.note?.includes('参考配方'))])].filter(Boolean)
 let v=drinks(rows())
 return card(title('常用操作',B('管理',templates,'link'))+eq(...list.map(x=>B('＋ '+esc(x.name)+sm(x.items.map(i=>esc(i.f.name.split('｜')[0])+' '+esc(i.q+i.u)).join(' · ')),()=>instant(x),'green hero')))+eq(B('复制上一餐',copyMeal,'soft'),B('＋ 记一笔',()=>pick(),'blue'))+'<hr>'+row('<b style="color:#2864e8">'+icon(7)+' 白水　'+num(v.白水||0)+' mL</b>',sm('饮品共 '+num(Object.values(v).reduce((a,b)=>a+b,0))+' mL'))+gap+eq(...[200,250,S.cup].map((n,i)=>B('＋'+n,()=>addWater(n,i===2?1:0),'soft')),B('自定义',()=>water())))}
function addWater(ml,cups=0){save(fresh('饮水',{kind:'白水',ml,cups,capacity:S.cup}))}
function water(t=fresh('饮水',{kind:'白水'})){
 let isNew=!S.rows.some(x=>x.id===t.id)
 modal('饮水 · '+t.day,sm(Object.entries(drinks(rows(t.day))).map(([k,v])=>esc(k)+' '+num(v)+' mL').join(' · '))+field(t,'kind','饮品',['白水','茶','牛奶','椰子水','椰汁','其他'])+N(t,'ml',t.fix?'差额 mL':'毫升 mL')+(isNew?check(t,'fix','修正当天该类总量')+eq(B('半杯',()=>addWater(S.cup/2,.5)),B('一杯 '+S.cup,()=>addWater(S.cup))):'')+sm('含能量饮品可在记餐中按 mL 录入，同时统计营养。')+meta(t)+B('保存',()=>{
 if(t.ml==null||t.ml===''||(!t.fix&&+t.ml<0))return alert('请填饮用量')
 if(t.fix&&isNew)t.ml-=drinks(rows(t.day))[t.kind]||0
 t.cups=0;save(t)
 },'full blue'))
}


