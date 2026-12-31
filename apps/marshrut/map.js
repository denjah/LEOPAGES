'use strict';
/* The map is a read-only walkthrough. Its stations never mutate a document. */
function drawMap(host){
 const stops=[
 ['Черновик','edit','Автор','Автор задаёт название, тип и описание. До первой отправки документ можно менять без создания новой версии.'],
 ['Согласование','eye','Согласующий','Согласующий сверяет текст и правки. Он передаёт документ руководителю или возвращает его автору с замечанием.'],
 ['Утверждение','tick','Руководитель','Руководитель принимает окончательное решение. При возврате новая версия снова проходит согласование.'],
 ['Архив','archive','Только чтение','После утверждения доступны текст, все версии и история. Изменить утверждённый документ уже нельзя.'],
 ['Причина возврата','message','Согласующий или руководитель','Проверяющий объясняет, что изменить. Для возврата нужен комментарий от 5 до 300 символов.'],
 ['Доработка','edit','Автор','Замечание находится рядом с текстом. Автор может сохранить промежуточную правку и вернуться позже.'],
 ['Проверка правок','filter','Перед отправкой','Проверяются название, тип и описание. Повторно отправить прежний текст, добавив только пробелы, нельзя.'],
 ['Новая версия','layers','Повторная отправка','У документа сохраняется номер. Вторая редакция уходит согласующему, а изменения можно сравнить с предыдущей.'],
 ['Смена роли','person','Локальное демо','Выбор роли меняет очередь и доступные команды. Содержимое документа остаётся прежним.'],
 ['Права доступа','lock','Проверка этапа','Действие зависит от роли и статуса. Например, автор не может утверждать собственный черновик.'],
 ['Журнал','time','История решений','При каждом переходе записываются роль, время и версия. У возврата сохраняется также причина.'],
 ['Хранилище','db','В этом браузере','Документы и их редакции сохраняются в локальном хранилище. Примеры кейса открываются в отдельной копии.']
 ];
 const lines=[
 ['Вся карта',[0,1,2,3,4,5,6,7,8,9,10,11]],
 ['Согласование',[0,1,2,3]],['Возврат',[1,4,5,6,7,1]],['Данные',[8,9,10,11]]
 ];
 const pos=[[140,96],[440,96],[740,96],[1040,96],[1040,260],[740,260],[440,260],[140,260],[140,430],[440,430],[740,430],[1040,430]];
 const tracks=[
 [1,0,1,'M140 96H440'],[1,1,2,'M440 96H740'],[1,2,3,'M740 96H1040'],
 [2,1,4,'M440 96V134Q440 178 484 178H962Q1040 178 1040 256'],
 [2,2,4,'M740 96V135Q740 178 783 178H956'],
 [2,4,5,'M1040 260H740'],[2,5,6,'M740 260H440'],[2,6,7,'M440 260H140'],
 [2,7,1,'M140 260V232Q140 178 194 178H314Q359 178 359 139V132Q359 96 395 96H440'],
 [3,8,9,'M140 430H440'],[3,9,10,'M440 430H740'],[3,10,11,'M740 430H1040'],
 [3,9,0,'M440 430H96Q41 430 41 375V151Q41 96 96 96H140'],
 [3,3,11,'M1040 96H1084Q1139 96 1139 151V375Q1139 430 1084 430H1040']
 ];
 const colors=['','#d5fc60','#baadff','#8acaff'];
 const all=[0,1,4,5,6,7,1,2,3];
 const routeTo={0:'app.html?new=1',1:'app.html?scene=compare',2:'app.html?scene=approval',3:'app.html?scene=archive',4:'app.html?scene=edit',5:'app.html?scene=edit',6:'app.html?scene=edit',7:'app.html?scene=compare',8:'app.html?roles=1',9:'app.html#registry',10:'app.html?scene=archive&tab=log',11:'app.html#registry'};
 let current=0,active=0,cursor=0,playing=false,timer;
 const pad=x=>String(x+1).padStart(2,'0');
 const playSteps=()=>active?lines[active][1]:all;
 const sequence=()=>active===2?[1,2,4,5,6,7]:lines[active][1];
 host.innerHTML=`<div class="mapScreen"><header>${brand()}<button class="mapExit" data-exit>${I('left',17)} К документам</button></header>
 <main class="mapMain"><div class="mapHead"><h1>Карта процессов</h1><div class="mapFilters">${lines.map(([t],i)=>`<button data-line="${i}">${i?`<i style="background:${colors[i]}"></i>`:''}${t}</button>`).join('')}</div></div>
 <div class="canvas"><svg viewBox="0 0 1180 520" class="rails" fill="none" aria-hidden="true">${tracks.map(([line,a,b,d],i)=>`<g data-track="${i}" style="--wire:${colors[line]}"><path class="static" d="${d}"/><path class="trace" pathLength="1" d="${d}"/><path class="arrow" d="M-5-5 0 0-5 5"/></g>`).join('')}</svg>
 ${stops.map(([name,icon],i)=>`<button class="stop stop${Math.floor(i/4)}" style="--x:${pos[i][0]/11.8}%;--y:${pos[i][1]/5.2}%;--wire:${colors[1+Math.floor(i/4)]}" data-stop="${i}"><span>${I(icon,25)}</span><strong><em>${pad(i)}</em>${name}</strong></button>`).join('')}
 <div class="mapCaption"><span class="mono">YA–04</span><span>Выберите этап</span></div></div>
 <div class="explain"><div class="playGroup"><button class="ico" data-dir="-1" aria-label="Назад">${I('prev',19)}</button><button class="mapPlay" title="Пройти маршрут" aria-label="Пройти маршрут"></button><button class="ico" data-dir="1" aria-label="Далее">${I('next',19)}</button></div>
 <div class="mapInfo" aria-live="polite"></div><a class="openStage">Открыть экран ${I('up',17)}</a></div>
 </main></div>`;
 const view=host.querySelector('.mapScreen');
 if(host.id==='process')view.querySelector('header').remove();
 const $m=s=>view.querySelector(s),many=s=>[...view.querySelectorAll(s)];
 many('[data-track]').forEach((el,i)=>{
 const path=el.querySelector('path'),l=path.getTotalLength()*({3:.33,4:.72,8:.45,12:.8}[i]??.5);
 const pt=path.getPointAtLength(l),next=path.getPointAtLength(l+.1);
 el.querySelector('.arrow').setAttribute('transform',`translate(${pt.x} ${pt.y}) rotate(${Math.atan2(next.y-pt.y,next.x-pt.x)*180/Math.PI})`);
 });
 function update(from=-1){
 const ids=sequence(),color=colors[1+Math.floor(current/4)];
 view.style.setProperty('--selected',color);
 many('[data-line]').forEach((btn,i)=>btn.setAttribute('aria-pressed',active===i));
 many('[data-stop]').forEach((btn,i)=>{
 btn.setAttribute('aria-pressed',i===current);
 btn.classList.toggle('dim',!ids.includes(i)&&!(active===2&&i===2));
 });
 many('[data-track]').forEach((p,i)=>{
 const [line,a,b]=tracks[i];
 p.classList.toggle('dim',active!==0&&line!==active);
 p.classList.toggle('near',a===current||b===current);
 const trace=p.querySelector('.trace');
 trace.classList.remove('moving');
 if(b===current&&(from===a||from<0)){
 trace.getBoundingClientRect();trace.classList.add('moving')
 }
 });
 const [title,,who,desc]=stops[current];
 $m('.mapInfo').innerHTML=`<div><small>${pad(current)} / ${who}</small><h2>${title}</h2></div><p>${desc}</p>`;
 $m('.openStage').href=routeTo[current];
 $m('.mapPlay').innerHTML=I(playing?'pause':'play',20);
 $m('.mapPlay').setAttribute('aria-label',playing?'Пауза':'Пройти маршрут');
 $m('.mapPlay').title=playing?'Пауза':'Пройти маршрут';
 }
 function pause(){clearTimeout(timer);playing=false}
 function move(dir){
 const from=current,order=playing?playSteps():sequence();
 if(playing){cursor+=dir;current=order[cursor];if(cursor===order.length-1)pause()}
 else current=order[(order.indexOf(current)+dir+order.length)%order.length];
 update(from)
 }
 function tick(){
 clearTimeout(timer);
 timer=setTimeout(()=>{if(!view.isConnected)return;move(1);if(playing)tick()},3300)
 }
 view.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.matches('[data-exit]')){visit(window.lastAppPage||'queue');return}
 if(b.matches('.mapPlay')){
 if(playing){pause();update();return}
 playing=true;cursor=0;current=playSteps()[0];update();tick();return}
 pause();
 if(b.dataset.dir){move(+b.dataset.dir);return}
 if(b.dataset.line!==undefined){active=+b.dataset.line;current=sequence()[0]}
 if(b.dataset.stop!==undefined){current=+b.dataset.stop;if(!sequence().includes(current)&&!(active===2&&current===2))active=0}
 update()
 });
 update();
}
