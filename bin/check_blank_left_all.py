#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""全站空行反白左緣檢查：反白(selection)左緣 vs 同頁一般曲目文字 ink 左緣
只檢查有 .blankline 的頁面；用 page 內 JS 產生 Range 量 ink。"""
import subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
PORT = 8932

JS = r"""
() => {
  const card = document.querySelector('.album-card');
  if (!card) return null;
  const rows = [...card.querySelectorAll('.entries > li')];
  const inkOf = (li) => {
    const w = document.createTreeWalker(li, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const rr = rg.getBoundingClientRect();
      if (rr.width > 0) return +rr.left.toFixed(2);
    }
    return null;
  };
  const inks = [];
  const blanks = [];
  for (const li of rows) {
    if (li.classList.contains('blankline')) {
      const r = li.getBoundingClientRect();
      const cs = getComputedStyle(li);
      const sel = (()=>{const s=getSelection(); s.selectAllChildren(li); const rr=s.getRangeAt(0).getBoundingClientRect(); s.removeAllRanges(); return +rr.left.toFixed(2)})();
      blanks.push({left: sel, plain: +r.left.toFixed(2), pl: cs.paddingLeft, pr: cs.paddingRight});
    } else {
      const x = inkOf(li);
      if (x !== null) inks.push(x);
    }
  }
  if (!inks.length) return {skip: true};
  inks.sort((a, b) => a - b);
  const base = inks[Math.floor(inks.length / 2)];
  return {base, blanks, nrows: rows.length, nblank: blanks.length};
}
"""

def main(limit=None):
    pages = sorted(p for p in ROOT.rglob('index.html') if 'index.html' in p.parts)
    picked = []
    for p in pages:
        txt = p.read_text(encoding='utf-8', errors='ignore')
        if 'blankline' in txt:
            picked.append(p.relative_to(ROOT).as_posix())
    if limit:
        picked = picked[:limit]
    print(f'檢查 {len(picked)} 頁', flush=True)
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'],
                           cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.5)
    bad = []
    skipped = 0
    logf = open('/tmp/blank_left_bad.log', 'w', encoding='utf-8')
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page(viewport={'width': 1400, 'height': 1000})
            for i, rel in enumerate(picked, 1):
                url = f'http://127.0.0.1:{PORT}/' + urllib.request.quote(rel)
                try:
                    pg.goto(url, wait_until='load', timeout=20000)
                    pg.wait_for_timeout(250)
                    res = pg.evaluate(JS)
                except Exception as e:
                    print(f'ERR {rel}: {e}', flush=True); continue
                if not res or res.get('skip'):
                    skipped += 1; continue
                base = res['base']
                for bl in res['blanks']:
                    d = bl['left'] - base
                    if abs(d) >= 0.6:
                        bad.append((rel, base, bl['left'], d, bl['pl'], bl['pr']))
                        logf.write(f'{rel}\tbase={base}\tsel={bl["left"]}\tplain={bl.get("plain")}\td={d:+.1f}\tpl={bl["pl"]}\tpr={bl["pr"]}\n'); logf.flush()
                if i % 50 == 0:
                    print(f'  …{i}/{len(picked)} 不對齊={len(bad)}', flush=True)
            b.close()
    finally:
        logf.close()
        srv.terminate()
    print(f'\n完畢：{len(picked)} 頁（無一般列跳過 {skipped}）｜不對齊空行 {len(bad)} 筆')
    for r in bad[:40]:
        print(f'  ❌ {r[0]}  base={r[1]} 反白左={r[2]} 差={r[3]:+.1f} pl={r[4]} pr={r[5]}')
    return len(bad)

if __name__ == '__main__':
    lim = int(sys.argv[1]) if len(sys.argv) > 1 else None
    sys.exit(1 if main(lim) else 0)
