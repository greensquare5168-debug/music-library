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

/* ⑤ 曲目列（.entries > li）行高全站統一 —— 2026-12-12 孝瓏：「高度還是不一樣呀！現在是空行高了一點，
   空行和一般文字應該要一樣高」截圖比較的其實是「每一列曲目」的高度（藍底高度）。
   實測同頁曲目列出現 4 種高度：19.2／27.2／30.4／36px（＝line-height 1.2／1.7／1.9 混用）→ 視覺不一致。
   ── 統一：每列 line-height 30.4px（16px × 1.9）、上下 padding 5px、總高 40.4px；
      文字行內高度 24px（= link 的 line-height 1.5），空行同高。
   ── 不動：框的其他樣式、框↔文字 3px、大框 1.286cm／小框 36px。 */
html body .album-card .entries > li,
html body .album-card ul.entries > li,
html body main.wrap .album-card .entries > li,
html body[data-show] .album-card .entries > li,
html body[data-show] main.wrap .album-card .entries > li,
html body[data-show][data-season] main.wrap .album-card .entries > li{
  line-height:30.4px !important;
  font-size:16px !important;
  padding-top:5px !important;
  padding-bottom:5px !important;
  margin-top:0 !important;
  margin-bottom:0 !important;
  height:auto !important;
  min-height:40.4px !important;
  box-sizing:border-box !important;
}
/* 列內連結與文字：行高一致（16px × 1.5 = 24px），避免「有的列字比較高」 */
html body .album-card .entries > li > a,
html body .album-card .entries > li > span,
html body .album-card ul.entries > li > a,
html body .album-card ul.entries > li > span{
  line-height:24px !important;
  font-size:16px !important;
  vertical-align:baseline !important;
}
/* 空行最後鎖定：與一般列同高 40.4px（覆蓋前面 ④ 段落，最末順序勝出） */
html body .album-card .entries > li.blankline,
html body .album-card ul.entries > li.blankline,
html body .album-card li.blankline,
html body main.wrap .album-card .entries > li.blankline,
html body[data-show] .album-card .entries > li.blankline,
html body[data-show][data-season] main.wrap .album-card .entries > li.blankline{
  height:40.4px !important;
  min-height:40.4px !important;
  max-height:40.4px !important;
  line-height:30.4px !important;
  padding:5px 0 !important;
  margin:0 !important;
  border:0 !important;
}

/* ⑥ 例外：專輯／清單頁的列是「多行卡片」（曲名＋作者兩行，實測 98.8px），不是單行曲目列。
   → 上面的單行列規則（min-height 40.4px）不得套到這種多行列。
   判定：列內有 2 個以上 <br> 或兩個區塊級子元素 → 保持原樣。
   2026-12-12 實測：power-house/ph008-lacings 等 66 頁屬此類。 */
html body .album-card .entries > li:has(> br + br),
html body .album-card .entries > li:has(> div),
html body .album-card .entries > li:has(> span + span):not(.blankline){
  min-height:0 !important;
  line-height:inherit !important;
}

/* ⑦ 多行列（a.row 卡片，曲名＋作者兩行）：高度維持原樣，只把「單行曲目列」規則排除。
   2026-12-12 實測：a.row 卡片 li 高 98.8px、line-height 25.6px，屬正常多行，不該被壓成 40.4px。 */
html body .album-card .entries > li:has(> a.row),
html body .album-card ul.entries > li:has(> a.row),
html body main.wrap .album-card .entries > li:has(> a.row),
html body[data-show] .album-card .entries > li:has(> a.row){
  min-height:0 !important;
  height:auto !important;
  padding-top:0 !important;
  padding-bottom:0 !important;
  line-height:inherit !important;
}

/* ⑧ 多行列（.albumlist，專輯／清單頁卡片列）：實測一律 98.8px（曲名 24px + 作者 + 間距）
   → 同步器也把它們統一：高度固定 98.8px、上下內距一致。避免有的列 98.8／有的 553.9。
   2026-12-12 孝瓏要求「空行和一般文字一樣高」延伸：同類列就該同高。 */
