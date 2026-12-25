const names=['能量','蛋白质','碳水','脂肪','膳食纤维','钙','钠','添加糖','水分','总糖','钾','镁','铁','锌','磷','胆固醇','饱和脂肪','单不饱和脂肪','多不饱和脂肪','维生素A RAE','维生素C','维生素D','维生素E α','维生素K','B1','B2','B6','B12','烟酸','叶酸 DFE','硒','碘','铜','锰','反式脂肪','Omega-3','Omega-6','咖啡因','酒精']
const units='kcal g g g g mg mg g g g mg mg mg mg mg mg g g g μg mg μg mg μg mg mg mg μg mg μg μg μg mg mg g g g mg g'.split(' ')
const num=x=>x==null||x===''?'—':Number(Number(x).toFixed(2))+''
function range(v){
 if(v==null||String(v).trim()==='')return null
 if(typeof v==='number')return Number.isFinite(v)&&v>=0?[v,v]:null
 if(!/^\s*\d*\.?\d+(?:\/\d+)?(?:\s*[-~–至]\s*\d*\.?\d+(?:\/\d+)?)?\s*$/.test(String(v)))return null
 let a=String(v).split(/[-~–至]/).map(s=>{let [x,y=1]=s.split('/');return x.trim()?+x/+y:NaN})
 return a.length<=2&&a.every(n=>isFinite(n)&&n>=0)&&a[0]<=a.at(-1)?[a[0],a.at(-1)]:null
}
const mul=(a,b)=>a&&b?[a[0]*b[0],a[1]*b[1]]:null
const fmt=a=>a?num(a[0])+(a[1]!==a[0]?'–'+num(a[1]):''):'待补'
function factors(f){
 let [base,size]=({'100 g':['g',100],'100 mL':['mL',100],'份':['份',1],'包':['包',1]})[f.base]
 let mass=(f.vol||base==='mL')?'mL':'g',net=+f.net||f.serv*f.each,serv=+f.serv||net/f.each,each=+f.each||(f.piece==='份'&&+f.pieces)||net/serv
 let d={[base]:1/size},k=base==='包'?1:base==='份'?each:net/size
 if(k>0&&isFinite(k)){
 d.包=k;if(f.pack)d[f.pack]=k;if(f.pieces)d[f.piece||'个']=k/f.pieces;if(each&&f.piece!=='份')d.份=k/each;if(net)d[mass]=k/net
 }
 if(base==='份'&&serv)d[mass]=1/serv
 if(d[mass]&&serv)d.份=d[mass]*serv
 if(d.g)for(let [k,v] of Object.entries(f.port||{}))d[k]=v*d.g; if(d.g)Object.assign(d,{kg:d.g*1000,斤:d.g*500,两:d.g*50})
 if(d.mL)d.L=d.mL*1000
 if(f.before&&f.after&&d.g)d.熟重g=d.g*f.before/f.after
 return d
}
function factor(i){
 let d=factors(i.f),r=range(d[i.u])||mul(range(i.cal),range(d.g||d.mL))
 return mul(mul(mul(r,range(i.q)),range(i.r??1)),range(i.ed??1))
}
function nutrient(i,j){if(range(i.r)?.[1]===0)return [0,0];return mul(factor(i),range(i.f.n[j]))}
function total(items,j){
 let a=null,miss=0
 for(let i of items){let b=nutrient(i,j);if(!b)miss++;else a=a?[a[0]+b[0],a[1]+b[1]]:b;if(i.f.partial?.[j]&&b)miss++}
 return {a,miss}
}
const sets=t=>t.lines?(t.name==='有氧'?[]:t.lines.flatMap(x=>Array(+x.count).fill({...x,group:t.name,mode:+x.kg?'负重':'自重'}))):(t.sets||[]).filter(s=>s.done&&!s.warm)
const volume=t=>sets(t).reduce((n,s)=>n+(s.mode==='负重'?s.kg*s.reps*(s.hand?2:1)*(s.side?2:1)||0:0),0)
const minutes=t=>+t.min+(t.parts||[]).reduce((n,p)=>n+Number(p.min),0)
function kilos(t){
 const raw=Number(t.raw),cut=t.deduct?Number(t.cut??0):0
 if(!Number.isFinite(raw)||!Number.isFinite(cut)||cut<0||raw<=cut)return null
 return (raw-cut)*(t.unit==='斤'?.5:1)
}
const mean=a=>a.length?a.reduce((n,v)=>n+Number(v),0)/a.length:null
const dateString=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const today=()=>dateString(new Date()),date=d=>new Date(d+'T12:00:00'),shift=(d,n)=>{let a=date(d);a.setDate(a.getDate()+n);return dateString(a)}
function span(a,b){let r=[];for(;a<=b;a=shift(a,1))r.push(a);return r}
function drinks(rows){
 let o={}
 for(let t of rows){
 if(t.type==='饮水')o[t.kind]=(o[t.kind]||0)+Number(t.ml)
 if(t.type==='饮食'&&!t.plan)for(let i of t.items){let m=factors(i.f).mL,r=factor(i);if(m&&r&&r[0]===r[1]){let k=i.f.kind||i.f.name;o[k]=(o[k]||0)+r[0]/m}}
 }
 return o
}


