/* ===== 站上就地編輯 v2｜2026-12-01 =====
   孝瓏：「我的意思是沒辦法在文字區改」
   改法：按 ✏️ 後，頁面上的文字「當場變成可以直接打字/刪字」——
        - 曲名（h1）、作者（.albumartist…）→ contenteditable 直接改
        - 節目頁（使用公司/品牌/節目/集）→ 每一段使用作品清單變成一塊可編輯區，
          一行一首（曲名（標記）→ 連結 → ↗同曲），可直接改字、刪行、加行
        - 曲目頁 → 「使用作品」一條一條可編輯段落
   存檔：只把「改動的元素」送回自己電腦上的編輯器（127.0.0.1:8899），
        其他 HTML 一個字都不動（後端白名單：h1／作者欄／.entries／.use 段落）。
   安全：後端 safe_page() 限定在罐頭音樂研究所底下的 index.html；只有本機才有寫入權。
*/
(function () {
  var LOCAL_BASE = location.protocol + "//" + location.host;
  var V = '20261201e';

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
  function htmlOf(e) {
    var c = e.cloneNode(true);
    c.querySelectorAll('.u4ie-del,.u4ie-link,.u4ie-add,.u4ie-urlbtn').forEach(function (x) { x.remove(); });
    c.querySelectorAll('[contenteditable]').forEach(function (x) { x.removeAttribute('contenteditable'); x.removeAttribute('spellcheck'); x.removeAttribute('data-u4ie'); });
    return c.innerHTML;
  }

  var CSS = ''
    + '.u4ie-btn{position:fixed;right:20px;bottom:88px;z-index:9999;display:flex;align-items:center;justify-content:center;'
    + 'width:56px;height:56px;border-radius:50%;border:0;cursor:pointer;background:linear-gradient(135deg,#7bd6a6,#37a86e);'
    + 'color:#06371f;font-size:22px;box-shadow:0 8px 24px rgba(20,60,40,.3)}'
    + '.u4ie-bar{position:fixed;left:0;right:0;top:0;z-index:10002;display:flex;align-items:center;gap:10px;'
    + 'padding:9px 14px;background:linear-gradient(135deg,#37a86e,#2b8a58);color:#eafff4;'
    + 'font:14px/1.3 system-ui,-apple-system,"Noto Sans TC",sans-serif;box-shadow:0 4px 16px rgba(10,40,25,.25)}'
    + '.u4ie-bar b{font-size:14.5px;color:#fff}'
    + '.u4ie-bar .u4ie-tip{font-size:12.5px;opacity:.92}'
    + '.u4ie-bar .u4ie-sp{margin-left:auto;display:flex;gap:8px;align-items:center}'
    + '.u4ie-bar button{font:inherit;font-size:13.5px;font-weight:600;border-radius:9px;padding:8px 14px;cursor:pointer;border:0}'
    + '.u4ie-bar .u4ie-save{background:#fff;color:#0f7a4a}'
    + '.u4ie-bar .u4ie-cancel{background:rgba(255,255,255,.22);color:#fff}'
    + '.u4ie-bar .u4ie-push{background:#fff3c4;color:#6b4e00}'
    + '.u4ie-bar .u4ie-done{background:rgba(255,255,255,.85);color:#2b8a58}'
    + '.u4ie-top{position:fixed;right:20px;bottom:24px;z-index:9999;width:48px;height:48px;border-radius:50%;border:0;'
    + 'background:#fff;color:#2b8a58;font-size:20px;cursor:pointer;box-shadow:0 6px 18px rgba(20,60,40,.25)}'
    + '.u4ie-msg{font-size:13px;padding:4px 9px;border-radius:7px;display:none}'
    + '.u4ie-msg.ok{display:inline-block;background:#eafff4;color:#0b5f39}'
    + '.u4ie-msg.err{display:inline-block;background:#fdecea;color:#a4262c}'
    + 'body.u4ie-mode{padding-top:52px}'
    + '.u4ie-mode [contenteditable="true"]{outline:2px dashed rgba(55,168,110,.7);outline-offset:3px;border-radius:4px;'
    + 'background:#f4fffa;min-height:1.3em;cursor:text}'
    + '.u4ie-mode [contenteditable="true"]:focus{outline:2px solid #37a86e;background:#fff}'
    + '.u4ie-ubox{border:1px dashed rgba(47,111,235,.5);border-radius:10px;padding:10px;margin:10px 0;background:#fbfdff}'
    + '.u4ie-ubox .u4ie-uh{font-weight:700;font-size:14px;color:#1f2733;margin-bottom:8px}'
    + '.u4ie-ubox .u4ie-ulabel{font-size:12.5px;color:#5c6675;margin:10px 0 6px}'
    + '.u4ie-urow{display:flex;gap:6px;align-items:flex-start;margin-bottom:6px}'
    + '.u4ie-urow .u4ie-main{flex:1;min-width:0;width:auto;border:1px solid #cfd8e3;border-radius:8px;'
    + 'padding:6px 9px;background:#fff;font:inherit;font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere}'
    + '.u4ie-urow input.u4ie-link{flex:0 0 42%;font:inherit;font-size:12.5px;border:1px solid #cfd8e3;border-radius:8px;padding:6px 9px}'
    /* 2026-12-01 孝瓏：「太佔空間了，應該要插入點在有連結的文字上才出現網址」
       → 網址欄位平常隱藏，滑鼠移到那行文字上（或點一下／鍵盤 Tab 到）才浮現 */
    + '.u4ie-urow .u4ie-link{display:none}'
    + '.u4ie-urow:hover .u4ie-link,.u4ie-urow:focus-within .u4ie-link,.u4ie-urow.u4ie-url-on .u4ie-link{display:block}'
    + '.u4ie-urow .u4ie-urlbtn{display:inline-block;border:1px dashed #c3ccd8;background:#fff;color:#5c6675;'
    + 'border-radius:8px;padding:2px 7px;font-size:12px;cursor:pointer;margin-left:6px;line-height:1.6}'
    + '.u4ie-urow .u4ie-urlbtn:hover{border-color:#2f6feb;color:#2f6feb}'
    + '.u4ie-urow:hover .u4ie-urlbtn{color:#2f6feb;border-color:#93b4ff}'
    + '.u4ie-del{border:1px solid #f3c0bb;background:#fff;color:#b42318;border-radius:8px;padding:6px 9px;font-size:12px;cursor:pointer;white-space:nowrap}'
    + '.u4ie-add{border:1px dashed #2f6feb;background:#fff;color:#2f6feb;border-radius:8px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer;margin-top:4px}'
    + '.u4ie-nouse{font-size:13px;color:#6b7280}';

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
  var EDIT = null, dirty = false;

  function markDirty() {
    dirty = true;
    if (EDIT && EDIT.msg) { EDIT.msg.className = 'u4ie-msg'; EDIT.msg.textContent = ''; }
  }

  function setMsg(t, ok) {
    if (!EDIT || !EDIT.msg) return;
    EDIT.msg.textContent = t;
    EDIT.msg.className = 'u4ie-msg ' + (ok ? 'ok' : 'err');
  }

  /* ---------- 節目頁：每段使用作品清單 → 可編輯區塊 ---------- */
  function liToRow(li) {
    var row = el('div', 'u4ie-urow');
    var main = el('div', 'u4ie-main');
    var a = li.querySelector('a:not(.same)');
    var lbl = li.querySelector('.lbl');
    var same = li.querySelector('a.same');
    if (a) {
      if (lbl && a.contains(lbl)) {
        /* 括號已被伺服器包進 <a> 裡（如 <a><span>曲名</span><span class=lbl>（專輯）</span></a>）
           → 用「a 的內容扣掉 lbl」當曲名，只把括號放一次 */
        var aclone = a.cloneNode(true);
        var l2 = aclone.querySelector('.lbl');
        if (l2) l2.remove();
        var nameTxt = (aclone.textContent || '').replace(/\s+/g, ' ').trim();
        main.appendChild(ce(el('span', null, nameTxt)));
        main.appendChild(el('span', 'lbl', (lbl.textContent || '').trim()));
      } else {
        main.appendChild(ce(el('span', null, (a.textContent || '').trim())));
        if (lbl) main.appendChild(el('span', 'lbl', (lbl.textContent || '').trim()));
      }
    } else {
      main.appendChild(ce(el('span', null, (li.textContent || '').trim())));
    }
    ce(main);
    main.addEventListener('input', markDirty);
    /* 網址：藏在文字後面，hover／點一下才出現（2026-12-01 孝瓏要求） */
    var href0 = a ? (a.getAttribute('href') || '') : '';
    var link = document.createElement('input');
    link.type = 'text'; link.className = 'u4ie-link';
    link.placeholder = '連結網址（可留空）';
    link.value = href0;
    link.addEventListener('input', markDirty);
    var urlbtn = el('button', 'u4ie-urlbtn', href0 ? '🔗 網址' : '＋ 連結');
    urlbtn.type = 'button';
    urlbtn.onclick = function () { row.classList.toggle('u4ie-url-on'); if (row.classList.contains('u4ie-url-on')) link.focus(); };
    var del = el('button', 'u4ie-del', '刪這行');
    del.type = 'button';
    del.onclick = function () { if (!confirm('刪掉這一行？')) return; row.remove(); markDirty(); };
    row.appendChild(main); row.appendChild(urlbtn); row.appendChild(link); row.appendChild(del);
    row._same = same ? same.getAttribute('href') : '';
    return row;
  }

  function buildUsageBlock(ul) {
    /* 找這一段的標題（清單前最近的一個 .unit 或標題元素） */
    var title = '';
    var prev = ul.previousElementSibling;
    while (prev && !title) {
      if (prev.classList && (prev.classList.contains('unit') || prev.tagName === 'H2' || prev.tagName === 'H3')) {
        title = (prev.getAttribute('data-label') || prev.textContent || '').trim();
      }
      prev = prev.previousElementSibling;
    }
    var box = el('div', 'u4ie-ubox');
    var rows = el('div');
    var lis = [].slice.call(ul.querySelectorAll(':scope > li'));
    lis.forEach(function (li) {
      if (li.querySelector('a[href]')) rows.appendChild(liToRow(li));
    });
    if (!rows.children.length) {
      /* 空清單 → 先給一個空白列，讓孝瓏直接打字 */
      var r0 = el('div', 'u4ie-urow');
      var m0 = ce(el('div', 'u4ie-main')); m0.appendChild(document.createElement('br'));
      m0.addEventListener('input', markDirty);
      var i0 = document.createElement('input'); i0.type = 'text'; i0.className = 'u4ie-link';
      i0.placeholder = '連結網址（可留空）'; i0.addEventListener('input', markDirty);
      var b0 = el('button', 'u4ie-urlbtn', '＋ 連結'); b0.type = 'button';
      b0.onclick = function () { r0.classList.toggle('u4ie-url-on'); if (r0.classList.contains('u4ie-url-on')) i0.focus(); };
      r0.appendChild(m0); r0.appendChild(b0); r0.appendChild(i0);
      var d0 = el('button', 'u4ie-del', '刪這行'); d0.type = 'button';
      d0.onclick = function () { r0.remove(); markDirty(); };
      r0.appendChild(d0);
      rows.appendChild(r0);
    }
    box.appendChild(rows);
    var add = el('button', 'u4ie-add', '＋ 加一行');
    add.type = 'button';
    add.onclick = function () {
      var r = el('div', 'u4ie-urow');
      var m = ce(el('div', 'u4ie-main')); m.appendChild(document.createElement('br'));
      m.addEventListener('input', markDirty);
      var i = document.createElement('input'); i.type = 'text'; i.className = 'u4ie-link';
      i.placeholder = '連結網址（可留空）'; i.addEventListener('input', markDirty);
      var bi = el('button', 'u4ie-urlbtn', '＋ 連結'); bi.type = 'button';
      bi.onclick = function () { r.classList.toggle('u4ie-url-on'); if (r.classList.contains('u4ie-url-on')) i.focus(); };
      var d = el('button', 'u4ie-del', '刪這行'); d.type = 'button';
      d.onclick = function () { r.remove(); markDirty(); };
      r.appendChild(m); r.appendChild(bi); r.appendChild(i); r.appendChild(d);
      rows.appendChild(r); markDirty(); m.focus();
    };
    box.appendChild(add);
    ul.style.display = 'none';   /* 先隱藏再插入（insertBefore 後 parentNode 會變） */
    ul.parentNode.insertBefore(box, ul);
    return { box: box, ul: ul, rows: rows, title: title };
  }

  function blockToHtml(b) {
    var out = [];
    [].slice.call(b.rows.children).forEach(function (row) {
      var main = row.querySelector('.u4ie-main');
      var link = (row.querySelector('input.u4ie-link') || {}).value || '';
      var inner = htmlOf(main).replace(/^(<br\s*\/?>)+|(<br\s*\/?>)+$/gi, '').trim();
      if (!inner) return;
      /* 拆出「（標記）」 */
      var label = '';
      var m = inner.match(/（([^（）]*)）\s*$/);
      if (m) { label = m[1]; inner = inner.slice(0, m.index).trim(); }
      var a;
      if (link.trim()) {
        a = '<a href="' + link.trim().replace(/"/g, '&quot;') + '"' +
            (/^https?:/i.test(link.trim()) ? ' target="_blank" rel="noopener"' : '') + '>' + inner + '</a>';
      } else {
        a = inner;
      }
      var html = '<li>' + a + (label ? '<span class="lbl">（' + label + '）</span>' : '');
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
    box.appendChild(el('div', 'u4ie-uh', '使用作品（一段一行，可直接改字）'));
    var rows = el('div');
    ps.forEach(function (p) {
      if (p.classList.contains('has-no-use')) return;
      var row = el('div', 'u4ie-urow');
      var main = ce(el('div', 'u4ie-main'));
      main.innerHTML = p.innerHTML;
      main.addEventListener('input', markDirty);
      var del = el('button', 'u4ie-del', '刪這段'); del.type = 'button';
      del.onclick = function () { if (!confirm('刪掉這一段？')) return; row.remove(); markDirty(); };
      row.appendChild(main); row.appendChild(del);
      rows.appendChild(row);
    });
    if (!rows.children.length) {
      var r0 = el('div', 'u4ie-urow');
      var m0 = ce(el('div', 'u4ie-main')); m0.appendChild(document.createElement('br'));
      m0.addEventListener('input', markDirty);
      r0.appendChild(m0);
      var d0 = el('button', 'u4ie-del', '刪這段'); d0.type = 'button';
      d0.onclick = function () { r0.remove(); markDirty(); };
      r0.appendChild(d0);
      rows.appendChild(r0);
    }
    box.appendChild(rows);
    var add = el('button', 'u4ie-add', '＋ 加一段');
    add.type = 'button';
    add.onclick = function () {
      var r = el('div', 'u4ie-urow');
      var m = ce(el('div', 'u4ie-main')); m.appendChild(document.createElement('br'));
      m.addEventListener('input', markDirty);
      var d = el('button', 'u4ie-del', '刪這段'); d.type = 'button';
      d.onclick = function () { r.remove(); markDirty(); };
      r.appendChild(m); r.appendChild(d);
      rows.appendChild(r); markDirty(); m.focus();
    };
    box.appendChild(add);
    var host = (ps[0] && ps[0].parentNode) || card;
    host.appendChild(box);
    ps.forEach(function (p) { p.style.display = 'none'; });
    return { box: box, rows: rows, ps: ps };
  }

  /* ---------- 進入／離開 ---------- */
  function enterEditor() {
    if (EDIT) return;
    EDIT = { msg: null, blocks: [], trackBox: null, h1: null, artist: null, bar: null };
    document.body.classList.add('u4ie-mode');

    /* 曲名 */
    var h1 = document.querySelector('.album-card h1') || document.querySelector('h1');
    if (h1) { ce(h1); h1.addEventListener('input', markDirty); EDIT.h1 = h1; }

    /* 作者 */
    var a = document.querySelector('.album-card .albumartist, .album-card .artist, .album-card .creator, .album-card .composer');
    if (a) { ce(a); a.addEventListener('input', markDirty); EDIT.artist = a; }

    /* 使用作品 */
    var uls = [].slice.call(document.querySelectorAll('.album-card ul.entries'));
    var isProgram = uls.some(function (u) { return u.querySelector('li a[href]'); });
    if (isProgram) {
      uls.forEach(function (ul) { EDIT.blocks.push(buildUsageBlock(ul)); });
    } else {
      EDIT.trackBox = buildTrackUsage();
    }

    /* 頂列 */
    var bar = el('div', 'u4ie-bar');
    bar.appendChild(el('b', null, '✏️ 直接改字模式'));
    bar.appendChild(el('span', 'u4ie-tip', '直接在頁面上的文字改；改完按「儲存並上線」，要結束按「完成編輯」'));
    var sp = el('div', 'u4ie-sp');
    var msg = el('span', 'u4ie-msg');
    var cancel = el('button', 'u4ie-cancel', '取消');
    cancel.type = 'button';
    cancel.onclick = function () { exitEditor(true); };
    var done = el('button', 'u4ie-done', '完成編輯');
    done.type = 'button';
    done.onclick = function () { exitEditor(true); };
    var save = el('button', 'u4ie-save', '💾 儲存並上線');
    save.type = 'button';
    save.onclick = function () { doSave(save); };
    sp.appendChild(msg); sp.appendChild(cancel); sp.appendChild(done); sp.appendChild(save);
    bar.appendChild(sp);
    document.body.appendChild(bar);
    EDIT.msg = msg; EDIT.bar = bar;
    var top = el('button', 'u4ie-top', '↑');
    top.type = 'button'; top.title = '回到頁首';
    top.onclick = function () { window.scrollTo({ top: 0, behavior: 'smooth' }); };
    document.body.appendChild(top);
    EDIT.topBtn = top;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function exitEditor(ask) {
    if (!EDIT) return;
    if (ask && dirty && !confirm('有還沒存的修改，確定離開？')) return;
    if (EDIT.h1) { EDIT.h1.removeAttribute('contenteditable'); EDIT.h1.removeAttribute('data-u4ie'); }
    if (EDIT.artist) { EDIT.artist.removeAttribute('contenteditable'); EDIT.artist.removeAttribute('data-u4ie'); }
    EDIT.blocks.forEach(function (b) {
      var bx = b.box;
      var inUl = bx && bx.parentNode === b.ul;   /* 舊 bug：box 被插進 ul 裡 → 存檔時把 </ul> 帶走 */
      if (bx && bx.parentNode) bx.parentNode.removeChild(bx);
      if (inUl) b.ul.style.display = 'none';      /* 已刪除，保持隱藏不會再現 */
      else b.ul.style.display = '';
    });
    if (EDIT.trackBox) {
      if (EDIT.trackBox.box.parentNode) EDIT.trackBox.box.parentNode.removeChild(EDIT.trackBox.box);
      EDIT.trackBox.ps.forEach(function (p) { p.style.display = ''; });
    }
    if (EDIT.topBtn) EDIT.topBtn.remove();
    if (EDIT.bar) EDIT.bar.remove();
    document.body.classList.remove('u4ie-mode');
    EDIT = null; dirty = false;
    var btn = document.querySelector('.u4ie-btn');
    if (btn) { btn.textContent = '✏️'; }
  }

  function doSave(btn) {
    if (!EDIT) return;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '儲存中…';
    var jobs = [];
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
    if (!document.querySelector('.album-card')) { document.addEventListener('DOMContentLoaded', function(){ boot(); }); return; }
    if (!window.__u4ieV2) { window.__u4ieV2 = V; }
    if (!injectCSS()) { document.addEventListener('DOMContentLoaded', function () { injectCSS(); boot(); }); return; }
    addButton();
  }

  try { window.__U4IE_V2_LOADED = V; } catch (e) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  [400, 1500].forEach(function (t) { setTimeout(boot, t); });
})();
