let filter='总览',period='周报',anchor,start,end,device='',condition='',calDay
function report(v){device='';condition='';filter=v;anchor=day;period='周报';go('报表')}
function month(d,n=0){let a=date(d);a.setDate(1);a.setMonth(a.getMonth()+n);return dateString(a)}
function calendar(){
 let a=month(day),b=shift(month(day,1),-1),colors=['#20a467','#2864e8','#9854ce','#79929f','#ed9545']
 let dot=j=>'<i class=dot style="background:'+colors[j]+'"></i>'
 return card(row(B('‹',()=>go(page,month(day,-1))),'<h2>'+day.slice(0,7)+'</h2>',B('今天',()=>go(page,today()),'link'),B('›',()=>go(page,month(day,1))))+gap+'<div class=grid>'+[...'一二三四五六日'].map(sm).join('')+'<div></div>'.repeat((date(a).getDay()+6)%7)+span(a,b).map(d=>B(Number(d.slice(-2))+'<br>'+[meals(d).length,finished(d).length,rows(d,'身体').length,rows(d,'休息').length,meals(d).length&&!S.complete.includes(d)].map((n,j)=>n?dot(j):'').join(''),()=>go(page,d),d===day?'on':'flat')).join('')+'</div>'+gap+sm(['饮食','训练','测量','休息','未记完'].map((v,j)=>dot(j)+v).join('　')))+B('到首页补记 '+day,()=>go('首页'),'full blue')+gap+timeline()}