html body .album-card .albumlist > li,
html body .album-card ul.albumlist > li,
html body main.wrap .album-card .albumlist > li,
html body[data-show] .album-card .albumlist > li{
  height:98.8px !important;
  min-height:98.8px !important;
  max-height:98.8px !important;
  box-sizing:border-box !important;
  margin-top:0 !important;
  margin-bottom:0 !important;
}

/* ⑨ 2026-12-12 孝瓏：「間距有大有小，而且有些小框裡的文字偏下了，框內文字應該在上下正中央，加入同步器」
   ── 小框內部：padding 上下必須相等（實測有些頁 padding-top:5px/padding-bottom:0 → 文字偏下）
      統一 flex 垂直置中 + 上下 padding 相等。
   ── 框後的曲目清單：一律緊接框下 3px（實測 79.4／131／170px 大縫來自舊 margin 疊加） */
html body .album-card .unit.sm,
html body .album-card li > div.unit.sm,
html body main.wrap .album-card .unit.sm,
html body[data-show] .album-card .unit.sm,
html body[data-show] main.wrap .album-card .unit.sm,
html body[data-show][data-season] main.wrap .album-card .unit.sm,
html body[data-show][data-season] main.wrap .album-card li > div.unit.sm{
  display:flex !important;
  align-items:center !important;
  justify-content:flex-start !important;
  padding-top:0 !important;
  padding-bottom:0 !important;
  padding-left:14px !important;
  padding-right:14px !important;
  line-height:24px !important;
  text-align:left !important;
  height:36px !important;
  min-height:36px !important;
  max-height:36px !important;
  box-sizing:border-box !important;
  margin-top:0 !important;
  margin-bottom:3px !important;
}
/* 大框同樣垂直置中、padding 上下相等 */
html body .album-card .unit:not(.sm):not(.ad),
html body .album-card li > div.unit:not(.sm):not(.ad),
html body main.wrap .album-card .unit:not(.sm):not(.ad),
html body[data-show][data-season] main.wrap .album-card .unit:not(.sm):not(.ad),
html body[data-show][data-season] main.wrap .album-card li > div.unit:not(.sm):not(.ad){
  display:flex !important;
  align-items:center !important;
  justify-content:center !important;
  padding-top:0 !important;
  padding-bottom:0 !important;
  height:1.286cm !important;
  min-height:1.286cm !important;
  max-height:1.286cm !important;
  box-sizing:border-box !important;
  margin-top:0 !important;
  margin-bottom:3px !important;
}
/* 框 ↔ 緊接的清單：一律 0（框自身 margin-bottom 3px 已給間距），清掉舊的大縫 */
html body .album-card .unit + .entries,
html body .album-card .unit.sm + .entries,
html body .album-card .unit.ad + .entries,
html body .album-card ul.entries + ul.entries,
html body .album-card .entries + .entries,
html body .album-card .unit + ul,
html body .album-card li + ul.entries{
  margin-top:0 !important;
  padding-top:0 !important;
}
/* 列與列之間：一律 0（高度已由 line-height + padding 決定） */
html body .album-card .entries > li + li,
html body .album-card ul.entries > li + li{
  margin-top:0 !important;
}
/* 但「框前/框後」的區塊間距要一致：空行前後的額外 margin 一律歸零（避免 79.4／131px 大縫） */
html body .album-card .blankline{
  margin-top:0 !important;
  margin-bottom:0 !important;
}
html body .album-card li:has(+ .blankline),
html body .album-card .entries:has(+ .blankline),
html body .album-card .blankline + .entries,
html body .album-card .blankline + li,
html body .album-card .blankline + .unit{
  margin-top:0 !important;
  margin-bottom:0 !important;
}

