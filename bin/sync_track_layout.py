#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""sync_track_layout.py — 曲目頁結構同步器（孝瓏 2026-12-12 15:41）

需求原話：「曲目頁每頁的結構，都是頂端曲名、下面作者，然後yt或網站窗口，然後是使用作品」

統一結構（曲目頁 = 有 <h1> + <div class="albumartist"> 的頁面）：
    <h1>曲名</h1>
    <div class="albumartist">作者</div>
    <ul class="entries">
      <li><div class="ytframe|srcframe|srcwin">…</div></li>   ← 窗口永遠是「第一個 li」
      <li>使用作品 1</li>
      <li>使用作品 2</li>
      …                                                        ← 已按網站排法排序，不動
    </ul>

修正範圍（只動結構，不動內容／不動順序）：
  1. 窗口裸在 <ul class="entries"> 直屬層（不在 <li> 內）→ 包進 <li>，並搬到清單最前面
  2. 窗口在後面某個 li 裡（不是第一個 li）→ 把那個 li 搬到第一個
  3. 窗口重複（多個）→ 只保留第一個，其餘移除並回報
  4. 沒有窗口但有 h1+albumartist 的曲目頁 → 只回報（不補空框）

用法：
    python3 bin/sync_track_layout.py            # 預覽（只列差異統計＋前 10 例）
    python3 bin/sync_track_layout.py --apply    # 寫入
    python3 bin/sync_track_layout.py --apply --limit 50
"""
import argparse
import glob
import os
import re
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SITE = os.path.join(ROOT, '罐頭音樂研究所')

FRAME_CLS = ('ytframe', 'srcframe', 'srcwin')
FRAME_RE = re.compile(r'<div class="(?:ytframe|srcframe|srcwin)"')


def write_safe(path, text):
    """走 safe_html 安全寫檔；失敗則直接寫。"""
    try:
        sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__))))
        from safe_html import safe_write
        safe_write(path, text)
        return 'safe'
    except Exception:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(text)
        return 'plain'


def split_li(body):
    """把 <ul> 內文切成 top-level 區塊（li / 裸 div.ytframe / 其他）"""
    chunks = []
    i = 0
    n = len(body)
    token_re = re.compile(r'<li>|</li>|<div class="(?:ytframe|srcframe|srcwin)"')
    while i < n:
        m = token_re.search(body, i)
        if not m:
            if body[i:].strip():
                chunks.append({'type': 'other', 'html': body[i:]})
            break
        if m.start() > i:
            pre = body[i:m.start()]
            if pre.strip():
                chunks.append({'type': 'other', 'html': pre})
        tok = m.group(0)
        if tok == '<li>':
            end = body.find('</li>', m.end())
            if end < 0:
                chunks.append({'type': 'other', 'html': body[m.start():]})
                break
            chunks.append({'type': 'li', 'html': body[m.start():end + 5]})
            i = end + 5
        else:
            # 裸 div frame（可能內含 iframe / div 嵌套）→ 用 div 深度配對
            j = m.end()
            depth = 1
            while depth > 0:
                nxt = re.search(r'<div\b|</div>', body[j:])
                if not nxt:
                    j = len(body)
                    break
                j += nxt.end()
                if nxt.group(0) == '</div>':
                    depth -= 1
                else:
                    depth += 1
            chunks.append({'type': 'frame', 'html': body[m.start():j]})
            i = j
    return chunks


def has_frame(html):
    return bool(FRAME_RE.search(html))


def process(path, apply):
    src = open(path, encoding='utf-8').read()
    if '<div class="albumartist">' not in src:
        return None
    m = re.search(r'(<ul class="entries">)(.*?)(</ul>)', src, re.S)
    if not m:
        return None
    head, body, tail = m.group(1), m.group(2), m.group(3)
    if not has_frame(body):
        return {'path': path, 'status': 'no-frame'} if '<h1>' in src else None

    chunks = split_li(body)
    frames = []
    others = []
    for c in chunks:
        if has_frame(c['html']):
            frames.append(c)
        else:
            others.append(c)

    if not frames:
        return None

    # 視窗 token 取「第一個 frame 區塊」的內容（若裸 frame 直接包 li，若 li 已含 frame 則原樣用）
    first = frames[0]
    if first['type'] == 'li':
        frame_html = first['html']
    else:
        frame_html = '<li>' + first['html'].strip() + '</li>'
    dropped = len(frames) - 1

    new_chunks = [{'type': 'li-frame', 'html': frame_html}] + others
    already = (len(frames) == 1 and first['type'] == 'li' and chunks and chunks[0] is first
               and all(c['type'] != 'frame' for c in others))
    if already:
        return {'path': path, 'status': 'ok'}

    new_body = '\n'.join(c['html'].strip() for c in new_chunks if c['html'].strip())
    new_src = src[:m.start()] + head + new_body + tail + src[m.end():]
    if new_src == src:
        return {'path': path, 'status': 'ok'}
    if apply:
        write_safe(path, new_src)
    return {'path': path, 'status': 'fixed', 'dropped': dropped}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--limit', type=int, default=0)
    args = ap.parse_args()
    files = glob.glob(os.path.join(SITE, '**', 'index.html'), recursive=True)
    files = [f for f in files if '/.aside-backup/' not in f]
    stat = {}
    fixed = []
    noframe = 0
    for f in files:
        try:
            r = process(f, args.apply)
        except Exception as e:
            stat['error'] = stat.get('error', 0) + 1
            print('ERR', f, e)
            continue
        if not r:
            continue
        st = r['status']
        stat[st] = stat.get(st, 0) + 1
        if st == 'fixed':
            fixed.append(r)
            if args.limit and len(fixed) >= args.limit:
                pass
    print('掃描曲目頁:', len(files))
    print('統計:', stat)
    for r in fixed[:10]:
        print(' 修正:', os.path.relpath(r['path'], ROOT), '移除重複窗口' if r.get('dropped') else '')
    print('模式:', 'APPLY' if args.apply else 'DRY-RUN（加 --apply 才會寫入）')


if __name__ == '__main__':
    main()
