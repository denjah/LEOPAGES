'use strict';
const W=window.RouteWorkflow, $=q=>document.querySelector(q), root=$('#root'), modal=$('#modal');
const esc=x=>String(x??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]));
const key='marshrut.studio.v1', scene=new URLSearchParams(location.search).get('scene');
const scenes=['edit','compare','archive','approval'], staged=scenes.includes(scene);
const names={author:'Анна Мирова',reviewer:'Вера Орлова',director:'Илья Ким'};
const pages={queue:'Моя очередь',registry:'Реестр',archive:'Архив',map:'Карта процессов'};
const labels={...W.statuses,returned:'На доработке'};
const artFor={draft:'edit',returned:'edit',review:'send',approval:'send',archived:'archive'};
const owner=d=>W.ownerByStatus[d.status];
const fmt=(at,time=false)=>new Intl.DateTimeFormat('ru-RU',time?{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'short',year:'numeric'}).format(new Date(at)).replace(' г.','').replace('.,',',');
const when=t=>'2026-12-30T'+t+':00Z';
function samples(){
 const a=W.ensureReturnedDemoDocument(W.seedDocuments()).documents;
 const sample=(id,title,type,description,time)=>W.makeDocument({title,type,description},when(time),id);
 let b=sample('demo-05','Организация выездной съёмки','План','Подготовить перечень оборудования и согласовать график съёмки мастерской.','07:20');
 b=W.applyAction(b,'author','submit','',when('07:35'));
 b=W.applyAction(b,'reviewer','forward','',when('08:01'));
 let c=sample('demo-06','Печать каталога продукции','Заявка','Передать в типографию макет каталога. Тираж 350 экземпляров, формат А4.','08:34');
 const d=sample('demo-07','План обучения команды','План','Провести вводную встречу и подготовить материалы для новых сотрудников.','07:30');
 let f=sample('demo-08','Обновление макетов упаковки','Заявка','Проверить комплект файлов для цветопробы и отправить в печать.','06:13');
 f=W.applyAction(f,'author','submit','',when('06:25'));
 f=W.applyAction(f,'reviewer','return','Укажите тираж и дату цветопробы.',when('07:10'));
 f=W.applyAction(f,'author','submit','',when('08:46'),{description:'Проверить комплект файлов для цветопробы 12 января и отправить в печать. Тираж 500 штук.'});
 a.push(b,c,d,f);
 if(staged&&scene!=='edit'){
   a[0]=W.applyAction(a[0],'author','submit','',when('10:06'),{description:'Прошу согласовать закупку 12 пачек бумаги А4 для офиса. Срок поставки до 15 января.'});
   if(scene!=='compare')a[0]=W.applyAction(a[0],'reviewer','forward','',when('10:20'));
   if(scene==='archive')a[0]=W.applyAction(a[0],'director','archive','',when('10:51'));
 }
 return a;
}
let ephemeral=false;
function restore(){
 if(staged)return history.state?.snapshot||samples();
 try{
 const raw=JSON.parse(localStorage.getItem(key)||'null');
 if(raw==null)return samples();
 const parsed=raw.map(W.normalizeDocument);
 if(parsed.some(d=>!d)||new Set(parsed.map(d=>d.id)).size!==parsed.length)throw Error();
 return parsed;
 }catch{ephemeral=true;return samples()}
}
let docs=restore(),role=history.state?.role||({compare:'reviewer',approval:'director'}[scene]||'author');
let page,selection,prev,mode='',query='',filter='all',timer,notice='',offset=0;
const selected=()=>docs.find(d=>d.id===selection);
const memory=new Map();
const code=d=>d.id.startsWith('demo-')?'М-'+String(parseInt(d.id.slice(-2))).padStart(3,'0'):'М-'+d.id.slice(-6).toUpperCase();
const byTime=(a,b)=>Date.parse(W.latestTime(b))-Date.parse(W.latestTime(a));
const mine=()=>docs.filter(d=>W.actionsFor(d,role).length).sort(byTime);
const state=()=>({role,...(staged?{snapshot:docs}:{})});
function save(){
 if(!staged&&!ephemeral)try{localStorage.setItem(key,JSON.stringify(docs))}catch{ephemeral=true}
 history.replaceState(state(),'');
}
function replace(d){docs=docs.map(item=>item.id===d.id?d:item);memory.delete(d.id);save()}
function toast(msg){
 const t=$('#toast');t.textContent=msg;t.classList.add('visible');
 clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('visible'),3100);
}
function visit(dest,replacePage=false){
 const url='#'+dest;
 history[replacePage?'replaceState':'pushState'](state(),'',url);
 display();
}
function display(){
 modal.close(); const [kind,id,origin]=location.hash.slice(1).split('/');
 page=Object.hasOwn(pages,kind)||kind==='doc'?kind:'queue';
 prev=Object.hasOwn(pages,origin)?origin:'queue';
 selection=id?decodeURIComponent(id):null;mode='';notice='';
 if(page==='doc'&&!selected())page='queue';
 if(!['registry','archive','doc'].includes(page)){query='';filter='all'}
 if(page!=='map')window.lastAppPage=location.hash.slice(1);
 window.scrollTo(0,0);render();
}
function showDoc(id,origin=page){visit('doc/'+encodeURIComponent(id)+'/'+origin)}
function badge(d){return `<span class="badge ${d.status}">${labels[d.status]}</span>`}
function codeTag(d){return `<span class="mono">${esc(code(d))}</span>`}
function rail(){
 const current=page==='doc'?prev:page;
 return `<nav class="rail" aria-label="Разделы">${brand('index.html')}<div class="navlinks">${Object.keys(pages).map(k=>`<button data-page="${k}" ${k===current?'aria-current="page"':''}>${I({queue:'queue',registry:'files',archive:'archive',map:'map'}[k],20)}<span>${k==='map'?'Карта<span class="desktop"> процессов</span>':k==='queue'?'<span class="desktop">Моя </span>очередь':pages[k]}</span>${k==='queue'?`<b>${mine().length}</b>`:''}</button>`).join('')}</div>
 <div class="railbase"><a href="index.html">${I('up')}О проекте</a><button data-do="reset">${I('time')}Сбросить демо</button></div></nav>`
}
function bar(){
 const id=page==='doc'?prev:page;
 return `<header class="bar">${brand()}<div class="path">${page==='doc'?`<button data-do="back">${I('left',17)} ${pages[id]}</button><i>/</i> ${codeTag(selected())}`:`<span class="tinyDot"></span>${staged?'Отдельный пример':'Демопространство'}`}</div>
 <div class="tools">${role==='author'?`<button data-do="new" class="btn" aria-label="Создать документ">${I('plus',20)}<span class="desktop">Создать документ</span></button>`:''}
 <button data-do="help" class="ico" aria-label="Как работает демо">${I('help',20)}</button>
 <button data-do="role" class="profile" aria-label="Сменить роль, сейчас ${W.roles[role]}" aria-haspopup="dialog">${portrait(role,39)}<span>${names[role]}<small>${W.roles[role]}</small></span>${I('down',16)}</button></div></header>`
}
function render(){
 document.title='Маршрут · '+(page==='doc'?selected().title:pages[page]);
 if(page==='map'){root.innerHTML='';drawMap(root);return}
 root.innerHTML=`<div class="shell">${rail()}<div class="desk">${bar()}<main>
 ${ephemeral?'<p class="warning">Не удалось подключить локальное хранилище. Изменения останутся до перезагрузки.</p>':''}
 ${staged?'<div class="scene">Демо · '+W.roles[role]+'<a href="app.html">К моим документам →</a></div>':''}
 ${page==='queue'?queue():page==='doc'?detail(selected()):registry()}</main></div></div>`;
 if(['registry','archive'].includes(page))updateList();
}
function row(d){
 return `<button type="button" class="row" data-id="${esc(d.id)}"><span class="typeIcon ${d.type==='План'?'plan':d.type==='Регламент'?'rules':''}">${I({Заявка:'file',Инструкция:'list',Регламент:'layers',План:'panel'}[d.type],21)}</span>
 <span class="rowTitle"><strong>${esc(d.title)}</strong><small>${codeTag(d)}<i></i>${esc(d.type)}</small></span>${badge(d)}
 <time>${fmt(W.latestTime(d))}</time>${I('next',17)}</button>`;
}
function empty(text){return `<div class="empty">${poster('archive')}<h3>${text}</h3>${query||filter!=='all'?'<button class="btn light" data-do="clear">Сбросить фильтры</button>':'<button class="btn light" data-page="registry">Все документы</button>'}</div>`}
function queue(){
 const tasks=mine(),d=tasks.find(t=>t.status==='returned')||tasks[0];
 const other=tasks.filter(x=>x!==d);
 const headline=`<div class="headline"><h1>Моя очередь <sup>${tasks.length}</sup></h1><button class="subLink" data-page="registry">Весь реестр ${I('right',17)}</button></div>`;
 if(!d)return headline+empty('Все задачи выполнены');
 const note=d.status==='returned'?W.latestReturnEvent(d)?.note:d.description;
 return `${headline}
 <section class="focusCard ${d.status}"><div class="story">${poster(artFor[d.status])}</div><div class="primary">
 <div class="kicker">${d.status==='returned'?I('back',17):I('file',16)}${labels[d.status]}<i></i>${codeTag(d)}</div>
 <h2>${esc(d.title)}</h2>
 <p>${esc(note||d.type)}</p>
 <button class="btn" data-id="${esc(d.id)}">${{draft:'Продолжить работу',returned:'Внести правки',review:'Проверить документ',approval:'Принять решение'}[d.status]} ${I('right',18)}</button></div></section>
 ${other.length?`<section class="lower"><h2>Остальные задачи <sup>${other.length}</sup></h2><div class="rows">${other.map(row).join('')}</div></section>`:''}`
}
function registry(){
 const list=docs.filter(d=>page!=='archive'||d.status==='archived');
 return `<div class="headline"><h1>${pages[page]} <sup>${list.length}</sup></h1>${page==='archive'?`<span class="note">${I('lock',15)} Только чтение</span>`:''}</div>
 <div class="filters"><label>${I('search',21)}<input type="search" placeholder="Поиск по названию, типу или номеру" value="${esc(query)}" aria-label="Найти документ" id="search"></label>
 ${page==='archive'?'':`<label>${I('filter',18)}<select id="filter" aria-label="Статус">${Object.entries({all:'Все статусы',...labels}).map(([s,l])=>`<option value="${s}" ${filter===s?'selected':''}>${l}</option>`).join('')}</select></label>`}</div>
 <div id="list"></div>`
}
function updateList(){
 const q=query.toLowerCase().trim();
 const items=docs.filter(d=>(page!=='archive'||d.status==='archived')&&(filter==='all'||d.status===filter)&&[d.type,d.title,code(d)].join(' ').toLowerCase().includes(q)).sort(byTime);
 $('#list').innerHTML=items.length?`<div class="rows"><div class="row heading"><span></span><span>Документ</span><span>Статус</span><span>Обновлён</span></div>${items.map(row).join('')}</div>`:empty('Документов не найдено');
}
function trail(d){
 const n={draft:0,returned:0,review:1,approval:2,archived:4}[d.status];
 return `<aside class="track"><h3>Маршрут документа</h3><ol>${['author','reviewer','director','end'].map((k,i)=>`<li class="${i<n?'past':n===i?'now':''}"><b>${i<n?I('tick',13):i===n?'<em></em>':''}</b><div>${i===3?'Архив':W.roles[k]}<small>${i===3?(n===4?'Закрыт':'Хранение'):names[k]}</small></div>${i<3?portrait(k,32):''}</li>`).join('')}</ol>
 <button data-page="map" class="subLink">Карта процессов ${I('up',16)}</button></aside>`
}
function fields(v,create=false){
 const metadata=`<div class="fields"><label>Название<input name="title" maxlength="100" value="${esc(v.title)}" placeholder="Например, закупка бумаги"></label>
 <label>Тип<select name="type">${W.DOCUMENT_TYPES.map(t=>`<option ${t===v.type?'selected':''}>${t}</option>`).join('')}</select></label></div>`;
 return `${create?metadata:`<details class="meta"><summary>${I('edit',15)} Изменить название и тип</summary>${metadata}</details>`}
 <label class="desc">Описание документа <span class="counter">${v.description.length} / 500</span>
 <textarea name="description" rows="4" maxlength="500" placeholder="Что нужно согласовать">${esc(v.description)}</textarea></label>`;
}
function comment(d){
 const evt=W.latestReturnEvent(d);
 return evt?`<section class="comment">${portrait(evt.role,33)}<div><b>${names[evt.role]} <small>${W.roles[evt.role]}</small></b><p>${esc(evt.note)}</p></div>${I('back',20)}</section>`:''
}
function timeline(d){
 return `<ol class="timeline">${d.events.slice().reverse().map(e=>`<li><div><b>${W.eventLabels[e.kind]}</b> <span>${W.roles[e.role]}${e.version?' · Версия '+e.version:''}</span>${e.note?`<p>${esc(e.note)}</p>`:''}</div><time>${fmt(e.at,true)}</time></li>`).join('')}</ol>`
}
function diff(before,after){
 const delta=W.diffRevisions(before,after);
 if(!delta.length)return '<p class="plain">Изменений пока нет.</p>';
 return `<div class="changes">${delta.map(f=>`<div><div class="changeLabel">${f.label}</div>${['del','add'].map((key,i)=>`<div class="slice"><span>${i?'Стало':'Было'}</span><p>${f.tokens.filter(t=>t.type!==(i?'del':'add')).map(t=>t.type===key?`<mark class="${key}">${esc(t.value)}</mark>`:esc(t.value)).join('')||'—'}</p></div>`).join('')}</div>`).join('')}</div>`
}
function detail(d){
 const edit=W.canEdit(d,role),v=d.currentVersion,ret=d.status==='returned',revs=d.revisions;
 const old=W.lastRevision(d),working=memory.get(d.id)||d;
 const isMine=role===owner(d);
 const compare=v>=2||edit&&ret;
 const tab=mode||(compare&&!edit&&d.status!=='archived'?'changes':'text');
 const tabs={text:edit?'Редактор':'Документ',...(compare?{changes:'Изменения'}:{}),...(v?{versions:'Версии'}:{}),log:'История'};
 const tabsHtml=Object.entries(tabs).map(([m,n])=>`<button data-tab="${m}" aria-pressed="${tab===m}">${n}${m==='versions'?' '+v:''}</button>`).join('');
 let body='';
 if(tab==='text')body=edit?fields(working):`${d.status==='archived'?`<div class="seal"><h2>Согласовано</h2><p>${fmt(d.events.at(-1).at,true)}</p>${poster('archive')}</div>`:''}<p class="plain">${esc(d.description)||'Описание не добавлено'}</p>`;
 if(tab==='log')body=timeline(d);
 if(tab==='changes')body=edit?diff(old,working):diff(revs.at(-2),old);
 if(tab==='versions')body=revs.slice().reverse().map((r,i)=>`<details class="version" ${!i?'open':''}><summary>Версия ${r.version} <time>${fmt(r.submittedAt,true)}</time></summary><small>${esc(r.type)}</small><h3>${esc(r.title)}</h3><p>${esc(r.description)}</p>${i<revs.length-1?diff(revs[revs.length-i-2],r):''}</details>`).join('');
 const actions=edit?`<button class="btn" data-do="submit">${I('send',17)} ${ret?'Отправить версию '+(v+1):'На согласование'}</button><button class="btn light" data-do="save">Сохранить</button>`:
 isMine?`<button class="btn" data-do="${d.status==='review'?'forward':'archive'}">${I('tick')} ${d.status==='review'?'Передать руководителю':'Утвердить и архивировать'}</button><button class="btn light" data-do="return">${I('back')}Вернуть</button>`:
 d.status==='archived'?`<div class="closed">${I('lock')} Документ утверждён. Только чтение.</div>`:`<button class="btn" data-role="${owner(d)}">Перейти к роли «${W.roles[owner(d)]}» ${I('right',17)}</button>`;
 return `<button data-do="back" class="mobileBack">${I('left',17)} ${pages[prev]}</button>
 <div class="docTop">${badge(d)} <span>${esc(d.type)}${v?' · Версия '+v:''}</span></div>
 <h1 class="title">${esc(d.title)}</h1>
 <div class="docLayout" data-view="${tab}"><section class="paper">
 <div class="tabs">${tabsHtml}</div>
 <div class="inside">
 ${(ret&&tab==='text'||!ret&&tab==='changes')?comment(d):''}${body}
 <p class="error" role="alert"></p>
 <div class="actions">${actions}</div></div></section>
 ${trail(d)}</div>`
}
function dialog(title,content){
 modal.innerHTML=`<div class="dialogTop"><h2 id="modalTitle">${title}</h2><button class="ico" data-do="cancel" aria-label="Закрыть">${I('close',22)}</button></div>${content}`;
 modal.setAttribute('aria-labelledby','modalTitle');if(!modal.open)modal.showModal()
}
function editorValue(scope){
 const value=k=>scope.querySelector('[name="'+k+'"]').value;
 return {title:value('title'),description:value('description'),type:value('type')}
}
function change(action,note){
 const d=selected(),pending=memory.get(d.id);
 const updated=action==='save'?W.updateDocument(d,role,pending||d):W.applyAction(d,role,action,note,undefined,pending);
 replace(updated);modal.close();mode='';render();
 toast(action==='save'?'Изменения сохранены':W.statuses[updated.status]);if(action!=='save')window.scrollTo(0,0);
}
function click(button){
 const {do:cmd,page:dest,tab,role:r,id}=button.dataset;
 if(r){role=r;modal.close();mode='';history.replaceState(state(),'');render();return}
 if(dest){query='';filter='all';visit(dest);return}
 if(id){offset=window.scrollY;showDoc(id);return}
 if(tab){mode=tab;render();return}
 const error='<p class="error" role="alert"></p>';
 switch(cmd){
 case 'back':visit(prev);window.scrollTo(0,offset);break;
 case 'clear':query='';filter='all';render();break;
 case 'help':dialog('Как работает демо',`<p>Откройте задачу и внесите правки от имени автора. Переключите роль в правом верхнем углу, чтобы согласовать, вернуть или утвердить документ.</p><p>Имена и данные вымышлены. ${staged?'Для этого примера создана отдельная копия.':'Данные хранятся в этом браузере.'} Реальные документы никуда не отправляются.</p><div class="actions"><a class="btn" href="index.html">К проекту ${I('up')}</a><button class="btn light" data-do="reset">Сбросить демо</button></div>`);break;
 case 'new':dialog('Новый документ',fields({type:'Заявка',title:'',description:''},true)+error+'<button class="btn" data-do="create">Создать черновик</button>');break;
 case 'create':{
  if(role!=='author')return;
  const d=W.makeDocument(editorValue(modal));docs.unshift(d);save();modal.close();showDoc(d.id,'queue');break}
 case 'role':dialog('Выберите роль',Object.entries(W.roles).map(([k,name])=>`<button class="roleOpt" data-role="${k}">${portrait(k,42)}<span>${names[k]}<small>${name}</small></span>${k===role?I('tick',22):''}</button>`).join(''));break;
 case 'return':dialog('Вернуть на доработку',`<label class="desc">Причина возврата<textarea name="note" rows="4" placeholder="Что нужно исправить?" maxlength="300"></textarea></label><small>От 5 до 300 символов</small>${error}<button class="btn" data-do="confirmReturn">Вернуть автору</button>`);modal.querySelector('textarea').focus();break;
 case 'confirmReturn':change('return',$('[name="note"]').value);break;
 case 'save':case 'forward':case 'archive':case 'submit':change(cmd);break;
 case 'cancel':modal.close();break;
 case 'reset':dialog('Сбросить демо?',`<p>${staged?'Восстановится исходный пример.':'Ваши документы в этой версии будут удалены. Вернутся только примеры.'}</p><div class="actions"><button class="btn" data-do="resetNow">Сбросить</button><button class="btn light" data-do="cancel">Отмена</button></div>`);break;
 case 'resetNow':memory.clear();docs=samples();role=({compare:'reviewer',approval:'director'}[scene]||'author');save();query='';filter='all';visit(start(),true);break;
 }
}
document.addEventListener('click',e=>{
 if(e.target===modal){const box=modal.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close();return}
 const b=e.target.closest('button');
 if(!b)return;
 try{click(b)}catch(err){const el=(modal.open?modal:root).querySelector('.error');if(!el)throw err;el.textContent=err.message;el.scrollIntoView({block:'nearest'})}
});
document.addEventListener('input',e=>{
 const target=e.target;
 if(target.id==='search'){query=target.value;updateList();return}
 const scope=modal.open?modal:root;
 const msg=scope.querySelector('.error');if(msg)msg.textContent='';
 if(target.name==='description')target.closest('label').querySelector('.counter').textContent=target.value.length+' / 500';
 if(!modal.open&&page==='doc'&&target.name)memory.set(selection,editorValue(root));
});
document.addEventListener('change',e=>{if(e.target.id==='filter'){filter=e.target.value;updateList()}});
document.addEventListener('keydown',e=>{
 if(modal.open)return;
 if(e.key==='Escape'&&page==='doc')visit(prev);
 if(!e.target.matches('input,textarea,select')&&e.key==='/'&&$('#search')){e.preventDefault();$('#search').focus()}
 if(['ArrowDown','ArrowUp'].includes(e.key)&&e.target.closest('.row')){
 const dir=e.key==='ArrowDown'?'nextElementSibling':'previousElementSibling';e.preventDefault();e.target.closest('.row')[dir]?.focus()}
});
function start(){return staged?'doc/'+W.RETURNED_DEMO_ID+(scene==='archive'?'/archive':'/queue'):'queue'}
window.addEventListener('popstate',()=>{if(staged&&history.state?.snapshot)docs=history.state.snapshot;display()});
history.replaceState(state(),'',location.hash||'#'+start());display();
const landing=new URLSearchParams(location.search);
if(landing.get('tab')==='log'&&page==='doc'){mode='log';render()}
if(landing.has('new')&&page==='queue'){role='author';render();click($('[data-do="new"]'))}
if(landing.has('roles'))click($('[data-do="role"]'))
