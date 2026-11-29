(function(){
var D=document,R=D.documentElement;
function get(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function toast(t){var el=D.getElementById('toast');if(!el)return;el.textContent=t;el.classList.add('show');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('show')},1600)}
// theme & font
function markTheme(){D.querySelectorAll('[data-theme-set]').forEach(function(b){b.classList.toggle('on',b.dataset.themeSet===R.dataset.theme)})}
markTheme();
D.querySelectorAll('[data-theme-set]').forEach(function(b){b.addEventListener('click',function(){R.dataset.theme=b.dataset.themeSet;try{localStorage.setItem('groza.theme',b.dataset.themeSet)}catch(e){};markTheme()})});
D.querySelectorAll('[data-fs]').forEach(function(b){b.addEventListener('click',function(){var cur=parseInt(getComputedStyle(R).getPropertyValue('--fs'))||19;var n=Math.max(15,Math.min(28,cur+2*parseInt(b.dataset.fs)));R.style.setProperty('--fs',n+'px');try{localStorage.setItem('groza.fs',n)}catch(e){}})});
D.addEventListener('click',function(e){var s=D.querySelector('.settings[open]');if(s&&!s.contains(e.target))s.removeAttribute('open')});
// progress ribbon
var rib=D.getElementById('ribbon');
function prog(){var h=R.scrollHeight-innerHeight;rib.style.width=(h>0?Math.min(100,scrollY/h*100):0)+'%'}
addEventListener('scroll',prog,{passive:true});prog();
var reader=D.querySelector('.reader');
if(reader){
  var act=reader.dataset.act,title=reader.dataset.title;
  var ps=[].slice.call(D.querySelectorAll('#text p'));
  var bms=get('groza.bm',{});
  ps.forEach(function(p){
    var b=D.createElement('button');b.className='bm';b.type='button';b.setAttribute('aria-label','Закладка');
    b.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 3v18l6-4 6 4V3z"/></svg>Закладка';
    if(bms[p.id])b.classList.add('on');
    b.addEventListener('click',function(){
      var m=get('groza.bm',{});
      if(m[p.id]){delete m[p.id];b.classList.remove('on');toast('Закладка снята')}
      else{var sn=p.textContent.replace(/\s+/g,' ').trim();if(sn.length>110)sn=sn.slice(0,110)+'…';
        var y=p.previousElementSibling;while(y&&!/yavl|scene/.test(y.className))y=y.previousElementSibling;
        m[p.id]={act:act,t:title+(y?' · '+y.textContent.trim():''),s:sn};b.classList.add('on');toast('Закладка добавлена')}
      set('groza.bm',m)});
    p.insertBefore(b,p.firstChild);
  });
  // restore position + save
  var pos=get('groza.pos',{});
  if(location.hash){/* explicit link wins */}
  else if(pos.act==act&&pos.id&&D.getElementById(pos.id)&&pos.y>300){setTimeout(function(){D.getElementById(pos.id).scrollIntoView({block:'center'})},60)}
  var tick;addEventListener('scroll',function(){clearTimeout(tick);tick=setTimeout(function(){
    var mid=innerHeight*.35,cur=null;for(var i=0;i<ps.length;i++){var r=ps[i].getBoundingClientRect();if(r.top>mid){break}cur=ps[i]}
    if(cur){set('groza.pos',{act:act,id:cur.id,y:scrollY,t:title})}
    // side nav highlight
    var hs=[].slice.call(D.querySelectorAll('.yavl,.scene')),ch=null;hs.forEach(function(h){if(h.getBoundingClientRect().top<innerHeight*.4)ch=h});
    D.querySelectorAll('.side a').forEach(function(a){a.classList.toggle('cur',ch&&a.getAttribute('href')==='#'+ch.id)})
  },120)},{passive:true});
  // footnotes
  var pop;function hide(){if(pop){pop.remove();pop=null}}
  D.querySelectorAll('.fn').forEach(function(f){function show(){hide();pop=D.createElement('div');pop.className='fn-pop';pop.textContent=f.dataset.note;D.body.appendChild(pop);var r=f.getBoundingClientRect();pop.style.top=(scrollY+r.bottom+6)+'px';pop.style.left=Math.max(8,Math.min(innerWidth-270,r.left+scrollX-100))+'px'}
    f.addEventListener('mouseenter',show);f.addEventListener('focus',show);f.addEventListener('click',show);f.addEventListener('mouseleave',hide);f.addEventListener('blur',hide)});
  D.addEventListener('click',function(e){if(!e.target.classList.contains('fn'))hide()});
}
// home: bookmarks + resume
var list=D.getElementById('bmList');
if(list){
  var m=get('groza.bm',{}),ks=Object.keys(m);
  if(ks.length){D.getElementById('bmEmpty').hidden=true;
    ks.forEach(function(k){var v=m[k],li=D.createElement('li'),a=D.createElement('a');a.href='akt-'+v.act+'.html#'+k;
      var s=D.createElement('small');s.textContent=v.t;var q=D.createElement('q');q.textContent=v.s;a.appendChild(s);a.appendChild(q);li.appendChild(a);list.appendChild(li)})}
  var pos=get('groza.pos',null),rs=D.getElementById('resume');
  if(pos&&pos.act&&rs){rs.hidden=false;rs.href='akt-'+pos.act+'.html';rs.textContent='Продолжить: '+(pos.t||'Действие '+pos.act)+' →'}
}
})();
