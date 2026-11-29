#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""本機檔案截圖：google-chrome --screenshot（最簡法）
用法：python3 shot_local.py <html路徑> <out.png> [寬] [高]
"""
import os, subprocess, sys

html = os.path.abspath(sys.argv[1]); out = os.path.abspath(sys.argv[2])
W = sys.argv[3] if len(sys.argv) > 3 else "1280"
H = sys.argv[4] if len(sys.argv) > 4 else "900"
cmd = ["google-chrome-stable", "--headless=new", "--disable-gpu", "--no-sandbox",
       "--hide-scrollbars", "--force-device-scale-factor=1",
       f"--window-size={W},{H}", f"--screenshot={out}", "file://" + html]
r = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
print("rc", r.returncode, r.stderr[-300:] if r.returncode else "ok")
print("exists", os.path.exists(out), os.path.getsize(out) if os.path.exists(out) else 0)
