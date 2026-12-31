'use strict';
const one=s=>document.querySelector(s),many=s=>[...document.querySelectorAll(s)];
const film=one('#film'),video=film.querySelector('video');
many('[data-film]').forEach(btn=>btn.onclick=()=>{film.showModal();video.currentTime=0;video.play().catch(()=>{})});
film.querySelector('button').onclick=()=>film.close();
film.onclose=()=>video.pause();
film.onclick=e=>{if(e.target===film)film.close()};
one('#sign').innerHTML=brand('#top');
many('[data-icon]').forEach(s=>s.innerHTML=I(s.dataset.icon,19));
const gallery=[
 ['queue','Очередь','#queue'],['registry','Реестр','#registry'],['new','Создание','?new=1'],['edit','Доработка','?scene=edit'],['compare','Правки','?scene=compare'],['approval','Решение','?scene=approval'],['archive','Архив','?scene=archive'],['history','История','?scene=archive&tab=log'],['map','Карта','#map']
];
const narrow=matchMedia('(max-width:680px)');
let current=0,mobile=narrow.matches;
const tablist=one('.shotsNav'),stage=one('.exhibit'),shot=one('#shot'),zoom=one('#zoom');
tablist.innerHTML=gallery.map((g,i)=>`<button data-index="${i}">${g[1]}</button>`).join('');
function changeSlide(index,center=true){
 current=(index+gallery.length)%gallery.length;
 const [name,title,link]=gallery[current];
 const next=(current+1)%gallery.length,prev=(current+gallery.length-1)%gallery.length;
 stage.classList.toggle('phones',mobile);
 shot.src='screens/'+name+(mobile?'-m':'')+'.png';shot.alt=title;
 one('.adjacent').innerHTML=mobile&&!narrow.matches?[prev,next].map(i=>`<img src="screens/${gallery[i][0]}-m.png" alt="">`).join(''):'';
 one('#openScreen').href='app.html'+link;
 one('#num').textContent=String(current+1).padStart(2,'0')+' / 09';
 many('[data-index]').forEach((el,i)=>el.setAttribute('aria-pressed',i===current));
 many('[data-device]').forEach(el=>el.setAttribute('aria-pressed',mobile===(el.dataset.device==='mobile')));
 const chosen=tablist.children[current];
 if(center)tablist.scrollLeft=chosen.offsetLeft-(tablist.offsetWidth-chosen.offsetWidth)/2;
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)shot.animate([{opacity:.55},{opacity:1}],{duration:260});
}
changeSlide(0,false);
many('[data-index]').forEach(el=>el.onclick=()=>changeSlide(+el.dataset.index));
many('[data-gallery]').forEach(el=>el.onclick=()=>changeSlide(current+Number(el.dataset.gallery)));
many('[data-device]').forEach(el=>el.onclick=()=>{mobile=el.dataset.device==='mobile';changeSlide(current)});
narrow.addEventListener('change',()=>{mobile=narrow.matches;changeSlide(current)});
function enlarge(){
 zoom.querySelector('img').src=shot.src;
 zoom.querySelector('img').alt=shot.alt;
 zoom.classList.toggle('tall',mobile);
 zoom.showModal()
}
one('.heroShot').onclick=enlarge;
zoom.onclick=()=>zoom.close();
one('#screens').addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();changeSlide(current+(e.key==='ArrowRight'?1:-1));tablist.children[current].focus({preventScroll:true})}});
const stepInfo=[['edit','Замечание к первой версии'],['compare','Сравнение версий'],['archive','Утверждённая заявка']];
function setStep(step){
 const [id,caption]=stepInfo[step];
 many('[data-step]').forEach((el,i)=>el.setAttribute('aria-pressed',i===step));
 one('#try').href='app.html?scene='+id;
 const img=one('#mobileShot');img.src='screens/'+id+'-m.png';img.alt=caption;
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)img.animate([{opacity:.5,transform:'translateX(6px)'},{opacity:1,transform:'translateX(0)'}],{duration:240})
}
setStep(1);
many('[data-step]').forEach(el=>el.onclick=()=>setStep(+el.dataset.step));
drawMap(one('#process'));
one('.illustrations').innerHTML=['edit','send','archive'].map((scene,i)=>`<figure>${poster(scene)}<figcaption><span class="mono">0${i+1}</span>${['Исправление','Отправка','Утверждение'][i]}</figcaption></figure>`).join('');
const glyphs=['queue','file','layers','edit','eye','message','send','back','compare','time','lock','archive'];
one('.family').innerHTML=glyphs.map(name=>I(name,30)).join('');
const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');reveal.unobserve(e.target)}}),{threshold:.18});
many('.deviceStage,.illustrations').forEach(el=>reveal.observe(el));
