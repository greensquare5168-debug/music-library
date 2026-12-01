#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""本機網站編輯器（孝瓏電腦版｜2026-11-29）

設計目標：不必 Supabase、不必 GitHub token、不佔用任何其他人的機器。
- 只在 127.0.0.1 監聽（僅本機可連，外部連不到）
- 只接受來自 greensquare5168-debug.github.io / localhost 的請求（擋其他網站亂打）
- 每次存檔前在本機 repo 做備份（.editor-backups/YYYYmmdd-HHMMSS/）
- 存完直接在本機 git commit（不自動 push；要推上去按「push」或結尾自動問）

用法：
  python local_editor_server.py            # 開編輯器（預設 port 8899）
  python local_editor_server.py --port 9000
"""
import argparse
import html as _htmlmod
import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import time
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, unquote

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)                       # …/網站demo2（git repo 根）
LIBDIR = os.path.join(ROOT, "罐頭音樂研究所")
BACKUP_ROOT = os.path.join(ROOT, ".editor-backups")
PORT = 8899
ALLOWED_ORIGIN_HOSTS = ("greensquare5168-debug.github.io", "localhost", "127.0.0.1")


# ---------------- 共用 ----------------
def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


def safe_page(rel):
    rel = unquote(rel or "").lstrip("/")
    p = os.path.normpath(os.path.join(ROOT, rel))
    if not p.startswith(LIBDIR + os.sep):
        raise ValueError("路徑不在音樂圖書館範圍內")
    if not p.endswith(os.sep + "index.html"):
        raise ValueError("只能編輯 index.html")
    if not os.path.exists(p):
        raise ValueError("檔案不存在：" + rel)
    return p


def unesc(s):
    """前端送來的 html 片段 → 純文字（<br> 當空白）"""
    s = re.sub(r"<br\s*/?>", " ", s or "", flags=re.I)
    s = re.sub(r"<[^>]+>", "", s)
    return _htmlmod.unescape(s).strip()


def _esc(s):
    return _htmlmod.escape(str(s), quote=True)


def esc(s):
    return _htmlmod.escape(unescape(s), quote=False)


def find_h1(p, html):
    """找這一頁的標題元素（h1 或 .song-title／.track-title），回傳 (pattern, 抓到的群組名)
       2026-12-01：模板改版後標題不一定有 <h1> 純文字，改用「抓整段內容」再換 innerHTML"""
    for pat in (r"(<h1\b[^>]*>)", r"(<(?:div|span)[^>]*class=\"[^\"]*(?:song-title|track-title)[^\"]*\"[^>]*>)"):
        if re.search(pat, html):
            return pat
    return None


def _splice_tag(html, open_pat, new_inner):
    """只換某個開頭標籤的「內容」（不動標籤屬性），回傳新 html"""
    m = re.search(open_pat, html)
    if not m:
        return html, False
    tag = re.match(r"<(\w+)", m.group(1)).group(1)
    depth, i = 1, m.end()
    pat = re.compile(r"<(/?)%s\b[^>]*>" % tag, re.I)
    while True:
        mm = pat.search(html, i)
        if not mm:
            return html, False
        if mm.group(1):
            depth -= 1
            if depth == 0:
                return html[:m.end()] + new_inner + html[mm.start():], True
        elif not mm.group(0).rstrip().endswith("/>"):
            depth += 1
        i = mm.end()


def read(p):
    return open(p, encoding="utf-8", errors="ignore").read()


def write(p, s):
    open(p, "w", encoding="utf-8").write(s)


def backup(paths):
    """存檔前把要動的檔案複製一份，出事可以還原。"""
    stamp = time.strftime("%Y%m%d-%H%M%S")
    d = os.path.join(BACKUP_ROOT, stamp)
    os.makedirs(d, exist_ok=True)
    for p in paths:
        if os.path.exists(p):
            shutil.copy2(p, os.path.join(d, os.path.basename(p)))
    return d


def git(*args):
    return subprocess.run(["git"] + list(args), cwd=ROOT, capture_output=True, text=True)


def git_commit(msg):
    git("add", "-A")
    r = git("commit", "-q", "-m", msg)
    if r.returncode != 0 and "nothing to commit" not in (r.stdout + r.stderr):
        log("git commit 失敗:", (r.stderr or r.stdout).strip()[:200])
        return ""
    h = git("rev-parse", "--short", "HEAD").stdout.strip()
    dirty = git("status", "--porcelain").stdout.strip()
    return h + (" (未推送)" if dirty == "" else "")


def git_push():
    r = git("push", "origin", "HEAD:master")
    return r.returncode == 0, (r.stdout + r.stderr).strip()[-400:]


# ---------------- 套用（沿用 editor_relay 的規則） ----------------
RE_USE_UL = re.compile(r'<ul class="entries">(.*?)</ul>', re.S)


def split_entries(s):
    blocks = [(m.start(), m.end(), m.group(1)) for m in RE_USE_UL.finditer(s)]
    if len(blocks) < 1:
        raise ValueError("這頁找不到『使用作品』區塊")
    return blocks


def build_item(href, title, label=""):
    lbl = '<span class="lbl">%s</span>' % label if label else ""
    return '<li><a href="%s">%s</a>%s</li>' % (href, title, lbl)


def apply_save_title(rel, d):
    p = safe_page(rel)
    s = read(p)
    title = (d.get("title") or "").strip()
    artist = (d.get("artist") or "").strip()
    if not title:
        raise ValueError("曲名不可空白")
    backup([p])
    pat = find_h1(p, s)
    if not pat:
        raise ValueError("這一頁找不到標題（h1），沒有改動")
    got = _splice_tag(s, pat, esc(title))
    if got[1]:
        s = got[0]
    if artist:
        # 作者欄：有就換、沒有就補在標題後面（模板改版後節目頁原本沒有作者欄）
        got2 = _splice_tag(s, r'(<div\b[^>]*class="[^"]*(?:albumartist|artist|creator|composer)[^"]*"[^>]*>)', esc(artist))
        if got2[1]:
            s = got2[0]
        else:
            m2 = re.search(pat, s)
            if m2:
                tag = re.match(r"<(\w+)", m2.group(1)).group(1)
                sub = re.compile(r"<(/?)%s\b[^>]*>" % tag, re.I)
                depth, i = 1, m2.end()
                while True:
                    mm = sub.search(s, i)
                    if not mm:
                        break
                    if mm.group(1):
                        depth -= 1
                        if depth == 0:
                            s = s[:mm.start()] + '<div class="albumartist">%s</div>' % esc(artist) + s[mm.start():]
                            break
                    elif not mm.group(0).rstrip().endswith("/>"):
                        depth += 1
                    i = mm.end()
    m = re.search(r"<title>(.*?)</title>", s, re.S)
    if m:
        tail = m.group(1).split("｜")[-1]
        head = unesc(title) + ((" - " + unesc(artist)) if artist else "")
        s = s[:m.start(1)] + _htmlmod.escape(head, quote=False) + "｜" + tail + s[m.end(1):]
    write(p, s)
    return "✅ 存好了：標題「%s」、作者「%s」" % (title, artist or "（未填／不變）")


TEXT_TAGS = ("div", "span", "p", "h2", "h3", "h4", "li", "a", "b", "strong", "em", "small", "dt", "dd")


def _ph(tag):
    """抓出第一個 <tag> 的範圍，允許巢狀同標籤，回傳 (開始, 內容開始, 內容結束, 結束) 或 None"""
    m = re.search(r"<%s\b[^>]*>" % tag, _html_cur, re.I)
    if not m:
        return None
    start, cs = m.start(), m.end()
    depth, i = 1, cs
    pat = re.compile(r"<(/?)%s\b[^>]*>" % tag, re.I)
    while True:
        mm = pat.search(_html_cur, i)
        if not mm:
            return None
        if mm.group(1):
            depth -= 1
            if depth == 0:
                return (start, cs, mm.start(), mm.end())
        elif not mm.group(0).rstrip().endswith("/>"):
            depth += 1
        i = mm.end()


def _grab(html, tag):
    """回傳第一個 <tag> 的位置資訊（不跨執行緒共用狀態）"""
    global _html_cur
    _html_cur = html
    try:
        sp = _ph(tag)
    finally:
        _html_cur = ""
    if not sp:
        return None
    b, cs, ce, e = sp
    return {"start": b, "cs": cs, "ce": ce, "end": e,
            "outer": html[b:e], "inner": html[cs:ce]}


ARTIST_CLASSES = ("albumartist", "artist", "creator", "composer")


def _grab_by_class(html, cls):
    """抓 class 含 cls 的第一個元素（含開頭標籤，回傳 start/end）"""
    m = re.search(r'<([a-zA-Z0-9]+)\b[^>]*class="[^"]*(?<![\w-])%s(?![\w-])[^"]*"[^>]*>' % cls, html)
    if not m:
        return None
    tag = m.group(1)
    depth, i = 1, m.end()
    pat = re.compile(r"<(/?)%s\b[^>]*>" % tag, re.I)
    while True:
        mm = pat.search(html, i)
        if not mm:
            return None
        if mm.group(1):
            depth -= 1
            if depth == 0:
                return {"tag": tag, "start": m.start(), "open_end": m.end(),
                        "ce": mm.start(), "end": mm.end()}
        elif not mm.group(0).rstrip().endswith("/>"):
            depth += 1
        i = mm.end()


def _inner_of(html, g):
    return html[g["open_end"]:g["ce"]]


ATTR_STRIP = re.compile('\\s(?:contenteditable|data-u4ie|data-u4key|spellcheck)(?:="[^"]*"|=\'[^\']*\')?')


def _clean(html_frag):
    """去掉編輯模式留下的 contenteditable / data-u4ie / data-u4key 屬性，其餘 HTML 原樣保留"""
    return ATTR_STRIP.sub("", html_frag or "")


def _splice_generic(html, tag, new_inner):
    g = _grab(html, tag)
    if not g:
        return html, False
    return html[:g["cs"]] + _clean(new_inner) + html[g["ce"]:], True


def find_artist(html):
    """找第一個作者欄（.albumartist/.artist/.creator/.composer），回傳 (class, 位置)"""
    for cls in ARTIST_CLASSES:
        g = _grab_by_class(html, cls)
        if g:
            return cls, g
    return None, None


def _tail_ok(new_html, old_tail, n=40):
    """邊界防護（2026-12-01 踩坑：整個 </body> 被切掉重複貼）。
       檢查「新結果的尾巴」是否還原樣包含原本的尾巴（含結尾）。新結果尾巴被截斷/重複 → 拒絕。"""
    old_tail = (old_tail or "")[-n:]
    if not old_tail.strip():
        return new_html.rstrip().endswith(("</html>", "</body>", "</main>", "</div>", "</ul>"))
    return new_html.endswith(old_tail) or old_tail in new_html[-4 * n:]


def _u4_keyify(html):
    """把每個 <ul class="entries"> 加上 data-u4key="k1","k2"… （依原始順序），方便前端定位後回存"""
    counter = [0]

    def _repl(m):
        counter[0] += 1
        tag = m.group(0)
        if "data-u4key" in tag:
            return tag
        return tag[:-1].rstrip() + ' data-u4key="k%d">' % counter[0]

    return re.sub(r'<ul class="entries"[^>]*>', _repl, html)


def _u4_unkeyify(html):
    """存檔前把 data-u4key 拿掉（不留在正式頁面）"""
    return re.sub(r'\sdata-u4key="k\d+"', "", html)


def apply_save_usage_all(rel, payload):
    """節目頁：把每個使用作品清單依序換成前端送來的新清單。
       payload={"blocks":[{"data-u4key":"k1","html":"<ul class=\"entries\">…</ul>"}…]}
       以 data-u4key（頁面原始順序 k1,k2,…）定位，避免位置錯亂。"""
    p = safe_page(rel)
    raw = read(p)
    html = _u4_keyify(raw)
    blocks = payload.get("blocks") or []
    changed = 0
    for blk in blocks:
        if not isinstance(blk, dict):
            continue
        key = (blk.get("data-u4key") or "").strip()
        newhtml = _clean(blk.get("html") or "")
        if not key:
            continue
        if not newhtml.strip():
            # 2026-12-01 v3：整段都被刪光 → 保留空清單（否則刪不掉）
            newhtml = '<ul class="entries" data-u4key="%s"></ul>' % key
        elif not newhtml.lstrip().startswith("<ul"):
            newhtml = '<ul class="entries" data-u4key="%s">%s</ul>' % (key, newhtml)
        else:
            newhtml = re.sub(r"<ul\b", '<ul data-u4key="%s"' % key, newhtml, count=1)
        # 每段都「重新掃」定位：不能用舊 index（前面換過長度就變了 → 會切壞頁面）
        m = re.search(r'<ul class="entries" data-u4key="%s">(?:[^<]|<(?!/ul>))*?</ul>' % re.escape(key), html, re.S)
        if not m:
            continue
        cand = html[:m.start()] + newhtml + html[m.end():]
        if not _tail_ok(cand, raw[-60:]):
            raise ValueError("存檔中止：第 %s 段定位異常（為了保護頁面，這次沒有寫入）" % key)
        html = cand
        changed += 1
    backup([p])
    write(p, _u4_unkeyify(html))
    return "已存檔：使用作品 %d 組" % changed


def apply_replace_elem(rel, payload):
    """通用：只換某個白名單元素的內容，其餘 HTML 不動
       payload={"tag":"h1"|"div"…, "html":"<新內容>"}"""
    p = safe_page(rel)
    tag = (payload.get("tag") or "").lower()
    if tag not in TEXT_TAGS and tag not in ("h1", "ul"):
        raise ValueError("不支援的元素：" + tag)
    html = read(p)
    new = _splice_generic(html, tag, payload.get("html") or "")
    if not new[1]:
        return "找不到 <" + tag + ">，沒有改動"
    backup([p])
    write(p, new[0])
    return "已存檔：<%s> 內容" % tag



def apply_save_usage(rel, d):
    p = safe_page(rel)
    s = read(p)
    blocks = split_entries(s)
    idx = d.get("index")
    if isinstance(idx, int) and 0 <= idx < len(blocks):
        target = blocks[idx]
    else:
        target = blocks[1] if len(blocks) >= 2 else blocks[0]
    items = [i for i in (d.get("items") or [])
             if (i.get("href") or "").strip() and (i.get("title") or "").strip()]
    if len(items) > 60:
        raise ValueError("使用作品超過 60 筆，疑似異常，拒絕套用")
    backup([p])
    new_inner = "\n" + "\n".join(
        build_item(i["href"].strip(), i["title"].strip(), (i.get("label") or "").strip())
        for i in items) + "\n"
    s = s[:target[0]] + '<ul class="entries">' + new_inner + "</ul>" + s[target[1]:]
    write(p, s)
    return "✅ 存好了：使用作品 %d 筆" % len(items)


def apply_save_mark(rel, d):
    p = safe_page(rel)
    track_dir = os.path.basename(os.path.dirname(p))
    ap = os.path.join(os.path.dirname(os.path.dirname(p)), "index.html")
    if not os.path.exists(ap):
        raise ValueError("找不到專輯頁")
    s = read(ap)
    pat = re.compile(r'(<li><a class="row"[^>]*href="[^"]*/' + re.escape(track_dir) + r'/">)(.*?)(</a></li>)', re.S)
    m = pat.search(s)
    if not m:
        raise ValueError("專輯頁找不到這首的列")
    row = m.group(2)
    if d.get("checked"):
        row2 = re.sub(r'<span class="mark mark-x"[^>]*>✕</span>',
                      '<span class="mark" title="有發現使用作品" style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;padding:0;line-height:1;font-size:11px;background:#eaf7ef;color:#12894a;border:1px solid #bfe6cd">✓</span>',
                      row)
    else:
        row2 = re.sub(r'<span class="mark"[^>]*>✓</span>',
                      '<span class="mark mark-x" title="尚未發現使用作品" style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;padding:0;line-height:1;font-size:11px;background:#f6f8fb;color:#c0c8d4;border:1px solid #e3e8ee">✕</span>',
                      row)
    if row2 == row:
        return "（本來就是這個狀態，沒有改動）"
    backup([ap])
    write(ap, s[:m.start(2)] + row2 + s[m.end(2):])
    return "✅ 存好了：%s %s" % ("打勾" if d.get("checked") else "取消打勾", track_dir)


def apply_save_h1(rel, payload):
    return apply_replace_elem(rel, {"tag": "h1", "html": payload.get("html") or ""})


def apply_save_sizes(rel, payload):
    """2026-12-01 孝瓏：字級／框型調節器。
       前端送 [{sel, styles:{'font-size':'22px','width':'320px',…}}]，
       只更新該元素 style 屬性裡的這幾個屬性（沒有 style 就新增），其餘 HTML 一字不動。
       ⚠️ 一定要寫成 inline style —— 否則會被全域 CSS（body[data-show=…] .unit.sm 等）蓋掉。"""
    p = safe_page(rel)
    html = read(p)
    items = payload.get("items") or []
    changed = 0
    for it in items:
        if not isinstance(it, dict):
            continue
        sel = (it.get("sel") or "").strip()
        styles = it.get("styles") or {}
        if not sel or not isinstance(styles, dict):
            continue
        clean = {}
        for k, v in styles.items():
            k = str(k).strip().lower()
            v = str(v or "").strip()
            if re.fullmatch(r'[a-z-]{2,24}', k) and re.fullmatch(r'[0-9a-zA-Z#().,%\s-]{0,40}', v):
                clean[k] = v
        if not clean:
            continue
        m = _sel_nth_tag(html, sel)
        if not m:
            continue
        cand, n = _set_styles(m.group(0), clean)
        if not n:
            continue
        html = html[:m.start()] + cand + html[m.end():]
        changed += 1
    if not changed:
        return "沒有樣式改動"
    backup([p])
    write(p, html)
    return "✅ 已存：樣式 %d 處" % changed


def _set_styles(open_tag, styles):
    """更新開頭標籤 style 裡的指定屬性（值為空 → 移除該屬性）；回傳 (新標籤, 是否改動)"""
    m = None
    q = '"'
    for cand_q in ('"', "'"):
        m = re.search(r'\sstyle=' + cand_q + r'([^' + cand_q + r']*)' + cand_q, open_tag)
        if m:
            q = cand_q
            break
    st = m.group(1) if m else ""
    decls = []
    for part in st.split(';'):
        part = part.strip()
        if not part:
            continue
        mm = re.match(r'([a-zA-Z-]+)\s*:\s*(.*)$', part)
        if mm:
            decls.append([mm.group(1).lower(), mm.group(2)])
    changed = False
    for k, v in styles.items():
        found = False
        for d in decls:
            if d[0] == k:
                found = True
                if d[1] != v:
                    d[1] = v
                    changed = True
                break
        if not found and v:
            decls.append([k, v])
            changed = True
    if not changed:
        return open_tag, False
    new_st = ';'.join('%s:%s' % (d[0], d[1]) for d in decls)
    if m:
        return open_tag[:m.start(1)] + new_st + open_tag[m.end(1):], True
    i = len(open_tag) - 1
    while i > 0 and open_tag[i] in ' />':
        i -= 1
    return open_tag[:i + 1] + ' style=' + q + new_st + q + open_tag[i + 1:], True


def _sel_nth_tag(html, sel):
    """支援前端送來的「同名多個」定位：選擇器@@3 = 同選擇器的第 3 個（1 起算）"""
    n = 0
    if '@@' in sel:
        sel, _, ns = sel.partition('@@')
        try:
            n = int(ns)
        except Exception:
            n = 0
    if not n:
        return _sel_first_tag(html, sel)
    found = [mm for mm in _sel_iter(html, sel)]
    if not found:
        return None
    return found[min(n, len(found)) - 1]


def _sel_iter(html, sel):
    """依序回傳所有命中選擇器的開頭標籤"""
    first = _sel_first_tag(html, sel)
    if not first:
        return
    pos = 0
    guard = 0
    while pos < len(html) and guard < 5000:
        guard += 1
        m = _sel_first_tag(html[pos:], sel)
        if not m:
            return
        yield _ShiftMatch(m, pos)
        pos += m.end()
        if pos >= len(html):
            return


class _ShiftMatch(object):
    """把「相對位置」的 match 轉成可用的絕對位置物件"""
    def __init__(self, m, off):
        self._m = m
        self._off = off

    def group(self, i=0):
        return self._m.group(i)

    def start(self):
        return self._m.start() + self._off

    def end(self):
        return self._m.end() + self._off


def _sel_first_tag(html, sel):
    """把簡單選取器（tag／.class／[attr="v"] 的組合）翻成標籤開頭的正則，找第一個命中"""
    mtag = re.match(r'^([a-zA-Z0-9]+)', sel)
    tag = mtag.group(1).lower() if mtag else None
    classes = re.findall(r'\.([\w-]+)', sel)
    attrs = re.findall(r'\[([^\]]+)\]', sel)
    if not tag and not classes and not attrs:
        return None
    rx = r'<' + (tag or r'[a-zA-Z0-9]+') + r'\b'
    for c in classes:
        rx += r'(?=[^>]*class="[^"]*(?<![\w-])' + re.escape(c) + r'(?![\w-]))'
    for a in attrs:
        if '=' in a:
            k, v = a.split('=', 1)
            v = v.strip().strip('"').strip("'")
            rx += r'(?=[^>]*' + re.escape(k.strip()) + r'="' + re.escape(v) + r'")'
        else:
            rx += r'(?=[^>]*\b' + re.escape(a.strip()) + r'\b)'
    rx += r'[^>]*>'
    return re.search(rx, html)


def apply_save_artist_full(rel, payload):
    """作者欄：只換第一個作者元素裡的文字，標籤與 class 一律保留
       payload={"text":"作者全名"}；頁面沒有作者欄 → 插在 h1 後面"""
    p = safe_page(rel)
    text = _esc(payload.get("text") or "")
    html = read(p)
    cls, g = find_artist(html)
    if g:
        html = html[:g["open_end"]] + (text or "&nbsp;") + html[g["ce"]:]
    else:
        h1 = _grab(html, "h1")
        if not h1:
            return "這一頁找不到曲名，無法插入作者"
        html = html[:h1["end"]] + '<div class="albumartist">%s</div>' % text + html[h1["end"]:]
        cls = "albumartist"
    backup([p])
    write(p, html)
    return "已存檔：作者"




def apply_save_use_paras(rel, payload):
    """曲目頁：用前端送來的段落清單重建使用作品區塊（.use / p.has-no-use）。
       只動 .use / .has-no-use 這些 <p>，其他內容（iframe、來源連結…）完全不碰。
       payload={"paras":["<a …>…</a><span class=lbl>…</span>", …]}"""
    p = safe_page(rel)
    paras = payload.get("paras") or []
    html = read(p)
    h1 = _grab(html, "h1")
    if not h1:
        return "這一頁找不到曲名，沒有改動"
    tail_marks = [h1["end"]]
    for m in re.finditer(r'<div class="(?:albumartist|artist|creator|composer)"[^>]*>.*?</div>', html, re.S):
        tail_marks.append(m.end())
    start = max(tail_marks)
    m = re.search(r'</div>\s*</div>\s*</main>', html[start:])
    end = start + m.start() if m else len(html)
    body = html[start:end]
    old_ps = [b for b in re.findall(r"<p\b[^>]*>.*?</p>", body, re.S)
              if "has-no-use" in b or 'class="use"' in b or "class='use'" in b]
    rest = body
    for b in old_ps:
        rest = rest.replace(b, "\n", 1)
    lines, n = [], 0
    for t in paras:
        t = _clean(str(t or ""))
        t = re.sub(r"^\s*<p[^>]*>|</p>\s*$", "", t).strip()
        if not t or "尚未發現使用作品" in t:
            continue
        lines.append('<p class="use">%s</p>' % t)
        n += 1
    if not lines:
        # 2026-12-01：原本會寫回「（尚未發現使用作品）」→ 清空又變有字
        lines = ['<p class="muted has-no-use">（尚未發現使用作品）</p>'] if not paras else []
    html = html[:start] + rest.rstrip() + "\n" + "\n".join(lines) + "\n" + html[end:]
    backup([p])
    write(p, html)
    return "已存檔：使用作品 %d 段" % n


# ---------------- HTTP ----------------
class H(BaseHTTPRequestHandler):
    server_version = "U4LocalEditor/1.2"

    def _cors(self):
        origin = self.headers.get("Origin", "")
        host = urlparse(origin).hostname if origin else ""
        if host in ALLOWED_ORIGIN_HOSTS:
            self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "content-type")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Access-Control-Max-Age", "600")

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self._cors()
        self.end_headers()
        try:
            self.wfile.write(body)
        except Exception:
            pass

    def _serve_file(self, path):
        rel = unquote(path.lstrip("/"))
        if not rel:
            # 2026-12-01 修：首頁 / 沒有 index.html（站根目錄無首頁）→ 列「罐頭音樂研究所」目錄清單
            rel = "罐頭音樂研究所"
        p = os.path.normpath(os.path.join(ROOT, rel))
        if not (p == ROOT or p.startswith(ROOT + os.sep)):
            return self._json(403, {"ok": False, "error": "forbidden"})
        if os.path.isdir(p):
            idx = os.path.join(p, "index.html")
            if os.path.isfile(idx):
                p = idx
            else:
                # 2026-12-01 新增：目錄裡沒有 index.html 就列目錄，不要 404
                try:
                    names = sorted(os.listdir(p))
                except Exception as e:
                    return self._json(500, {"ok": False, "error": str(e)})
                items = []
                for n in names:
                    if n.startswith("."):
                        continue
                    full = os.path.join(p, n)
                    isdir = os.path.isdir(full)
                    href = rel.rstrip("/") + "/" + n + ("/" if isdir else "")
                    if isdir:
                        href += "?local=1"
                    items.append('<li><a href="%s">%s%s</a></li>' % (
                        "/" + href.lstrip("/"), _esc(n), "/" if isdir else ""))
                html = ("<!doctype html><meta charset='utf-8'>"
                        "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                        "<title>/%s/</title>"
                        "<style>body{font:16px/1.7 -apple-system,'Microsoft JhengHei',sans-serif;"
                        "margin:40px;max-width:760px}li{margin:4px 0}a{color:#1a5fb4}</style>"
                        "<h2>/%s/</h2><p><a href='/'>← 回上一層</a></p><ul>%s</ul>"
                        ) % (_esc(rel), _esc(rel), "".join(items) or "<li>（空目錄）</li>")
                body = html.encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store")
                self._cors()
                self.end_headers()
                try:
                    self.wfile.write(body)
                except Exception:
                    pass
                return
        if not os.path.isfile(p):
            return self._json(404, {"ok": False, "error": "not found: " + rel})
        ctype = mimetypes.guess_type(p)[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/javascript", "application/json"):
            ctype += "; charset=utf-8"
        try:
            with open(p, "rb") as f:
                body = f.read()
        except Exception as e:
            return self._json(500, {"ok": False, "error": str(e)})
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")   # 2026-12-01：修掉跨來源被擋
        self.end_headers()
        try:
            self.wfile.write(body)
        except Exception:
            pass

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path
        if path in ("/status", "/health"):
            h = git("rev-parse", "--short", "HEAD").stdout.strip()
            por = git("status", "--porcelain").stdout.strip()
            return self._json(200, {"ok": True, "app": "u4-local-editor", "ver": "1.2",
                                    "repo": ROOT, "head": h,
                                    "uncommitted": len(por.splitlines())})
        # 2026-12-01 修正：其他所有路徑都當靜態檔／目錄服務（原本只認 /status → 開首頁 404）
        return self._serve_file(path)

    def do_POST(self):
        path = urlparse(self.path).path
        try:
            n = int(self.headers.get("Content-Length") or 0)
            body = json.loads(self.rfile.read(n) or b"{}")
        except Exception:
            return self._json(400, {"ok": False, "error": "請求格式錯誤"})

        if path == "/push":
            ok, msg = git_push()
            return self._json(200 if ok else 500,
                              {"ok": ok,
                               "message": "已推上線（1–3 分鐘後生效）" if ok else "推不上去：" + msg})

        if path != "/save":
            return self._json(404, {"ok": False, "error": "not found"})

        kind = body.get("kind")
        rel = body.get("rel") or ""
        payload = body.get("payload") or {}
        if kind not in APPLY:
            return self._json(400, {"ok": False, "error": "不支援的動作：" + str(kind)})
        try:
            msg = APPLY[kind](rel, payload)
        except Exception as e:
            log("套用失敗", kind, rel, e)
            return self._json(500, {"ok": False, "error": str(e)})
        commit = git_commit("edit(%s): %s" % (kind, (payload.get("title") or rel)[:60]))
        log("OK", kind, rel, commit)
        return self._json(200, {"ok": True, "message": msg, "commit": commit})

    def log_message(self, fmt, *args):
        pass






APPLY = {
    "save_title": apply_save_title,
    "save_usage": apply_save_usage,
    "save_mark": apply_save_mark,
    "save_usage_all": apply_save_usage_all,
    "save_h1": apply_save_h1,
    "save_sizes": apply_save_sizes,   # 字級／框型（v3.2）
    "save_artist_full": apply_save_artist_full,
    "save_use_paras": apply_save_use_paras,
}


# ---------------- HTTP ----------------
class H(BaseHTTPRequestHandler):
    server_version = "U4LocalEditor/1.2"

    def _cors(self):
        origin = self.headers.get("Origin", "")
        host = urlparse(origin).hostname if origin else ""
        if host in ALLOWED_ORIGIN_HOSTS:
            self.send_header("Access-Control-Allow-Origin", origin)
        else:
            self.send_header("Access-Control-Allow-Origin", "null")
        self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "content-type")
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Access-Control-Max-Age", "600")

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self._cors()
        self.end_headers()
        self.wfile.write(body)

    def _serve_file(self, path):
        rel = unquote(path.lstrip("/"))
        if not rel:
            # 2026-12-01 修：首頁 / 沒有 index.html（站根目錄無首頁）→ 列「罐頭音樂研究所」目錄清單
            rel = "罐頭音樂研究所"
        p = os.path.normpath(os.path.join(ROOT, rel))
        if not (p == ROOT or p.startswith(ROOT + os.sep)):
            return self._json(403, {"ok": False, "error": "forbidden"})
        if os.path.isdir(p):
            idx = os.path.join(p, "index.html")
            if os.path.isfile(idx):
                p = idx
            else:
                # 2026-12-01 新增：目錄裡沒有 index.html 就列目錄，不要 404
                try:
                    names = sorted(os.listdir(p))
                except Exception as e:
                    return self._json(500, {"ok": False, "error": str(e)})
                items = []
                for n in names:
                    if n.startswith("."):
                        continue
                    full = os.path.join(p, n)
                    isdir = os.path.isdir(full)
                    href = rel.rstrip("/") + "/" + n + ("/" if isdir else "")
                    if isdir:
                        href += "?local=1"
                    items.append('<li><a href="%s">%s%s</a></li>' % (
                        "/" + href.lstrip("/"), _esc(n), "/" if isdir else ""))
                html = ("<!doctype html><meta charset='utf-8'>"
                        "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                        "<title>/%s/</title>"
                        "<style>body{font:16px/1.7 -apple-system,'Microsoft JhengHei',sans-serif;"
                        "margin:40px;max-width:760px}li{margin:4px 0}a{color:#1a5fb4}</style>"
                        "<h2>/%s/</h2><p><a href='/'>← 回上一層</a></p><ul>%s</ul>"
                        ) % (_esc(rel), _esc(rel), "".join(items) or "<li>（空目錄）</li>")
                body = html.encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store")
                self._cors()
                self.end_headers()
                try:
                    self.wfile.write(body)
                except Exception:
                    pass
                return
        if not os.path.isfile(p):
            return self._json(404, {"ok": False, "error": "not found: " + rel})
        ctype = mimetypes.guess_type(p)[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/javascript", "application/json"):
            ctype += "; charset=utf-8"
        try:
            with open(p, "rb") as f:
                body = f.read()
        except Exception as e:
            return self._json(500, {"ok": False, "error": str(e)})
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")   # 2026-12-01：修掉跨來源被擋
        self.end_headers()
        try:
            self.wfile.write(body)
        except Exception:
            pass

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        path = urlparse(self.path).path
        if path in ("/status", "/health"):
            h = git("rev-parse", "--short", "HEAD").stdout.strip()
            por = git("status", "--porcelain").stdout.strip()
            return self._json(200, {"ok": True, "app": "u4-local-editor", "repo": ROOT,
                                    "head": h, "uncommitted": len(por.splitlines())})
        return self._serve_file(path)

    def do_POST(self):
        path = urlparse(self.path).path
        try:
            n = int(self.headers.get("Content-Length") or 0)
            body = json.loads(self.rfile.read(n) or b"{}")
        except Exception:
            return self._json(400, {"ok": False, "error": "請求格式錯誤"})

        if path == "/push":
            ok, msg = git_push()
            if not ok:
                return self._json(500, {"ok": False, "message": "推不上去：" + msg})
            return self._json(200, {"ok": True, "message": "已推上線（1–3 分鐘後官網生效）"})

        if path != "/save":
            return self._json(404, {"ok": False, "error": "not found"})

        kind = body.get("kind")
        rel = body.get("rel") or ""
        payload = body.get("payload") or {}
        if kind not in APPLY:
            return self._json(400, {"ok": False, "error": "不支援的動作：" + str(kind)})
        try:
            msg = APPLY[kind](rel, payload)
        except Exception as e:
            log("套用失敗", kind, rel, e)
            return self._json(500, {"ok": False, "error": str(e)})
        commit = git_commit("edit(%s): %s" % (kind, (payload.get("title") or rel)[:60]))
        log("OK", kind, rel, commit)
        return self._json(200, {"ok": True, "message": msg, "commit": commit})

    def log_message(self, fmt, *args):
        pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=PORT)
    a = ap.parse_args()
    if not os.path.isdir(LIBDIR):
        raise SystemExit("找不到網站資料夾：%s\n（請確認這個腳本放在 網站demo2/bin/ 裡）" % LIBDIR)
    srv = ThreadingHTTPServer(("127.0.0.1", a.port), H)
    print("=" * 56)
    print(" 🎵 網站編輯器已在你的電腦上啟動（只有這台電腦連得到）")
    print("   port %d ｜ 網站資料夾：%s" % (a.port, ROOT))
    print("   編輯完請按網頁右上角「存檔」；要上線按「推上線」")
    print("   這個黑窗請不要關（關了就不能存檔）")
    print("=" * 56)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止編輯器。")


if __name__ == "__main__":
    sys.exit(main())
