# 《黃帝內經》全文資料怎麼做出來的

產出：`data/neijing_fulltext.json`（`python web/build.py` 會複製成 `docs/data/neijing-full.json`）。授權：CC BY-SA 4.0（來源與本站改作部分皆同）。

1. 下載來源（只讀，公開 repo）：
   - `git clone -b tls https://github.com/kanripo/KR3e0001 suwen_tls`（《素問》已標點本）
   - `git clone https://github.com/kanripo/KR3e0001 suwen_sbck`（四部叢刊《素問》，比對用）
   - `git clone https://github.com/kanripo/KR3e0002 lingshu_sbck`（四部叢刊《靈樞》）
2. 在這個資料夾執行：
   - `python3 parse_suwen.py ../suwen_tls suwen_raw.json`：去掉段落編號，「旡」改「無」，兩個私用區字改「瞚」「敶」。
   - `python3 sbck_suwen.py ../suwen_sbck sbck_suwen.json`：取出四部叢刊《素問》正文（刪注文、卷末音釋）。
   - `python3 parse_lingshu.py ../lingshu_sbck lingshu_raw.json`：取出《靈樞》正文，依 `display_variants.json` 把異體字改成通行字。
   - `ling_punct/NN.txt`：《靈樞》各篇的 AI 標點稿；`check_punct.py` 檢查去掉標點後與原文逐字相同（原本寫死在 /home/claude/build，重跑時改路徑）。
   - `python3 build_full.py`：合併成全文 JSON。《素問》每段與四部叢刊本比對（`variants.json` 把異體字視為相同），標成 same／diff／none；《靈樞》刪去卷次標記與卷末雜字，第 74 篇刪去轉錄本錯收的一頁《素問》文字，第 59 篇篇名改「衛氣失常」。
3. 已知限制：還沒與顧從德本逐字校對；四部叢刊《素問》轉錄本缺少第 26、46、50 篇篇題與部分頁面；《靈樞》標點未經人工校對。
