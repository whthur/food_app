function photo(o){
 return '<label>添加图片<input type=file accept="image/*" onchange="'+bind(async el=>{
 let file=el.files[0];if(!file)return
 let img=await createImageBitmap(file),c=document.createElement('canvas'),r=Math.min(1,1200/Math.max(img.width,img.height))
 c.width=img.width*r;c.height=img.height*r;c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();o.photo=c.toDataURL('image/jpeg',.75);el.parentNode.nextElementSibling.src=o.photo
 })+'"></label><img '+(o.photo?'src="'+o.photo+'"':'')+'>'+B('移除图片',e=>{delete o.photo;e.previousElementSibling.removeAttribute('src')},'link')
}
function foodEdit(i,t,k=-1,recipe=null,editing=false){
 let f=i.f
 if(!f.id)Object.assign(f,{id:uid(),mine:true,src:'个人录入'})
 f.unit??=S.defaults?.[f.id]||i.u
 f.piece??='个';f.nrv??=[];f.extra??=[]
 let src=f.ingredients&&f.source!=='标签'?'配方':'标签'
 if(src==='配方'&&!f.label)f.label=[]
 const draw=(open='')=>{let top=dlg.scrollTop;foodEdit(i,t,k,recipe,editing);if(open)$('#'+open).open=true;dlg.scrollTop=top}
 function compute(){
 f.vol=f.base==='100 mL'||(f.base!=='100 g'&&!!f.vol)
 if(src==='配方'){
 f.base='份';f.partial=[]
 f.n=names.map((_,j)=>{let {a,miss}=total(f.ingredients,j);f.partial[j]=miss;return a?Array.from(new Set(a.map(n=>n/(+f.yield||1)))).join('-'):null})
 f.serv=f.weight?f.weight/(+f.yield||1):null
 }
 }
 function preview(){
 compute()
 let a=factor(i),d=factors(f),m=d.g||d.mL
 $('#preview').innerHTML='<b>本次摄入</b>　'+(a&&m?'约 '+fmt(a.map(v=>v/m))+(d.g?' g':' mL'):a?fmt(a)+' × '+f.base:'换算待补')+gap+names.slice(0,4).map((v,j)=>row(v,nutText([i],j))).join('')+(src==='标签'?f.extra.map(e=>row(esc(e.name),fmt(mul(a,range(e.value)))+' '+esc(e.unit))).join(''):'')
 $('#table').innerHTML=nutTable([i])
 $('#conversion').hidden=!!d[i.u]||(!d.g&&!d.mL)
 $('#conversion label').firstChild.textContent='1 '+i.u+' 约多少'+(d.mL?'毫升':'克')
 }
 function choose(u,q=i.q){if(range(i.cal)) {f.conv??={};f.conv[i.u]=i.cal}i.u=u;i.q=q;i.cal=S.cal[f.id]?.[u]??f.conv?.[u];draw()}
 function commit(only){
 compute()
 if(!f.name.trim()||(!only&&(!range(i.q)||!range(i.r))))return alert('检查名称和数量')
 if(i.ed==='')delete i.ed
 if(!f.keep)delete f.photo
 if(f.mine&&editing){S.defaults??={};S.defaults[f.id]=f.unit}
 if(f.mine&&editing){
 let old=S.mine.find(x=>x.id===f.id)
 if(old)f.previous={...copy(old),previous:undefined}
 S.mine=[copy(f),...S.mine.filter(x=>x.id!==f.id)]
 }
 if(range(i.cal)&&!factors(f)[i.u]){S.cal[f.id]??={};S.cal[f.id][i.u]=i.cal}
 persist()
 if(only){closeSheet();return}
 if(recipe)return recipe.add(i)
 if(k>=0)t.items[k]=i;else t.items.push(i)
 if(k<0&&!t.template&&!t.batch&&t.items.length===1&&!S.rows.some(x=>x.id===t.id))save(t)
 else mealEditor(t)
 }
 function switchSource(v){
 if(v==='配方'){f.ingredients??=[];f.label=f.n;f.labelBase=f.base;f.labelServ=f.serv;f.labelVol=f.vol;f.source=v;f.vol=false;f.unit=i.u='份'}
 else{f.n=f.label||[];f.base=f.labelBase||'份';f.serv=f.labelServ;f.vol=f.labelVol;f.source=v;delete f.partial}
 draw('recipe')
 }
 compute()
 let d=factors(f),opts=[...new Set(['g','mL','片','个','根','袋','盒','瓶','份','包','碗','拳','块','杯','掌心','把','勺',...Object.keys(d),f.unit,i.u])]
 let tag=''
 if(editing){
 let n=src==='标签'?f.n:f.label
 let fields=[...new Set([0,1,3,2,6,...n.flatMap((v,j)=>v!=null&&v!==''?[j]:[]),...(f.added||[])])]
 let extra={j:names.find((_,j)=>!fields.includes(j))}
 tag=field(f,'name','食物或菜名')+'<details><summary>品牌、口味与加工状态</summary>'+field(f,'brand','品牌 · 口味')+field(f,'state','加工状态')+field(f,'kind','饮品分类')+field(f,'scope','标签范围',['含全部配料','仅主料','各包分列'])+sm('综合表只计一次，酱料未吃完时摄入不确定。独立酱料可按原料分别添加。')+eq(N(f,'before','整批生重 g',preview),N(f,'after','整批熟重 g',preview))+'</details><h3>包装规格（选填）</h3>'+eq(N(f,'net','整包净含量',preview),field({v:f.vol?'mL':'g'},'v','单位',['g','mL'],e=>{f.vol=e.value==='mL';if(f.base.startsWith('100 '))f.base='100 '+e.value;draw()}),field(f,'pack','包装',['包','袋','盒','瓶'],()=>draw()))+eq(N(f,'pieces','每包件数',preview),field(f,'piece','每件单位',['个','片','根','袋','块','盒','份'],preview))+'<details id=label><summary>营养成分表（选填）</summary>'+(src==='配方'?B('当前按配方计算，切换到标签',()=>switchSource('标签'),'soft full'):field(f,'base','标签基准',['份','100 g','100 mL','包'],()=>{f.vol=f.base==='100 mL'||(f.base!=='100 g'&&f.vol);draw('label')})+eq(N(f,'serv','每份 '+(f.vol?'mL':'g'),preview),N(f,'each','每包份数',preview))+eq('项目','含量','NRV%')+fields.map(j=>{
 let values=j===0&&f.kj?{0:n[0]==null?'':n[0]*4.184}:n
 return eq('<span>'+names[j]+' '+(!j?B(f.kj?'kJ':'kcal',()=>{f.kj=!f.kj;draw('label')},'link'):units[j])+'</span>',N(values,j,'',()=>{if(values!==n)n[0]=values[0]===''?null:values[0]/4.184;preview()}),N(f.nrv,j,''))
 }).join('')+eq(field(extra,'j','更多项目',names.filter((_,j)=>!fields.includes(j))),B('＋ 添加营养项',()=>{if(extra.j){f.added??=[];f.added.push(names.indexOf(extra.j));draw('label')}},'soft'))+f.extra.map(x=>eq(field(x,'name','项目','text',preview),N(x,'value','含量',preview),field(x,'unit','单位','text',preview),N(x,'nrv','NRV%'))).join('')+B('＋ 自定义项目',()=>{f.extra.push({unit:'mg'});draw('label')},'full')+photo(f)+check(f,'keep','保留压缩标签图'))+'</details><details id=recipe><summary>按食材计算（选填）</summary>'+(src==='标签'?B('使用配方计算',()=>switchSource('配方'),'soft full'):f.ingredients.map((x,j)=>row(esc(x.f.name)+' '+esc(x.q+x.u),B('移除',()=>{f.ingredients.splice(j,1);draw('recipe')}))).join('')+B('＋ 添加原料',()=>pick(t,{add:x=>{f.ingredients.push(x);draw('recipe')},back:()=>draw('recipe')}),'soft full')+eq(N(f,'yield','成品份数',preview,'默认 1'),N(f,'weight','成品总重 g',preview))+B('改用营养标签',()=>switchSource('标签'),'link'))+'</details>'+field(f,'unit','平时怎么计量',opts,e=>choose(e.value))
 }else tag='<b>'+esc(f.name)+'</b>'+sm(esc(f.src)+' · 每 '+f.base+' · '+esc(f.n[0]??'待补')+' kcal')+B(f.mine?'修改食物':'复制为我的食物并修改',()=>{if(!f.mine){f.origin=f.id;f.id=uid();f.mine=true}foodEdit(i,t,k,recipe,true)},'link full')
 modal(t.day+' · '+t.meal,tag+eq(field(i,'q','本次吃了多少','text',preview),field(i,'u','本次单位',opts,e=>choose(e.value)))+eq(...[.5,1,2].map(q=>B(q===.5?'半'+esc(i.u):q+' '+esc(i.u),()=>choose(i.u,q),'soft')),B('设为默认',()=>{f.unit=i.u;S.defaults??={};S.defaults[f.id]=i.u;let x=S.mine.find(x=>x.id===f.id);if(x)x.unit=i.u;persist();draw()},'link'))+'<div id=conversion>'+field(i,'cal','换算','text',preview)+'</div><details><summary>实吃比例与说明</summary>'+field(i,'r','实吃比例','text',preview)+field(i,'ed','可食比例（净重留空）','text',preview)+field(i,'desc','说明')+'</details><div class=stat id=preview></div><details><summary>全部成分</summary><div id=table></div></details>'+B(recipe?'加入配方':k>=0?'更新本餐':'保存并记入本餐',()=>commit(false),'blue full')+(editing?B('仅保存食物',()=>commit(true),'full'):'')+B('返回',()=>recipe?recipe.back():mealEditor(t),'link full'))
 preview()
}
