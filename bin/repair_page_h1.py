#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""模板還原（2026-12-06）
背景：孝瓏按「✅ 完成」時，`save_h1` 把整份檔案（含 </body></html>）貼進 <h1>，
      原因是引擎讀到一份「被誤存的壞檔」，之後每次存檔都把壞內容往外擴散
      （即使 git 已 revert，編輯器仍從瀏覽器帶進壞內容）。
做法：把 <h1> 內容換回只含標題文字，並把檔案結尾修成單一 </body></html>。

用法：
  python3 bin/repair_page_h1.py <相對路徑> --h1 "標題文字" [--dry]
  不給 --h1 → 自動從壞內容裡取「第一個 </h1> 前的純文字」
"""
import argparse
import os
import re
import shutil
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(p):
    return open(p, encoding="utf-8", errors="ignore").read()


def backup(p):
    stamp = time.strftime("%Y%m%d-%H%M%S")
    d = os.path.join(ROOT, ".editor-backups", stamp)
    os.makedirs(d, exist_ok=True)
    shutil.copy2(p, os.path.join(d, os.path.basename(p)))
    return d


def repair(html, h1_text=None):
    m = re.search(r"<h1[^>]*>(.*?)</h1>", html, re.S | re.I)
    if not m:
        raise SystemExit("找不到 <h1>")
    if not h1_text:
        # 取第一個 </h1> 前的內容，去掉標籤
        h1_text = re.sub(r"<[^>]+>", "", m.group(1))
        h1_text = re.sub(r"\s+", " ", h1_text).strip()
    h1_text = h1_text.strip()

    out = html[:m.start()] + "<h1>%s</h1>" % h1_text + html[m.end():]

    # 移除重複的結尾區塊（</main>…</body></html> 被重複貼上）
    body_end = "</body></html>"
    first = out.find(body_end)
    if first >= 0 and out[first + len(body_end):].strip():
        tail = out[first + len(body_end):]
        # 尾巴若只是重複的內容 → 砍掉；只保留到第一個 </body></html>
        out = out[:first + len(body_end)]
    elif first < 0:
        out = out.rstrip() + "\n</body></html>"
    return out, h1_text


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("rel")
    ap.add_argument("--h1", default=None)
    ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    p = os.path.join(ROOT, a.rel)
    if not os.path.exists(p):
        raise SystemExit("找不到檔案：" + p)
    html = read(p)
    new, text = repair(html, a.h1)
    print("標題將設為：", text)
    print("原本 bytes %d → 新的 %d" % (len(html), len(new)))
    if a.dry:
        print("（dry run，未寫入）")
        return
    d = backup(p)
    open(p, "w", encoding="utf-8").write(new)
    print("已寫入。備份：", d)


if __name__ == "__main__":
    main()
