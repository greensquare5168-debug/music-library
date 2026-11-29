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
import json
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
    s = re.sub(r"<h1>.*?</h1>", "<h1>%s</h1>" % title, s, count=1, flags=re.S)
    if artist:
        s = re.sub(r'<div class="albumartist">.*?</div>',
                   '<div class="albumartist">%s</div>' % artist, s, count=1, flags=re.S)
    m = re.search(r"<title>(.*?)</title>", s, re.S)
    if m:
        tail = m.group(1).split("｜")[-1]
        s = re.sub(r"<title>.*?</title>", "<title>%s - %s｜%s</title>" % (title, artist, tail),
                   s, count=1, flags=re.S)
    write(p, s)
    return "✅ 存好了：曲名「%s」、作者「%s」" % (title, artist or "（未填）")


def apply_save_usage(rel, d):
    p = safe_page(rel)
    s = read(p)
    blocks = split_entries(s)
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


APPLY = {"save_title": apply_save_title, "save_usage": apply_save_usage, "save_mark": apply_save_mark}


# ---------------- HTTP ----------------
class H(BaseHTTPRequestHandler):
    server_version = "U4LocalEditor/1.0"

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
        self._json(404, {"ok": False, "error": "not found"})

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
                              {"ok": ok, "message": "已推上線（1–3 分鐘後生效）" if ok else "推不上去：" + msg})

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