function goalHint(d,label){
 let j=names.findIndex(n=>label.startsWith(n)),g=target(j,d)
 return g.v?' / 下限 '+num(g.v)+' '+units[j]:''
}
function reports(){
 let a=period==='周报'?shift(anchor,-((date(anchor).getDay()+6)%7)):period==='月报'?month(anchor):period==='自定'?start:shift(anchor,1-parseInt(period))
 let b=period==='周报'?shift(a,6):period==='月报'?shift(month(a,1),-1):period==='自定'?end:anchor
 let ds=span(a,b),used=ds.filter(d=>d<=today()),prior=period==='月报'?month(a,-1):shift(a,-ds.length),prev=used.map((_,j)=>shift(prior,j)).filter(d=>d<a)
 function jump(n){anchor=period==='月报'?month(a,n):shift(anchor,n*ds.length);if(period==='自定'){start=shift(a,n*ds.length);end=shift(b,n*ds.length)}render()}
 let out=eq(...['周报','月报','7天','30天','90天','自定'].map(v=>B(v,()=>{
 if(v==='自定'){let o={a,b};return modal('日期区间',field(o,'a','开始','date')+field(o,'b','结束','date')+B('确定',()=>{if(o.a&&o.b>=o.a){start=o.a;end=o.b;period=v;closeSheet();render()}},'blue full'))}
 period=v;render()},period===v?'blue':'')))+row(B('‹',()=>jump(-1),'flat'),a+' — '+b,B('›',()=>jump(1),'flat'))+eq(...['总览','饮食','训练','身体'].map(v=>B(v,()=>{filter=v;render()},v===filter?'soft':'')))+gap
 const all=used.flatMap(d=>rows(d)),sessions=used.flatMap(finished),days=used.filter(d=>finished(d).length),complete=used.filter(d=>S.complete.includes(d))
 const known=a=>a.filter(x=>x!=null&&x!==''),avg=f=>mean(known(used.map(f))),w=d=>weight(d,device,condition),wa=d=>rows(d,'身体').find(x=>x.waist&&x.condition===standard)?.waist
 const energy=(d,j)=>total(items(d),j).a
 const daily=(a,j)=>{let v=a.filter(d=>S.complete.includes(d)).map(d=>total(items(d),j)).filter(x=>x.a&&!x.miss);return v.length?fmt([0,1].map(i=>mean(v.map(x=>x.a[i])))):'—'}
 const sleep=d=>rows(d,'恢复').find(t=>t.sleep)?.sleep
 const stat=(l,v)=>'<div class=stat>'+sm(l)+'<b>'+v+'</b></div>'
 function inspect(d){modal(d,timeline(rows(d))+B('补记',()=>go('首页',d),'blue full'))}
 function plot(label,fn){
 let data=ds.map(fn),max=Math.max(...data.map(x=>Number(Array.isArray(x)?x[1]:x)||0),1)
 let val=x=>Array.isArray(x)?fmt(x):num(x)
 return card(title(label)+gap+'<div class=plot>'+data.map((x,j)=>B(val(x)+'<i style="height:'+((Array.isArray(x)?x[1]:x)*76/max)+'px"></i>'+ds[j].slice(8),()=>inspect(ds[j]))).join('')+'</div><details><summary>每日明细</summary>'+data.map((x,j)=>B(row(ds[j],val(x)+(dietMode&&names.slice(0,4).some(n=>label.startsWith(n))?goalHint(ds[j],label):'')),()=>inspect(ds[j]),'line')).join('')+'</details>')
 }
 function distribution(titleText,obj){
 let max=Math.max(...Object.values(obj),1)
 return card(title(titleText)+gap+(Object.entries(obj).map(([k,v])=>row(esc(k),num(v))+bar(v*100/max,'#2864e8')+gap).join('')||sm('暂无数据')))
 }
 let dietMode=filter==='饮食',gymMode=filter==='训练',bodyMode=filter==='身体'
 let u=known(used.map(wa)),[m,n]=avg7(used.at(-1)||b)
 if(bodyMode){
 let devs=[...new Set(S.rows.filter(t=>t.device).map(x=>x.device))]
 out+=eq(field({device},'device','设备（空为全部）',['',...devs],e=>{device=e.value;render()}),field({condition},'condition','条件',['',standard,'餐后','收腹','其他'],e=>{condition=e.value;render()}))
 }
 let statLine=dietMode?[['完整天数',complete.length],['日均 kcal',daily(used,0)],['日均蛋白 g',daily(used,1)]]:gymMode?[['训练次数',sessions.length],['容量 kg',sum(sessions,volume)],['正式组',sum(sessions,t=>sets(t).length)]]:bodyMode?[['均重 kg',num(avg(w))],['标准腹围 cm',num(u.at(-1))],['体脂 %',device?num(avg(d=>rows(d,'身体').find(x=>x.device===device&&x.fat&&(!condition||x.condition===condition))?.fat)):'选设备']]:[['7日均重 '+n+'/7',num(m)],['腹围变化 cm',num(u.length>1?u.at(-1)-u.at(-2):null)],['训练天数',days.length]]
 const compare=d=>dietMode?S.complete.includes(d):bodyMode?w(d)!=null:finished(d).length>0
 let now=used.filter(compare).length,old=prev.filter(compare).length
 out+=card(eq(...statLine.map(x=>stat(...x)))+gap+sm((dietMode?'完整记录':bodyMode?'测重':'训练')+'天数 · '+(old||prev.some(d=>rows(d).length)?'较上期同期 '+(now-old>0?'+':'')+(now-old)+' 天':'上期暂无可比记录'))+(dietMode?sm('均值仅含标记完整且该项无缺失的日子。每日图展示已知部分。'):''))
 if(gymMode){
 let groups={},moves={}
 for(let t of sessions)for(let s of sets(t)){groups[s.group]=(groups[s.group]||0)+1;(moves[s.move]??=[]).push(t.day+' · '+(s.mode==='负重'?(s.kg||'—')+' kg × ':'')+(s.reps||'—')+(s.mode==='计时'?' 秒':' 次'))}
 out+=plot('每日容量 · kg',d=>finished(d).length?sum(finished(d),volume):null)+distribution('主肌群 · 正式组',groups)+card(title('共 '+days.length+' 天 · '+sum(sessions,minutes)+' 分钟')+sm('有氧与运动 '+sum(sessions,t=>sum(t.parts,p=>p.min)+(sports.includes(t.name)?+t.min:0))+' 分钟')+Object.entries(moves).map(([k,a])=>'<details><summary>'+esc(k)+'</summary>'+a.map(sm).join('')+'</details>').join(''))+plot('每日步数',d=>rows(d,'步数').length?steps(d):null)
 }else if(dietMode){
 out+=[0,1,2,3].map(j=>plot(names[j]+' · '+units[j],d=>energy(d,j))).join('')+distribution('饮品 · mL',drinks(all))
 let food=used.flatMap(items)
 out+=card(title('已记录 '+new Set(food.map(i=>i.f.id)).size+' 种食物')+sm('蔬果 '+new Set(food.filter(i=>['水果','蔬菜'].includes(i.f.cat)).map(i=>i.f.id)).size+' 种')+gap+[4,6,7].map(j=>{let known=food.length-total(food,j).miss;return known?row(names[j]+' · '+known+'/'+food.length,nutText(food,j)):''}).join('')+gap+mealNames.map(m=>row(m,nutText(used.flatMap(meals).filter(x=>x.meal===m).flatMap(t=>t.items),0))).join('')+'<details><summary>累计成分与缺失</summary>'+nutTable(food)+'</details>')
 }else{
 out+=plot('体重 · kg',bodyMode?w:d=>weight(d))+(bodyMode?plot('7 日移动均重 · kg',d=>d<=today()?mean(known(span(shift(d,-6),d).map(w))):null)+Object.entries(bodyKeys).map(([k,l])=>k==='fat'&&!device?'':plot(l,d=>rows(d,'身体').find(x=>x[k]&&(!device||device===x.device)&&(condition?x.condition===condition:k!=='waist'||x.condition===standard))?.[k])).join(''):plot('蛋白质 · g',d=>energy(d,1))+plot('训练 · 分钟',d=>finished(d).length?sum(finished(d),minutes):null))
 }
 return out+card(title('本期记录')+sm('完成 '+sessions.length+' 场训练，饮食标记完整 '+complete.length+' 天。')+used.filter(d=>rows(d).length).map(d=>B(row(d,rows(d).length+' 条 '+(meals(d).length&&!S.complete.includes(d)?'· 未记完':'›')),()=>inspect(d),'line')).join(''))
}
