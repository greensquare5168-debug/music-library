#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""移除全站左欄 <aside class="treebox">…</aside>（孝瓏 2026-12-01 指示：不要左欄）

用法：
  python3 bin/remove_aside.py --sample 5       # 只看會改哪幾頁（前 5 頁試跑，寫到 /tmp/aside_sample）
  python3 bin/remove_aside.py --dry-run        # 統計，不改檔
  python3 bin/remove_aside.py                 # 實際移除（原檔備份到 .aside-backup/<日期>/）

還原：python3 bin/restore_aside.py            # 或直接 git checkout 該 commit
"""
import os, re, sys, shutil, datetime

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASIDE = re.compile(r'<aside class="treebox">.*?</aside>', re.S)


def pages(root):
    for dp, dn, fn in os.walk(root):
        if '/.git' in dp or '/.aside-backup' in dp or '/.editor-backups' in dp:
            continue
        if 'index.html' in fn:
            yield os.path.join(dp, 'index.html')


def main():
    args = sys.argv[1:]
    dry = '--dry-run' in args
    sample = 0
    if '--sample' in args:
        sample = int(args[args.index('--sample') + 1])

    stamp = datetime.date.today().strftime('%Y%m%d')
    bak = os.path.join(BASE, '.aside-backup', stamp)
    changed = skipped = 0
    n = 0
    for p in pages(BASE):
        try:
            t = open(p, encoding='utf-8').read()
        except Exception:
            skipped += 1
            continue
        new, cnt = ASIDE.subn('', t)
        if cnt == 0:
            skipped += 1
            continue
        changed += 1
        if dry:
            continue
        if sample:
            # 樣本模式：不備份、只寫到 /tmp 供目視
            out = os.path.join('/tmp/aside_sample', os.path.relpath(p, BASE))
            os.makedirs(os.path.dirname(out), exist_ok=True)
            open(out, 'w', encoding='utf-8').write(new)
        else:
            rel = os.path.relpath(p, BASE)
            dst = os.path.join(bak, rel)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy2(p, dst)
            open(p, 'w', encoding='utf-8').write(new)
        n += 1
        if sample and n >= sample:
            break

    mode = 'DRY-RUN' if dry else ('SAMPLE' if sample else 'APPLY')
    print(f'[{mode}] 含左欄頁面 {changed} 檔｜無左欄 {skipped} 檔｜已處理 {n} 檔')
    if changed and not dry and not sample:
        print(f'備份：{bak}')
        print('還原：python3 bin/restore_aside.py')


if __name__ == '__main__':
    main()
