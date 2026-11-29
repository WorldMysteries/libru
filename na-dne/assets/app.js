(function(){
  var K='nadne:';
  function load(k,d){try{var v=localStorage.getItem(K+k);return v?JSON.parse(v):d}catch(e){return d}}
  function save(k,v){try{localStorage.setItem(K+k,JSON.stringify(v))}catch(e){}}
  var root=document.documentElement;
  var themes=['paper','sepia','night'], names={paper:'Бумага',sepia:'Сепия',night:'Ночь'};
  var theme=load('theme','paper'), size=load('size',19);
  function apply(){root.setAttribute('data-theme',theme);root.style.setProperty('--fs',size+'px');var b=document.getElementById('themeBtn');if(b)b.textContent='◐ '+names[theme]}
  apply();
  document.addEventListener('DOMContentLoaded',function(){
    apply();
    var tb=document.getElementById('themeBtn');
    if(tb)tb.onclick=function(){theme=themes[(themes.indexOf(theme)+1)%3];save('theme',theme);apply()};
    var m=document.getElementById('fMinus'),p=document.getElementById('fPlus');
    if(m)m.onclick=function(){size=Math.max(14,size-1);save('size',size);apply()};
    if(p)p.onclick=function(){size=Math.min(30,size+1);save('size',size);apply()};
    var bar=document.querySelector('.progress');
    function prog(){if(!bar)return;var h=document.documentElement.scrollHeight-innerHeight;bar.style.width=(h>0?scrollY/h*100:0)+'%'}
    addEventListener('scroll',prog,{passive:true});prog();

    var text=document.querySelector('.text');
    if(!text)return;
    var act=text.getAttribute('data-act');
    var bms=load('bm',{}), notes=load('notes',{});
    function snip(el){var s=el.textContent.replace(/[✎🔖]/g,'').replace(/\s+/g,' ').trim();return s.length>150?s.slice(0,150)+'…':s}
    function ensureSnip(el){return snip(el.querySelector('.say')||el)}
    var ps=[].slice.call(text.querySelectorAll('p[id]'));
    ps.forEach(function(el){
      var id=el.id;
      var t=document.createElement('span');t.className='pt';
      var b=document.createElement('button');b.title='Закладка';b.textContent='🔖';b.setAttribute('aria-label','Закладка');
      var n=document.createElement('button');n.title='Заметка';n.textContent='✎';n.setAttribute('aria-label','Заметка');
      t.appendChild(b);t.appendChild(n);el.appendChild(t);
      function paint(){el.classList.toggle('bm',!!bms[id]);b.classList.toggle('on',!!bms[id]);
        el.classList.toggle('has-note',!!notes[id]);n.classList.toggle('on',!!notes[id]);
        var old=el.querySelector(':scope > .note-show');if(old)old.remove();
        if(notes[id]){var d=document.createElement('div');d.className='note-show';d.textContent=notes[id].text;el.appendChild(d)}}
      b.onclick=function(e){e.stopPropagation();
        if(bms[id])delete bms[id];else bms[id]={act:act,text:ensureSnip(el),ts:Date.now()};
        save('bm',bms);paint()};
      n.onclick=function(e){e.stopPropagation();
        if(el.querySelector(':scope > .note-box'))return;
        var box=document.createElement('div');box.className='note-box';
        var ta=document.createElement('textarea');ta.placeholder='Ваша заметка…';ta.value=notes[id]?notes[id].text:'';
        var row=document.createElement('div');row.className='row';
        var s=document.createElement('button');s.className='save';s.textContent='Сохранить';
        var c=document.createElement('button');c.textContent='Отмена';
        row.appendChild(s);row.appendChild(c);box.appendChild(ta);box.appendChild(row);el.appendChild(box);ta.focus();
        s.onclick=function(){var v=ta.value.trim();if(v)notes[id]={act:act,text:v,quote:ensureSnip(el),ts:Date.now()};else delete notes[id];save('notes',notes);box.remove();paint()};
        c.onclick=function(){box.remove()};};
      paint();
    });
    // last read position
    var lastSave;
    addEventListener('scroll',function(){clearTimeout(lastSave);lastSave=setTimeout(function(){
      var top=null;for(var i=0;i<ps.length;i++){var r=ps[i].getBoundingClientRect();if(r.bottom>90){top=ps[i];break}}
      if(top)save('last',{act:act,id:top.id,title:document.title.split(' — ')[0]})},250)},{passive:true});
    // jump to hash
    function jump(){var h=location.hash.slice(1);if(!h)return;var el=document.getElementById(h);if(el){setTimeout(function(){el.scrollIntoView({block:'center'});el.classList.add('mark');setTimeout(function(){el.classList.remove('mark')},2500)},60)}}
    jump();
    // speaker filter
    var sel=document.getElementById('whoSel'),ban=document.querySelector('.who-banner');
    function filt(v){
      ps.forEach(function(el){el.classList.toggle('dim',!!v&&el.getAttribute('data-who')!==v)});
      if(ban){ban.classList.toggle('on',!!v);ban.textContent=v?'Подсвечены реплики: '+v+'. Остальной текст приглушён.':''}
      if(sel)sel.value=v||'';
    }
    if(sel)sel.onchange=function(){filt(sel.value)};
    var q=new URLSearchParams(location.search).get('who');if(q)filt(q);
  });
})();
