(function(){
'use strict';
var K='detstvo:', B=window.BOOK, doc=document, root=doc.documentElement;
function get(k,d){try{var v=localStorage.getItem(K+k);return v==null?d:JSON.parse(v)}catch(e){return d}}
function set(k,v){try{localStorage.setItem(K+k,JSON.stringify(v))}catch(e){}}
function $(s,c){return (c||doc).querySelector(s)}
function $$(s,c){return Array.prototype.slice.call((c||doc).querySelectorAll(s))}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function chap(n){return B.chapters[n-1]}

/* theme + font size */
function theme(t){root.dataset.theme=t;try{localStorage.setItem(K+'theme',t)}catch(e){}
  var m=$('meta[name=theme-color]');if(m)m.content={paper:'#f6f1e7',sepia:'#efe0c0',night:'#15161a'}[t];
  $$('[data-th]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.th===t)})}
try{theme(localStorage.getItem(K+'theme')||'paper')}catch(e){theme('paper')}
function fs(d){var cur=parseFloat(getComputedStyle(root).getPropertyValue('--fs'))||20;var v=Math.min(30,Math.max(15,cur+d*1.5));root.style.setProperty('--fs',v+'px');try{localStorage.setItem(K+'fs',v)}catch(e){}}
doc.addEventListener('click',function(e){
  var t=e.target.closest('[data-th]');if(t){theme(t.dataset.th);return}
  t=e.target.closest('[data-fs]');if(t){fs(+t.dataset.fs);return}
  t=e.target.closest('[data-open]');
  if(t){var id=t.dataset.open,el=$('#'+id);if(id==='set'){el.hidden=!el.hidden}else{el.hidden=false;var a=$('[aria-current]',el);if(a)a.scrollIntoView({block:'center'})}return}
  if(e.target.closest('[data-close]')){$('#toc').hidden=true;return}
  if(!e.target.closest('.pop-wrap')){var s=$('#set');if(s)s.hidden=true}
});
doc.addEventListener('keydown',function(e){if(e.key==='Escape'){var t=$('#toc'),s=$('#set');if(t)t.hidden=true;if(s)s.hidden=true}});

/* drawer */
var dl=$('#drawer-list'),cur=+doc.body.dataset.ch||0;
if(dl)dl.innerHTML=B.chapters.map(function(c){return '<li><a href="'+c.file+'"'+(c.n===cur?' aria-current="page"':'')+'><span class="n">'+c.roman+'</span><span>Глава '+c.roman+'</span><span class="m">'+c.min+' мин</span></a></li>'}).join('');

/* progress model: {ch:{p:percent,done:bool}} */
var prog=get('prog',{});
function pct(n){return prog[n]?prog[n].p:0}
function saveProg(n,p,id){var o=prog[n]||{p:0,done:false};if(p>o.p||id!==undefined)o.p=Math.max(o.p,p);if(p>=97)o.done=true;o.at=id;prog[n]=o;set('prog',prog);set('last',{ch:n,p:id,t:Date.now()})}

/* ===== HOME ===== */
if(doc.body.classList.contains('home')){
  var done=0,sum=0;
  $$('.toc-item').forEach(function(a){var n=+a.dataset.ch,o=prog[n];if(!o)return;
    if(o.done){a.dataset.state='done';done++;sum+=100}else if(o.p>=2){a.dataset.state='part';a.querySelector('.toc-state').dataset.pct=Math.round(o.p);sum+=o.p}});
  var all=B.chapters.length;$('#overall-bar').style.width=(sum/all)+'%';
  if(sum>0)$('#overall').textContent=done+' из '+all+' прочитано';
  var last=get('last',null);
  if(last&&chap(last.ch)){var c=chap(last.ch),el=$('#continue');
    var href=c.file+(last.p?'#p'+last.p:'');el.hidden=false;
    el.innerHTML='Вы остановились на главе '+c.roman+' · <a href="'+href+'">продолжить чтение</a>';
    var st=$('#start');st.textContent='Продолжить чтение →';st.href=href}
  var bms=get('bm',[]);
  function renderBm(){bms=get('bm',[]);var sec=$('#bookmarks'),nb=$('#nav-bm');sec.hidden=!bms.length;if(nb)nb.hidden=!bms.length;
    $('#bm-list').innerHTML=bms.map(function(b,i){return '<li><a href="'+chap(b.ch).file+'#p'+b.p+'"><b>Глава '+chap(b.ch).roman+'</b><span>«'+esc(b.s)+'…»</span></a><button class="bm-del" data-i="'+i+'" aria-label="Удалить закладку">×</button></li>'}).join('')}
  renderBm();
  $('#bm-list').addEventListener('click',function(e){var d=e.target.closest('.bm-del');if(!d)return;bms.splice(+d.dataset.i,1);set('bm',bms);renderBm()});
}

/* ===== READER ===== */
if(doc.body.classList.contains('reader')){
  var n=+doc.body.dataset.ch,total=+doc.body.dataset.total,bar=$('#prog'),art=$('#text');
  var paras=$$('p[data-p]',art).filter(function(p){return !p.classList.contains('fn')});
  var bms2=get('bm',[]);
  function isBm(id){return bms2.some(function(b){return b.ch===n&&b.p===id})}
  function paint(){paras.forEach(function(p){p.classList.toggle('bm',isBm(+p.dataset.p))})}
  paint();

  function topPara(){var y=window.innerHeight*.25,best=paras[0];for(var i=0;i<paras.length;i++){if(paras[i].getBoundingClientRect().top<=y)best=paras[i];else break}return best}
  var tick=false;
  function onScroll(){if(tick)return;tick=true;requestAnimationFrame(function(){tick=false;
    var h=art.offsetTop+art.offsetHeight-window.innerHeight,p=Math.max(0,Math.min(100,(window.scrollY/Math.max(1,h))*100));
    bar.style.width=p+'%';
    clearTimeout(onScroll.t);onScroll.t=setTimeout(function(){if(window.scrollY>40||p>0){var t=topPara();saveProg(n,p,t?+t.dataset.p:undefined)}},350)})}
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();

  /* restore position */
  if(location.hash){var t=$(location.hash);if(t&&t.dataset.p){setTimeout(function(){t.scrollIntoView({block:'center'});t.classList.add('sel');setTimeout(function(){t.classList.remove('sel')},1800)},60)}}
  else if(prog[n]&&prog[n].at&&prog[n].p>2&&!prog[n].done){var r=$('#p'+prog[n].at);if(r)setTimeout(function(){r.scrollIntoView({block:'start'});window.scrollBy(0,-90)},60)}

  /* bookmarks */
  var mb=$('#markbar'),mbtn=$('#markbtn'),selP=null;
  function toast(m){var t=doc.createElement('div');t.className='toast';t.textContent=m;doc.body.appendChild(t);setTimeout(function(){t.remove()},1600)}
  function pick(p){if(selP)selP.classList.remove('sel');selP=p;if(!p){mb.hidden=true;return}p.classList.add('sel');mbtn.textContent=isBm(+p.dataset.p)?'Убрать закладку':'Поставить закладку';mb.hidden=false}
  art.addEventListener('click',function(e){var p=e.target.closest('p[data-p]');if(!p||p.classList.contains('fn')||p.classList.contains('colophon'))return;
    if(String(window.getSelection()).length>0)return;pick(p===selP?null:p)});
  $('#markclose').addEventListener('click',function(){pick(null)});
  mbtn.addEventListener('click',function(){if(!selP)return;var id=+selP.dataset.p;bms2=get('bm',[]);
    if(isBm(id)){bms2=bms2.filter(function(b){return !(b.ch===n&&b.p===id)});toast('Закладка удалена')}
    else{bms2.push({ch:n,p:id,s:selP.textContent.replace(/\s+/g,' ').trim().slice(0,90),t:Date.now()});toast('Закладка сохранена')}
    set('bm',bms2);paint();pick(null)});

  /* keys */
  doc.addEventListener('keydown',function(e){if(e.target.closest('input,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='ArrowRight'&&n<total)location.href=chap(n+1).file;
    if(e.key==='ArrowLeft'&&n>1)location.href=chap(n-1).file});
}
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0){try{navigator.serviceWorker.register('sw.js').catch(function(){})}catch(e){}}
})();