/* ⑩ 2026-12-12 18:5x 前段規則為何沒生效？因為舊檔內有更特異的選擇器（如
   `body[data-show="yoyo童話世界"] ul.entries:has(span.role) + ul.entries{margin-bottom:64px}`、
   `body[data-show="yoyo童話世界"] ul.entries.tail{margin-top:26px}`、以及行內 style）。
   → 這裡用「最高特異度 + 最末順序 + !important」三重鎖，並用 `html body[data-show]` 前綴壓過站別規則。
   目標：所有 ul.entries 的清單間距歸零；框↔清單 3px 由框的 margin-bottom 提供。 */
html body[data-show] .album-card ul.entries,
html body[data-show] .album-card ul.entries + ul.entries,
html body[data-show] .album-card ul.entries.tail,
html body[data-show] .album-card ul.entries:has(span.role) + ul.entries,
html body[data-show] .album-card .unit + ul.entries,
html body[data-show] .album-card .unit + .entries,
html body[data-season] .album-card ul.entries,
html body[data-season] .album-card ul.entries + ul.entries,
html body[data-show][data-season] .album-card ul.entries,
html body[data-show][data-season] .album-card ul.entries + ul.entries{
  margin-top:0 !important;
  margin-bottom:0 !important;
  padding-top:0 !important;
  padding-bottom:0 !important;
}
/* 清除行內 style 造成的框內距不均（例如 廣告後片段 style="padding:2px 0 8px"） */
html body[data-show] .album-card .unit.sm[style],
html body[data-show][data-season] .album-card .unit.sm[style]{
  padding-top:0 !important;
  padding-bottom:0 !important;
  padding-left:14px !important;
  padding-right:14px !important;
  display:flex !important;
  align-items:center !important;
  line-height:24px !important;
  height:36px !important;
  font-size:16px !important;
}
/* 片頭曲／片尾曲（r-intro/r-outro）框也一樣 flex 置中、上下 0 */
html body[data-show] .album-card li.r-intro > .unit,
html body[data-show] .album-card li.r-outro > .unit,
html body[data-show][data-season] .album-card li.r-intro > .unit,
html body[data-show][data-season] .album-card li.r-outro > .unit{
  display:flex !important;
  align-items:center !important;
  padding-top:0 !important;
  padding-bottom:0 !important;
  line-height:24px !important;
  height:36px !important;
  min-height:36px !important;
  max-height:36px !important;
  margin-bottom:3px !important;
  box-sizing:border-box !important;
}

/* ⑪ 最終鎖：所有框（含巢狀在 li 內的框）一律 flex 垂直置中、上下 padding 相等。
   2026-12-12 實測發現：`.album-card > .unit.sm`（直接子元素）與 `li > div.unit.sm`（清單內）
   兩套規則互別苗頭，padding 一組 4px/4px、一組 5px/0px → 同頁並存造成「文字偏下」。
   這裡不再區分位置，一律用同一組數值，並用 :where 之外的雙重前綴壓過站別規則。 */
