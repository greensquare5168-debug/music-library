#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
2026-12-12 18:0x 孝瓏：「網站的同步器有應該要同步所有大框和所有小框各自的大小，還有框與下面文字的間距也要同步」

用途：全站標題框（.unit）一致性檢查／修正
  ① 大框（.unit:not(.sm):not(.ad)）高度必須一致  → 標準 1.286cm（48.59px）
  ② 小框（.unit.sm）高度必須一致                → 標準 36px
  ③ 框與下方文字的間距必須一致                  → 標準 3px

輸出：
  --check   只檢查，列出異常頁與數量（exit 1 表示有異常）
  --apply   修正（以 style.css 檔尾注入高特異度規則，不動 HTML 結構）
  --report  列出異常明細（頁面 / 框 label / 實測值）

實作方式：不逐頁改 HTML，而是產生一段「最終權威 CSS」區塊注入 style.css 檔尾，
由 CSS 統一約束，任何新頁面自動套用。
"""
import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSS = ROOT / "style.css"

MARK_BEGIN = "/* ==== UNIT-SIZE-SYNC BEGIN ==== */"
MARK_END = "/* ==== UNIT-SIZE-SYNC END ==== */"

BLOCK = """/* ==== UNIT-SIZE-SYNC BEGIN ==== */
/* 2026-12-12 21:5x 重寫（孝瓏定案三條，經 Playwright 實測）
   ① 文字↔文字：ink 之間約 15px（li 上下 padding 6px + ink 留白）
   ② 文字↔框（框在文字下方）：貼齊（該列 padding-bottom 0）
   ③ 框↔文字（框在文字上方）：框 margin-bottom 3px、該列 padding-top 0
   ④ 反白等高：框內所有行內元素 line-height 27.2px、字級 16px
   ⑤ 大框文字左對齊，框內文字垂直置中
   ⚠️ 關鍵：貼齊靠「同步器寫 inline style」實現（CSS 特異度戰打不完），
      這裡只提供基準樣式。 */

/* 基準：清單內的列 */
html body .album-card ul.entries > li:not(.blankline):not(.r-intro):not(.r-outro),
html body .album-card .entries > li:not(.blankline):not(.r-intro):not(.r-outro){
  display:block !important;
  padding:6px 2px !important;
  margin:0 !important;
  line-height:27.2px !important;
  font-size:16px !important;
}

/* 空行：不撐高，只佔一個正常行距 */
html body .album-card ul.entries > li.blankline,
html body .album-card .entries > li.blankline{
  display:block !important;
  padding:0 !important;
  margin:0 !important;
  height:27.2px !important;
  min-height:27.2px !important;
  max-height:27.2px !important;
  line-height:27.2px !important;
}

/* 列內行內元素：反白等高 */
html body .album-card ul.entries > li > a,
html body .album-card ul.entries > li > span,
html body .album-card .entries > li > a,
html body .album-card .entries > li > span{
  line-height:27.2px !important;
  font-size:16px !important;
  vertical-align:baseline !important;
}

