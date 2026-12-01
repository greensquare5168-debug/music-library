#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""還原左欄：從 .aside-backup/<日期>/ 把 index.html 複製回原位

用法：
  python3 bin/restore_aside.py            # 用最新備份
  python3 bin/restore_aside.py 20261201   # 指定備份日期
"""
import os, sys, shutil

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
root = os.path.join(BASE, '.aside-backup')
if not os.path.isdir(root):
    sys.exit('找不到 .aside-backup')


def main():
    days = sorted(d for d in os.listdir(root) if os.path.isdir(os.path.join(root, d)))
    if not days:
        sys.exit('.aside-backup 內沒有備份')
    day = sys.argv[1] if len(sys.argv) > 1 else days[-1]
    src = os.path.join(root, day)
    if not os.path.isdir(src):
        sys.exit(f'沒有 {day} 的備份（可用：{", ".join(days)}）')
    n = 0
    for dp, dn, fn in os.walk(src):
        if 'index.html' in fn:
            rel = os.path.relpath(os.path.join(dp, 'index.html'), src)
            dst = os.path.join(BASE, rel)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy2(os.path.join(dp, 'index.html'), dst)
            n += 1
    print(f'已還原 {n} 檔（備份日期 {day}）')


if __name__ == '__main__':
    main()
