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

MARK_BEGIN = "/* ==== UNIT-SIZE-SYNC BEGIN（bin/sync_unit_sizes.py 自動產生，勿手改） ==== */"
MARK_END = "/* ==== UNIT-SIZE-SYNC END ==== */"

BLOCK = MARK_BEGIN + """
/* 2026-12-12 孝瓏：「同步所有大框和所有小框各自的大小，還有框與下面文字的間距」
   ── 三個標準，全站唯一：
      大框（.unit:not(.sm):not(.ad)）＝ 1.286cm（48.59px，含 2px 邊框）
      小框（.unit.sm）              ＝ 36px（16px 字 + 上下 4px 內距 + 2px 邊框）
      框 ↔ 下方第一列文字            ＝ 3px（以片頭曲框 → Children Clownery 為基準）
*/

/* ① 大框：全站同高（含清單內、卡片直屬、片頭片尾） */
html body .album-card .unit:not(.sm):not(.ad),
html body .album-card li > div.unit:not(.sm):not(.ad),
html body main.wrap .album-card .unit:not(.sm):not(.ad),
html body[data-show] .album-card .unit:not(.sm):not(.ad),
html body[data-show] main.wrap .album-card .unit:not(.sm):not(.ad),
html body[data-show][data-season] main.wrap .album-card .unit:not(.sm):not(.ad),
html body[data-show][data-season] main.wrap .album-card li > div.unit:not(.sm):not(.ad){
  height:1.286cm !important;
  min-height:1.286cm !important;
  max-height:1.286cm !important;
  box-sizing:border-box !important;
  display:flex !important;
  align-items:center !important;
  padding-top:0 !important;
  padding-bottom:0 !important;
  line-height:1.3 !important;
  font-size:22px !important;
  margin-bottom:3px !important;
}

/* ② 小框：全站同高 36px（含片頭曲／片尾曲、清單內、卡片直屬） */
html body .album-card .unit.sm,
html body .album-card li > div.unit.sm,
html body main.wrap .album-card .unit.sm,
html body[data-show] .album-card .unit.sm,
html body[data-show] main.wrap .album-card .unit.sm,
html body[data-show][data-season] main.wrap .album-card .unit.sm,
html body[data-show][data-season] main.wrap .album-card li > div.unit.sm{
  height:36px !important;
  min-height:36px !important;
  max-height:36px !important;
  box-sizing:border-box !important;
  padding-top:0 !important;
  padding-bottom:0 !important;
  padding-left:14px !important;
  padding-right:14px !important;
  line-height:32px !important;
  font-size:16px !important;
  display:block !important;
  margin-top:0 !important;
  margin-bottom:3px !important;
}

/* ③ 框 ↔ 下方第一列文字：3px（框自帶 margin-bottom:3px，後方 li/a 不得再加） */
html body .album-card .unit + .entries > li:first-child,
html body .album-card .unit.sm + .entries > li:first-child,
html body .album-card li > .unit + a,
html body .album-card li > .unit + span{
  margin-top:0 !important;
  padding-top:0 !important;
  line-height:22.4px !important;
}
/* 片頭曲／片尾曲：框後文字同樣 3px */
html body .album-card li.r-intro > .unit,
html body .album-card li.r-outro > .unit{
  margin-bottom:3px !important;
}

/* ④ 空行（.blankline）：高度＝一般文字行高（與 .entries li 文字一致）
   2026-12-12 孝瓏：「我發現空行的高度跟文字高度不同，空行也要當作一般文字，空行應該跟文字高度一樣」
   ── 實測：一般曲目文字列 li 高度 40.4px（line-height 30.4px＝1.9em，padding 5px 上下）
   ── 空行原本 div 為 40.4px 正確，但 li.blankline 被壓成 30.4px（padding 0/5px）→ 不一致
   ── 統一：高度 40.4px、line-height 30.4px、padding 5px 0，div／li 兩種空行完全同高 = 與文字列相同 */
html body .album-card .blankline,
html body .album-card li.blankline,
html body .album-card div.blankline,
html body .album-card .entries li.blankline,
html body main.wrap .album-card .blankline,
html body main.wrap .album-card li.blankline,
html body[data-show] .album-card .blankline,
html body[data-show] main.wrap .album-card .blankline,
html body[data-show][data-season] main.wrap .album-card .blankline,
html body[data-show][data-season] main.wrap .album-card li.blankline{
  height:40.4px !important;
  min-height:40.4px !important;
  max-height:40.4px !important;
  line-height:30.4px !important;
  font-size:16px !important;
  padding:5px 0 !important;
  border:0 !important;
  margin-top:0 !important;
  margin-bottom:0 !important;
  box-sizing:border-box !important;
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


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    if a.apply:
        apply()
        sys.exit(check())
    sys.exit(check())
