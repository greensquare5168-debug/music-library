#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""以磁碟實際存在的路徑，重寫站內「相對連結」的 ../ 層數（治本：不管頁面在哪一層都指得到）
- 只處理相對連結（含 ../ 或 不以 / 或 http 開頭），且解碼後必須能在磁碟找到目標
- 目標不存在者完全不動（避免把本來就壞的連結改更壞）
用法：python3 bin/fix_rel_depth.py [--dry-run] [--only <子目錄>]
"""
import os, re, sys, shutil, urllib.parse

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HREF = re.compile(r'(href|src)="([^"]+)"')


def main():
    dry = "--dry-run" in sys.argv
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
    changed = touched = 0
    for r, dirs, files in os.walk(BASE):
        dirs[:] = [d for d in dirs if d not in {".git", "assets", "bin", ".aside-backup", "__pycache__", "_admin"}]
        if only and not os.path.relpath(r, BASE).startswith(only):
            continue
        if "index.html" not in files:
            continue
        p = os.path.join(r, "index.html")
        s = open(p, encoding="utf-8", errors="ignore").read()
        hits = []

        def sub(m):
            attr, url = m.group(1), m.group(2)
            if re.match(r'^(https?:|//|mailto:|tel:|data:|javascript:|#)', url):
                return m.group(0)
            path_part, _, query = url.partition("?")
            frag = ""
            if "#" in path_part:
                path_part, frag = path_part.split("#", 1)
                frag = "#" + frag
            if not path_part:
                return m.group(0)
            dec = urllib.parse.unquote(path_part)
            if dec.startswith("/"):
                abs_target = os.path.join(BASE, dec.lstrip("/"))
            else:
                abs_target = os.path.normpath(os.path.join(r, dec))
            exists = os.path.exists(abs_target) or os.path.exists(os.path.join(abs_target, "index.html"))
            if not exists:
                return m.group(0)
            if dec.startswith("/"):
                return m.group(0)  # 絕對路徑不動
            rel = os.path.relpath(abs_target, r).replace(os.sep, "/")
            newurl = urllib.parse.quote(rel, safe="/") + ("?" + query if query else "") + frag
            if newurl != url:
                hits.append((url, newurl))
                return '%s="%s"' % (attr, newurl)
            return m.group(0)

        ns = HREF.sub(sub, s)
        if ns != s:
            changed += len(hits)
            touched += 1
            if not dry:
                bak = "/tmp/relfix/" + os.path.relpath(p, BASE)
                os.makedirs(os.path.dirname(bak), exist_ok=True)
                shutil.copy2(p, bak)
                open(p, "w", encoding="utf-8").write(ns)
    print(("dry-run " if dry else "") + "pages %d, links %d" % (touched, changed))


if __name__ == "__main__":
    main()
