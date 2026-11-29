(function(){
var D=document,R=D.documentElement;
function g(k,d){try{var v=localStorage.getItem('zh:'+k);return v===null?d:v}catch(e){return d}}
function s(k,v){try{localStorage.setItem('zh:'+k,v)}catch(e){}}
function jget(k){try{return JSON.parse(g(k,'[]'))||[]}catch(e){return[]}}
D.querySelectorAll('[data-theme-btn]').forEach(function(b){b.onclick=function(){R.dataset.theme=b.dataset.themeBtn;s('theme',b.dataset.themeBtn)}});
D.querySelectorAll('[data-size]').forEach(function(b){b.onclick=function(){var c=parseInt(getComputedStyle(R).getPropertyValue('--fs'))||19;c=Math.max(14,Math.min(30,c+parseInt(b.dataset.size)*1));R.style.setProperty('--fs',c+'px');s('size',c)}});
var bar=D.getElementById('bar');function frac(){var h=R.scrollHeight-innerHeight;return h>0?scrollY/h:0}
var B=D.body,page=B.dataset.page,title=B.dataset.title;
addEventListener('scroll',function(){bar.style.width=(frac()*100)+'%';if(page){clearTimeout(window._t);window._t=setTimeout(function(){s('last',JSON.stringify({f:page,t:title,y:frac()}))},400)}},{passive:true});
if(page){var m=location.search.match(/y=([\d.]+)/);if(m&&!location.hash)setTimeout(function(){scrollTo(0,parseFloat(m[1])*(R.scrollHeight-innerHeight))},50);
var bk=D.getElementById('bmk');if(bk)bk.onclick=function(){var l=jget('bm');l.push({f:page,t:title,y:frac(),d:new Date().toLocaleDateString()});s('bm',JSON.stringify(l));bk.textContent='Сохранено \u2713';setTimeout(function(){bk.textContent='Закладка'},1500)};
D.addEventListener('keydown',function(e){if(e.target.tagName==='INPUT'||e.altKey||e.ctrlKey||e.metaKey)return;var a=e.key==='ArrowLeft'?'prev':e.key==='ArrowRight'?'next':null;if(a){var l=D.querySelector('a[rel='+a+']');if(l)location.href=l.href}});
var pop;D.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.nref');if(pop){pop.remove();pop=null}if(!a)return;e.preventDefault();var n=D.querySelector(a.getAttribute('href'));if(!n)return;pop=D.createElement('div');pop.className='pop';pop.innerHTML=n.innerHTML.replace(/<a class="bk".*?<\/a>/,'');D.body.appendChild(pop);var r=a.getBoundingClientRect();pop.style.top=(scrollY+r.bottom+6)+'px';pop.style.left=Math.max(8,Math.min(scrollX+r.left,innerWidth-pop.offsetWidth-8))+'px';e.stopPropagation()},true)}
if(B.dataset.index){var last=null;try{last=JSON.parse(g('last','null'))}catch(e){}
if(last){var c=D.getElementById('cont');c.hidden=false;c.href=last.f+'?y='+last.y.toFixed(4);c.textContent='Продолжить: '+last.t}
var l=jget('bm');if(l.length){D.getElementById('bmwrap').hidden=false;var ul=D.getElementById('bml');l.forEach(function(b,i){var li=D.createElement('li'),a=D.createElement('a');a.href=b.f+'?y='+b.y.toFixed(4);a.innerHTML='<i></i><em></em>';a.firstChild.textContent=b.t;a.lastChild.textContent=Math.round(b.y*100)+'% \u00b7 '+b.d;var x=D.createElement('button');x.textContent='Удалить';x.onclick=function(){var q=jget('bm');q.splice(i,1);s('bm',JSON.stringify(q));location.reload()};li.appendChild(a);li.appendChild(x);ul.appendChild(li)})}
D.querySelectorAll('[data-tab]').forEach(function(b){b.onclick=function(){D.querySelectorAll('[data-tab]').forEach(function(x){x.classList.toggle('on',x===b)});var t=b.dataset.tab;D.querySelectorAll('section[data-book]').forEach(function(sec){var k=sec.dataset.book;sec.hidden=!(t==='all'||k==='0'||k===t)})}})}
})();