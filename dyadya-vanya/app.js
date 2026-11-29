(function(){
 var R=document.documentElement, S={};
 function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
 function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
 // тема
 var saved=get('dv-theme'); if(saved) R.setAttribute('data-read',saved);
 function cur(){return R.getAttribute('data-read')||((R.getAttribute('data-theme')==='dark'||(!R.getAttribute('data-theme')&&matchMedia('(prefers-color-scheme: dark)').matches))?'night':'paper')}
 function mark(){var c=cur();document.querySelectorAll('.themes button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.set===c)})}
 document.querySelectorAll('.themes button').forEach(function(b){b.addEventListener('click',function(){R.setAttribute('data-read',b.dataset.set);set('dv-theme',b.dataset.set);mark()})});
 mark();
 // лента чтения
 var rb=document.getElementById('ribbon');
 function prog(){var h=document.documentElement.scrollHeight-innerHeight;rb.style.width=(h>0?Math.min(100,scrollY/h*100):0)+'%'}
 addEventListener('scroll',prog,{passive:true});prog();
 var page=document.body.dataset.page, actName=document.body.dataset.act;
 var MINS={1:15,2:18,3:20,4:13};
 document.querySelectorAll('.toc-m[data-min]').forEach(function(e){e.textContent='≈ '+MINS[e.dataset.min]+' мин'});
 // закладки
 function bms(){try{return JSON.parse(get('dv-bm')||'[]')}catch(e){return[]}}
 function saveBms(a){set('dv-bm',JSON.stringify(a))}
 if(page){
  var lines=[].slice.call(document.querySelectorAll('.line'));
  function paint(){var a=bms();lines.forEach(function(l){var on=a.some(function(b){return b.id===l.id});l.classList.toggle('marked',on);l.querySelector('.bm').setAttribute('aria-pressed',on)})}
  lines.forEach(function(l){l.querySelector('.bm').addEventListener('click',function(){
   var a=bms(),i=a.findIndex(function(b){return b.id===l.id});
   if(i>=0)a.splice(i,1);else{var who=l.querySelector('.who');var t=l.querySelector('.say').textContent.trim();a.push({id:l.id,page:page,act:actName,who:who?who.textContent:'',text:t.slice(0,110)+(t.length>110?'…':'')})}
   saveBms(a);paint()})});
  paint();
  // сноски
  document.querySelectorAll('.fn').forEach(function(b){b.addEventListener('click',function(){var t=b.nextElementSibling;t.hidden=!t.hidden})});
  // шрифт
  var fs=parseFloat(get('dv-fs'))||1.2;function applyFs(){R.style.setProperty('--fs',fs+'rem')}applyFs();
  document.getElementById('fs-up').onclick=function(){fs=Math.min(1.7,fs+.1);set('dv-fs',fs);applyFs()};
  document.getElementById('fs-dn').onclick=function(){fs=Math.max(.95,fs-.1);set('dv-fs',fs);applyFs()};
  // подсветка героя
  var chips=[].slice.call(document.querySelectorAll('.chip[data-who]')),clr=document.getElementById('chip-clear'),act=null;
  function hl(){document.body.classList.toggle('hl',!!act);lines.forEach(function(l){l.classList.toggle('on',l.dataset.who===act)});chips.forEach(function(c){c.setAttribute('aria-pressed',c.dataset.who===act)});clr.hidden=!act}
  chips.forEach(function(c){c.addEventListener('click',function(){act=act===c.dataset.who?null:c.dataset.who;hl()})});
  clr.onclick=function(){act=null;hl()};
  // позиция чтения
  var tm;addEventListener('scroll',function(){clearTimeout(tm);tm=setTimeout(function(){
   for(var i=0;i<lines.length;i++){if(lines[i].getBoundingClientRect().bottom>130){set('dv-last',JSON.stringify({page:page,act:actName,id:lines[i].id}));break}}
  },400)},{passive:true});
 }
 // главная: продолжить и закладки
 var res=document.getElementById('resume');
 if(res){try{var l=JSON.parse(get('dv-last')||'null');if(l&&l.id&&!/-1$/.test(l.id)){res.hidden=false;res.innerHTML='Вы остановились: '+l.act+'. <a href="'+l.page+'#'+l.id+'">Продолжить чтение →</a>'}}catch(e){}}
 var bl=document.getElementById('bm-list');
 if(bl){var a=bms();function draw(){bl.innerHTML='';var a=bms();document.getElementById('bm-empty').hidden=a.length>0;a.forEach(function(b){
   var li=document.createElement('li'),an=document.createElement('a'),sm=document.createElement('small'),tx=document.createElement('span'),rm=document.createElement('button');
   an.href=b.page+'#'+b.id;sm.textContent=b.act+(b.who?' · '+b.who:'');tx.textContent=b.text;an.appendChild(sm);an.appendChild(tx);
   rm.type='button';rm.textContent='Убрать';rm.onclick=function(){saveBms(bms().filter(function(x){return x.id!==b.id}));draw()};
   li.appendChild(an);li.appendChild(rm);bl.appendChild(li)})}draw()}
})();
