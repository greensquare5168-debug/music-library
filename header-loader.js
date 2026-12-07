/* ═══════════════════════════════════════════════════════════════
   全站共用頁眉載入器 v1（2026-12-07）
   用途：所有單元（music-library / multi-language / first-origins / animal-knowledge）
        都只放 <div id="u4h"></div>，由本檔去抓「唯一一份」header.html 注入。
   這樣改 header.html 一次 → 全站同步。
   作者：U4
   ═══════════════════════════════════════════════════════════════ */
(function(){
  var box = document.getElementById('u4h');
  if(!box) return;

  /* 共用的 header.html 永遠在 music-library 站根（唯一正本） */
  var HBASE = 'https://greensquare5168-debug.github.io/music-library/';
  var HV = '20261207b';   /* 改 header.html 後把這個版本號 +1，強迫瀏覽器重抓 */

  /* ① 樣式：所有單元共用同一份 style.css，確保頁眉外觀一致 */
  if(!document.getElementById('u4h-style')){
    var l = document.createElement('link');
    l.id = 'u4h-style'; l.rel = 'stylesheet';
    l.href = HBASE + 'style.css?v=163';
    document.head.appendChild(l);
  }

  /* ② 頁眉本體 */
  fetch(HBASE + 'header.html?v=' + HV, {cache:'no-cache'})
    .then(function(r){ return r.ok ? r.text() : ''; })
    .then(function(t){
      if(!t) return;
      box.innerHTML = t;
      var hdr = box.querySelector('header');
      if(!hdr) return;

      /* ③ 標記「目前所在單元」→ 該選單按鈕 highlight（.on） */
      var p = location.pathname.toLowerCase();
      var sec = '';
      if(p.indexOf('/multi-language/') >= 0) sec = 'lang';
      else if(document.documentElement.getAttribute('data-sec')) sec = document.documentElement.getAttribute('data-sec');
      else if(/\/origin\//.test(p)) sec = 'origin';
      else if(/\/nature\//.test(p)) sec = 'nature';
      else if(p.indexOf('/music-library/') >= 0) sec = 'lib';
      if(sec){
        var cur = hdr.querySelector('.topnav a[data-sec="'+sec+'"]');
        if(cur){ cur.classList.add('on'); cur.setAttribute('aria-current','page'); }
      }

      /* ④ 手機漢堡選單 */
      var tg = hdr.querySelector('.navtoggle');
      if(tg){
        tg.addEventListener('click', function(e){
          e.preventDefault(); e.stopPropagation();
          hdr.classList.toggle('nav-open');
        });
        document.addEventListener('click', function(e){
          if(!hdr.contains(e.target)) hdr.classList.remove('nav-open');
        });
      }

      /* ⑤ 通知 app.js／其他腳本：頁眉已經畫好了（登入狀態、漢堡選單都要等它） */
      try{ document.dispatchEvent(new CustomEvent('u4h:ready')); }catch(e){}
    })
    .catch(function(){});
})();