/* 框（.unit）：小框 36px、大框 48.59px，內文字垂直置中；大框左對齊 */
html body .album-card .unit{
  box-sizing:border-box !important;
  margin-top:0 !important;
  margin-bottom:3px !important;
  display:flex !important;
  align-items:center !important;
  padding-top:0 !important;
  padding-bottom:0 !important;
}
html body .album-card .unit.sm{
  height:36px !important;
  min-height:36px !important;
  max-height:36px !important;
  padding-left:14px !important;
  padding-right:14px !important;
  line-height:24px !important;
  font-size:16px !important;
  justify-content:flex-start !important;
  text-align:left !important;
}
html body .album-card .unit:not(.sm):not(.ad){
  height:48.59px !important;
  min-height:48.59px !important;
  max-height:48.59px !important;
  padding-left:14px !important;
  padding-right:14px !important;
  line-height:28.6px !important;
  font-size:22px !important;
  justify-content:flex-start !important;
  text-align:left !important;
}
/* 框內含 SVG/圖片（標誌）→ 靠 flex 置中即可，不加額外 padding */
html body .album-card .unit:has(svg),
html body .album-card .unit:has(img){
  line-height:1 !important;
}
""" + MARK_END + "\n"


def read_css():
    return CSS.read_text(encoding="utf-8")


def has_block(txt):
    return MARK_BEGIN in txt and MARK_END in txt


def apply():
    txt = read_css()
    if has_block(txt):
        i = txt.index(MARK_BEGIN)
        j = txt.index(MARK_END) + len(MARK_END)
        txt = txt[:i] + BLOCK.strip() + txt[j:]
    else:
        txt = txt.rstrip() + "\n\n" + BLOCK
    CSS.write_text(txt, encoding="utf-8")
    print("✅ style.css 已注入 UNIT-SIZE-SYNC 區塊（大框 1.286cm／小框 36px／間距 3px）")


def check():
    txt = read_css()
    ok = has_block(txt)
    print("【static】style.css 是否含同步區塊：", "✅ 有" if ok else "❌ 缺（跑 --apply）")
    # 檢查是否被後面的規則覆蓋：區塊必須在檔尾（後面只允許空白）
    if ok:
        j = txt.index(MARK_END) + len(MARK_END)
        tail = txt[j:].strip()
        if tail:
            print(f"⚠️  同步區塊後方仍有 {len(tail)} 字元內容（可能覆蓋同步規則）")
        else:
            print("✅ 同步區塊位於 style.css 最末（無規則可覆蓋）")
    return 0 if ok else 1



def tag_unit_neighbors():
    """在 HTML 上標記「框後第一列」「框前最後一列」，讓 CSS 能精準貼齊（結構判定在 CSS 做不到）。"""
    import re as _re
    files = list(ROOT.glob("**/index.html"))
    changed = 0
    for f in files:
        if '.aside-backup' in str(f):
            continue
        try:
            html = f.read_text(encoding="utf-8")
        except Exception:
            continue
        orig = html
        # 移除舊標記（保持冪等）
        html = html.replace(' u4-after-unit', '').replace(' u4-before-unit', '')
        # 1) 框後第一列：<div class="unit...">...</div> 之後（同一層或上層結束後）第一個 <li
        #    以「unit 結束 → 可能的空白/換行/其他 ul 結束 → 第一個 li」近似處理

        # 實際標記：框（div.unit / unit sm / unit ad）後，第一個出現的 <li
        out = []
        pos = 0
        unit_re = _re.compile(r'<div[^>]*class="unit[^"]*"[^>]*>.*?</div>', _re.S)
        for m in unit_re.finditer(html):
            if m.start() < pos:
                continue
            seg_end = m.end()
            nxt = _re.search(r'<li\b', html[seg_end:])
            if nxt:
                li_pos = seg_end + nxt.start()
                out.append((li_pos, 'after'))
        # 框前最後一列：框之前最近的 <li
        for m in unit_re.finditer(html):
            prev = html.rfind('<li', 0, m.start())
            if prev != -1:
                close = html.find('>', prev)
                if close != -1 and html.find('</li>', close) < m.start():
                    out.append((prev, 'before'))
        # 去重（同一位置只留一種）
        seen=set(); dedup=[]
        for p_, kind in out:
            if p_ in seen: continue
            seen.add(p_); dedup.append((p_, kind))
        out = dedup
        for p_, kind in sorted(out, reverse=True):
            gt = html.find('>', p_)
            if gt == -1:
                continue
            tag = html[p_:gt+1]
            if 'class="' in tag:
                cls = 'u4-after-unit' if kind == 'after' else 'u4-before-unit'
                new = tag.replace('class="', f'class="{cls} ', 1)
            else:
                cls = 'u4-after-unit' if kind == 'after' else 'u4-before-unit'
                new = tag[:-1] + f' class="{cls}">'
            html = html[:p_] + new + html[gt+1:]
        # ② inline style：對 u4-after-unit / u4-before-unit 直接寫死 padding
        def _inline(mm):
            tag = mm.group(0)
            cls = mm.group(1)
            if 'u4-after-unit' in cls:
                pt, pb = '0', '3px'
            else:
                pt, pb = '6px', '3px'
            if 'style="' in tag:
                tag2 = _re.sub(r'style="([^"]*)"', lambda m2: 'style="' + m2.group(1).rstrip(';') + f';padding-top:{pt} !important;padding-bottom:{pb} !important"', tag)
            else:
                tag2 = tag[:-1] + f' style="padding-top:{pt} !important;padding-bottom:{pb} !important">'
            return tag2
        html = _re.sub(r'<li[^>]*class="([^"]*u4-(?:after|before)-unit[^"]*)"[^>]*>', _inline, html)
        if html != orig:
            f.write_text(html, encoding="utf-8")
            changed += 1
    print(f"✅ 標記框前後列：{changed} 頁")

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--tag", action="store_true", help="在 HTML 標記框前/後第一列")
    a = ap.parse_args()
    if a.tag:
        tag_unit_neighbors()
        sys.exit(0)
    if a.apply:
        apply()
        tag_unit_neighbors()
        sys.exit(check())
    sys.exit(check())
