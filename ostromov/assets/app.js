(function(){
  var KEY={theme:"zhd-theme",fs:"zhd-fs",view:"zhd-view",bm:"zhd-bookmarks"};
  function ls(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function theme(){return ls(KEY.theme)||"paper"}
  function applyTheme(t){document.documentElement.setAttribute("data-theme",t);
    document.querySelectorAll("[data-theme-btn]").forEach(function(b){b.classList.toggle("active",b.getAttribute("data-theme-btn")===t)});
    lsSet(KEY.theme,t)}
  function fs(){return parseInt(ls(KEY.fs)||"18",10)}
  function applyFs(v){v=Math.max(14,Math.min(22,v));document.documentElement.style.setProperty("--fs",v+"px");
    var l=document.getElementById("fs-val");if(l)l.textContent=v+" px";lsSet(KEY.fs,String(v))}
  function view(){return ls(KEY.view)||"tape"}
  function applyView(v){document.body.classList.toggle("spread",v==="spread");
    document.querySelectorAll("[data-view-btn]").forEach(function(b){b.classList.toggle("active",b.getAttribute("data-view-btn")===v)});
    lsSet(KEY.view,v)}
  document.querySelectorAll("[data-theme-btn]").forEach(function(b){b.addEventListener("click",function(){applyTheme(b.getAttribute("data-theme-btn"))})});
  var fsD=document.getElementById("fs-down"),fsU=document.getElementById("fs-up");
  if(fsD)fsD.addEventListener("click",function(){applyFs(fs()-1)});
  if(fsU)fsU.addEventListener("click",function(){applyFs(fs()+1)});
  document.querySelectorAll("[data-view-btn]").forEach(function(b){b.addEventListener("click",function(){applyView(b.getAttribute("data-view-btn"))})});
  document.querySelectorAll("[data-bookmark]").forEach(function(b){
    b.addEventListener("click",function(){
      var slug=b.getAttribute("data-bookmark"),title=b.getAttribute("data-bm-title")||slug;
      var bm=getBM();var added;
      if(bm[slug]){delete bm[slug];added=false}else{bm[slug]=title;added=true}
      setBM(bm);renderBMState();refreshBMBoxes();
      b.classList.toggle("active",added);
      b.textContent=added?"В закладках ✓":"Закладка";
    })});
  function getBM(){try{return JSON.parse(ls(KEY.bm)||"{}")||{}}catch(e){return{}}}
  function setBM(v){lsSet(KEY.bm,JSON.stringify(v))}
  function renderBMState(){
    var slug=document.body.getAttribute("data-slug");
    document.querySelectorAll("[data-bookmark]").forEach(function(b){
      var has=!!getBM()[b.getAttribute("data-bookmark")];
      b.classList.toggle("active",has);b.textContent=has?"В закладках ✓":"Закладка"})}
  function refreshBMBoxes(){
    document.querySelectorAll("[data-bm-list]").forEach(function(box){
      var bm=getBM(),keys=Object.keys(bm);
      if(!keys.length){box.innerHTML="<p class='bm-empty'>Закладок пока нет. Отметьте любую страницу кнопкой «Закладка» — она появится здесь.</p>";return}
      var h="";
      keys.forEach(function(k){h+="<div class='bm-item'><a href='"+k+(k==="geroy"||k==="index"?".html":".html")+"'>"+bm[k]+"</a><button class='bm-del' data-del='"+k+"'>удалить ✕</button></div>"});
      box.innerHTML=h;
      box.querySelectorAll("[data-del]").forEach(function(btn){btn.addEventListener("click",function(){
        var bm=getBM();delete bm[btn.getAttribute("data-del")];setBM(bm);refreshBMBoxes();renderBMState()})});
    })}
  refreshBMBoxes();renderBMState();
  applyTheme(theme());applyFs(fs());applyView(view());
  // прогресс чтения
  var body=document.body,pos=body.getAttribute("data-pos"),total=body.getAttribute("data-total");
  var bar=document.querySelector(".ribbon");
  if(bar&&pos&&total){bar.style.width=(parseInt(pos,10)/parseInt(total,10)*100)+"%"}
  var pr=document.getElementById("ribbon-progress");
  if(bar&&pr){bar.style.width=pr+"%"}
  // активный пункт навигации
  var here=location.pathname.split("/").pop()||"index.html";
  document.querySelectorAll(".nav a").forEach(function(a){if(a.getAttribute("href")===here)a.classList.add("on")});
})();