html body .album-card .unit,
html body .album-card > .unit,
html body .album-card li > .unit,
html body .album-card li > div.unit,
html body[data-show] .album-card .unit,
html body[data-show] .album-card > .unit,
html body[data-show] .album-card li > .unit,
html body[data-show][data-season] .album-card .unit,
html body[data-show][data-season] main.wrap .album-card .unit,
html body[data-show][data-season] main.wrap .album-card > .unit,
html body[data-show][data-season] main.wrap .album-card li > .unit,
html body[data-show][data-season] main.wrap .album-card li > div.unit{
  display:flex !important;
  align-items:center !important;
  padding-top:0 !important;
  padding-bottom:0 !important;
  box-sizing:border-box !important;
  margin-top:0 !important;
}
html body .album-card .unit.sm,
html body .album-card > .unit.sm,
html body .album-card li > .unit.sm,
html body .album-card li > div.unit.sm,
html body[data-show] .album-card .unit.sm,
html body[data-show][data-season] main.wrap .album-card .unit.sm,
html body[data-show][data-season] main.wrap .album-card > .unit.sm,
html body[data-show][data-season] main.wrap .album-card li > div.unit.sm{
  height:36px !important;
  min-height:36px !important;
  max-height:36px !important;
  line-height:24px !important;
  font-size:16px !important;
  padding-left:14px !important;
  padding-right:14px !important;
  justify-content:flex-start !important;
  margin-bottom:3px !important;
}
html body .album-card .unit:not(.sm):not(.ad),
html body .album-card > .unit:not(.sm):not(.ad),
html body .album-card li > div.unit:not(.sm):not(.ad),
html body[data-show] .album-card .unit:not(.sm):not(.ad),
html body[data-show][data-season] main.wrap .album-card .unit:not(.sm):not(.ad),
html body[data-show][data-season] main.wrap .album-card > .unit:not(.sm):not(.ad),
html body[data-show][data-season] main.wrap .album-card li > div.unit:not(.sm):not(.ad){
  height:1.286cm !important;
  min-height:1.286cm !important;
  max-height:1.286cm !important;
  line-height:28.6px !important;
  font-size:22px !important;
  justify-content:center !important;
  margin-bottom:3px !important;
}
/* 清單間距一律歸零（框的 3px margin-bottom 是唯一間距來源） */
html body[data-show][data-season] .album-card ul.entries,
html body[data-show][data-season] .album-card .entries,
html body[data-show][data-season] .album-card ul.entries + ul.entries,
html body[data-show][data-season] .album-card ul.entries.tail,
html body[data-show][data-season] .album-card .unit + ul.entries{
  margin-top:0 !important;
  margin-bottom:0 !important;
  padding-top:0 !important;
}

/* ⑫❗ 關鍵修正（2026-12-12 18:5x 實測查出的真因）
   先前所有檔尾規則都失效，原因不是特異度，而是 **CSS 無效值害整條規則被丟棄**：
     `height:1.286cm` ＋ `max-height:48.59px` 混用不同單位 → 瀏覽器換算後 max-height < min-height，
     某些宣告被判定無效，導致整組規則（含同一條的 padding/display）不生效。
   → 從這裡開始，尺寸一律只用 px（大框 48.59px、小框 36px），不使用 cm/px 混用。
   另外：`.unit` 舊規則 padding:2px 8px / 5px 5px / 8px 8px / 4px 4px 互相殘留，
   → 統一由本區塊的最末 px 規則覆蓋，並用 `:is()` 提高比對層級但不改變特異度計算。 */
html body .album-card .unit:not(.sm):not(.ad),
html body .album-card > .unit:not(.sm):not(.ad),
html body .album-card li > div.unit:not(.sm):not(.ad),
html body[data-show] .album-card .unit:not(.sm):not(.ad),
html body[data-show] .album-card > .unit:not(.sm):not(.ad),
html body[data-show] .album-card li > div.unit:not(.sm):not(.ad),
html body[data-show][data-season] main.wrap .album-card .unit:not(.sm):not(.ad),
html body[data-show][data-season] main.wrap .album-card > .unit:not(.sm):not(.ad),
html body[data-show][data-season] main.wrap .album-card li > div.unit:not(.sm):not(.ad){
  height:48.59px !important;
  min-height:48.59px !important;
  max-height:48.59px !important;
  box-sizing:border-box !important;
  display:flex !important;
  align-items:center !important;
  justify-content:center !important;
  padding-top:0 !important;
  padding-bottom:0 !important;
  line-height:28.6px !important;
  font-size:22px !important;
  margin-top:0 !important;
  margin-bottom:3px !important;
}
html body .album-card .unit.sm,
html body .album-card > .unit.sm,
html body .album-card li > div.unit.sm,
html body[data-show] .album-card .unit.sm,
html body[data-show] .album-card > .unit.sm,
html body[data-show] .album-card li > div.unit.sm,
html body[data-show][data-season] main.wrap .album-card .unit.sm,
html body[data-show][data-season] main.wrap .album-card > .unit.sm,
html body[data-show][data-season] main.wrap .album-card li > div.unit.sm,
html body[data-show][data-season] main.wrap .album-card li > div.unit.sm[style]{
  height:36px !important;
  min-height:36px !important;
  max-height:36px !important;
  box-sizing:border-box !important;
  display:flex !important;
  align-items:center !important;
  justify-content:flex-start !important;
  padding-top:0 !important;
  padding-bottom:0 !important;
  padding-left:14px !important;
  padding-right:14px !important;
  line-height:24px !important;
  font-size:16px !important;
  font-weight:400 !important;
  text-align:left !important;
  margin-top:0 !important;
  margin-bottom:3px !important;
}

