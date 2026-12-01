/* design-1 — phần chạy chung: chế độ sáng/tối, menu điện thoại, hiệu ứng cuộn, thông báo nhanh, hộp thoại.
   Đoạn đặt chế độ màu nằm trong <head> của index.html (để không nháy màu); file này nạp cuối <body>.
   Khoá lưu lựa chọn sáng/tối: thuộc tính data-theme-key trên <html> (mỗi dự án đặt tên riêng). */
(function(){
  var root=document.documentElement;
  var KEY=root.getAttribute("data-theme-key")||"design-1-theme";

  /* ---- Sáng / tối: mặc định SÁNG, người dùng bấm nút ☾/☀ (#themeBtn) ---- */
  function paintThemeBtn(){
    var b=document.getElementById("themeBtn"); if(!b) return;
    var dark=root.getAttribute("data-theme")==="dark";
    b.textContent=dark?"☀":"☾";
    b.title=dark?"Chuyển sang chế độ sáng":"Chuyển sang chế độ tối";
    b.setAttribute("aria-label",b.title); b.setAttribute("aria-pressed",dark?"true":"false");
  }
  window.toggleTheme=function(){
    var t=root.getAttribute("data-theme")==="dark"?"light":"dark";
    root.setAttribute("data-theme",t);
    try{ localStorage.setItem(KEY,t); }catch(e){}
    paintThemeBtn();
  };
  var tb=document.getElementById("themeBtn"); if(tb) tb.addEventListener("click",window.toggleTheme);
  paintThemeBtn();

  /* ---- Menu trên điện thoại (#menuBtn bật/tắt .topnav) ---- */
  var mb=document.getElementById("menuBtn");
  if(mb) mb.addEventListener("click",function(){
    var open=document.body.classList.toggle("menu-open");
    mb.setAttribute("aria-expanded",open?"true":"false");
  });

  /* ---- Thông báo nhanh: toast("Đã lưu") ---- */
  var tEl, tTimer;
  window.toast=function(msg){
    if(!tEl){ tEl=document.createElement("div"); tEl.className="toast"; tEl.setAttribute("role","status"); document.body.appendChild(tEl); }
    tEl.textContent=msg; tEl.classList.add("show");
    clearTimeout(tTimer); tTimer=setTimeout(function(){ tEl.classList.remove("show"); },2400);
  };

  /* ---- Hộp thoại: openModal("id"), closeModal("id"); bấm nền mờ hoặc Esc để đóng ---- */
  window.openModal=function(id){ var m=document.getElementById(id); if(!m) return; m.classList.add("open");
    var f=m.querySelector("button,input,select,textarea,a[href]"); if(f) f.focus(); };
  window.closeModal=function(id){ var m=document.getElementById(id); if(m) m.classList.remove("open"); };
  document.addEventListener("click",function(e){ if(e.target.classList && e.target.classList.contains("modal-ov")) e.target.classList.remove("open"); });
  document.addEventListener("keydown",function(e){ if(e.key==="Escape") document.querySelectorAll(".modal-ov.open").forEach(function(m){ m.classList.remove("open"); }); });

  /* ---- Hiệu ứng khi cuộn (chỉ trang .home): phần tử trượt lên + hiện dần 1 lần,
         phần đang thấy lúc mở trang không bị ẩn, cùng hàng cách nhau .09s, tắt khi máy bật giảm chuyển động ---- */
  window.initReveal=function(scope){
    scope=scope||document.querySelector(".home"); if(!scope) return;
    if(!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var sel=[".h-stack > *",".h-split > .h-art",".h-facts > .h-fact",".grid > *",".tiles > *"];
    var els=[]; sel.forEach(function(s){ scope.querySelectorAll("section:not(.h-hero) "+s).forEach(function(x){ if(els.indexOf(x)<0) els.push(x); }); });
    var io=new IntersectionObserver(function(es){ es.forEach(function(e){ if(!e.isIntersecting) return;
      e.target.classList.add("shown"); io.unobserve(e.target); }); },{rootMargin:"0px 0px -10% 0px"});
    els.forEach(function(x){
      if(x.getBoundingClientRect().top < innerHeight) return;
      var sib=[].filter.call(x.parentElement.children,function(c){ return els.indexOf(c)>=0; });
      x.style.setProperty("--d",(Math.min(sib.indexOf(x),5)*0.09)+"s");
      x.classList.add("h-rv"); io.observe(x);
    });
  };
  window.initReveal();
})();
