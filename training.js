const finished=d=>rows(d,'训练').filter(t=>!t.draft)
const sum=(a,f)=>a.reduce((s,t)=>s+Number(f(t)||0),0)
const steps=d=>sum(rows(d,'步数'),t=>t.steps)
function stepForm(){
 let o={}
 modal(day+' · 步数',N(o,'steps','步数')+eq(B('替换当天',()=>{if(o.steps>=0&&o.steps!=='')save(fresh('步数',o),()=>S.rows=S.rows.filter(t=>t.day!==day||t.type!=='步数'))},'blue'),B('新增',()=>{if(+o.steps)save(fresh('步数',o))})))
}
const bodyKeys={fat:'体脂 %',muscle:'骨骼肌 kg',fatkg:'脂肪 kg',waist:'最大腹围 cm',thin:'最细腰围 cm',hip:'臀围 cm',leg:'大腿 cm',calf:'小腿 cm',arm:'上臂 cm'}
const standard='晨起放松 · 正常呼气末'
function bodyForm(t=fresh('身体',{unit:S.unit,device:S.device||'家用秤',condition:standard})){
 if(t.type==='恢复')return modal('历史记录',sm(esc(t.note))+sm(esc(t.sleep||'')))
 t.unit??=S.unit||'kg'
 let last=measurements().find(x=>kilos(x)!=null)
 function preview(){
  const kg=kilos(t)
  $('#netWeight').textContent=t.deduct&&!Number(t.cut)?'请填写衣物扣重，或取消勾选':kg!=null?'计入趋势 '+num(kg)+' kg':t.raw?'请检查体重与扣重':''
 }
 modal(t.day+' · '+t.type,eq(N(t,'raw','体重',preview,last?'上次 '+num(kilos(last)*(t.unit==='斤'?2:1)):''),field(t,'unit','单位',['kg','斤'],()=>{for(let k of ['raw','cut'])if(t[k])t[k]*=t.unit==='斤'?2:.5;bodyForm(t)}))+check(t,'deduct','扣除衣物（已校正或未穿请勿勾选）',preview)+eq(N(t,'cut','扣重 '+t.unit,preview),B('厚睡衣 −0.8 斤',()=>{t.cut=t.unit==='斤'?.8:.4;t.deduct=true;bodyForm(t)}))+'<p id=netWeight></p>'+eq(field(t,'device','设备'),field(t,'condition','测量条件',[standard,'餐后','收腹','其他']))+check(t,'rep','设为当天代表')+N(t,'waist','最大腹围 cm')+'<details><summary>体成分与其他围度</summary>'+Object.keys(bodyKeys).filter(k=>k!=='waist').map(k=>N(t,k,bodyKeys[k])).join('')+'</details>'+B('保存',()=>{
 if(t.deduct&&!(Number(t.cut)>0))return alert('请填写衣物扣重，或取消勾选')
 if((t.raw||t.deduct)&&kilos(t)==null)return alert('体重须为正数，且大于衣物扣重')
 if(!t.raw&&!Object.keys(bodyKeys).some(k=>t[k]))return alert('请填写体重或测量值')
 save(t,()=>{if(t.raw){S.unit=t.unit;S.device=t.device;if(t.rep)rows(t.day,'身体').forEach(x=>x.rep=false)}})},'blue full')+meta(t))
 preview();dlg.querySelector('input').focus()
}
function measurements(d=day){return S.rows.filter(t=>t.type==='身体'&&t.day<=d).sort((a,b)=>(b.day+b.time).localeCompare(a.day+a.time))}
function weight(d,dev='',cond=''){
 let a=rows(d,'身体').filter(t=>kilos(t)!=null&&(!dev||dev===t.device)&&(!cond||cond===t.condition))
 return a.length?kilos(a.find(t=>t.rep)||a.find(t=>t.condition===standard)||a[0]):null
}
function avg7(d){let a=span(shift(d,-6),d).map(x=>weight(x)).filter(Number.isFinite);return [mean(a),a.length]}
function trends(){
 let a=measurements(),w=a.filter(t=>kilos(t)!=null),u=a.filter(t=>t.waist&&t.condition===standard),[avg,n]=avg7(day)
 function mini(list,fn){
 let v=list.slice(0,10).reverse().map(fn),min=Math.min(...v)
 return v.length<2?'':'<svg viewBox="0 0 120 28" width="100%"><polyline stroke="#2864e8" fill="none" stroke-width="2" points="'+v.map((y,j)=>j*120/(v.length-1)+','+(25-22*(y-min)/(Math.max(...v)-min||1))).join(' ')+'"/></svg>'
 }
 return card(title('身体趋势',B('＋ 记体重',()=>bodyForm(),'link'))+eq(B('体重 kg'+sm(w[0]?.day||'暂无测量')+'<h2>'+num(w.length?kilos(w[0]):null)+'</h2>'+sm('7 日均 '+num(avg)+' · '+n+'/7 天')+mini(w,kilos),()=>report('身体'),'stat'),B('标准最大腹围 cm'+sm(u[0]?.day||'暂无测量')+'<h2>'+num(u[0]?.waist)+'</h2>'+sm('较上次 '+num(u.length>1?u[0].waist-u[1].waist:null))+mini(u,t=>+t.waist),()=>report('身体'),'stat')))
}
const groups=['臀腿','肩背','上肢','胸腹'],sports=['坡走','快走','跑步','骑行','椭圆机','健身拳击','篮球','游泳']
const circumference=['waist','thin','hip','leg','calf','arm']
function bodyPage(){
 let a=measurements().filter(t=>circumference.some(k=>t[k]))
 return card(title('围度记录',B('趋势',()=>report('身体'),'link'))+B('＋ 记录围度',()=>girth(fresh('身体',{condition:standard})),'blue full')+gap+circumference.map(k=>{
 let list=a.filter(x=>x[k]&&(k!=='waist'||x.condition===standard)),x=list[0]
 return '<div class=line>'+row(bodyKeys[k],x?num(x[k])+' cm':'—')+sm((k==='waist'?'标准晨测 · ':'')+(x?.day||'暂无记录'))+'</div>'
 }).join(''))+timeline(a.filter(x=>x.day===day))
}
function girth(t){
 modal('记录围度',field(t,'condition','测量条件',[standard,'餐后','收腹','其他'])+circumference.map(k=>N(t,k,bodyKeys[k])).join('')+meta(t)+B('保存',()=>{if(!circumference.some(k=>+t[k]>0))return alert('至少填写一项围度');save(t)},'blue full'))
}
function trainingText(t){
 if(!t.lines)return esc(t.name)+' · '+(t.draft?'旧版草稿':minutes(t)+' 分钟')+' · '+sets(t).length+' 组 · '+num(volume(t))+' kg'
 if(t.name==='有氧'){
 let a=t.lines.filter(x=>x.kcal!==''&&x.kcal!=null)
 return '有氧 · '+minutes(t)+' 分钟 · '+(a.length?(a.length<t.lines.length?'已知合计 ':'')+num(sum(a,x=>x.kcal))+' kcal':'消耗未记录')
 }
 return esc(t.name)+' · '+sets(t).length+' 组 · '+sum(t.lines,x=>x.reps*x.count)+' 次 · '+num(volume(t))+' kg'
}
function trainCard(){
 let a=finished(day)
 return card(title(when()+'训练',B(steps(day)+' 步 ＋',stepForm,'link'))+sm(a.length?a.length+' 场 · '+sum(a,t=>sets(t).length)+' 正式组 · '+sum(a,minutes)+' 分钟':'暂无训练')+gap+eq(B('力量',strengthMenu,'blue'),B('有氧',()=>training('有氧'),'soft')))
}
const groupButtons=()=>'<div class=quadrants>'+groups.map(g=>B(g,()=>training(g),'soft')).join('')+'</div>'
function strengthMenu(){modal('力量',groupButtons())}
function legacy(t){modal('历史训练 · '+t.day,trainingText(t)+(t.sets||[]).map(x=>sm(esc(x.move)+' '+num(x.kg)+' kg × '+num(x.reps))).join('')+field(t,'note','备注')+B('保存备注',()=>save(t),'blue full'))}
function gym(){
 return (day===today()?'':B(day+' · 新训练保存至今天',()=>go('训练',today()),'link full'))+card(title('力量')+gap+groupButtons()+gap+B('有氧',()=>training('有氧'),'blue full'))+card(title(when()+'已保存',B(steps(day)+' 步 ＋',stepForm,'link'))+(finished(day).map(t=>B(trainingText(t)+sm(t.time+'　'+(t.lines||[]).map(x=>esc(x.move)).join(' · ')),()=>detail(t),'line')).join('')||sm('暂无训练')))+eq(B('日历',()=>go('日历')),B('周报·月报',()=>report('训练')))
}
function training(name,original){
 const cardio=name==='有氧'
 const previous=S.rows.filter(t=>t.type==='训练'&&t.name===name&&t.lines&&!t.draft).sort((a,b)=>(b.day+b.time).localeCompare(a.day+a.time)||b.updated-a.updated)
 let known=previous.flatMap(t=>t.lines),choices=[...new Set([...known.map(x=>x.move),...(cardio?sports:[])])]
 let lines=copy(original?.lines||previous[0]?.lines||[{move:''}]),busy=false
 function choose(x,v){let prev=known.find(a=>a.move===v);Object.keys(x).forEach(k=>delete x[k]);Object.assign(x,prev||{move:v})}
 function draw(){
 modal(name,(original?sm('编辑 · '+original.day+' '+original.time):sm(previous.length?'沿用上次，可直接修改':'保存时自动记入今天'))+(!cardio?sm('填写总外负重 kg，双手合计。自重可留空。'):'')+wrap(...choices.map(v=>B(esc(v),()=>{let x=lines.find(x=>!x.move);if(!x)lines.push(x={});choose(x,v);draw()},'soft')))+B('清空本次',()=>{lines=[{move:''}];draw()},'link')+'<datalist id=options>'+choices.map(v=>'<option value="'+esc(v)+'">').join('')+'</datalist>'+lines.map((x,j)=>'<div class=compact>'+field(x,'move',cardio?'项目':'动作名称','text',e=>{choose(x,e.value);let fields=e.closest(".compact").querySelectorAll("input");(cardio?["min","kcal"]:["kg","reps","count"]).forEach((k,n)=>fields[n+1].value=x[k]??"")}).replace('<input','<input list=options')+(cardio?N(x,'min','时长 min')+N(x,'kcal','消耗 kcal',null,'未记录'):field(x,'kg','重量 kg','text',null,'自重')+N(x,'reps','次数')+N(x,'count','组数'))+B('×',()=>{lines.splice(j,1);draw()},'flat')+'</div>').join('')+B(cardio?'＋ 添加项目':'＋ 添加动作',()=>{lines.push({move:''});draw()},'soft full')+B('保存本次训练',commit,'full blue'))
 }
 function commit(){
 if(busy)return
 const pos=v=>Number.isInteger(+v)&&v>0
 if(!lines.length||lines.some(x=>!x.move.trim()||(cardio?!(+x.min>0)||+x.kcal<0:!pos(x.count)||x.count>10000||!pos(x.reps)||(x.kg&&x.kg!=='自重'&&!(+x.kg>=0)))))return alert('检查名称和数值，次数与组数须为正整数，时长须大于零')
 busy=true
 let t=original?copy(original):{...fresh('训练'),day:today()}
 Object.assign(t,{name,lines,sets:[],min:0,parts:cardio?lines.map(x=>({sport:x.move,min:x.min,kcal:x.kcal})):[]})
 if(!original)day=t.day
 save(t)
 }
 draw()
}
