#!/usr/bin/env python3
"""把全站 index.html 的 header-loader-k.js?v=… 版本號統一換掉（改 header.html / loader 後必跑）"""
import sys, pathlib
old = sys.argv[1]
new = sys.argv[2]
root = pathlib.Path('.')
n = 0
for p in root.rglob('index.html'):
    try:
        s = p.read_text(encoding='utf-8')
    except Exception:
        continue
    if old in s:
        p.write_text(s.replace(old, new), encoding='utf-8')
        n += 1
print(f'已更新 {n} 個檔案：{old} → {new}')
