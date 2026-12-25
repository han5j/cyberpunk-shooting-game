# 虛空收割者：天頂突擊 (Void Harvester)

![Void Harvester Key Art](poster.png)

一款零依賴、60fps+ 穩定運行的賽博龐克彈幕 Roguelike 太空射擊遊戲，結合 **Bullet-Heaven 爽感構築**、**雙生武器協同進化**、**每日挑戰種子碼**、**雙階段巨型 Boss 戰**、**擦彈 / 連擊 / 相位閃避** 與 **機庫永久養成**。

---

## 核心特色 (v2.5)

- **4 大覺醒武器 + 4 種雙生協同進化 (`SYNERGY EVOLUTIONS`)**：
  - 脈衝散彈 (`SPREAD`) + 射頻壓縮 → **`SUPERNOVA` 超新星**（雙環螺旋貫穿彈幕）
  - 貫穿雷射 (`LASER`) + 獵鷹鎖定 → **`PRISM` 稜鏡殲滅**（三束全屏高暴擊稜鏡光束）
  - 追蹤蜂群 (`MISSILE`) + 連鎖引爆 → **`CATACLYSM` 災厄核彈**（命中觸發大型電漿核爆震波）
  - 電弧鎖鏈 (`TESLA`，可於機庫解鎖) + 狂熱延長 → **`TEMPEST` 風暴奇點**（14 連鎖磁暴電弧）
- **每日挑戰種子碼 (`DAILY RUN`)**：以 UTC 日期作為固定隨機種子，公平重現相同起始武器與波次編隊，並獨立記錄今日最佳分數。
- **四語系多語言支援 (i18n)**：內建 **繁體中文 (`zh-TW`)**、**简体中文 (`zh-CN`)**、**English (`en`)**、**日本語 (`ja`)** 即時切換。
- **Steam Deck / 遊戲手把支援**：原生 HTML5 Gamepad API（左類比/十字鍵移動、`A`/`RB` 閃避、`B`/`X`/`LB` 終極脈衝、`Y` 自動駕駛、`Start` 暫停）。
- **五大雙階段 Boss + 無盡星域強化**：每隻 Boss 皆具備獨特外型、雷射預警光束、50% 血量二階段狂暴 (`ENRAGED`)，第 6 關起持續循環並追加高階前綴與狙擊彈幕。
- **雙模式程序化音訊引擎**：內建 **Dark Synthwave**（Boss 戰強化節奏）與 **Lo-Fi 侘寂** 兩種 Web Audio BGM 模式與完整動態音效。
- **Steam / Electron 桌面打包就緒**：內建 `electron/` 桌面殼層（`F11` 全螢幕、`M` 鍵**置頂伴隨小窗**）與可選降級的 `steamworks.js` 橋接器（Cloud Save / Achievements）。

---

## 操作方式

| 鍵盤 / 滑鼠 | 遊戲手把 / Steam Deck | 功能 |
| :--- | :--- | :--- |
| `WASD` / 方向鍵 / 滑鼠拖曳 | 左類比 / 十字鍵 | 移動戰機（自動連發） |
| `Shift` / 滑鼠右鍵 | `A` / `RB` | 相位閃避（含無敵幀） |
| `Space` | `B` / `X` / `LB` | 施放終極脈衝 `NOVA`（能量滿 100%） |
| `F` | `Y` | 切換自動駕駛 AI |
| `M` | — | 切換右下角小窗伴隨模式 |
| `Esc` / `P` | `Start` | 暫停與語言/音訊/操作設定 |
| `R` | — | 戰略撤退回港（保留普通模式進度） |
| `1` / `2` / `3` / `E` | `X` / `Y` / `B` / `LB` | 升級介面快選卡牌 / 重抽 |
| `F11` (桌面版) | — | 切換全螢幕 |

---

## 專案結構

```text
.
├── index.html                  # 語意化遊戲殼層與多語系 DOM
├── style.css                   # 賽博龐克 UI 設計系統與響應式樣式
├── poster.png                  # 主視覺 Key Art
├── package.json                # Electron 打包與 CI 檢查腳本
├── js/
│   ├── config.js               # 武器、雙生進化、Boss、機庫、成就、種子 PRNG
│   ├── i18n.js                 # 四語系字典與即時切換引擎
│   ├── storage.js              # LocalStorage 安全存檔、離線收益、每日最佳紀錄
│   ├── audio.js                # Dark Synthwave / Lo-Fi 雙模式 Web Audio 引擎
│   ├── renderer.js             # 高效能 Canvas2D 渲染器與發光貼圖快取
│   └── game.js                 # Delta-Time 主循環、波次導演、手把支援、UI 控制器
├── electron/
│   ├── main.js                 # Electron 主進程（全螢幕 + 置頂小窗 IPC）
│   ├── preload.js              # 安全 ContextBridge 橋接
│   └── steam-bridge.js         # 選用 Steamworks.js 整合（離線安全降級）
├── .github/workflows/ci.yml    # GitHub Actions 語法與 i18n 完整性檢查
└── docs/
    └── STEAM_OPS_PLAYBOOK.md   # Steam 上架與熱門遊戲運營企劃書
```

---

## 本地啟動與驗證

```bash
# 網頁版（無需安裝任何套件，亦可直接雙擊 index.html）
npm run web

# 語法檢查
npm run check

# 桌面版開發 / 打包（需先 npm install）
npm start
npm run build:win   # 或 build:mac / build:linux
```

詳細商店頁規劃、定價策略、Demo 願望單漏斗與長線運營路線請參閱 [docs/STEAM_OPS_PLAYBOOK.md](docs/STEAM_OPS_PLAYBOOK.md)。
