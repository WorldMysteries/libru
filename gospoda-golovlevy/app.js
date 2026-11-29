(function(){
var d=document,r=d.documentElement;
function st(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function gt(k){try{return localStorage.getItem(k)}catch(e){return null}}
d.querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){r.dataset.theme=b.dataset.t;st('gol-theme',b.dataset.t)}});
d.querySelectorAll('[data-fs]').forEach(function(b){b.onclick=function(){var n=Math.min(28,Math.max(14,(parseInt(gt('gol-fs')||'19',10))+2*parseInt(b.dataset.fs,10)));r.style.setProperty('--fs',n+'px');st('gol-fs',n)}});
var bar=d.getElementById('bar');
function prog(){var h=d.documentElement.scrollHeight-innerHeight;if(bar)bar.style.width=(h>0?scrollY/h*100:0)+'%'}
addEventListener('scroll',prog);prog();
var page=location.pathname.split('/').pop()||'index.html';
var bm=d.getElementById('bm');
if(bm){bm.onclick=function(){st('gol-mark',JSON.stringify({p:page,y:Math.round(scrollY),t:d.title}));bm.textContent='Закладка сохранена'};
 var m;try{m=JSON.parse(gt('gol-mark')||'null')}catch(e){}
 if(m&&m.p===page&&location.hash===''&&gt('gol-resume')==='1'){scrollTo(0,m.y);st('gol-resume','0')}}
var ml=d.getElementById('marklink');
if(ml){var m2;try{m2=JSON.parse(gt('gol-mark')||'null')}catch(e){}
 if(m2){d.getElementById('mark').hidden=false;ml.textContent=m2.t;ml.href=m2.p;ml.onclick=function(){st('gol-resume','1')}}}
addEventListener('keydown',function(e){if(e.target.tagName==='INPUT')return;var a=d.querySelectorAll('.pn');if(!a.length)return;var l=a[0].querySelectorAll('a');if(e.key==='ArrowLeft')location.href=l[0].href;if(e.key==='ArrowRight')location.href=l[1].href});
})();