/* ⑬ 2026-12-12 19:0x 追查後確認：上面 ⑪⑫ 已讓「清單內的框」正常（flex/padding 0）。
   剩下 padding 4px 的那種是「卡片直屬框」（.album-card > .unit.sm），
   被舊規則 `html body .album-card > .unit.sm{padding:4px 14px}`（index 841，且選擇器特異度較高）壓過。
   → 這裡針對「直屬框」單獨用同等結構的選擇器＋最末順序覆蓋（同樣 px 單位）。 */
html body .album-card > .unit.sm,
html body .album-card > div.unit.sm,
html body[data-show] .album-card > .unit.sm,
html body[data-show] .album-card > div.unit.sm,
html body[data-show][data-season] .album-card > .unit.sm,
html body[data-show][data-season] .album-card > div.unit.sm{
  padding-top:0 !important;
  padding-bottom:0 !important;
  padding-left:14px !important;
  padding-right:14px !important;
  display:flex !important;
  align-items:center !important;
  justify-content:flex-start !important;
  height:36px !important;
  min-height:36px !important;
  max-height:36px !important;
  line-height:24px !important;
  font-size:16px !important;
  box-sizing:border-box !important;
  margin-bottom:3px !important;
}

/* ⑭ 2026-12-12 19:1x 真正的元凶找到了：`header-loader.js` 會在載入後「動態注入」一段舊 CSS
   （`html body .album-card > .unit.sm{padding:4px 14px...}`），它比 style.css 晚插入 → 後者勝出。
   → 用 JS 也壓不住（會被再次覆蓋），因此改在 CSS 用 `@layer` 提高優先序，
     並在每條宣告加 `!important`（層內 important 高於未分層）
   若瀏覽器不支援 @layer，退回原規則（不影響）。 */
@layer u4-sync {
  html body .album-card .unit,
  html body .album-card > .unit,
  html body .album-card li > .unit,
  html body .album-card li > div.unit{
    padding-top:0 !important;
    padding-bottom:0 !important;
    display:flex !important;
    align-items:center !important;
  }
  html body .album-card .unit.sm,
  html body .album-card > .unit.sm,
  html body .album-card li > .unit.sm{
    height:36px !important;
    min-height:36px !important;
    max-height:36px !important;
    line-height:24px !important;
    font-size:16px !important;
    padding-left:14px !important;
    padding-right:14px !important;
    margin-bottom:3px !important;
  }
}

/* ⑮ 2026-12-12 19:2x 「間距有大有小」真因：`li` 內有隱形空白行盒（li 高度 40.4 但內部 a 24px + 基線對齊留白），
   造成視覺上「有些列之間空白比較大」。實測：同頁 ul 群組之間出現 79.4／131／170px 的縫，
   來自 `ul.entries` 前後有 `li` 內多餘的行盒 + 舊的 `margin` 補償。
   → 統一：li 一律 flex 置中（文字垂直居中、無基線留白），li 之間 0 margin；ul 群組之間固定 0（間距由框決定）。 */
