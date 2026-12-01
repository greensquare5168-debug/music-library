/* ===== 站上就地編輯 v3｜2026-12-01（Word 風格工具列版） =====
   孝瓏：「右邊不要有網址、刪這行的按鈕，上面應該要有個工作列有各種工具，像 word」
   → v3 改法：
     ① 頁面上只剩「文字本身」可編輯；不再有每行的「🔗 網址」「刪這行」按鈕
     ② 上方一條 Word 風格工具列：連結 / 取消連結 / 刪除這行 / 新增一行 /
        用這行找曲目 / 復原 / 重做 / 說明 | 取消 / 完成 / 儲存並上線 / 推上線
        工具列會依游標所在位置（曲名、作者、某一行使用作品）自動啟用對應按鈕
     ③ 連結改用「選取文字 → 工具列『🔗 連結』→ 小視窗貼網址」
   存檔：只把「改動的元素」送回自己電腦上的編輯器（127.0.0.1:8899），其他 HTML 一個字都不動。
   安全：後端 safe_page() 限定在罐頭音樂研究所底下的 index.html；只有本機才有寫入權。
*/
(function () {
  var LOCAL_BASE = location.protocol + "//" + location.host;
  var V = '20261201k';

  function LOCAL() {
    try {
      var q = new URLSearchParams(location.search);
      if (q.get('local') === '1') { try { sessionStorage.setItem('u4ie_local', '1'); } catch (e) {} return true; }
      if (q.get('local') === '0') { try { sessionStorage.removeItem('u4ie_local'); } catch (e) {} return false; }
      return (function () { try { return sessionStorage.getItem('u4ie_local') === '1'; } catch (e) { return false; } })();
    } catch (e) { return false; }
  }
  var IS_LOCAL = LOCAL();
  var PATH = (function () { try { return decodeURIComponent(location.pathname); } catch (e) { return location.pathname; } })();

  function relPath() {
    var i = PATH.lastIndexOf('/罐頭音樂研究所/');
    if (i < 0) return '';
    var r = PATH.slice(i + 1);
    if (r === '' || r.slice(-1) === '/') r += 'index.html';
    return r;
  }
  if (!relPath()) return;                      /* 不在站內 → 不啟用 */


  /* ---------- 小工具 ---------- */
  function el(t, cls, txt) { var e = document.createElement(t); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function ce(e) { e.setAttribute('contenteditable', 'true'); e.setAttribute('spellcheck', 'false'); e.setAttribute('data-u4ie', '1'); return e; }
  function ubtn(label, title, fn) {
    var b = el('button', 'u4ie-tb', label);
    b.type = 'button'; b.title = title || label;
    b.onclick = function (ev) { ev.preventDefault(); if (b.classList.contains('u4ie-off')) return; fn(b); };
    return b;
  }
  function htmlOf(e) {
    var c = e.cloneNode(true);
    c.querySelectorAll('.u4ie-urlpill').forEach(function (x) { x.remove(); });
    c.querySelectorAll('[contenteditable]').forEach(function (x) {
      x.removeAttribute('contenteditable'); x.removeAttribute('spellcheck'); x.removeAttribute('data-u4ie');
    });
    return c.innerHTML;
  }

  var CSS = ''
    /* 右下角 ✏️ */
    + '.u4ie-btn{position:fixed;right:20px;bottom:88px;z-index:9999;display:flex;align-items:center;justify-content:center;'
    + 'width:56px;height:56px;border-radius:50%;border:0;cursor:pointer;background:linear-gradient(135deg,#7bd6a6,#37a86e);'
    + 'color:#06371f;font-size:22px;box-shadow:0 8px 24px rgba(20,60,40,.3)}'
    /* ===== 工具列（Word 風格） ===== */
    + '.u4ie-bar{position:fixed;left:0;right:0;top:0;z-index:10002;background:#f6f7f9;color:#1f2733;'
    + 'border-bottom:1px solid #d8dee6;box-shadow:0 2px 10px rgba(20,40,30,.10);'
    + 'font:13px/1.35 system-ui,-apple-system,"Segoe UI","Microsoft JhengHei","Noto Sans TC",sans-serif}'
    + '.u4ie-bar .u4ie-row{display:flex;align-items:center;gap:6px;padding:7px 12px;flex-wrap:wrap}'
    + '.u4ie-bar .u4ie-row+.u4ie-row{border-top:1px solid #e4e8ee;padding-top:6px;padding-bottom:6px}'
    + '.u4ie-bar .u4ie-title{font-weight:800;font-size:13.5px;color:#0f7a4a;margin-right:4px;white-space:nowrap}'
    + '.u4ie-bar .u4ie-tip{font-size:12px;color:#5c6675;white-space:nowrap}'
    + '.u4ie-bar .u4ie-sep{width:1px;height:22px;background:#d8dee6;margin:0 4px}'
    + '.u4ie-bar .u4ie-sp{margin-left:auto;display:flex;gap:6px;align-items:center}'
    + '.u4ie-tb{font:inherit;font-size:12.5px;font-weight:600;color:#26303c;background:#fff;border:1px solid #d8dee6;'
    + 'border-radius:7px;padding:6px 10px;cursor:pointer;white-space:nowrap;line-height:1.2}'
    + '.u4ie-tb:hover{background:#eef6f1;border-color:#9ed3b6;color:#0f7a4a}'
    + '.u4ie-tb.u4ie-off{opacity:.38;cursor:not-allowed;background:#f3f4f6}'
    + '.u4ie-tb.u4ie-on{background:#e7f6ee;border-color:#59b98a;color:#0f7a4a}'
    + '.u4ie-bar .u4ie-save{background:#0f7a4a;color:#fff;border-color:#0f7a4a;font-size:13px;padding:7px 14px}'
    + '.u4ie-bar .u4ie-save:hover{background:#0c6b41;color:#fff}'
    + '.u4ie-bar .u4ie-push{background:#fff3c4;color:#6b4e00;border-color:#e8d47a;font-size:13px;padding:7px 14px}'
    + '.u4ie-bar .u4ie-cancel{background:#fff;color:#5c6675}'
    + '.u4ie-bar .u4ie-done{background:#eef1f5;color:#2b3a49;border-color:#cfd6e0;font-size:13px;padding:7px 14px}'
    + '.u4ie-msg{font-size:12px;padding:3px 8px;border-radius:6px;display:none;white-space:nowrap}'
    + '.u4ie-msg.ok{display:inline-block;background:#eafff4;color:#0b5f39}'
    + '.u4ie-msg.err{display:inline-block;background:#fdecea;color:#a4262c}'
    + '.u4ie-top{position:fixed;right:20px;bottom:24px;z-index:9999;width:48px;height:48px;border-radius:50%;border:0;'
    + 'background:#fff;color:#2b8a58;font-size:20px;cursor:pointer;box-shadow:0 6px 18px rgba(20,60,40,.25)}'
    /* 編輯區樣式 */
    + '.u4ie-mode [contenteditable="true"]{outline:0;border-radius:4px;min-height:1.3em;cursor:text}'
    + '.u4ie-mode [contenteditable="true"]:hover{background:#effaf4}'
    + '.u4ie-mode [contenteditable="true"]:focus{background:#fff}'
    + '.u4ie-mode [contenteditable="true"][data-u4ie-cur="1"]{background:#eafaf1}'
    /* 2026-12-01 孝瓏：「編輯模式的每個文字和文字、文字和框的間距要跟平常看到的一樣」
       → 完整複刻 .entries li 的 line-height:1.7 / padding:8px 2px 0，框線用負 margin 外推不擠壓內容 */
    + '.u4ie-mode .u4ie-ubox{border:2px solid #3b8ef0;border-radius:0;padding:0;margin:-8px -16px;background:transparent;box-sizing:border-box}'
    + '.u4ie-mode .u4ie-urow{padding:0}'
    + '.u4ie-mode .u4ie-ubox .u4ie-rows .u4ie-main{padding:0 2px;line-height:27.2px;margin:0}'
    + '.u4ie-mode .u4ie-ubox .u4ie-rows .u4ie-urow+.u4ie-urow{padding-top:8px}'
    /* 框內第一行緊接在標題下；標題外框的線不要壓到文字（原本 .unit 的樣式在框內會被放寬） */
    + '.u4ie-mode .u4ie-ubox > .unit{display:block;margin:0!important}'
    + '.u4ie-mode .u4ie-ubox .u4ie-rows > .u4ie-main+.u4ie-main{padding-top:8px}'
    + '.u4ie-mode .u4ie-ubox [contenteditable="true"]{background:transparent!important;outline:0!important;box-shadow:none!important}'
    + '.u4ie-mode .u4ie-ubox [contenteditable="true"]:focus{background:rgba(55,168,110,.08)!important}'
    /* 2026-12-01 孝瓏：大標題搬進框內但保留原格式（藍底白字），行距不黏在一起 */
    + '.u4ie-mode .u4ie-h1wrap{margin:0}'
    + '.u4ie-mode .u4ie-h1wrap h1{margin:0}'
    + '.u4ie-mode a[contenteditable="true"]{cursor:text}'
    + '.u4ie-urlpill{display:none}'
    /* ===== 2026-12-01 v31：工具列改成「貼在文字框正上方的小白卡」（孝瓏：工具列應該在文字框上，不要蓋住影片） ===== */
    + '.u4ie-bar.u4ie-float{position:fixed;left:0;right:0;top:0}'
    + '.u4ie-bar.u4ie-inbox{position:absolute!important;left:0!important;right:auto!important;'
    + 'width:-moz-max-content!important;width:max-content!important;max-width:100%!important;margin-bottom:0!important;margin-left:0!important;margin-right:0!important;'
    + 'background:#fff!important;border:1px solid #d8dee6!important;border-radius:10px!important;'
    + 'box-shadow:0 4px 14px rgba(20,40,30,.14)!important;overflow:hidden}'
    + '.u4ie-bar.u4ie-inbox .u4ie-row{width:auto!important;flex-wrap:nowrap!important;padding:5px 8px!important;gap:5px!important}'
    + '.u4ie-bar.u4ie-inbox .u4ie-row+.u4ie-row{border-top:1px solid #eef1f5!important;padding-top:4px!important;padding-bottom:4px!important}'
    + '.u4ie-bar.u4ie-inbox .u4ie-tip,.u4ie-bar.u4ie-inbox .u4ie-sep.u4ie-sep-mid{display:none!important}'
    + '.u4ie-bar.u4ie-inbox .u4ie-tb{font-size:11.5px;padding:4px 7px}'
    + '.u4ie-bar.u4ie-inbox .u4ie-fsx{width:52px;padding:4px 5px;font-size:12px}'
    + '.u4ie-bar.u4ie-inbox .u4ie-title{font-size:12.5px}'
    + '.u4ie-bar.u4ie-inbox .u4ie-selwrap{position:relative}'
    + '.u4ie-bar.u4ie-inbox .u4ie-menu{top:auto!important;bottom:calc(100% + 4px)!important}'
    + '.u4ie-anchorbox{position:relative}'
    + '.u4ie-bar.u4ie-overlay{position:fixed!important;max-width:calc(100vw - 16px)!important}'
    /* 連結小視窗 */
    + '.u4ie-pop{position:fixed;z-index:10005;background:#fff;border:1px solid #cfd8e3;border-radius:10px;'
    + 'box-shadow:0 10px 30px rgba(20,40,30,.18);padding:8px 8px 6px;width:460px;max-width:94vw;'
    + 'font:13px/1.4 system-ui,-apple-system,"Noto Sans TC",sans-serif}'
    + '.u4ie-pop .u4ie-ph{font-weight:700;font-size:12px;margin:0 2px 6px;color:#5c6675}'
    + '.u4ie-pop .u4ie-line{display:flex;align-items:center;gap:6px}'
    + '.u4ie-pop .u4ie-line input{flex:1 1 auto;min-width:0;box-sizing:border-box;font:inherit;font-size:13px;'
    + 'border:1px solid #cfd8e3;border-radius:8px;padding:8px 10px}'
    + '.u4ie-pop .u4ie-line input:focus{outline:2px solid #37a86e;border-color:#37a86e}'
    + '.u4ie-pop .u4ie-line button{flex:0 0 auto;font:inherit;font-size:12.5px;font-weight:600;border-radius:8px;'
    + 'padding:8px 12px;cursor:pointer;border:1px solid #d8dee6;background:#fff;color:#26303c;white-space:nowrap}'
    + '.u4ie-pop .u4ie-line .u4ie-pok{background:#0f7a4a;border-color:#0f7a4a;color:#fff;padding:5px 9px;line-height:1.1}'
    + '.u4ie-pop .u4ie-line .u4ie-pdel{background:#fff;border-color:#f3c0bb;color:#b42318;padding:5px 9px;line-height:1.1}'
    + '.u4ie-pop .u4ie-line .u4ie-pdel.u4ie-off{opacity:.4;cursor:default}'
    + '.u4ie-pop .u4ie-hint{font-size:11.5px;color:#6b7280;margin:5px 2px 0}'
    + '.u4ie-pop .u4ie-sug{margin:6px 0 0;padding:0;list-style:none;max-height:190px;overflow:auto;border-top:1px solid #eef1f5}'
    + '.u4ie-pop .u4ie-sug li{padding:7px 9px;border-radius:7px;cursor:pointer;font-size:12.5px;color:#26303c;'
    + 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.u4ie-pop .u4ie-sug li.on{background:#eafaf1}'
    + '.u4ie-pop .u4ie-sug li .u4ie-su{color:#7b8794;font-size:11.5px;margin-left:6px}'
    /* 字級調節器 */
    + '.u4ie-bar .u4ie-fs{display:flex;align-items:center;gap:5px}'
    + '.u4ie-bar .u4ie-fsl{font-size:12px;color:#5c6675;margin-right:2px;font-weight:700}'
    + '.u4ie-tb.u4ie-fsb{font-weight:800}'
    + '.u4ie-tb.u4ie-fsb.fs1{font-size:15px}'
    + '.u4ie-tb.u4ie-fsb.fs2{font-size:16.5px}'
    + '.u4ie-tb.u4ie-fsb.fs3{font-size:13.5px}'
    + '.u4ie-fsx{width:64px;font:inherit;font-size:12.5px;border:1px solid #d8dee6;border-radius:7px;padding:5px 6px;text-align:center;color:#26303c}'
    + '.u4ie-fsx:focus{outline:2px solid #59b98a;border-color:#59b98a}'
    + '.u4ie-bar .u4ie-sl{display:flex;align-items:center;gap:5px;font-size:12px;color:#5c6675;white-space:nowrap}'
    + '.u4ie-bar .u4ie-sl input[type=range]{width:110px;accent-color:#0f7a4a}'
    + '.u4ie-bar .u4ie-sl b{color:#0f7a4a;font-weight:800;min-width:38px;text-align:right;font-variant-numeric:tabular-nums}'
    + '.u4ie-bar .u4ie-sl.u4ie-off{opacity:.38}'
    + '[data-u4ie-sel="1"]{outline:2px solid #f0a020 !important;outline-offset:3px;background:#fffbf0 !important}';

  function injectCSS() {
    try {
      var host = document.head || document.documentElement;
      if (!host) return false;
      var st = document.createElement('style');
      st.textContent = CSS;
      host.appendChild(st);
      return true;
    } catch (e) { return false; }
  }

  /* ---------- API ---------- */
  function post(kind, payload) {
    return fetch(LOCAL_BASE + '/save', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: kind, rel: relPath(), payload: payload })
    }).then(function (r) {
      return r.text().then(function (t) {
        var d = {}; try { d = t ? JSON.parse(t) : {}; } catch (e) { d = { message: t }; }
        if (!r.ok || d.ok === false) throw new Error(d.error || d.message || ('HTTP ' + r.status));
        return d;
      });
    }, function () {
      throw new Error('連不到你電腦上的編輯器 —— 請確認那個黑色視窗還開著，然後再按一次儲存');
    });
  }

  /* ---------- 編輯狀態 ---------- */
  var EDIT = null, dirty = false, HIST = [], FUT = [];

  function snapshot() {
    if (!EDIT) return;
    var s = JSON.stringify(EDIT.blocks.map(function (b) { return b.rows.innerHTML; }).concat(
      EDIT.h1 ? [EDIT.h1.innerHTML] : [],
      EDIT.artist ? [EDIT.artist.textContent] : [],
      EDIT.trackBox ? [EDIT.trackBox.rows.innerHTML] : []));
    if (HIST.length && HIST[HIST.length - 1] === s) return;
    HIST.push(s);
    if (HIST.length > 60) HIST.shift();
    FUT = [];
    refreshTools();
  }

  function applyState(s) {
    var arr = JSON.parse(s), i = 0;
    EDIT.blocks.forEach(function (b) { b.rows.innerHTML = arr[i++]; });
    if (EDIT.h1) EDIT.h1.innerHTML = arr[i++];
    if (EDIT.artist) EDIT.artist.textContent = arr[i++];
    if (EDIT.trackBox) EDIT.trackBox.rows.innerHTML = arr[i++];
    bindRows();
    markDirty();
  }

  function undo() {
    if (HIST.length < 2) return;
    FUT.push(HIST.pop());
    applyState(HIST[HIST.length - 1]);
  }
  function redo() {
    if (!FUT.length) return;
    var s = FUT.pop(); HIST.push(s); applyState(s);
  }

  function markDirty() {
    dirty = true;
    if (EDIT && EDIT.msg) { EDIT.msg.className = 'u4ie-msg'; EDIT.msg.textContent = ''; }
  }

  function setMsg(t, ok) {
    if (!EDIT || !EDIT.msg) return;
    EDIT.msg.textContent = t;
    EDIT.msg.className = 'u4ie-msg ' + (ok ? 'ok' : 'err');
  }

  /* ---------- 節點身分判定 ---------- */
  function curEditable() {
    var a = document.activeElement;
    if (a && a.isContentEditable && a !== EDIT.bar && !EDIT.bar.contains(a)) return a;
    /* 2026-12-01：非 contenteditable 的區塊（h1、.crumb、.unit 標題）用 mouse-down 記住的元素 */
    if (EDIT && EDIT.lastPick && document.body.contains(EDIT.lastPick)) return EDIT.lastPick;
    var sel = window.getSelection();
    if (sel && sel.rangeCount) {
      var n = sel.getRangeAt(0).startContainer;
      var e = (n.nodeType === 1) ? n : n.parentNode;
      while (e && e !== document.body) { if (e.getAttribute && e.getAttribute('data-u4ie') === '1') return e; e = e.parentNode; }
    }
    return null;
  }
  function rowOf(node) {
    while (node && node !== document.body) {
      if (node.classList && node.classList.contains('u4ie-urow')) return node;
      node = node.parentNode;
    }
    return null;
  }
  function blockOf(node) {
    while (node && node !== document.body) {
      if (node.classList && node.classList.contains('u4ie-ubox')) return node;
      node = node.parentNode;
    }
    return null;
  }

  /* ---------- 工具列動作 ---------- */
  function toolLink() {
    var cur = curEditable();
    if (!cur) { setMsg('先點一下要加連結的文字，再按「連結」', false); return; }
    var sel = window.getSelection();
    var rng = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
    var selText = rng && !rng.collapsed ? rng.toString() : '';
    var existing = cur.tagName === 'A' ? (cur.getAttribute('href') || '') : '';
    openLinkPop(cur, selText, existing);
  }

  function toolUnlink() {
    var cur = curEditable();
    if (!cur) return;
    var a = cur.tagName === 'A' ? cur : cur.closest('a');
    if (!a) { setMsg('這行沒有連結', false); return; }
    var t = a.textContent;
    var span = el('span', null, t);
    a.parentNode.replaceChild(span, a);
    ce(span);
    bindRows(); markDirty(); refreshTools();
    setMsg('已取消連結（文字保留）', true);
  }

  function toolDelRow() {
    var cur = curEditable();
    var row = rowOf(cur);
    if (!row) { setMsg('先點一下要刪的那一行', false); return; }
    if (!confirm('刪掉這一行？')) return;
    row.remove(); markDirty(); snapshot(); refreshTools();
  }

  function toolAddRow(where) {
    var cur = curEditable();
    var row = rowOf(cur);
    var blockBox = row ? blockOf(row) : EDIT.blocks[0] && EDIT.blocks[0].box;
    if (!blockBox) { setMsg('先點一下任何一行，再按「新增一行」', false); return; }
    var rows = blockBox.querySelector('.u4ie-rows');
    var r = el('div', 'u4ie-urow');
    var m = ce(el('div', 'u4ie-main'));
    m.appendChild(document.createElement('br'));
    r.appendChild(m);
    if (row && where === 'after') rows.insertBefore(r, row.nextSibling);
    else if (row && where === 'before') rows.insertBefore(r, row);
    else rows.appendChild(r);
    bindRows(); markDirty(); snapshot();
    m.focus();
  }

  function toolFindTrack() {
    var cur = curEditable();
    var row = rowOf(cur);
    if (!row) { setMsg('先點一下某一行使用作品', false); return; }
    var txt = (row.querySelector('.u4ie-main') || {}).textContent || '';
    var name = txt.replace(/（[^（）]*）\s*$/, '').trim();
    if (!name) { setMsg('這行沒有曲名', false); return; }
    var url = LOCAL_BASE + '/?q=' + encodeURIComponent(name);
    window.open(url, '_blank', 'noopener');
  }

  function toolHelp() {
    setMsg('點文字直接改；選取文字按「連結」；工具列第二排可改字級（大標題／小標題／一般文字）', true);
  }

  /* ---------- 字級調節器（2026-12-01 孝瓏：大標題／小標題／一般文字） ---------- */
  /* 2026-12-01 孝瓏：她說的「大小標題」＝框的大小（大框／小框），不是字級 */
  var BOX_PRESETS = {
    lg: { name: '大框', styles: { padding: '10px 18px', 'border-radius': '10px', 'font-size': '22px', 'line-height': '1.35' } },
    sm: { name: '小框', styles: { padding: '4px 12px', 'border-radius': '9px', 'font-size': '16px', 'line-height': '24px' } }
  };

  function pickSel(elx) {
    if (!elx) { setMsg('先用滑鼠點一下要改的那個標題框', false); return null; }
    if (elx.tagName === 'H1') return { sel: 'h1', name: '大標題', el: elx };
    var u = elx.closest('.unit');
    if (u) {
      var lb = u.getAttribute('data-label') || '';
      if (lb) {
        /* 2026-12-01 修正：同名框（例：4 個「哥哥姐姐」）要用「第 n 個」定位，否則永遠改到第一個 */
        var same = [].slice.call(document.querySelectorAll('.unit[data-label="' + lb + '"]'));
        var k = same.indexOf(u) + 1;
        return { sel: '.unit[data-label="' + lb + '"]@@' + k, name: '標題框「' + lb + '」' + (same.length > 1 ? ' #' + k : ''), el: u };
      }
    }
    var cr = elx.closest('.crumb');
    if (cr) return { sel: '.crumb', name: '一般文字（分類列）', el: cr };
    var main = elx.closest('.u4ie-main');
    if (main) return { sel: '.proglist li', name: '使用作品清單文字（全部）', note: '套用到整份清單', el: null };
    var hx = elx.closest('h2,h3,h4');
    if (hx) return { sel: hx.tagName.toLowerCase(), name: '小標題', el: hx };
    return { sel: 'body', name: '一般文字（整頁）', note: '沒抓到特定區塊，會套用到整頁文字', el: document.body };
  }

  function markSelEl(elx) {
    if (!EDIT) return;
    [].slice.call(document.querySelectorAll('[data-u4ie-sel="1"]')).forEach(function (x) { x.removeAttribute('data-u4ie-sel'); });
    var t = elx || (EDIT.fsTarget && EDIT.fsTarget.el);
    if (t && t.setAttribute) t.setAttribute('data-u4ie-sel', '1');
  }

  function resolveEl(sel) {
    if (!sel) return null;
    var m = sel.split('@@');
    var base = m[0], n = m[1] ? parseInt(m[1], 10) : 0;
    if (!n) return document.querySelector(base);
    var list = [].slice.call(document.querySelectorAll(base));
    return list[n - 1] || list[0] || null;
  }

  function ensureTarget() {
    var cur = curEditable();
    var p = pickSel(cur) || EDIT.fsTarget;
    if (!p) return null;
    var t = p.el || resolveEl(p.sel);
    EDIT.fsTarget = { sel: p.sel, el: t, name: p.name, note: p.note };
    markSelEl(t);
    return EDIT.fsTarget;
  }

  function applyStyles(sel, styles, label) {
    var st = {}; try { st = JSON.parse(EDIT.state) || {}; } catch (e) { st = {}; }
    var cur = st[sel] || {};
    Object.keys(styles).forEach(function (k) { cur[k] = styles[k]; });
    st[sel] = cur;
    EDIT.state = JSON.stringify(st);
    var t = (EDIT.fsTarget && EDIT.fsTarget.sel === sel && EDIT.fsTarget.el && document.body.contains(EDIT.fsTarget.el))
      ? EDIT.fsTarget.el : resolveEl(sel);
    if (t && t.style) {
      /* 用 important → 才壓得過全域 CSS（body[data-show="…"] .unit.sm{font-size:16px}） */
      Object.keys(styles).forEach(function (k) {
        t.style.setProperty(k, styles[k], 'important');
      });
    }
    syncSliders(t);
    if (label) setMsg(label, true);
    markDirty();
  }

  function useBoxPreset(kind) {
    var t0 = ensureTarget();
    if (!t0) return;
    if (!t0.el || !t0.el.classList || !t0.el.classList.contains('unit')) {
      setMsg('「大框／小框」只用在彩色標題框上（例如「哥哥姐姐」）', false);
      return;
    }
    var pr = BOX_PRESETS[kind];
    /* 大框 / 小框：換 class，但同時把 CSS 寫成 inline，避免被全域樣式蓋掉 */
    var cl = t0.el.className.replace(/\bsm\b/g, '').replace(/\s+/g, ' ').trim();
    if (kind === 'sm') cl = cl + ' sm';
    t0.el.className = cl;
    applyStyles(t0.sel, pr.styles, null);
    setMsg('已套用「' + pr.name + '」→ ' + t0.name + '（記得按儲存）', true);
  }

  function setSizeProp(prop, val, unit) {
    var t0 = ensureTarget();
    if (!t0) return;
    val = String(val).trim();
    if (val === '') {
      var st0 = {}; try { st0 = JSON.parse(EDIT.state) || {}; } catch (e) { st0 = {}; }
      if (st0[t0.sel]) delete st0[t0.sel][prop];
      EDIT.state = JSON.stringify(st0);
      if (t0.el && t0.el.style) t0.el.style.removeProperty(prop);
      setMsg('已清除 ' + prop, true);
      markDirty();
      return;
    }
    var px = parseInt(val, 10);
    if (!px || px < 4 || px > 1200) { setMsg('請填 4～1200 的數字', false); return; }
    var o = {}; o[prop] = px + (unit || 'px');
    applyStyles(t0.sel, o, null);
    setMsg(t0.name + '：' + (prop === 'width' ? '寬' : prop === 'height' ? '高' : prop) + ' = ' + px + 'px', true);
  }

  function stepFont(d) {
    var t0 = ensureTarget();
    if (!t0) return;
    var cur = t0.el ? parseFloat(getComputedStyle(t0.el).fontSize) : 16;
    var nx = Math.max(8, Math.min(96, Math.round(cur) + d));
    setFontSize(nx);
  }

  function setFontSize(px) {
    var t0 = ensureTarget();
    if (!t0) return;
    px = parseInt(px, 10);
    if (!px || px < 8 || px > 96) { setMsg('字級請填 8～96 之間', false); return; }
    applyStyles(t0.sel, { 'font-size': px + 'px' }, '字級 → ' + px + 'px（' + t0.name + '）');
    if (EDIT.tools && EDIT.tools.fsx) EDIT.tools.fsx.value = px;
  }

  function syncSliders(t) {
    if (!EDIT || !EDIT.tools || !t || !t.style) return;
    var w = parseInt(t.style.width || '0', 10) || Math.round(t.getBoundingClientRect().width);
    var h = parseInt(t.style.height || '0', 10) || Math.round(t.getBoundingClientRect().height);
    var rw = EDIT.tools.rw, rh = EDIT.tools.rh;
    if (rw) { rw.value = Math.min(1200, Math.max(60, w)); EDIT.tools.rwv.textContent = rw.value + 'px'; }
    if (rh) { rh.value = Math.min(200, Math.max(16, h)); EDIT.tools.rhv.textContent = rh.value + 'px'; }
    var fsz = Math.round(parseFloat(getComputedStyle(t).fontSize) || 16);
    if (EDIT.tools.rf) { EDIT.tools.rf.value = Math.min(60, Math.max(10, fsz)); EDIT.tools.rfv.textContent = fsz + 'px'; }
    if (EDIT.tools.fsx) EDIT.tools.fsx.value = fsz;
  }

  function resetFontSize() {
    var t0 = ensureTarget();
    if (!t0) return;
    var st = {}; try { st = JSON.parse(EDIT.state) || {}; } catch (e) { st = {}; }
    delete st[t0.sel];
    EDIT.state = JSON.stringify(st);
    var t = (t0.el && t0.el.style) ? t0.el : resolveEl(t0.sel);
    if (t && t.style) {
      ['font-size', 'width', 'height', 'padding', 'line-height', 'border-radius'].forEach(function (k) {
        t.style.removeProperty(k);
      });
      t.removeAttribute('style');
    }
    EDIT.fsTarget = null;
    markSelEl(null);
    setMsg('已還原這個區塊的大小（記得按儲存）', true);
    markDirty();
  }

  /* ---------- 連結小視窗（2026-12-01 孝瓏：一條橫線；站內可打字搜尋，右邊才有取消連結） ---------- */
  function normalizeUrl(u) {
    u = (u || '').trim();
    if (!u) return '';
    if (/^(https?:|mailto:|\/|#|\.\.?\/)/i.test(u)) return u;
    return 'https://' + u;
  }
  function openLinkPop(target, selText, href0) {
    closePop();
    var pop = el('div', 'u4ie-pop');
    /* 2026-12-01 孝瓏：打字框上面那行文字不要了（標題整條移除） */

    var line = el('div', 'u4ie-line');
    var inp = document.createElement('input');
    inp.type = 'text'; inp.value = href0 || '';
    inp.placeholder = '打字搜尋站內頁面，或貼外部網址 https://…';
    line.appendChild(inp);

    var ok = el('button', 'u4ie-pok', '✏️');
    ok.type = 'button';
    ok.title = '套用這個連結';
    ok.setAttribute('aria-label', '套用');
    line.appendChild(ok);

    /* 右邊才有「取消連結」 */
    var hasLink = !!(target && (target.tagName === 'A' || (target.closest && target.closest('a')) || href0));
    var del = el('button', 'u4ie-pdel', '🗑');
    del.type = 'button';
    del.title = '取消這段文字的連結（文字保留）';
    del.setAttribute('aria-label', '取消連結');
    if (!hasLink) { del.classList.add('u4ie-off'); del.disabled = true; }
    else del.onclick = function () { closePop(); toolUnlink(); };
    line.appendChild(del);
    pop.appendChild(line);

    /* 2026-12-01 孝瓏：「打字框下面的那行字不要了」→ 說明文字整條移除，只留載入中／讀取失敗的例外提示 */
    /* 2026-12-01 孝瓏：「站內清單讀不到那行字就不用了」→ hint 整條不建立，任何狀態都不顯示 */
    var hint = null;
    var sug = el('ul', 'u4ie-sug');
    pop.appendChild(sug);
    function setHint(msg) { /* 停用：不顯示任何提示文字 */ }
    function baseHint() { setHint(''); }
    baseHint();

    document.body.appendChild(pop);
    /* 2026-12-01 孝瓏：加連結的框要出現在「被選取的文字」下面（不是工具列下面） */
    function placePop() {
      var pw = pop.offsetWidth, ph = pop.offsetHeight;
      var vw = window.innerWidth, vh = window.innerHeight;
      var barH = (EDIT.bar && EDIT.bar.getBoundingClientRect().height) || 0;
      var r = null;
      try {
        var s = window.getSelection();
        if (s && s.rangeCount && !s.getRangeAt(0).collapsed) r = s.getRangeAt(0).getBoundingClientRect();
      } catch (e) { r = null; }
      if (!r || (!r.width && !r.height)) {
        var tEl = (target && target.nodeType === 1) ? target : (target && target.parentElement) || null;
        if (tEl) r = tEl.getBoundingClientRect();
      }
      var left, top;
      if (r && (r.width || r.height)) {
        /* 水平：對齊選取文字的開頭，超出畫面就往左收回 */
        left = Math.min(r.left, vw - pw - 12);
        if (left < 12) left = 12;
        top = r.bottom + 6;                       /* 選取文字的下面 */
        /* 下面空間不夠 → 才翻到上面 */
        if (top + ph > vh - 12) {
          var up = r.top - ph - 6;
          top = (up >= barH + 6) ? up : Math.max(barH + 6, vh - ph - 12);
        }
        if (top < barH + 6) top = barH + 6;
      } else {
        left = Math.max(12, Math.min(vw - pw - 12, (vw - pw) / 2));
        top = barH + 8;
      }
      pop.style.left = left + 'px';
      pop.style.top = top + 'px';
    }
    placePop();
    /* 捲動／視窗縮放時跟著選取文字跑 */
    function rePlace() { if (EDIT && EDIT.pop === pop) placePop(); }
    window.addEventListener('scroll', rePlace, true);
    window.addEventListener('resize', rePlace);
    EDIT.popUn = rePlace;
    pop.addEventListener('mousedown', function (ev) { ev.stopPropagation(); });
    inp.addEventListener('focus', function () { setTimeout(rePlace, 0); });
    inp.focus();

    /* ---- 站內頁面索引（打字搜尋） ---- */
    var site = EDIT.siteIndex || null;   /* [{url,label,sub}] */
    var loading = false;
    function ensureIndex(cb) {
      if (site) return cb(site);
      if (loading) return;
      loading = true;
      setHint('正在讀取站內頁面清單…');
      fetch(LOCAL_BASE + '/siteindex', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          loading = false;
          if (j && j.items) { site = EDIT.siteIndex = j.items; baseHint(); cb(site); }
          else setHint('站內清單讀不到（仍可直接貼網址）');
        })
        .catch(function () { loading = false; setHint('站內清單讀不到（仍可直接貼網址）'); });
    }

    var items = [], active = -1;
    function renderSug(list) {
      sug.innerHTML = '';
      items = list || []; active = -1;
      items.slice(0, 30).forEach(function (it, i) {
        var li = el('li', null, it.label || it.url);
        if (it.sub) li.appendChild(el('span', 'u4ie-su', it.sub));
        li.dataset.i = String(i);
        li.onmousedown = function (ev) { ev.preventDefault(); choose(i); };
        sug.appendChild(li);
      });
    }
    function moveActive(d) {
      if (!items.length) return;
      active = (active + d + items.length) % items.length;
      [].slice.call(sug.children).forEach(function (li, i) { li.classList.toggle('on', i === active); });
      var on = sug.children[active];
      if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
    }
    function choose(i) {
      var it = items[i]; if (!it) return;
      var u = it.url;
      closePop();
      applyLink(target, selText, u);
    }

    function q() {
      var t = inp.value.trim();
      /* 看起來是網址 → 不用搜尋 */
      if (/^(https?:|mailto:|\/|#|\.\.?\/)/i.test(t) || (!t)) { renderSug([]); return; }
      ensureIndex(function (list) {
        var tl = t.toLowerCase();
        var hits = list.filter(function (it) {
          return (it.label || '').toLowerCase().indexOf(tl) >= 0 ||
                 (it.url || '').toLowerCase().indexOf(tl) >= 0 ||
                 (it.sub || '').toLowerCase().indexOf(tl) >= 0;
        });
        renderSug(hits);
      });
    }

    ok.onclick = function () {
      var v = inp.value.trim();
      /* 有選到建議項 → 用它 */
      if (active >= 0 && items[active]) { choose(active); return; }
      if (!v) { closePop(); return; }
      var url = normalizeUrl(v);
      closePop();
      applyLink(target, selText, url);
    };

    inp.addEventListener('input', q);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); moveActive(1); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); moveActive(-1); return; }
      if (e.key === 'Enter') { e.preventDefault(); ok.click(); return; }
      if (e.key === 'Escape') closePop();
    });

    /* 開窗就預載清單（打字才有得選） */
    ensureIndex(function () { if (inp.value.trim()) q(); });

    EDIT.pop = pop;
  }
  function closePop() {
    if (EDIT && EDIT.popUn) {
      window.removeEventListener('scroll', EDIT.popUn, true);
      window.removeEventListener('resize', EDIT.popUn);
      EDIT.popUn = null;
    }
    if (EDIT && EDIT.pop) { EDIT.pop.remove(); EDIT.pop = null; }
  }

  function applyLink(target, selText, url) {
    var sel = window.getSelection();
    if (target.tagName === 'A') {
      /* 既有連結 → 只改 href */
      if (url) target.setAttribute('href', url);
      else toolUnlink();
      markDirty(); snapshot(); return;
    }
    if (selText && sel && sel.rangeCount) {
      try {
        if (url) {
          var r = sel.getRangeAt(0);
          var a = document.createElement('a');
          a.setAttribute('href', url);
          if (/^https?:/i.test(url)) { a.target = '_blank'; a.rel = 'noopener'; }
          a.appendChild(r.extractContents());
          r.insertNode(a);
        }
      } catch (e) {}
    } else {
      setMsg('請先用滑鼠選取要變成連結的文字，再按「連結」', false);
    }
    markDirty(); snapshot();
  }

  /* ---------- 建立每一行（無右側按鈕） ---------- */
  function liToRow(li) {
    var row = el('div', 'u4ie-urow');
    var main = el('div', 'u4ie-main');
    var a = li.querySelector('a:not(.same)');
    var lbl = li.querySelector('.lbl');
    var same = li.querySelector('a.same');
    if (a) {
      if (lbl && a.contains(lbl)) {
        var aclone = a.cloneNode(true);
        var l2 = aclone.querySelector('.lbl');
        if (l2) l2.remove();
        var nameTxt = (aclone.textContent || '').replace(/\s+/g, ' ').trim();
        /* 保留 <a> 本身（可直接在連結文字上改） */
        var a2 = document.createElement('a');
        var h = a.getAttribute('href') || '';
        if (h) a2.setAttribute('href', h);
        if (a.getAttribute('target')) a2.setAttribute('target', a.getAttribute('target'));
        if (a.getAttribute('rel')) a2.setAttribute('rel', a.getAttribute('rel'));
        a2.textContent = nameTxt;
        main.appendChild(ce(a2));
        main.appendChild(el('span', 'lbl', (lbl.textContent || '').trim()));
      } else {
        main.appendChild(ce(a.cloneNode(true)));
        if (lbl) main.appendChild(el('span', 'lbl', (lbl.textContent || '').trim()));
      }
    } else {
      main.appendChild(ce(el('span', null, (li.textContent || '').trim())));
    }
    ce(main);
    row.appendChild(main);
    row._same = same ? same.getAttribute('href') : '';
    return row;
  }

  function bindRows() {
    [].slice.call(document.querySelectorAll('.u4ie-main')).forEach(function (m) {
      if (m._u4bound) return;
      m._u4bound = 1;
      ce(m);
      [].slice.call(m.querySelectorAll('a')).forEach(function (x) { ce(x); });
    });
    refreshTools();
  }

  function buildUsageBlock(ul) {
    var box = el('div', 'u4ie-ubox');
    var rows = el('div', 'u4ie-rows');
    [].slice.call(ul.querySelectorAll(':scope > li')).forEach(function (li) {
      if (li.querySelector('a[href]')) rows.appendChild(liToRow(li));
    });
    if (!rows.children.length) rows.appendChild(liToRow(el('li', null, '')));
    box.appendChild(rows);
    ul.style.display = 'none';
    ul.parentNode.insertBefore(box, ul);
    return { box: box, ul: ul, rows: rows };
  }

  function blockToHtml(b) {
    var out = [];
    var rowOfMain = function (main) {
      var n = main;
      while (n && n !== b.box && !(n.classList && n.classList.contains('u4ie-urow'))) n = n.parentNode;
      return (n && n.classList && n.classList.contains('u4ie-urow')) ? n : null;
    };
    /* 2026-12-01 孝瓏：一個外框可以有多行 → 逐行取 `.u4ie-main`（或整行可編輯節點）再拆成 <li> */
    var mains = [].slice.call(b.box.querySelectorAll('.u4ie-main'));
    /* 大標題行（h1）也當一筆，但保留它的 HTML 格式 */
    var h1El = b.box.querySelector('.u4ie-h1wrap h1');
    if (h1El) {
      var h1html = (h1El.innerHTML || '').trim();
      if (h1html) {
        var wrap = h1El.cloneNode(true);          /* <h1 class=…> 整包帶格式 */
        out.push('<li class="u4ie-li-h1">' + wrap.outerHTML + '</li>');
      }
    }
    if (!mains.length) {
      [].slice.call(b.box.querySelectorAll('[contenteditable="true"]')).forEach(function (n) {
        if (n.classList.contains('u4ie-main')) return;
        n._u4main = 1;
      });
      mains = [].slice.call(b.box.querySelectorAll('[data-u4main="1"], [contenteditable="true"]'));
    }
    mains.forEach(function (main) {
      var row = rowOfMain(main);
      var inner = htmlOf(main).replace(/^(<br\s*\/?>)+|(<br\s*\/?>)+$/gi, '').trim();
      if (!inner) return;
      /* 多行內容（按 Enter 產生）→ 拆成多筆 */
      var parts = inner.split(/<br\s*\/?>/i).map(function (x) { return x.trim(); }).filter(Boolean);
      if (parts.length > 1 && inner.indexOf('<ul') < 0) {
        parts.forEach(function (p1) { pushLi(p1, row, main); });
        return;
      }
      pushLi(inner, row, main);
    });
    function pushLi(inner, row, main) {
      var label = '';
      var lblEl = main.querySelector ? main.querySelector('.lbl') : null;
      if (lblEl) {
        label = (lblEl.textContent || '').replace(/^（|）$/g, '').trim();
        if (inner.indexOf(lblEl.outerHTML) >= 0) inner = inner.replace(lblEl.outerHTML, '');
      } else {
        var m2 = inner.match(/（([^（）]*)）\s*$/);
        if (m2) { label = m2[1]; inner = inner.slice(0, m2.index).trim(); }
      }
      inner = inner.replace(/<span class="lbl">.*?<\/span>/g, '');
      var html = '<li>' + inner + (label ? '<span class="lbl">（' + label + '）</span>' : '');
      if (row && row._same) {
        html += '<a class="same" href="' + row._same + '" title="查看同曲" ' +
                'style="margin-left:6px;font-size:15px;line-height:1;color:#8a97a8;text-decoration:none">↗</a>';
      }
      html += '</li>';
      out.push(html);
    }
    return out.length ? '<ul class="entries">' + out.join('') + '</ul>' : '';
  }

  /* ---------- 曲目頁：使用作品段落 ---------- */
  function buildTrackUsage() {
    var card = document.querySelector('.album-card');
    if (!card) return null;
    var ps = [].slice.call(card.querySelectorAll('p.use, p.has-no-use'));
    var box = el('div', 'u4ie-ubox');
    var rows = el('div', 'u4ie-rows');
    ps.forEach(function (p) {
      if (p.classList.contains('has-no-use')) return;
      /* 2026-12-01 孝瓏：一本作品一行、不要每行一個框 → 同一個 .u4ie-main 內用 <div> 分行 */
      rows.appendChild(ce(el('div', 'u4ie-main')));
      var main = rows.lastChild;
      main.innerHTML = (p.innerHTML || '').replace(/^\s+|\s+$/g, '');
      [].slice.call(main.children).forEach(function (ch) {
        if (/^(DIV|P)$/.test(ch.tagName)) ch.style.margin = '0';
      });
    });
    if (!rows.children.length) rows.appendChild(ce(el('div', 'u4ie-main')));
    /* 2026-12-01 孝瓏：「大標題框也要在文字框裡，雖然格式和其他文字不同」
       → 把 .album-card 的 h1 搬進同一個藍框最上面（保留 h1 原格式），離開編輯再搬回原位 */
    var h1 = card.querySelector('h1');
    if (h1) {
      var h1host = el('div', 'u4ie-h1wrap');
      if (h1.parentNode) h1.parentNode.insertBefore(h1host, h1);
      h1host.appendChild(h1);
      rows.insertBefore(h1host, rows.firstChild);
      box._h1 = h1; box._h1wrap = h1host;
      box._h1origin = h1host.previousSibling || null;   /* 原位置前的節點，離開時插回去 */
      box._h1parent = h1host.parentNode || null;
      if (EDIT) EDIT.h1InBox = true;
    }
    box.appendChild(rows);
    var host = (ps[0] && ps[0].parentNode) || card;
    host.appendChild(box);
    ps.forEach(function (p) { p.style.display = 'none'; });
    return { box: box, rows: rows, ps: ps };
  }

  /* ---------- 工具列啟用狀態 ---------- */
  function setOff(btn, off) { if (!btn) return; btn.classList.toggle('u4ie-off', !!off); }
  function refreshTools() {
    if (!EDIT || !EDIT.tools) return;
    var cur = curEditable();
    var row = rowOf(cur);
    var inProg = !!(cur && blockOf(cur));
    setOff(EDIT.tools.link, !cur);
    setOff(EDIT.tools.del, !row);
    setOff(EDIT.tools.above, !(inProg || (EDIT.blocks && EDIT.blocks.length)));
    setOff(EDIT.tools.below, !(inProg || (EDIT.blocks && EDIT.blocks.length)));
    setOff(EDIT.tools.find, !row);
    setOff(EDIT.tools.undo, HIST.length < 2);
    setOff(EDIT.tools.redo, !FUT.length);
  }

  /* ---------- 進入／離開 ---------- */
  function enterEditor() {
    if (EDIT) return;
    EDIT = { msg: null, blocks: [], trackBox: null, h1: null, artist: null, bar: null, pop: null, tools: {} };
    document.body.classList.add('u4ie-mode');

    var h1 = document.querySelector('.album-card h1') || document.querySelector('h1');
    if (h1) { ce(h1); EDIT.h1 = h1; }
    var a = document.querySelector('.album-card .albumartist, .album-card .artist, .album-card .creator, .album-card .composer');
    if (a) { ce(a); EDIT.artist = a; }

    var uls = [].slice.call(document.querySelectorAll('.album-card ul.entries'));
    var isProgram = uls.some(function (u) { return u.querySelector('li a[href]'); });
    if (!isProgram && uls.length > 1) isProgram = true;   /* 多份清單 → 依段落（標題框）分組 */
    if (isProgram) {
      uls.forEach(function (ul) {
        var b = buildUsageBlock(ul);
        /* 2026-12-01 孝瓏：「大標題框也要在文字框裡」→ 把緊鄰的清單所屬 .unit 標題搬進同一個藍框 */
        var prev = ul.previousElementSibling;
        while (prev && (prev.classList.contains('u4ie-ubox') || (prev.tagName === 'UL' && prev.style.display === 'none'))) prev = prev.previousElementSibling;
        if (prev && prev.classList.contains('unit')) {
          b.box._unit = prev;
          b.box._unitOrigin = prev.nextSibling && prev.nextSibling !== ul ? prev.nextSibling : null;
          b.box._unitParent = prev.parentNode;
          prev.parentNode.insertBefore(b.box, prev);
          b.box.insertBefore(prev, b.box.firstChild);
          prev.style.display = '';
        }
        EDIT.blocks.push(b);
      });
    } else EDIT.trackBox = buildTrackUsage();

    /* 2026-12-01 孝瓏：「頁面的標題要在原來的地方」→ h1 不搬進藍框，留在 album-card 原位（仍可編輯） */
    var cardEl = document.querySelector('.album-card');
    if (cardEl) {
      var h1m = cardEl.querySelector('h1');
      if (h1m) { ce(h1m); EDIT.h1 = h1m; }
    }

    bindRows();

    /* ===== 工具列 ===== */
    var bar = el('div', 'u4ie-bar');

    /* v31：r1 只留標題圖示；「連結／復原／重做」在下面併進 rfs（小卡片只留有用的按鈕） */
    var r1 = el('div', 'u4ie-row');
    r1.appendChild(el('span', 'u4ie-title', '✏️'));
    var t = EDIT.tools;
    EDIT.state = '{}';
    t.link = ubtn('🔗 連結', '為選取的文字加連結 (Ctrl+K)；站內可打字搜尋', toolLink);
    r1.appendChild(t.link);
    r1.appendChild(el('span', 'u4ie-sep'));
    t.above = ubtn('＋ 上方新增一行', '在游標那一行前面新增一行', function () { toolAddRow('before'); });
    t.below = ubtn('＋ 下方新增一行', '在游標那一行後面新增一行', function () { toolAddRow('after'); });
    t.del = ubtn('🗑 刪除這行', '刪掉游標所在的那一行', toolDelRow);
    r1.appendChild(t.above); r1.appendChild(t.below); r1.appendChild(t.del);
    r1.appendChild(el('span', 'u4ie-sep'));
    t.find = ubtn('🔍 用這行找曲目', '拿這行曲名開啟站內搜尋', toolFindTrack);
    r1.appendChild(t.find);
    r1.appendChild(el('span', 'u4ie-sep'));
    t.undo = ubtn('↩ 復原', '復原上一步 (Ctrl+Z)', undo);
    t.redo = ubtn('↪ 重做', '重做 (Ctrl+Y)', redo);
    r1.appendChild(t.undo); r1.appendChild(t.redo);
    bar.appendChild(r1);

    /* ===== 第二排：框／字級調節器 ===== */
    /* ===== 2026-12-01 v31 孝瓏：工具列要「小卡片、貼在文字框上方」=====
       原本寬高滑桿、A−/A＋、套用 px、說明、第二排提示字太佔空間（三排 → 卡片高 123px，蓋住影片）
       → 只留：大框／小框、字級數字、還原大小、連結、復原、重做；取消／完成／儲存並上線。 */
    var rfs = el('div', 'u4ie-row u4ie-fs');
    rfs.appendChild(el('span', 'u4ie-fsl', '框大小：'));
    t.boxLg = ubtn('▭ 大框', '把點到的彩色標題框換成大框（大字、大內距）', function () { useBoxPreset('lg'); });
    t.boxSm = ubtn('▬ 小框', '把點到的彩色標題框換成小框（小字、小內距）', function () { useBoxPreset('sm'); });
    rfs.appendChild(t.boxLg); rfs.appendChild(t.boxSm);

    rfs.appendChild(el('span', 'u4ie-sep'));
    /* 字級：只留數字框（改數字就套用） */
    var fsx = document.createElement('input');
    fsx.type = 'text'; fsx.className = 'u4ie-fsx'; fsx.placeholder = '字級'; fsx.title = '字級（例：18，改了就套用）'; fsx.value = '';
    fsx.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); setFontSize(fsx.value); }
    });
    fsx.addEventListener('change', function () { setFontSize(fsx.value); });
    rfs.appendChild(fsx);
    t.fsx = fsx;
    rfs.appendChild(ubtn('↺ 還原大小', '把這個區塊的框與字級還原成網站預設', resetFontSize));
    t.rw = null; t.rh = null; t.rf = null;
    /* v31：把 r1 的「✏️ / 連結 / 復原 / 重做」併進同一排（r1 移除） */
    (function () {
      var ic = el('span', 'u4ie-title', '✏️');
      rfs.insertBefore(ic, rfs.firstChild);
      rfs.insertBefore(el('span', 'u4ie-sep'), ic.nextSibling);
    })();
    rfs.appendChild(el('span', 'u4ie-sep'));
    rfs.appendChild(t.link);
    rfs.appendChild(t.undo);
    rfs.appendChild(t.redo);
    r1.remove();
    bar.classList.add('u4ie-compact');

    bar.appendChild(rfs);

    var r2 = el('div', 'u4ie-row');
    var sp = el('div', 'u4ie-sp');
    var msg = el('span', 'u4ie-msg');
    var cancel = el('button', 'u4ie-cancel', '取消');
    cancel.type = 'button'; cancel.onclick = function () { exitEditor(true); };
    var done = el('button', 'u4ie-done', '完成編輯');
    done.type = 'button'; done.onclick = function () { exitEditor(true); };
    var save = el('button', 'u4ie-save', '💾 儲存並上線');
    save.type = 'button'; save.onclick = function () { doSave(save); };
    sp.appendChild(msg); sp.appendChild(cancel); sp.appendChild(done); sp.appendChild(save);
    r2.appendChild(sp);
    bar.appendChild(r2);

    bar.classList.add('u4ie-float');
    document.body.appendChild(bar);
    EDIT.msg = msg; EDIT.bar = bar;

    /* ===== 2026-12-01 v31 孝瓏：「工具列應該在文字框上」=====
       → 把「正在編輯的第一個文字框」外包一層 .u4ie-anchorbox，
         工具列用 absolute 定位貼在框的正上方（同左緣、間距 8px），框不會被蓋到；
         框捲出視窗頂端時，工具列才改成 fixed 夾在視窗內。 */
    EDIT.getAnchor = function () {
      var blocks = EDIT.blocks || [];
      for (var i = 0; i < blocks.length; i++) {
        var b = blocks[i];
        if (b && b.box && document.body.contains(b.box) && b.box.offsetParent !== null) return b.box;
      }
      if (EDIT.trackBox && EDIT.trackBox.box && document.body.contains(EDIT.trackBox.box)) return EDIT.trackBox.box;
      return null;
    };
    /* ===== v32 孝瓏：「工具列要緊貼文字框，而且文字框要相連（不要遇到標題框就分開）」=====
       → 不再把單一藍框包一層（那會讓每段各自獨立、中間被 .blankline 撐開），改成：
         ① 工具列 absolute 貼在「整組文字框」的頂端：藍框往外張 12px、第一排文字往上收 12px → margin-bottom:0 + bottom:100% → 零間隙
         ② 整組文字框合成一條：幫每個藍框標記 .u4ie-bxstart / .u4ie-bxend（含中間的 .unit 標題與 .blankline 間隔），
            由 JS 量「框與框之間」的實際空隙，把上一段往下延伸、下一段往上延伸，中間完全密合
         ③ 離開編輯 → 標記與 padding 全清掉，版面還原 */
    EDIT.groupEnds = [];
    EDIT.markEnds = function () {
      var blocks = EDIT.blocks || [];
      (EDIT.groupEnds || []).forEach(function (b) { b.classList.remove('u4ie-bxstart', 'u4ie-bxend'); });
      EDIT.groupEnds = [];
      EDIT.groupBoxes = [];
      blocks.forEach(function (b) {
        var bx = b && b.box; if (!bx) return;
        bx.classList.add('u4ie-bxstart', 'u4ie-bxend');
        EDIT.groupEnds.push(bx);
        EDIT.groupBoxes.push(bx);
      });
      (EDIT.groupEnds || []).forEach(function (bx) {
        var ub = bx.parentNode;
        while (ub && ub !== document.body && ub.children.length === 1 && !ub.classList.contains('u4ie-anchorbox')) {
          ub.classList.add('u4ie-bxend');
          EDIT.groupEnds.push(ub);
          ub = ub.parentNode;
        }
      });
      if (!EDIT.groupEnds.length) return;
      if (!EDIT.chainStyle) {
        var stEl = document.createElement('style');
        stEl.id = 'u4ie-chain';
        stEl.textContent = '';
        (document.head || document.documentElement).appendChild(stEl);
        EDIT.chainStyle = stEl;
      }
      /* 框線往外張（border-box：padding 讓框線離開文字；負 margin 把多出來的高度收回，版面位移 0）
         上下各 20px：剛好蓋掉框與框之間的 .blankline（1.7em≈27px）→ 相鄰框線只能差 1px（兩條 2px 線相鄰） */
      EDIT.chainStyle.textContent = '.u4ie-bxstart{padding-top:12px!important;margin-top:calc(-8px - 12px)!important}'
        + '.u4ie-bxend{padding-bottom:12px!important;margin-bottom:calc(-8px - 12px)!important}';
    };
    EDIT.attachBar = function () {
      var barEl = EDIT.bar;
      var first = EDIT.groupEnds && EDIT.groupEnds[0];
      if (!barEl || !first || !first.parentNode) return;
      if (barEl._first !== first || barEl.parentNode !== document.body) {
        document.body.appendChild(barEl);
        barEl._first = first;
      }
      barEl.classList.add('u4ie-inbox');
      EDIT.placeBar();
    };
    EDIT.placeBar = function () {
      var barEl = EDIT.bar; if (!barEl) return;
      var first = barEl._first; if (!first) return;
      var h = barEl.offsetHeight || 60;
      var sx = window.pageXOffset || document.documentElement.scrollLeft || 0;
      var sy = window.pageYOffset || document.documentElement.scrollTop || 0;
      var group = (EDIT.groupBoxes && EDIT.groupBoxes.length) ? EDIT.groupBoxes
                : ((EDIT.groupEnds && EDIT.groupEnds.length) ? EDIT.groupEnds : [first]);
      var i, r, rects = [];
      for (i = 0; i < group.length; i++) { rects.push(group[i].getBoundingClientRect()); }
      var ovL = document.getElementById('u4ie-ovl');
      if (!ovL) {
        ovL = document.createElement('div'); ovL.id = 'u4ie-ovl';
        ovL.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:10001';
        (document.body || document.documentElement).appendChild(ovL);
      }
      EDIT.overlay = ovL;
      /* 一條連續藍框：最上段頂端 → 最下段底端（左右取最外） */
      var L = Infinity, R = -Infinity, T = Infinity, B = -Infinity;
      for (i = 0; i < rects.length; i++) {
        L = Math.min(L, rects[i].left); R = Math.max(R, rects[i].right);
        T = Math.min(T, rects[i].top); B = Math.max(B, rects[i].bottom);
      }
      if (!isFinite(L)) { ovL.innerHTML = ''; return; }
      ovL.innerHTML = '<div style="position:absolute;left:' + (L + sx) + 'px;top:' + (T + sy) + 'px;width:' + (R - L) + 'px;height:' + (B - T) + 'px;border:2px solid #3b8ef0;pointer-events:none"></div>';
      /* 工具列緊貼框線正上方（frame top-2 再往上 h → 零間隙） */
      if (T < h + 10 && sy > 40) {
        barEl.classList.add('u4ie-overlay');
        barEl.style.setProperty('position', 'fixed', 'important');
        barEl.style.setProperty('left', Math.max(8, Math.min(L, Math.max(8, window.innerWidth - (barEl.offsetWidth || 360) - 8))) + 'px', 'important');
        barEl.style.setProperty('top', '6px', 'important');
      } else {
        barEl.classList.remove('u4ie-overlay');
        barEl.style.setProperty('position', 'absolute', 'important');
        barEl.style.setProperty('left', (L + sx) + 'px', 'important');
        barEl.style.setProperty('top', (T + sy - h - 2) + 'px', 'important');
      }
      barEl.style.setProperty('bottom', 'auto', 'important');
    };
    window.addEventListener('scroll', EDIT.placeBar, true);
    window.addEventListener('resize', EDIT.placeBar);
    EDIT.markEnds();
    EDIT.placeBar();

    var top = el('button', 'u4ie-top', '↑');
    top.type = 'button'; top.title = '回到頁首';
    top.onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };
    document.body.appendChild(top);
    EDIT.topBtn = top;

    /* 讓內容不被工具列蓋住：把工具列掛到文字框上方 */
    function fitPad() { document.body.style.paddingTop = '0px'; EDIT.markEnds(); EDIT.attachBar(); }
    fitPad();
    window.addEventListener('resize', fitPad);
    EDIT.fitPad = fitPad;

    /* 游標追蹤 + 快捷鍵 */
    EDIT.pickHandler = function (ev) {
      var x = ev.target;
      if (!x || !x.nodeType || EDIT.bar.contains(x)) return;
      var cand = null;
      if (x.tagName === 'H1' || (x.closest && (x.closest('.unit') || x.closest('.crumb') || x.closest('h2,h3,h4')))) {
        cand = x.nodeType === 1 ? x : x.parentElement;
      }
      if (!cand && x.closest && !x.closest('.u4ie-ubox')) {
        var t = x.closest('.album-card *');
        if (t && !x.isContentEditable) cand = t;
      }
      EDIT.lastPick = cand || null;
      markSelEl(cand || (EDIT.fsTarget && EDIT.fsTarget.el));
      refreshTools();
      if (EDIT.placeBar) EDIT.placeBar();
    };
    document.addEventListener('mousedown', EDIT.pickHandler, true);
    document.addEventListener('selectionchange', refreshTools);
    document.addEventListener('focusin', refreshTools);
    EDIT.keyHandler = function (ev) {
      var meta = ev.ctrlKey || ev.metaKey;
      if (meta && ev.key.toLowerCase() === 'k') { ev.preventDefault(); toolLink(); }
      else if (meta && ev.key.toLowerCase() === 'z' && !ev.shiftKey) { ev.preventDefault(); undo(); }
      else if (meta && (ev.key.toLowerCase() === 'y' || (ev.key.toLowerCase() === 'z' && ev.shiftKey))) { ev.preventDefault(); redo(); }
    };
    document.addEventListener('keydown', EDIT.keyHandler);

    snapshot();
    refreshTools();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function exitEditor(ask) {
    if (!EDIT) return;
    if (ask && dirty && !confirm('有還沒存的修改，確定離開？')) return;
    closePop();
    if (EDIT.h1) { EDIT.h1.removeAttribute('contenteditable'); EDIT.h1.removeAttribute('data-u4ie'); }
    if (EDIT.artist) { EDIT.artist.removeAttribute('contenteditable'); EDIT.artist.removeAttribute('data-u4ie'); }
    EDIT.blocks.forEach(function (b) {
      var bx = b.box;
      /* 標題框（.unit）搬回框外原位 */
      if (bx && bx._unit && bx._unit.parentNode === bx) {
        var uEl = bx._unit, uHost = bx._unitParent, before = bx._unitOrigin;
        bx.removeChild(uEl);
        if (uHost) {
          try { uHost.insertBefore(uEl, (before && before.parentNode === uHost) ? before : bx); }
          catch (e) { uHost.insertBefore(uEl, bx); }
        }
      }
      /* 大標題（h1）搬回原本位置（框內第一行） */
      if (bx && bx._h1 && bx._h1wrap && bx._h1wrap.parentNode) {
        var hEl = bx._h1, hWrap = bx._h1wrap, hHost = bx._h1parent, hBefore = bx._h1before;
        hWrap.parentNode.removeChild(hWrap);
        if (hHost) {
          try { hHost.insertBefore(hEl, (hBefore && hBefore.parentNode === hHost) ? hBefore : hHost.firstChild); }
          catch (e) { hHost.insertBefore(hEl, hHost.firstChild); }
        }
      }
      var inUl = bx && bx.parentNode === b.ul;
      if (bx && bx.parentNode) bx.parentNode.removeChild(bx);
      b.ul.style.display = inUl ? 'none' : '';
    });
    if (EDIT.trackBox) {
      /* 大標題搬回原本位置（不在藍框裡了） */
      var tb = EDIT.trackBox, bb = tb.box;
      if (bb._h1 && bb._h1wrap && bb._h1wrap.parentNode) {
        bb._h1wrap.parentNode.removeChild(bb._h1wrap);
        var hostP = bb._h1parent;
        var before = (bb._h1origin && bb._h1origin.parentNode === hostP) ? bb._h1origin.nextSibling : null;
        if (hostP) {
          try { hostP.insertBefore(bb._h1, before); }
          catch (e) { hostP.insertBefore(bb._h1, hostP.firstChild); }
        }
      }
      if (bb.parentNode) bb.parentNode.removeChild(bb);
      tb.ps.forEach(function (p) { p.style.display = ''; });
    }
    if (EDIT.topBtn) EDIT.topBtn.remove();
    if (EDIT.bar) EDIT.bar.remove();
    if (EDIT.placeBar) {
      window.removeEventListener('scroll', EDIT.placeBar, true);
      window.removeEventListener('resize', EDIT.placeBar);
    }
    /* 把相連框的標記與延伸樣式全部清掉（版面還原） */
    if (EDIT.chainStyle) { EDIT.chainStyle.textContent = ''; }
    if (EDIT.overlay && EDIT.overlay.parentNode) EDIT.overlay.parentNode.removeChild(EDIT.overlay);
    document.querySelectorAll('.u4ie-bxstart,.u4ie-bxend').forEach(function (e) {
      e.classList.remove('u4ie-bxstart', 'u4ie-bxend');
    });
    if (EDIT.keyHandler) document.removeEventListener('keydown', EDIT.keyHandler);
    if (EDIT.fitPad) window.removeEventListener('resize', EDIT.fitPad);
    if (EDIT.pickHandler) document.removeEventListener('mousedown', EDIT.pickHandler, true);
    document.removeEventListener('selectionchange', refreshTools);
    document.removeEventListener('focusin', refreshTools);
    document.body.classList.remove('u4ie-mode');
    EDIT = null; dirty = false; HIST = []; FUT = [];
    var btn = document.querySelector('.u4ie-btn');
    if (btn) { btn.textContent = '✏️'; }
  }

  function doSave(btn) {
    if (!EDIT) return;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '儲存中…';
    var jobs = [];
    if (EDIT.state && EDIT.state !== '{}') {
      try {
        var _st = JSON.parse(EDIT.state);
        var _items = Object.keys(_st).map(function (k) { return { sel: k, styles: _st[k] }; });
        if (_items.length) jobs.push(post('save_sizes', { items: _items }));
      } catch (e) {}
    }
    if (EDIT.h1) jobs.push(post('save_h1', { html: htmlOf(EDIT.h1) }));
    if (EDIT.artist) jobs.push(post('save_artist_full', { text: EDIT.artist.textContent.trim() }));
    if (EDIT.blocks.length) {
      jobs.push(post('save_usage_all', {
        blocks: EDIT.blocks.map(function (b, i) {
          return { 'data-u4key': 'k' + (i + 1), html: blockToHtml(b) };
        })
      }));
    }
    if (EDIT.trackBox) {
      /* 外框裡除了段落文字，還可能有搬進来的 h1 → 逐個 .u4ie-main 輸出（維持原本 paras 介面） */
      var mains2 = [].slice.call(EDIT.trackBox.rows.querySelectorAll('.u4ie-main'));
      jobs.push(post('save_use_paras', {
        paras: mains2.map(function (m) {
          return htmlOf(m).replace(/^(<br\s*\/?>)+|(<br\s*\/?>)+$/gi, '').trim();
        }).filter(Boolean)
      }));
    }
    if (!jobs.length) { btn.disabled = false; btn.textContent = old; return; }
    Promise.all(jobs.map(function (p) { return p.then(function (d) { return d; }, function (e) { return { error: e.message }; }); }))
      .then(function (rs) {
        var errs = rs.filter(function (r) { return r && r.error; }).map(function (r) { return r.error; });
        if (errs.length) {
          setMsg('部分失敗：' + errs[0], false);
        } else {
          dirty = false;
          setMsg('✅ 已存到你的電腦（' + rs.length + ' 項）', true);
          if (!document.querySelector('.u4ie-push')) {
            var pb = el('button', 'u4ie-push', '🚀 推上線');
            pb.type = 'button';
            pb.onclick = function () {
              pb.disabled = true; pb.textContent = '推送中…';
              fetch(LOCAL_BASE + '/push', { method: 'POST' })
                .then(function (r) { return r.json(); })
                .then(function (d) { setMsg(d.ok ? '🚀 ' + (d.message || '已推上線') : '❌ ' + (d.error || d.message || '推不上去'), !!d.ok); })
                .catch(function () { setMsg('❌ 連不到編輯器', false); })
                .then(function () { pb.disabled = false; pb.textContent = '🚀 推上線'; });
            };
            EDIT.msg.parentNode.insertBefore(pb, EDIT.msg);
          }
        }
      })
      .then(function () { btn.disabled = false; btn.textContent = old; });
  }

  /* ---------- ✏️ 按鈕 ---------- */
  function addButton() {
    if (document.querySelector('.u4ie-btn')) return;
    var b = el('button', 'u4ie-btn', '✏️');
    b.type = 'button';
    b.title = '直接改這一頁的文字（本機編輯器）';
    b.onclick = function () { if (EDIT) { exitEditor(true); } else { enterEditor(); } };
    document.body.appendChild(b);
  }

  function boot() {
    if (!document.querySelector('.album-card')) { document.addEventListener('DOMContentLoaded', function () { boot(); }); return; }
    if (!window.__u4ieV2) { window.__u4ieV2 = V; }
    if (!injectCSS()) { document.addEventListener('DOMContentLoaded', function () { injectCSS(); boot(); }); return; }
    addButton();
  }

  try { window.__U4IE_V2_LOADED = V; } catch (e) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  [400, 1500].forEach(function (t) { setTimeout(boot, t); });
})();
