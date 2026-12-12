#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把清單列（.entries 的 li）inline style 裡的「左右內距」歸零，上下內距保留。
原因：`.entries li{padding:5px 2px !important}` 系列舊規則＋inline style 會讓選取反白
      比文字 ink 右移 2px（白底看不出，反白才露）。空行必須跟一般文字同一條左線。
用法: python3 bin/fix_li_padding.py [--apply]
"""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENTRY_RE = re.compile(r'<li\b[^>]*>')

def fix_style(style: str):
    """回傳 (新style, 是否變更)"""
    orig = style
    changed = False
    # padding 簡寫：把第 2/4 個值（左右）改成 0
    def fix_pad(m):
        nonlocal changed
        parts = m.group(1).split()
        if len(parts) == 1:
            return m.group(0)      # 四邊同值：左右無法單獨改，交給 CSS 處理
        if len(parts) == 2:        # 上下 左右
            if parts[1] == '0':
                return m.group(0)
            changed = True
            return f'padding:{parts[0]} 0'
        if len(parts) == 3:        # 上 左右 下
            if parts[1] == '0':
                return m.group(0)
            changed = True
            return f'padding:{parts[0]} 0 {parts[2]}'
        if len(parts) == 4:
            if parts[1] == '0' and parts[3] == '0':
                return m.group(0)
            changed = True
            return f'padding:{parts[0]} 0 {parts[2]} 0'
        return m.group(0)

    new = re.sub(r'padding\s*:\s*([^;!]+?)\s*(?=(?:!important)?(?:;|$))', fix_pad, style)
    # padding-left / padding-right 明確歸零
    def fix_lr(m):
        nonlocal changed
        if m.group(2).strip() in ('0', '0px'):
            return m.group(0)
        changed = True
        return f'{m.group(1)}:0'
    new = re.sub(r'(padding-(?:left|right))\s*:\s*([^;!]+?)\s*(?=(?:!important)?(?:;|$))', fix_lr, new)
    return new, changed or new != orig

def main(apply=False):
    files = [p for p in ROOT.rglob('index.html')]
    touched = 0
    total_lis = 0
    for p in files:
        html = p.read_text(encoding='utf-8', errors='ignore')
        if 'class="entries' not in html and 'entries' not in html:
            continue
        changed_any = False

        def repl(m):
            nonlocal changed_any, total_lis
            tag = m.group(0)
            if 'class="blankline' not in tag and 'blankline' not in tag and 'u4-' not in tag:
                # 一般列也一併處理（左右 2px 會讓框/文字起始不一致）
                pass
            sm = re.search(r'style="([^"]*)"', tag)
            if not sm:
                return tag
            new_style, ch = fix_style(sm.group(1))
            if not ch:
                return tag
            changed_any = True
            total_lis += 1
            return tag[:sm.start(1)] + new_style + tag[sm.end(1):]

        new_html = ENTRY_RE.sub(repl, html)
        if changed_any and apply:
            p.write_text(new_html, encoding='utf-8')
            touched += 1
    print(f'{"✅ 已修改" if apply else "🔍 待修改"}：{touched if apply else "?"} 頁，{total_lis} 個 li')
    return 0

if __name__ == '__main__':
    sys.exit(main('--apply' in sys.argv))
