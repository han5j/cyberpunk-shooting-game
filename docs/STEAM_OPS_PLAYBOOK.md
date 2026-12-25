# 《虛空收割者：天頂突擊》(Void Harvester) Steam 熱門級運營企劃書

本文件針對本專案現況制定 **從 Web 原型走向 Steam 熱門獨立遊戲** 的完整產品化、上架與長線運營方案。

---

## 1. 產品定位與競品對標

- **品類標籤**：`Bullet Heaven` / `Roguelike` / `Shoot 'Em Up` / `Cyberpunk` / `Arcade` / `Idler Companion`
- **對標作品**：
  - *Nova Drift*（流派構築深度與視覺清晰度）
  - *Vampire Survivors* / *Brotato*（3 分鐘上手、局外養成循環、極低價位高口碑）
  - *Bongo Cat* / 桌面小窗類遊戲（本作獨特差異化賣點：**`M` 鍵小窗伴隨掛機 AI 模式**！）
- **核心差異化賣點 (Hook)**：
  1. **「上班摸魚 × 硬核彈幕」雙模式切換**：全螢幕是爽感爆表的賽博彈幕，一鍵縮小成右下角 AI 自動狩獵伴隨小窗。
  2. **高可讀性霓虹美學 + 雙模式動態音訊**：Dark Synthwave 與 Lo-Fi 侘寂自由切換。
  3. **超短單局節奏 (5–15 分鐘)** + 永久機庫成長與戰略撤退機制。

---

## 2. Steam 商店頁優化清單

### 必備視覺資產規格
- `Header Capsule` (920×430)：使用 `poster.png` 構圖重製橫幅，左側主戰機對決右側泰坦，疊加高對比中文/英文 Logo。
- `Main Capsule` (1232×706)、`Small Capsule` (462×174)、`Vertical Capsule` (748×896)
- `Trailer`（30–45 秒無廢話實機剪輯）：
  - `0–3s`：Lv.10 星系死光 / 電弧鎖鏈橫掃全螢幕爆炸
  - `4–12s`：雙階段 Boss 雷射預警 + 擦彈 + 相位閃避特寫
  - `13–22s`：三選一升級卡牌構築加速剪輯
  - `23–30s`：一鍵切換「右下角小窗 AI 伴隨模式」驚喜轉場
  - `31–38s`：機庫升級與成就解鎖畫面 + Wishlist CTA
- **5 張核心截圖**：高密度彈幕對決、Boss 二階段狂暴、三選一稀有卡牌、機庫全開界面、小窗掛機模式。

### 商店短文案範例 (繁中)
> **一鍵切換硬核彈幕與桌面伴隨小窗！** 駕馭 4 大可覺醒至 Lv.10 的賽博武器，在無盡星域中擦彈、閃避、斬殺雙階段巨型 Boss。收集量子晶片強化自律僚機與機體核心，打造屬於你的終極清場構築！

### 建議標籤 (Tags 優先序)
1. `Roguelite`
2. `Bullet Hell`
3. `Shoot 'Em Up`
4. `Cyberpunk`
5. `Score Attack`
6. `Sci-fi`
7. `Arcade`
8. `Idler` / `Casual`
9. `Fast-Paced`
10. `Indie`

---

## 3. 版本演進與內容擴充路線 (Roadmap)

### v2.0（已完成 — 本次優化）
- [x] Delta-Time 穩定物理與 HiDPI 畫質適配
- [x] 預渲染發光貼圖快取（消除 `shadowBlur` 卡頓）
- [x] 修復 Stage 6+ Boss 停火、碰撞負寬度、陣列刪除漏判、撤退重設等級等多項重大 Bug
- [x] 新增 `TESLA` 電弧鎖鏈武器、擦彈 (Graze)、相位閃避 (Dash)、連擊倍率 (`x5 OVERDRIVE`)
- [x] 五大 Boss 雙階段狂暴與雷射預警
- [x] 機庫永久核心強化、12 項成就、設定選單、雙模式 BGM、Toast 通知

### v2.5（Demo / Steam Next Fest 前）
- [ ] **Steamworks 整合**：Tauri / Electron 封裝 + Steam Achievements + Cloud Save + 好友排行榜
- [ ] **手把 / Steam Deck 完整適配**：支援 Gamepad API 與 `1280×800` 字體安全區
- [ ] **多語系 i18n**：繁中 / 簡中 / 英文 / 日文（Steam 射擊遊戲四大核心市場）
- [ ] **雙生構築協同進化 (Synergy Evolutions)**：例如 `LASER + 獵鷹鎖定 = 稜鏡分光束`、`MISSILE + 連鎖引爆 = 核彈蜂群`

### v3.0（正式版 EA / 1.0）
- [ ] **3 架可選初始機體**（平衡型 / 高爆脆皮型 / 無人機指揮官）
- [ ] **每日挑戰種子碼 (Daily Seed Run)** + 全球排行榜（大幅提升 D7 / D30 留存與實況話題）
- [ ] **無縫背景掛機透明窗模式**（Electron Transparent Always-on-Top Window，成為真正的 Steam 爆款桌面伴隨遊戲！）

---

## 4. 商業化與定價策略

- **建議定價**：NT\$ 88 – NT\$ 138（USD \$3.99 – \$4.99），首發 14 天 **-20% 折扣**。
- **零 Pay-to-Win**：所有晶片與解鎖純靠遊戲內遊玩與離線收益取得，符合 Steam 玩家高度敏感的單機口碑原則。
- **免費試玩版 (Demo)**：開放前 3 關 + 2 架武器 + 基礎機庫，完整繼承存檔至正式版，最大化願望單轉化。

---

## 5. 發行節奏與行銷漏斗

1. **Pre-Launch（發售前 8–12 週）**：上線 Steam 商店頁與公開 Web/Steam Demo；每周發布 1 支 15 秒 GIF/Shorts（重點展示「Lv.10 爽感蛻變」與「一鍵縮小摸魚模式」）。
2. **Steam Next Fest（目標至少 5,000–10,000 Wishlists）**：參與新品節直播，主動聯繫中小型 Roguelite / Steam Deck / 職場摸魚類實況主發放 Key。
3. **發售後 30 天（衝刺「壓倒性好評」）**：
   - 第 3 天：修復玩家回報的平衡與操控細節（Quick Hotfix）
   - 第 14 天：推出「新武器 / 新成就」免費小型更新並發布視覺化 Patch Notes
   - 第 30 天：開啟 **Daily Run 排行榜**，形成社群曬分循環。

---

## 6. 核心數據指標 (KPIs)

| 指標 | 目標值 | 觀察重點 |
| :--- | :--- | :--- |
| 首局 3 分鐘留存 | ≥ 80% | 前 60 秒內是否體驗到第一次升級與爽感爆發 |
| Demo 轉 Wishlist 率 | ≥ 12% | Boss 1 擊敗率與機庫初次升級達成率 |
| Steam Deck 相容性 | Verified / Playable | 字體尺寸、手把導航、60fps 續航表現 |
| Steam 好評率 | ≥ 90% | 讀檔穩定性、無惡性 Bug、性價比口碑 |
