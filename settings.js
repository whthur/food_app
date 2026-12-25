function download(name,data){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:name.endsWith('.json')?'application/json':'text/csv;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function backup(){S.last=today();persist();download('日常-'+Date.now()+'.json',JSON.stringify(S))}
function replaceData(o){
 let tx=db.transaction('journal','readwrite'),store=tx.objectStore('journal')
 store.put(S,'rollback');o.schema=2;store.put(o,'v1')
 tx.oncomplete=()=>{undoState=S;S=o;closeSheet();render();notify('已恢复')}
 tx.onabort=()=>alert('存储失败，已保留原数据')
}
function rollback(){
 let q=db.transaction('journal').objectStore('journal').get('rollback')
 q.onsuccess=()=>{if(!q.result)return alert('还没有恢复点')
 if(confirm('恢复到上次导入前的 '+q.result.rows.length+' 条记录？当前数据会成为新的恢复点。'))replaceData(q.result)}
}
function validate(o){
 if(o.version!==1||!['rows','mine','templates','fav','goals','plans','moves','complete'].every(k=>Array.isArray(o[k]))||!o.cal||!(o.cup>0)||!['斤','kg'].includes(o.unit))throw Error('结构或版本不匹配')
 let ids=new Set()
 function safe(v){if(typeof v==='string'&&/[<>]/.test(v))throw Error('含尖括号，请检查文本');if(v&&typeof v==='object')for(let k in v){if(['__proto__','constructor','prototype'].includes(k))throw Error('非法键');safe(v[k])}}
 safe(o)
 function food(f){if(!['100 g','100 mL','份','包'].includes(f.base)||!Array.isArray(f.n)||!f.name)throw Error('食品基准无效')}
 o.mine.forEach(food)
 for(let t of [...o.rows,...o.templates]){
 if(!t.id||ids.has(t.id))throw Error('记录编号缺失或重复')
 ids.add(t.id)
 if(o.rows.includes(t)&&(!/^\d{4}-\d\d-\d\d$/.test(t.day)||!t.time||!['训练','身体','饮食','饮水','休息','步数','恢复'].includes(t.type)))throw Error('日期或类型无效')
 if(t.raw&&!['kg','斤'].includes(t.unit))throw Error('体重单位错误')
 if(t.type==='训练'&&(!Array.isArray(t.sets)||!Array.isArray(t.parts)))throw Error('训练结构无效')
 if(t.type==='饮食'&&!Array.isArray(t.items))throw Error('缺少餐次数据')
 for(let i of t.items||[]){food(i.f);if(!range(i.q)||!i.u)throw Error('食物份量错误')}
 }
 return o
}
async function restore(el){
 if(!el.files.length)return
 try{
 let o=validate(JSON.parse(await el.files[0].text()))
 modal('恢复预览',o.rows.length+' 条记录 · '+o.mine.length+' 项个人食物 · '+o.templates.length+' 个组合'+gap+sm('确认后先创建本地恢复点并尝试下载当前备份，再整体替换本机日记。重复恢复不会叠加。')+B('备份并替换',()=>{backup();replaceData(o)},'blue full'))
 }catch(e){alert('未导入 · '+e.message)}
}
function settings(){
 let c={cup:S.cup,a:day,b:day,old:S.cup},dates={a:S.rows.map(t=>t.day).sort()[0]||day,b:today()}
 function batch(){
 let a=S.rows.filter(t=>t.cups&&t.capacity==c.old&&t.day>=c.a&&t.day<=c.b&&!rows(t.day,'饮水').some(v=>v.fix&&v.kind===t.kind))
 if(c.cup>0&&confirm('更正 '+a.length+' 笔，共变化 '+num(sum(a,t=>t.cups*c.cup-t.ml))+' mL。跳过已修正总量的日期。'))change(()=>a.forEach(t=>{t.capacity=+c.cup;t.ml=c.cup*t.cups;t.updated=Date.now()}))
 }
 return card(title('数据与隐私')+B('导出升级前快照',()=>{let q=db.transaction('journal').objectStore('journal').get('pre-v2');q.onsuccess=()=>q.result?download('升级前.json',JSON.stringify(q.result)):alert('没有旧数据')},'link full')+gap+sm('仅存于此设备的当前浏览器。清理站点数据、卸载或更换地址可能丢失记录，请定期备份。上次请求导出 '+(S.last||'尚无'))+B('下载完整 JSON 备份',()=>{backup();render()},'blue full')+B('恢复上次导入前的数据',rollback,'full')+B('查看备份文本（下载失败时复制）',()=>{modal('完整备份 · 仅存至可信位置','<textarea rows=12 readonly></textarea>'+B('全选',()=>$('dialog textarea').select(),'full'));$('dialog textarea').value=JSON.stringify(S)},'full')+'<label>选择 JSON 恢复<input type=file accept=".json" onchange="'+bind(restore)+'"></label>'+eq(field(dates,'a','从','date'),field(dates,'b','至','date'))+B('导出明细 CSV',()=>{
 let a=S.rows.filter(t=>t.day>=dates.a&&t.day<=dates.b)
 let quote=v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"'
 download('日常.csv','\ufeff日期,时间,类型,摘要,备注,记录JSON\r\n'+a.map(t=>[t.day,t.time,t.type,summary(t),t.note||'',JSON.stringify(t,(k,v)=>k==='photo'?undefined:v)].map(quote).join(',')).join('\r\n'))
 },'full soft'))+card(title('日常偏好')+B('记录体重',()=>bodyForm(),'full soft')+check(S,'photo','开启餐食照片留档',persist)+N(c,'cup','我的水杯 mL')+B('保存以后使用',()=>{if(c.cup>0)change(()=>S.cup=+c.cup)},'soft full')+'<details><summary>批量更正旧杯记录</summary>'+N(c,'old','原容量 mL')+eq(field(c,'a','从','date'),field(c,'b','至','date'))+B('预览更正',batch)+'</details>')+card(title('目标周期',B('新建',goal,'link'))+S.goals.map(x=>sm(x.from+' · '+esc(x.key)+' '+esc(x.value||[0,1,2,3].map(j=>x[j]||'—').join(' / ')))).join(''))+card(title('离线食物库')+gap+sm(foods.length+' 条 · USDA FoodData Central SR Legacy 2018 · 每 100 g 可食部，营养与参考份量为估算。中文为检索提示，请按英文原名核对品种与状态。')+'<a href="https://fdc.nal.usda.gov/download-datasets/">查看数据来源</a>')+B('返回首页',()=>go('首页'),'full')
}
