/* ═══════════════════════════════════════════════════════════════
   全站共用頁眉載入器 v2（2026-12-07）
   用途：所有單元（music-library / multi-language / first-origins /
        animal-knowledge）都只放 <div id="u4h"></div>，
        由本檔去抓「唯一一份」header.html 注入。
   → 改 music-library/header.html 一次 = 全站同步。

   各單元差異靠 <html data-u4pad="1"> 控制：
       有設 data-u4pad 的（例：語言學習區 body 有 padding:16px）
       → 自動量測頁眉高度並補 body padding-top，內容不會被壓住。

   作者：U4
   ═══════════════════════════════════════════════════════════════ */
(function(){
  var box = document.getElementById('u4h');
  if(!box) return;

  /* 共用的 header.html 永遠在 music-library 站根（唯一正本） */
  var HBASE = 'https://greensquare5168-debug.github.io/music-library/';
  var HV = '20261211c';   /* 改 header.html 後把這個版本號 +1，強迫瀏覽器重抓 */

  /* ① 樣式：所有單元共用同一份 style.css，確保頁眉外觀一致 */
  if(!document.getElementById('u4h-style')){
    var l = document.createElement('link');
    l.id = 'u4h-style'; l.rel = 'stylesheet';
    l.href = HBASE + 'style.css?v=170';
    document.head.appendChild(l);
  }
  /* ①-b 頁眉保險樣式（2026-12-07）：各單元自己的 CSS 會蓋掉 style.css 的頁眉樣式
        （例：first-origins 的 .navbtn 設成透明）→ 這裡用 ID 選擇器＋!important 鎖住，全站一律同一套外觀 */
  if(!document.getElementById('u4h-css')){
    var css=document.createElement('style');
    css.id='u4h-css';
    css.textContent=[
      '#u4h .site-head{background:#fff !important;border-bottom:0 none !important;padding:14px 0 !important;position:fixed !important;top:0 !important;left:0 !important;right:0 !important;z-index:9999 !important;margin:0 !important;box-shadow:none !important}',
      '#u4h .site-head .head-row{display:flex !important;align-items:center !important;gap:10px !important;flex-wrap:nowrap !important}',
      /* 2026-12-09 16:54 孝瓏：圖書館音樂研究所不要加框；滑過任何選單也不要有陰影 */
      '#u4h .site-head .head-row>div>a.brand,#u4h head.site-head .head-row>div>a.brand,#u4h .site-head .head-row>div .brand{background:transparent !important;border:0 !important;border-width:0 !important;box-shadow:none !important;border-radius:0 !important;padding:0 !important;outline:0 !important}',
      '#u4h .site-head .head-row>div>a.brand:hover,#u4h .site-head .head-row>div>a.brand:focus,#u4h .site-head .head-row>div>a.brand:active{background:transparent !important;border:0 !important;box-shadow:none !important;outline:0 !important}',
      '#u4h .site-head .head-row>div>a.brand:hover,#u4h .site-head .head-row>div>a.brand:focus{background:transparent !important;border:0 !important;box-shadow:none !important;text-decoration:none !important;color:#15803d !important}',
      '#u4h .site-head .head-row .site-name:hover,#u4h .site-head .head-row .site-name:focus,#u4h .site-head .head-row .site-name:active{background:transparent !important;box-shadow:none !important;text-shadow:none !important;border:0 !important;opacity:1 !important;text-decoration:none !important}',
      '#u4h header.site-head .head-row a.site-name:hover,#u4h header.site-head .head-row a.site-name:focus{color:#15803d !important}',
      /* 2026-12-09 18:42 孝瓏：登入/註冊 hover 只變綠字，不要底色/陰影/框 */
      '#u4h header.site-head .head-row nav.topnav.navgrp a:hover,#u4h header.site-head .head-row nav.topnav.navgrp a:focus,#u4h header.site-head .head-row nav.topnav.navgrp a:active{background:transparent !important;background-color:transparent !important;box-shadow:none !important;text-shadow:none !important;border:0 !important;outline:0 !important;color:#15803d !important;text-decoration:none !important}',
      '#u4h header.site-head .head-row nav.topnav .brandgrp .brandmore:hover{background:transparent !important;box-shadow:none !important;color:#15803d !important}',
      /* 用「#u4h header.site-head ... nav.topnav a.navbtn」四層特異度壓過 style.css 的 .site-head .head-row>nav... 規則 */
      '#u4h header.site-head .head-row nav.topnav a.navbtn,#u4h header.site-head .head-row nav.topnav a.navbtn:hover,#u4h header.site-head .head-row nav.topnav a.navbtn:focus,#u4h header.site-head .head-row nav.topnav a.navbtn:active,#u4h header.site-head .head-row nav.topnav a.navbtn.on,#u4h header.site-head .head-row nav.topnav a.navbtn.on:hover,#u4h header.site-head .head-row nav.topnav a.navbtn.current,#u4h header.site-head .head-row nav.topnav a.navbtn.u4-nav-cur{background:none !important;background-color:transparent !important;background-image:none !important;border:0 none !important;box-shadow:none !important;outline:0 !important;border-radius:0 !important;text-decoration:none !important}',
      '#u4h header.site-head .head-row nav.topnav a.navbtn:hover,#u4h header.site-head .head-row nav.topnav a.navbtn:focus,#u4h header.site-head .head-row nav.topnav a.navbtn.on:hover,#u4h header.site-head .head-row nav.topnav a.navbtn.on{color:#15803d !important;transform:none !important;translate:none !important;position:static !important;top:auto !important;margin-top:0 !important}',
      /* 2026-12-09 22:25 孝瓏：最早的起源頁 hover 會往上跳 → 各單元舊 .navbtn:hover{transform:translateY(-2px)} 要壓掉 */
      '#u4h header.site-head .head-row a,#u4h header.site-head .head-row a:hover,#u4h header.site-head .head-row a:focus,#u4h header.site-head .head-row nav.topnav a.navbtn:hover,#u4h header.site-head .head-row nav.topnav a.navbtn.on:hover,#u4h header.site-head .head-row nav.topnav a.navbtn.on{transform:none !important;translate:none !important;text-shadow:none !important;box-shadow:none !important}',
      '#u4h header.site-head .head-row nav.topnav a.navbtn.on{color:#1f2733 !important;font-weight:inherit !important}',
      /* 2026-12-09 22:22 孝瓏：所在頁按鈕（.on）hover 也要變綠（之前 .on 沒有 :hover 版本，壓遍 hover 綠） */
      '#u4h header.site-head .head-row nav.topnav a.navbtn.on:hover,#u4h header.site-head .head-row nav.topnav a.navbtn.on:focus,#u4h header.site-head .head-row nav.topnav a.navbtn.current:hover{color:#15803d !important;font-weight:inherit !important}',
      '#u4h .site-head .navbtn:hover{color:#15803d !important;text-decoration:none !important}',
      '#u4h .site-head .navbtn.on{color:#1f2733 !important;font-weight:inherit !important}',
      '#u4h .site-head .navbtn.on{color:#1f2733 !important;font-weight:inherit !important;background:transparent !important;border:0 !important;box-shadow:none !important}',
      '#u4h .site-head>.wrap{max-width:none !important;padding:0 20px !important}',
      '#u4h .site-head .brandmissing{}',
      '#u4h .site-head .site-name{font-weight:800 !important;font-size:17px !important;letter-spacing:.3px !important;color:#0f1720 !important;text-decoration:none !important;margin:0 4px 0 0 !important;white-space:nowrap !important}',
      /* 2026-12-09 19:37 孝瓏：名字（知識平台網）不要陰影/文字陰影/底色/框（含所有狀態） */
      '#u4h header.site-head .head-row .site-name,#u4h header.site-head .head-row .site-name:hover,#u4h header.site-head .head-row .site-name:focus,#u4h header.site-head .head-row .site-name:active,#u4h header.site-head .head-row .site-name:visited{text-shadow:none !important;box-shadow:none !important;background:transparent !important;background-image:none !important;border:0 none !important;outline:0 !important;text-decoration:none !important;opacity:1 !important}',
      /* 2026-12-09 20:31 孝瓏：知識平台網滑過不變色（保持原色），其他按鈕才變綠 */
      '#u4h header.site-head .head-row .site-name:hover,#u4h header.site-head .head-row .site-name:focus,#u4h header.site-head .head-row .site-name:active,#u4h header.site-head .head-row .site-name:visited,#u4h header.site-head .head-row>a.site-name:hover,#u4h header.site-head .head-row>a.site-name:focus,#u4h header.site-head .head-row>a.site-name:active{color:#0f1720 !important;background:transparent !important;box-shadow:none !important;text-shadow:none !important;border:0 !important;text-decoration:none !important;opacity:1 !important}',
      /* 2026-12-09 21:50 孝瓏：登入後的名字 ▾ hover 不要「灰色底＋框」（帶框的綠底 pill 一律 flatten） */
      '#u4h header.site-head .head-row .authchip .userbtn:hover{background:transparent !important;background-color:transparent !important;border:0 none !important;box-shadow:none !important;color:#15803d !important}',
      '#u4h header.site-head .head-row .authchip .userbtn .uname,#u4h header.site-head .head-row .authchip .userbtn .ucaret{color:inherit !important}',
      /* 2026-12-09 20:30 孝瓏：登入後「名字 ▾」也不要任何陰影/底色/框（含 hover 全狀態） */
      '#u4h header.site-head .head-row .authchip,#u4h header.site-head .head-row .authchip .userbtn,#u4h header.site-head .head-row .authchip .userbtn .uname,#u4h header.site-head .head-row .authchip .userbtn .ucaret,#u4h header.site-head .head-row .authchip .userbtn:hover,#u4h header.site-head .head-row .authchip .userbtn:focus,#u4h header.site-head .head-row .authchip .userbtn:active{text-shadow:none !important;box-shadow:none !important;background:transparent !important;background-color:transparent !important;background-image:none !important;border:0 none !important;outline:0 !important;text-decoration:none !important;opacity:1 !important;border-radius:0 !important}',
      '#u4h header.site-head .head-row .authchip .userbtn:hover,#u4h header.site-head .head-row .authchip .userbtn:hover .uname,#u4h header.site-head .head-row .authchip .userbtn:hover .ucaret{color:#15803d !important}',
      /* 品牌按鈕（圖書館音樂研究所／▾）也一樣不要陰影 */
      '#u4h header.site-head .head-row nav.topnav .brandgrp,#u4h header.site-head .head-row nav.topnav .brandgrp .brand,#u4h header.site-head .head-row nav.topnav .brandgrp .brandmore{text-shadow:none !important;box-shadow:none !important;background-image:none !important;border:0 none !important;outline:0 !important}',
      '#u4h .site-head .brand{font-size:15px !important;color:#1f2733 !important;text-decoration:none !important;white-space:nowrap !important;margin-left:2px !important}',
      '#u4h .site-head .topnav{display:flex !important;align-items:center !important;gap:4px !important;margin:0 !important;padding:0 !important}',
      '#u4h .site-head .navgrp{margin-left:auto !important}',
      '#u4h .site-head .navbtn{display:inline-flex !important;align-items:center !important;padding:7px 12px !important;border-radius:9px !important;font-size:14px !important;line-height:1.3 !important;color:#1f2733 !important;text-decoration:none !important;background:transparent !important;border:1px solid transparent !important;white-space:nowrap !important;box-sizing:border-box !important}',
      '#u4h .site-head .navbtn:hover{background:#eef7f1 !important;color:#15803d !important;text-decoration:none !important}',
      '#u4h .site-head .navbtn.on,#u4h .site-head .navbtn.on:hover{background:transparent !important;color:#1f2733 !important;border-color:transparent !important;font-weight:inherit !important}',
      /* 2026-12-09 17:15 孝瓏：圖書館音樂研究所按鈕格式要跟語言學習區（.navbtn）完全一樣 → 整顆當 navbtn 做 */
      '#u4h header.site-head .head-row nav.topnav .brandgrp{display:inline-flex !important;align-items:center !important;gap:0 !important;position:relative !important;padding:7px 12px !important;border-radius:9px !important;border:0 !important;background:transparent !important;box-shadow:none !important;outline:0 !important;box-sizing:border-box !important}',
      '#u4h header.site-head .head-row nav.topnav .brandgrp:hover{background:transparent !important;border:0 !important;border-color:transparent !important;box-shadow:none !important;outline:0 !important}',
      '#u4h header.site-head .head-row nav.topnav .brandgrp.on,#u4h header.site-head .head-row nav.topnav .brandgrp.on:hover{background:transparent !important;border:0 !important;border-color:transparent !important;box-shadow:none !important}',
      '#u4h header.site-head .head-row nav.topnav .brandgrp .brand{display:inline-flex !important;align-items:center !important;padding:0 !important;margin:0 !important;background:transparent !important;border:0 !important;box-shadow:none !important;font-size:14px !important;font-weight:400 !important;line-height:1.3 !important;color:#1f2733 !important;text-decoration:none !important;white-space:nowrap !important}',
      '#u4h header.site-head .head-row nav.topnav .brandgrp .brand:hover{color:#15803d !important}',
      '#u4h header.site-head .head-row nav.topnav .brandgrp.on .brand,#u4h header.site-head .head-row nav.topnav .brandgrp.on .brandmore{color:#1f2733 !important;font-weight:400 !important}',
      '#u4h header.site-head .head-row nav.topnav .brandgrp .brand:hover,#u4h header.site-head .head-row nav.topnav .brandgrp .brandmore:hover{color:#15803d !important}',
      /* 2026-12-09 18:51 孝瓏：hover 只能變綠「被碰到的」那一個，不可整組一起綠 */
      '#u4h header.site-head .head-row nav.topnav .brandgrp .brand:not(:hover),#u4h header.site-head .head-row nav.topnav .brandgrp .brandmore:not(:hover){color:#1f2733 !important}',
      '#u4h header.site-head .head-row nav.topnav .brandgrp.on .brand:not(:hover),#u4h header.site-head .head-row nav.topnav .brandgrp.on .brandmore:not(:hover){color:#1f2733 !important;font-weight:400 !important}',
      '#u4h header.site-head .head-row nav.topnav .brandgrp:hover .brand,#u4h header.site-head .head-row nav.topnav .brandgrp:hover .brandmore,#u4h header.site-head .head-row nav.topnav .brandgrp.on .brand,#u4h header.site-head .head-row nav.topnav .brandgrp.on .brandmore{font-weight:400 !important}',
      '#u4h header.site-head .head-row nav.topnav .brandgrp .brandmore{display:inline-flex !important;align-items:center !important;border:0 !important;background:transparent !important;box-shadow:none !important;color:#1f2733 !important;font-size:14px !important;line-height:1.3 !important;padding:0 0 0 4px !important;margin:0 !important;border-radius:0 !important;cursor:pointer !important}',
      '#u4h .site-head .navsep{color:#c6d2de !important;margin:0 4px !important}',
      '#u4h .site-head .navtoggle{display:none !important;border:0 !important;background:transparent !important;font-size:20px !important;line-height:1 !important;cursor:pointer !important;padding:4px 8px !important;margin-left:auto !important}',
      /* 2026-12-09 17:38 孝瓏：下拉兩行字不要陰影、不要粗體、不要標目前頁；只要 hover 變綠 */
      /* 2026-12-09 17:41 孝瓏：展開框寬度要跟「圖書館音樂研究所」文字一樣寬（不可左右撐寬） */
      '#u4h header.site-head .head-row nav.topnav .brandgrp .brandmenu{position:absolute !important;left:0 !important;right:0 !important;top:100% !important;margin-top:8px !important;background:#fff !important;border:1px solid #e3e8ee !important;border-radius:10px !important;box-shadow:none !important;min-width:0 !important;width:auto !important;max-width:none !important;padding:6px 0 !important;z-index:10001 !important;box-sizing:border-box !important}',
      '#u4h header.site-head .head-row nav.topnav .brandgrp .brandmenu a{display:block !important;padding:9px 12px !important;border-radius:8px !important;color:#1f2733 !important;text-decoration:none !important;font-size:14px !important;font-weight:400 !important;text-shadow:none !important;box-shadow:none !important;background:transparent !important;overflow:hidden !important;text-overflow:clip !important;white-space:nowrap !important}',
      /* 2026-12-09 18:17 孝瓏：下拉兩行 hover 要變綠（用四層特異度壓過 style.css 對 .brandmenu a 的規則） */
      '#u4h header.site-head .head-row nav.topnav .brandgrp .brandmenu a:hover,#u4h header.site-head .head-row nav.topnav .brandgrp .brandmenu a:focus,#u4h header.site-head .head-row nav.topnav .brandgrp .brandmenu a:active,#u4h header.site-head .head-row nav.topnav .brandgrp .brandmenu a.on:hover{background:transparent !important;color:#15803d !important;font-weight:400 !important;text-shadow:none !important}',
      /* ===== 2026-12-09 頁眉改版：作廢 style.css 內 12/02–12/03 那批絕對定位/order/margin 微調補丁
         （它們把「知識平台網」強制拉最左、品牌 div 中間置中、並用 24.5px margin 硬湊座標 → 與新結構打架）
         全部改由 #u4h 前綴的乾淨 flex 流排版接管 */
      '#u4h .site-head{padding:0 !important}',
      '#u4h .site-head>.wrap{max-width:none !important;padding:0 20px !important;box-sizing:border-box !important}',
      '#u4h .site-head .head-row{position:static !important;display:flex !important;flex-wrap:nowrap !important;align-items:center !important;justify-content:flex-start !important;gap:0 !important;min-height:0 !important;height:auto !important;padding:14px 20px 12px !important;margin:0 !important}',
      '#u4h .site-head .head-row::before{display:none !important;content:none !important;height:0 !important}',
      '#u4h .site-head .head-row>div{position:static !important;left:auto !important;right:auto !important;top:auto !important;transform:none !important;margin:0 !important;padding:0 !important;height:auto !important;z-index:auto !important;display:flex !important;align-items:center !important;order:initial !important}',
      '#u4h .site-head .head-row>nav.topnav:not(.navgrp){position:static !important;left:auto !important;right:auto !important;top:auto !important;transform:none !important;margin:0 0 0 18px !important;height:auto !important;z-index:auto !important;order:initial !important;align-self:center !important}',
      '#u4h .site-head .head-row>nav.topnav.navgrp{position:static !important;left:auto !important;right:auto !important;top:auto !important;transform:none !important;margin:0 0 0 auto !important;align-self:center !important}',
      '#u4h .site-head .head-row .site-name{position:static !important;left:auto !important;top:auto !important;transform:none !important;order:initial !important;display:inline-flex !important;align-items:center !important;height:auto !important;line-height:1.3 !important;margin:0 10px 0 0 !important;padding:0 !important;font-size:17px !important;font-weight:800 !important;letter-spacing:.3px !important;color:#0f1720 !important;white-space:nowrap !important;z-index:auto !important}',
      /* 手機版（≤860px）：知識平台網＋圖書館音樂研究所 ▾ 同一行，漢堡留在最右不換行 */
      '@media(max-width:860px){#u4h .site-head .head-row{flex-wrap:nowrap !important;gap:0 !important;padding:12px 0 !important}#u4h .site-head .head-row>div{flex:1 1 auto !important;min-width:0 !important;flex-wrap:nowrap !important}#u4h .site-head .head-row .site-name{font-size:15px !important;margin:0 8px 0 0 !important}#u4h .site-head .head-row>div>a.brand{font-size:13px !important;overflow:hidden !important;text-overflow:ellipsis !important;white-space:nowrap !important;max-width:150px !important}#u4h .site-head .navtoggle{display:inline-block !important;position:static !important;left:auto !important;top:auto !important;width:auto !important;height:auto !important;border:0 !important;border-radius:0 !important;background:transparent !important;box-shadow:none !important;margin-left:8px !important;flex:0 0 auto !important;font-size:20px !important;padding:4px 8px !important}#u4h .site-head .topnav{order:9 !important}}',
      /* 2026-12-11 孝瓏：音樂圖書館／語言學習區要恢復左側欄（先用兩顆按鈕版，等確認再補樹狀清單） */
      'body{--u4h-side:236px !important}',
      /* 位置與舊 .treebox 一致：left 0／top 76px（頁眉下緣）／width 236px；面板樣式搬自 style.css:181 */
      '#u4h-sidebar{position:fixed !important;left:0 !important;top:76px !important;width:236px !important;max-height:calc(100vh - 104px) !important;box-sizing:border-box !important;display:flex !important;flex-direction:column !important;gap:8px !important;padding:16px 14px !important;background:#fff !important;border:1px solid #e3e8ee !important;border-left:0 none !important;border-radius:0 12px 12px 0 !important;box-shadow:none !important;overflow:auto !important;z-index:55 !important}',
      '#u4h-sidebar .hsbtn{display:flex !important;align-items:center !important;justify-content:center !important;padding:15px 0 !important;border-radius:12px !important;border:1px solid #e3e8ee !important;box-shadow:0 2px 8px rgba(16,24,40,.06) !important;font-size:14px !important;color:#1f2733 !important;text-decoration:none !important;white-space:nowrap !important}',
      '#u4h-sidebar .hsbtn:hover{color:#15803d !important;border-color:#bfe6cd !important;box-shadow:none !important;text-decoration:none !important}',
      '#u4h-sidebar .hsbtn.on{background:#1a7f37 !important;color:#fff !important;border-color:#1a7f37 !important;font-weight:700 !important}',
      '@media(min-width:861px){html body main.wrap,html body footer.wrap{max-width:960px !important;margin-left:auto !important;margin-right:auto !important;padding-left:calc(236px + 20px) !important;padding-right:20px !important}}',
      /* 手機版：跟舊規則一樣收起來 */
      '@media(max-width:860px){#u4h-sidebar{display:none !important}}',
      '@media(max-width:860px){#u4h .site-head .navtoggle{display:inline-block !important}#u4h .site-head .head-row{flex-wrap:wrap !important}#u4h header.site-head .head-row nav.topnav .brandgrp{display:flex !important;align-items:center !important;justify-content:flex-start !important;width:100% !important;padding:10px 12px !important;border-radius:9px !important}#u4h header.site-head .head-row nav.topnav .brandgrp .brandmenu{position:static !important;width:auto !important;margin-top:6px !important;box-shadow:none !important;border:0 !important;padding:6px 0 !important}#u4h .site-head .topnav{display:none !important;width:100% !important;flex-direction:column !important;align-items:stretch !important;gap:2px !important;padding:8px 0 0 !important}#u4h .site-head.nav-open .topnav{display:flex !important}#u4h .site-head .navgrp{margin-left:0 !important;width:100% !important;flex-direction:row !important;padding-top:6px !important;border-top:1px solid #eef2f6 !important;margin-top:6px !important}#u4h .site-head .navbtn{padding:10px 12px !important}}'
    ].join('\n');
    document.head.appendChild(css);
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
      var sec = document.documentElement.getAttribute('data-sec') || '';
      if(!sec){
        if(p.indexOf('/multi-language/') >= 0) sec = 'lang';
        else if(/\/origin\//.test(p)) sec = 'origin';
        else if(/\/nature\//.test(p)) sec = 'nature';
        else if(p.indexOf('/music-library/') >= 0) sec = 'lib';
      }
      if(sec){
        var cur = hdr.querySelector('.topnav a[data-sec="'+sec+'"]')
                || hdr.querySelector('.topnav .brandgrp[data-sec="'+sec+'"]');
        if(cur){ cur.classList.add('on'); cur.setAttribute('aria-current','page'); }
      }

      /* ③-a 左側欄（2026-12-11 孝瓏：音樂圖書館、語言學習區都要有左側欄）
         位置/寬度/樣式沿用舊 .treebox（left 0、top 76px、236px 寬、圓角面板），
         內容＝原本那兩顆按鈕（音樂圖書館／使用公司），當前單元反白。 */
      (function(){
        if(document.getElementById('u4h-sidebar')) return;
        var R = HBASE;
        var items = [
          {k:'lib',  label:'音樂圖書館', href:R + '%E7%BD%90%E9%A0%AD%E9%9F%B3%E6%A8%82%E7%A0%94%E7%A9%B6%E6%89%80/%E5%9C%96%E6%9B%B8%E9%A4%A8%E9%9F%B3%E6%A8%82/'},
          {k:'co',   label:'使用公司',   href:R + '%E4%BD%BF%E7%94%A8%E5%85%AC%E5%8F%B8/'}
        ];
        var cur = sec;
        if(!cur){ if(p.indexOf('/%e4%bd%bf%e7%94%a8%e5%85%ac%e5%8f%b8/') >= 0 || p.indexOf('/使用公司/') >= 0) cur = 'co'; }
        var sb = document.createElement('div');
        sb.id = 'u4h-sidebar';
        items.forEach(function(it){
          var a = document.createElement('a');
          a.className = 'hsbtn' + (it.k === cur ? ' on' : '');
          a.href = it.href; a.textContent = it.label;
          if(it.k === cur) a.setAttribute('aria-current','page');
          sb.appendChild(a);
        });
        var host = box.parentNode || document.body;
        host.insertBefore(sb, box.nextSibling);
      })();

      /* ③-b 圖書館音樂研究所 ▾ 展開選單（2026-12-09 孝瓏：把左側兩顆按鈕收進頁眉） */
      (function(){
        var bm = hdr.querySelector('.brandmore');
        var menu = hdr.querySelector('.brandmenu');
        if(!bm || !menu) return;
        /* 2026-12-09 17:38 孝瓏：不要顯示目前頁 → 不再標 on */
        function open(v){
          menu.hidden = !v;
          bm.setAttribute('aria-expanded', v ? 'true' : 'false');
        }
        bm.addEventListener('click', function(e){
          e.preventDefault(); e.stopPropagation();
          open(menu.hidden);
        });
        document.addEventListener('click', function(e){
          if(!bm.contains(e.target) && !menu.contains(e.target)) open(false);
        });
        document.addEventListener('keydown', function(e){ if(e.key === 'Escape') open(false); });
      })();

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

      /* ⑤ 內容留白：頁眉固定後（fixed），所有單元都要補 body 留白，否則內容會被蓋住 */
      {
        var pad = function(){
          var h = hdr.getBoundingClientRect().height || 84;
          var want = h + 10;
          var cur = parseFloat(getComputedStyle(document.body).paddingTop) || 0;
          /* data-u4pad 的單元 body 本身有留白（例：16px）→ 以現值為底再往上加；否則直接設 want */
          document.body.style.setProperty("padding-top", (document.documentElement.hasAttribute('data-u4pad') ? want + 16 : want) + "px", "important");
        };
        pad();
        window.addEventListener('resize', pad);
        if(document.fonts && document.fonts.ready) document.fonts.ready.then(pad);
        setTimeout(pad, 300); setTimeout(pad, 1200);
      }

      /* ⑥ 登入狀態：讀 Supabase localStorage（各單元共用同一個登入） */
      var SB = 'https://lgsijyfahyoceicqehwf.supabase.co';
      var ROOT = HBASE;
      function session(){
        try{
          for(var i=0;i<localStorage.length;i++){
            var k=localStorage.key(i)||'';
            if(k.indexOf('sb-')===0 && /-auth-token/.test(k)){
              var o=JSON.parse(localStorage.getItem(k)||'null');
              var cand=[o];
              if(o){['currentSession','session','data'].forEach(function(x){ if(o[x]) cand.push(o[x]); });}
              for(var j=0;j<cand.length;j++){
                var tt=cand[j];
                if(tt&&tt.user&&tt.user.email) return tt;
              }
            }
          }
        }catch(e){}
        return null;
      }
      function applyAuth(){
        var s=session();
        /* 2026-12-07 孝瓏：「名字和登入/註冊不應該同時出現」
           → 已登入：強制藏住登入｜註冊（不管有沒有 chip，每次重建頁眉都先藏）
           → 未登入：把殘留的 chip 移除，讓登入｜註冊回來 */
        if(s){
          /* 2026-12-07：不能用 style.display='none'（loader 自己的 CSS 用 #u4h ID + !important 鎖 display:flex，會把它再顯示回來）
             → 直接移除節點，並記下來以便登出時還原 */
          hdr.querySelectorAll('a[href*="login.html"]').forEach(function(x){
            if(x.parentNode){ x.setAttribute('data-u4h-hidden','1'); x.parentNode.removeChild(x); }
          });
          hdr.querySelectorAll('.navsep').forEach(function(x){
            if(x.parentNode){ x.parentNode.removeChild(x); }
          });
        }else{
          var stale=hdr.querySelector('.authchip.user');
          if(stale) stale.remove();
          return;
        }
        if(hdr.querySelector('.authchip.user')) return;
        var grp=hdr.querySelector('.navgrp')||hdr.querySelector('.topnav');
        if(!grp) return;
        var meta=s.user.user_metadata||{};
        var name=(meta.name||meta.full_name||meta.display_name||'').trim()||(s.user.email||'').split('@')[0]||'我的帳號';
        var wrap=document.createElement('div');
        wrap.className='authchip user';
        wrap.style.cssText='position:relative;display:inline-flex;align-items:center';
        wrap.innerHTML='<button type="button" class="navbtn userbtn" style="display:inline-flex;align-items:center;gap:6px">'
          +'<span class="uname"></span><span class="ucaret">▾</span></button>'
          +'<div class="usermenu" style="display:none;position:absolute;right:0;top:100%;margin-top:6px;background:#fff;'
          +'border:1px solid #e3e8ee;border-radius:10px;box-shadow:0 6px 20px rgba(16,24,40,.12);min-width:130px;padding:6px;z-index:10000">'
          +'<a href="'+ROOT+'member.html" style="display:block;padding:8px 10px;border-radius:8px;color:#1f2733">個人資料</a>'
          +'<a href="#" class="ulogout" style="display:block;padding:8px 10px;border-radius:8px;color:#1f2733">登出</a></div>';
        wrap.querySelector('.uname').textContent=name;
        var menu=wrap.querySelector('.usermenu');
        wrap.querySelector('.userbtn').addEventListener('click',function(e){
          e.stopPropagation(); menu.style.display=(menu.style.display==='none'?'block':'none');
        });
        document.addEventListener('click',function(e){ if(!wrap.contains(e.target)) menu.style.display='none'; });
        wrap.querySelector('.ulogout').addEventListener('click',function(e){
          e.preventDefault();
          try{ for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i)||''; if(k.indexOf('sb-')===0) localStorage.removeItem(k);} }catch(err){}
          fetch(SB+'/auth/v1/logout',{method:'POST',headers:{'apikey':window.SUPABASE_ANON_KEY||'','Authorization':'Bearer '+(s.access_token||'')}})
            .catch(function(){}).then(function(){ location.href=ROOT+'login.html'; });
        });
        grp.appendChild(wrap);
      }
      applyAuth();
      [300,1200,2500].forEach(function(t){ setTimeout(applyAuth,t); });

      /* ⑦ 通知 app.js／其他腳本：頁眉已經畫好了 */
      try{ document.dispatchEvent(new CustomEvent('u4h:ready')); }catch(e){}
    })
    .catch(function(){});
})();