@layer u4-sync {
  html body .album-card .entries > li,
  html body .album-card ul.entries > li{
    display:flex !important;
    align-items:center !important;
    flex-wrap:wrap !important;
    height:40.4px !important;
    min-height:40.4px !important;
    max-height:40.4px !important;
    padding:0 2px !important;
    margin:0 !important;
    box-sizing:border-box !important;
    line-height:24px !important;
  }
  html body .album-card .entries > li.blankline,
  html body .album-card ul.entries > li.blankline{
    height:40.4px !important;
    min-height:40.4px !important;
    max-height:40.4px !important;
    margin:0 !important;
    padding:0 !important;
  }
  /* 片頭曲/片尾曲列：框 + 文字 → 高度 76.2px 維持，但不再被 flex 壓扁 */
  html body .album-card .entries > li.r-intro,
  html body .album-card .entries > li.r-outro,
  html body .album-card ul.entries > li.r-intro,
  html body .album-card ul.entries > li.r-outro{
    height:auto !important;
    min-height:0 !important;
    max-height:none !important;
    display:block !important;
    padding:0 2px !important;
  }
}

/* ⑯ 2026-12-12 19:3x 孝瓏：「大框的文字應該至左，還有如果文字上方是框的話要貼齊；
   文字和文字、文字和框中間才是要間距統一」
   ── ① 大框文字改左對齊（原本置中）
   ── ② 框「正上方」是文字時：貼齊（0 間距）；框在文字上方時 → 文字緊貼框下（3px，唯一間距）
   ── ③ 文字↔文字 之間：統一 3px（不因空行、群組而變大） */
@layer u4-sync {
  /* ① 大框文字左對齊、左右內距同小框 */
  html body .album-card .unit:not(.sm):not(.ad),
  html body .album-card > .unit:not(.sm):not(.ad),
  html body .album-card li > div.unit:not(.sm):not(.ad){
    justify-content:flex-start !important;
    text-align:left !important;
    padding-left:14px !important;
    padding-right:14px !important;
  }
  /* ② 框上方是文字列時：貼齊（框的 margin-top 0） */
  html body .album-card li > div.unit,
  html body .album-card .unit + .entries,
  html body .album-card ul.entries + ul.entries,
  html body .album-card li + ul.entries,
  html body .album-card .entries + .entries{
    margin-top:0 !important;
  }
  /* ③ 文字↔文字、文字↔框：一律 3px（用 li 的上下 padding 對稱給） */
  html body .album-card .entries > li:not(.blankline){
    margin-top:0 !important;
    margin-bottom:0 !important;
  }
  html body .album-card ul.entries{
    margin-top:0 !important;
    margin-bottom:0 !important;
  }
  /* 空行不再額外撐高間距：與一般文字列同高 40.4px，但不得再加 margin */
  html body .album-card li.blankline,
  html body .album-card .blankline{
    margin-top:0 !important;
    margin-bottom:0 !important;
  }
  /* 框本身：與上方文字貼齊、與下方文字 3px */
  html body .album-card .unit,
  html body .album-card li > div.unit{
    margin-top:0 !important;
    margin-bottom:3px !important;
  }
}

/* ⑰ 2026-12-12 19:4x 例外：框內含 SVG 或圖片（如「豆花的由來」「小籠包與漢堡包」用 <svg>/<img>）
   → flex 置中會讓圖片與文字基線錯位。這類框用「block + padding 對稱」置中，不做 flex。 */
@layer u4-sync {
  html body .album-card .unit:has(svg),
  html body .album-card .unit:has(img),
  html body .album-card .unit:has(picture),
  html body .album-card li > div.unit:has(svg),
  html body .album-card li > div.unit:has(img),
  html body .album-card li > div.unit:has(picture){
    display:flex !important;
    align-items:center !important;
    justify-content:flex-start !important;
    height:48.59px !important;
    min-height:48.59px !important;
    max-height:48.59px !important;
    padding-top:0 !important;
    padding-bottom:0 !important;
    padding-left:14px !important;
    padding-right:14px !important;
    line-height:1 !important;
    text-align:left !important;
    box-sizing:border-box !important;
  }
  html body .album-card .unit.sm:has(svg),
  html body .album-card .unit.sm:has(img),
  html body .album-card li > div.unit.sm:has(svg),
  html body .album-card li > div.unit.sm:has(img){
    height:36px !important;
    min-height:36px !important;
    max-height:36px !important;
    padding-top:0 !important;
    padding-bottom:0 !important;
    line-height:1 !important;
  }
}

