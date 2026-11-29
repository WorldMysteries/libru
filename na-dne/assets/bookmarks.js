document.addEventListener('DOMContentLoaded',function(){
  var K='nadne:';
  function load(k,d){try{var v=localStorage.getItem(K+k);return v?JSON.parse(v):d}catch(e){return d}}
  function save(k,v){try{localStorage.setItem(K+k,JSON.stringify(v))}catch(e){}}
  var AN={1:'Акт первый',2:'Акт второй',3:'Акт третий',4:'Акт четвёртый'};
  function esc(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function render(){
    var bms=load('bm',{}),notes=load('notes',{});
    function build(obj,key,box,kind){
      var ids=Object.keys(obj).sort(function(a,b){var A=a.split('-'),B=b.split('-');return A[0]-B[0]||A[1]-B[1]});
      var el=document.getElementById(box);
      if(!ids.length){el.innerHTML='<p class="empty">'+(kind==='bm'?'Пока нет закладок. Наведите курсор на реплику и нажмите 🔖.':'Пока нет заметок. Наведите курсор на реплику и нажмите ✎.')+'</p>';return}
      el.innerHTML=ids.map(function(id){var o=obj[id];var act=o.act;
        var body=kind==='bm'?esc(o.text):esc(o.quote||'')+'<div class="nt">'+esc(o.text)+'</div>';
        return '<div class="item"><div><div class="loc">'+AN[act]+'</div><a class="t" href="akt-'+act+'.html#'+id+'">'+body+'</a></div><button class="del" data-k="'+key+'" data-id="'+id+'" title="Удалить">✕</button></div>'}).join('');
    }
    build(bms,'bm','bmList','bm');build(notes,'notes','ntList','nt');
    [].forEach.call(document.querySelectorAll('.del'),function(b){b.onclick=function(){var k=b.getAttribute('data-k');var o=load(k,{});delete o[b.getAttribute('data-id')];save(k,o);render()}});
  }
  render();
  var ex=document.getElementById('exportBtn');
  if(ex)ex.onclick=function(){
    var bms=load('bm',{}),notes=load('notes',{}),out='«На дне» — закладки и заметки\n\n';
    Object.keys(bms).forEach(function(id){out+='[Закладка] '+AN[bms[id].act]+': '+bms[id].text+'\n'});
    out+='\n';
    Object.keys(notes).forEach(function(id){out+='[Заметка] '+AN[notes[id].act]+': '+(notes[id].quote||'')+'\n   → '+notes[id].text+'\n\n'});
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:'text/plain;charset=utf-8'}));a.download='na-dne-zametki.txt';a.click();
  };
});
