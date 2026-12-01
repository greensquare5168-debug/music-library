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
  var V = '20261201i';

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
    + '.u4ie-mode [contenteditable="true"]{outline:1px dashed rgba(55,168,110,.55);outline-offset:3px;border-radius:4px;'
    + 'background:#f4fffa;min-height:1.3em;cursor:text}'
    + '.u4ie-mode [contenteditable="true"]:hover{outline-color:#37a86e;background:#effaf4}'
    + '.u4ie-mode [contenteditable="true"]:focus{outline:2px solid #37a86e;background:#fff}'
    + '.u4ie-mode [contenteditable="true"][data-u4ie-cur="1"]{background:#eafaf1}'
    + '.u4ie-mode a[contenteditable="true"]{cursor:text}'
    + '.u4ie-urlpill{display:none}'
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
    + '.u4ie-pop .u4ie-line .u4ie-pok{background:#0f7a4a;border-color:#0f7a4a;color:#fff}'
    + '.u4ie-pop .u4ie-line .u4ie-pdel{background:#fff;border-color:#f3c0bb;color:#b42318}'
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
    pop.appendChild(el('div', 'u4ie-ph', selText ? '為「' + selText.slice(0, 24) + '」加連結' : '這一行的連結'));

    var line = el('div', 'u4ie-line');
    var inp = document.createElement('input');
    inp.type = 'text'; inp.value = href0 || '';
    inp.placeholder = '打字搜尋站內頁面，或貼外部網址 https://…';
    line.appendChild(inp);

    var ok = el('button', 'u4ie-pok', '套用');
    ok.type = 'button';
    line.appendChild(ok);

    /* 右邊才有「取消連結」 */
    var hasLink = !!(target && (target.tagName === 'A' || (target.closest && target.closest('a')) || href0));
    var del = el('button', 'u4ie-pdel', '取消連結');
    del.type = 'button';
    if (!hasLink) { del.classList.add('u4ie-off'); del.disabled = true; }
    else del.onclick = function () { closePop(); toolUnlink(); };
    line.appendChild(del);
    pop.appendChild(line);

    var hint = el('div', 'u4ie-hint', '');
    pop.appendChild(hint);
    var sug = el('ul', 'u4ie-sug');
    pop.appendChild(sug);
    function baseHint() {
      hint.textContent = hasLink
        ? '打字搜尋站內頁面，或貼外部網址（例：https://…）；右邊可取消連結'
        : '打字搜尋站內頁面，或貼外部網址（例：https://…）';
    }
    baseHint();

    document.body.appendChild(pop);
    var barRect = EDIT.bar.getBoundingClientRect();
    pop.style.left = Math.max(12, Math.min(window.innerWidth - pop.offsetWidth - 12, barRect.left + 240)) + 'px';
    pop.style.top = (barRect.height + 8) + 'px';
    inp.focus();

    /* ---- 站內頁面索引（打字搜尋） ---- */
    var site = EDIT.siteIndex || null;   /* [{url,label,sub}] */
    var loading = false;
    function ensureIndex(cb) {
      if (site) return cb(site);
      if (loading) return;
      loading = true;
      hint.textContent = '正在讀取站內頁面清單…';
      fetch(LOCAL_BASE + '/siteindex', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          loading = false;
          if (j && j.items) { site = EDIT.siteIndex = j.items; baseHint(); cb(site); }
          else hint.textContent = '站內清單讀不到（仍可直接貼網址）';
        })
        .catch(function () { loading = false; hint.textContent = '站內清單讀不到（仍可直接貼網址）'; });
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
  function closePop() { if (EDIT && EDIT.pop) { EDIT.pop.remove(); EDIT.pop = null; } }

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
    [].slice.call(b.rows.children).forEach(function (row) {
      var main = row.querySelector('.u4ie-main');
      var inner = htmlOf(main).replace(/^(<br\s*\/?>)+|(<br\s*\/?>)+$/gi, '').trim();
      if (!inner) return;
      /* 現況：曲名已是 <a>（有連結）或純文字；括號在外部 .lbl */
      var label = '';
      var lblEl = main.querySelector('.lbl');
      if (lblEl) {
        label = (lblEl.textContent || '').replace(/^（|）$/g, '').trim();
        if (inner.indexOf(lblEl.outerHTML) >= 0) inner = inner.replace(lblEl.outerHTML, '');
      } else {
        var m2 = inner.match(/（([^（）]*)）\s*$/);
        if (m2) { label = m2[1]; inner = inner.slice(0, m2.index).trim(); }
      }
      inner = inner.replace(/<span class="lbl">.*?<\/span>/g, '');
      var html = '<li>' + inner + (label ? '<span class="lbl">（' + label + '）</span>' : '');
      if (row._same) {
        html += '<a class="same" href="' + row._same + '" title="查看同曲" ' +
                'style="margin-left:6px;font-size:15px;line-height:1;color:#8a97a8;text-decoration:none">↗</a>';
      }
      html += '</li>';
      out.push(html);
    });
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
      var row = el('div', 'u4ie-urow');
      var main = ce(el('div', 'u4ie-main'));
      main.innerHTML = p.innerHTML;
      row.appendChild(main);
      rows.appendChild(row);
    });
    if (!rows.children.length) {
      var r0 = el('div', 'u4ie-urow');
      r0.appendChild(ce(el('div', 'u4ie-main')));
      rows.appendChild(r0);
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
    if (isProgram) uls.forEach(function (ul) { EDIT.blocks.push(buildUsageBlock(ul)); });
    else EDIT.trackBox = buildTrackUsage();

    bindRows();

    /* ===== 工具列 ===== */
    var bar = el('div', 'u4ie-bar');

    var r1 = el('div', 'u4ie-row');
    r1.appendChild(el('span', 'u4ie-title', '✏️ 網站編輯器'));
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
    var rfs = el('div', 'u4ie-row u4ie-fs');
    rfs.appendChild(el('span', 'u4ie-fsl', '框大小：'));
    t.boxLg = ubtn('▭ 大框', '把點到的彩色標題框換成大框（大字、大內距）', function () { useBoxPreset('lg'); });
    t.boxSm = ubtn('▬ 小框', '把點到的彩色標題框換成小框（小字、小內距）', function () { useBoxPreset('sm'); });
    rfs.appendChild(t.boxLg); rfs.appendChild(t.boxSm);

    rfs.appendChild(el('span', 'u4ie-sep'));
    /* 寬度滑桿 */
    var wlab = el('label', 'u4ie-sl');
    wlab.appendChild(document.createTextNode('寬'));
    var rw = document.createElement('input');
    rw.type = 'range'; rw.min = '60'; rw.max = '1200'; rw.step = '10'; rw.value = '320';
    var rwv = el('b', null, '320px');
    rw.addEventListener('input', function () { rwv.textContent = rw.value + 'px'; });
    rw.addEventListener('change', function () { setSizeProp('width', rw.value); });
    wlab.appendChild(rw); wlab.appendChild(rwv);
    rfs.appendChild(wlab);
    /* 高度滑桿 */
    var hlab = el('label', 'u4ie-sl');
    hlab.appendChild(document.createTextNode('高'));
    var rh = document.createElement('input');
    rh.type = 'range'; rh.min = '16'; rh.max = '200'; rh.step = '2'; rh.value = '40';
    var rhv = el('b', null, '40px');
    rh.addEventListener('input', function () { rhv.textContent = rh.value + 'px'; });
    rh.addEventListener('change', function () { setSizeProp('height', rh.value); });
    hlab.appendChild(rh); hlab.appendChild(rhv);
    rfs.appendChild(hlab);
    t.rw = rw; t.rh = rh; t.rwv = rwv; t.rhv = rhv;

    rfs.appendChild(el('span', 'u4ie-sep'));
    /* 字級：滑桿 + 數字 + A- / A+ */
    var flab = el('label', 'u4ie-sl');
    flab.appendChild(document.createTextNode('字級'));
    var rf = document.createElement('input');
    rf.type = 'range'; rf.min = '10'; rf.max = '60'; rf.step = '1'; rf.value = '16';
    var rfv = el('b', null, '16px');
    rf.addEventListener('input', function () { rfv.textContent = rf.value + 'px'; });
    rf.addEventListener('change', function () { setFontSize(rf.value); });
    flab.appendChild(rf); flab.appendChild(rfv);
    rfs.appendChild(flab);
    t.rf = rf; t.rfv = rfv;
    rfs.appendChild(ubtn('A−', '字級 -1px', function () { stepFont(-1); }));
    rfs.appendChild(ubtn('A＋', '字級 +1px', function () { stepFont(+1); }));
    var fsx = document.createElement('input');
    fsx.type = 'text'; fsx.className = 'u4ie-fsx'; fsx.placeholder = 'px'; fsx.title = '自訂字級（例：18）'; fsx.value = '';
    fsx.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); setFontSize(fsx.value); }
    });
    rfs.appendChild(fsx);
    t.fsx = fsx;
    rfs.appendChild(ubtn('套用 px', '把左邊的數字當成字級，套用到剛點的區塊', function () { setFontSize(fsx.value); }));
    rfs.appendChild(el('span', 'u4ie-sep'));
    rfs.appendChild(ubtn('↺ 還原大小', '把這個區塊的框與字級還原成網站預設', resetFontSize));
    rfs.appendChild(el('span', 'u4ie-tip', '先點框或文字 → 拉寬高／字級，或按大框／小框'));
    bar.appendChild(rfs);

    var help = ubtn('❓ 說明', '', toolHelp);
    r1.appendChild(help);
    bar.appendChild(r1);

    var r2 = el('div', 'u4ie-row');
    r2.appendChild(el('span', 'u4ie-tip', '直接在頁面上的文字改（曲名、作者、每一行使用作品）；工具列會依你點的位置自動啟用'));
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

    document.body.appendChild(bar);
    EDIT.msg = msg; EDIT.bar = bar;

    var top = el('button', 'u4ie-top', '↑');
    top.type = 'button'; top.title = '回到頁首';
    top.onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };
    document.body.appendChild(top);
    EDIT.topBtn = top;

    /* 讓內容不被工具列蓋住：量工具列實際高度 */
    function fitPad() { document.body.style.paddingTop = (bar.offsetHeight + 6) + 'px'; }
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
      var inUl = bx && bx.parentNode === b.ul;
      if (bx && bx.parentNode) bx.parentNode.removeChild(bx);
      b.ul.style.display = inUl ? 'none' : '';
    });
    if (EDIT.trackBox) {
      if (EDIT.trackBox.box.parentNode) EDIT.trackBox.box.parentNode.removeChild(EDIT.trackBox.box);
      EDIT.trackBox.ps.forEach(function (p) { p.style.display = ''; });
    }
    if (EDIT.topBtn) EDIT.topBtn.remove();
    if (EDIT.bar) EDIT.bar.remove();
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
      jobs.push(post('save_use_paras', {
        paras: [].slice.call(EDIT.trackBox.rows.children).map(function (row) {
          return htmlOf(row.querySelector('.u4ie-main')).replace(/^(<br\s*\/?>)+|(<br\s*\/?>)+$/gi, '').trim();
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