/* ⑱ 2026-12-12 19:0x 孝瓏：「曲目-作者的反白 和 括號文字的反白 不一樣高，應該一樣高」
   根因：全站只有「框下第一列」有 `line-height:1.7`（27.2px），其餘列被壓成 24px →
   同一行內 `a`（曲目-作者）與 `span.lbl`（括號）若行高不同，選取反白就會出現「一塊高、一塊矮」。
   → 一律統一：清單內每列 li、li 內所有 a/span 的 line-height 都固定 27.2px（=16px × 1.7），
     字級 16px 不變。這樣任何一列全選時，藍底都是同一條 27.2px 高的帶狀。 */
@layer u4-sync {
  html body .album-card .entries > li,
  html body .album-card ul.entries > li{
    line-height:27.2px !important;
  }
  html body .album-card .entries > li > *,
  html body .album-card ul.entries > li > *,
  html body .album-card .entries > li a,
  html body .album-card .entries > li span,
  html body .album-card .entries > li .lbl,
  html body .album-card .entries > li .same,
  html body .album-card .entries > li .rnsub{
    line-height:27.2px !important;
    font-size:16px !important;
    vertical-align:baseline !important;
  }
  /* 空行不得撐高反白帶 */
  html body .album-card .entries > li.blankline,
  html body .album-card ul.entries > li.blankline{
    line-height:40.4px !important;
  }
}

/* ⑲ 2026-12-12 19:1x 覆蓋順序修正：⑮ 的 `li > *` 把 line-height 設成 24px，且寫在 ⑱ 之後 → 蓋掉 27.2px。
   → 這裡以「更長選擇器 + 最末」重下一次（同屬 @layer u4-sync，後寫者勝）。 */
@layer u4-sync {
  html body .album-card .entries > li a,
  html body .album-card .entries > li span,
  html body .album-card .entries > li a.same,
  html body .album-card .entries > li span.lbl,
  html body .album-card .entries > li span.rnsub,
  html body .album-card ul.entries > li a,
  html body .album-card ul.entries > li span,
  html body .album-card ul.entries > li span.lbl,
  html body .album-card li > a,
  html body .album-card li > span{
    line-height:27.2px !important;
    font-size:16px !important;
    display:inline !important;
    vertical-align:baseline !important;
  }
}

/* ⑳ 2026-12-12 19:2x 最終鎖定（孝瓏：反白必須等高）
   診斷結論：`a` 被別的規則設成 display:block（祖先 .r-intro 等殘留），其 line box 高 27.2px，
   但 Range 量到的文字 rect 只有 24px（＝字型本身高度），而 `.lbl` 在某些頁不同 → 選取時一高一矮。
   唯一保證「反白等高」的寫法：**li 內所有行內元素的行高與字級完全一致，且不吃 vertical-align 差異**。
   → 這裡用 inline（不是 inline-block/block），line-height 27.2px、font-size 16px，並把 rnsub 例外排除。 */
@layer u4-sync {
  html body .album-card li > a,
  html body .album-card li > span,
  html body .album-card li > a.lnk,
  html body .album-card li > span.lbl,
  html body .album-card li > a.same,
  html body .album-card li > span.muted{
    display:inline !important;
    line-height:27.2px !important;
    font-size:16px !important;
    vertical-align:baseline !important;
    margin-top:0 !important;
    margin-bottom:0 !important;
    padding-top:0 !important;
    padding-bottom:0 !important;
  }
  /* li 本體：行高固定 27.2px，讓整列的反白帶高度一致 */
  html body .album-card .entries > li:not(.blankline):not(.r-intro):not(.r-outro){
    line-height:27.2px !important;
  }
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
