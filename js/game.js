/**
 * 虛空收割者：天頂突擊 - Void Harvester v2.0
 * 核心遊戲引擎：Delta-Time 循環、波次導演、五大雙階段 Boss、Roguelike 協同、機庫養成與成就系統
 */

(function () {
    'use strict';

    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    let WIDTH = window.innerWidth;
    let HEIGHT = window.innerHeight;
    let DPR = Math.min(2, window.devicePixelRatio || 1);

    function resizeCanvas() {
        const container = document.getElementById('game-container');
        const rect = container ? container.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
        WIDTH = Math.max(280, Math.floor(rect.width));
        HEIGHT = Math.max(360, Math.floor(rect.height));
        DPR = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(WIDTH * DPR);
        canvas.height = Math.floor(HEIGHT * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        if (player) {
            player.x = Math.max(0, Math.min(WIDTH - player.width, player.x));
            player.y = Math.max(0, Math.min(HEIGHT - player.height, player.y));
        }
        initBackgroundEntities();
    }

    // DOM 參考
    const DOM = {
        startScreen: document.getElementById('start-screen'),
        hangarScreen: document.getElementById('hangar-screen'),
        achievementsScreen: document.getElementById('achievements-screen'),
        pauseScreen: document.getElementById('pause-screen'),
        confirmPopup: document.getElementById('confirm-popup'),
        levelUpScreen: document.getElementById('level-up-screen'),
        gameOverScreen: document.getElementById('game-over-screen'),
        cardsContainer: document.getElementById('cards-container'),
        bossUi: document.getElementById('boss-ui'),
        bossName: document.getElementById('boss-name'),
        bossHpBar: document.getElementById('boss-hp-bar'),
        bossPhaseBadge: document.getElementById('boss-phase-badge'),
        expBar: document.getElementById('exp-bar'),
        levelDisplay: document.getElementById('level-display'),
        stageDisplay: document.getElementById('stage-display'),
        scoreEl: document.getElementById('score'),
        chipsEl: document.getElementById('chips-display'),
        livesEl: document.getElementById('lives'),
        weaponTypeEl: document.getElementById('weapon-type'),
        weaponLevelEl: document.getElementById('weapon-level'),
        autoBtn: document.getElementById('auto-display'),
        miniBtn: document.getElementById('mini-display'),
        energyBar: document.getElementById('energy-bar'),
        ultHint: document.getElementById('ult-hint'),
        dashBar: document.getElementById('dash-bar'),
        comboBox: document.getElementById('combo-box'),
        comboCount: document.getElementById('combo-count'),
        comboMult: document.getElementById('combo-mult'),
        sectorBanner: document.getElementById('sector-banner'),
        sectorTitle: document.getElementById('sector-title'),
        sectorSub: document.getElementById('sector-sub'),
        buildStrip: document.getElementById('build-strip'),
        toastStack: document.getElementById('toast-stack'),
        startBtn: document.getElementById('start-btn'),
        hangarChips: document.getElementById('hangar-chips'),
        hangarDroneGrid: document.getElementById('hangar-drone-grid'),
        hangarMetaGrid: document.getElementById('hangar-meta-grid'),
        weaponSelector: document.getElementById('weapon-selector'),
        achGrid: document.getElementById('ach-grid'),
        achSummary: document.getElementById('ach-summary'),
        statsStrip: document.getElementById('stats-strip'),
        menuBestScore: document.getElementById('menu-best-score'),
        menuBestStage: document.getElementById('menu-best-stage'),
        menuChips: document.getElementById('menu-chips'),
        menuAchCount: document.getElementById('menu-ach-count'),
        rerollBtn: document.getElementById('reroll-btn'),
        rerollCount: document.getElementById('reroll-count'),
        crtOverlay: document.getElementById('crt-overlay')
    };

    // 核心狀態
    let currentState = STATE.MENU;
    let prePauseState = STATE.PLAYING;
    let previousModalState = STATE.MENU;
    let currentStage = 1;
    let score = 0;
    let runKills = 0;
    let runGraze = 0;
    let runChips = 0;
    let runMaxCombo = 0;
    let runTime = 0;
    let combo = 0;
    let comboTimer = 0;
    let isAutoMode = false;
    let isSessionActive = false;
    let isDailyRun = false;
    let dailySeed = getTodaySeed();
    let dailyRng = null;
    let isShowingStageClearCard = false;
    let pendingLevelUps = 0;
    let isStageClearPending = false;
    let activeCardChoices = [];
    let rerollsLeft = 1;
    let bossDamageTaken = false;
    let currentTheme = getSectorTheme(1);
    let gamepadToastShown = false;
    const prevPadButtons = {};

    function rand() {
        return isDailyRun && dailyRng ? dailyRng() : Math.random();
    }

    // 視覺與打擊感狀態
    let globalTime = 0;
    let bgScroll = 0;
    let frameCount = 0;
    let lastRafTime = 0;
    let hitstopTimer = 0;
    let shakeTrauma = 0;
    let flashAlpha = 0;
    let flashColor = '#ffffff';
    let warpFactor = 0;
    let warningTimer = 0;
    let transitionTimer = 0;
    let waveTimer = 0;
    let waveIndex = 0;
    let boss = null;
    let player = null;
    let saveAccum = 0;

    // 實體陣列
    let stars = [];
    let structures = [];
    let bullets = [];
    let enemyBullets = [];
    let enemies = [];
    let expGems = [];
    let cores = [];
    let items = [];
    let drones = [];
    let particles = [];
    let shockwaves = [];
    let lightningArcs = [];
    let floatTexts = [];

    // 輸入
    const keys = {};
    let pointerActive = false;
    let pointerX = 0;
    let pointerY = 0;

    // 綁定音訊狀態查詢
    AudioEngine.getStateRef = () => ({
        state: currentState,
        stage: currentStage,
        boss: currentState === STATE.BOSS_FIGHT
    });

    // ==========================================
    // 工具：Toast、震動、閃光、背景、電弧
    // ==========================================
    function showToast(title, body = '', accent = '#00f2fe', icon = '💠', duration = 3400) {
        if (!DOM.toastStack) return;
        const el = document.createElement('div');
        el.className = 'toast-item';
        el.style.borderColor = accent;
        el.innerHTML = `
            <div class="toast-icon" style="color:${accent}">${icon}</div>
            <div class="toast-text">
                <div class="toast-title" style="color:${accent}">${title}</div>
                ${body ? `<div class="toast-body">${body}</div>` : ''}
            </div>
        `;
        DOM.toastStack.appendChild(el);
        requestAnimationFrame(() => el.classList.add('show'));
        setTimeout(() => {
            el.classList.remove('show');
            setTimeout(() => el.remove(), 350);
        }, duration);
    }

    function addShake(amount) {
        if (!StorageManager.data.settings.screenShake) return;
        shakeTrauma = Math.min(1, shakeTrauma + amount);
    }

    function triggerFlash(color = '#ffffff', alpha = 0.55) {
        flashColor = color;
        flashAlpha = Math.max(flashAlpha, alpha);
    }

    function triggerHitstop(sec = 0.045) {
        hitstopTimer = Math.max(hitstopTimer, sec);
    }

    function spawnBanner(title, sub, color = '#00f2fe') {
        if (!DOM.sectorBanner) return;
        DOM.sectorTitle.innerText = title;
        DOM.sectorTitle.style.color = color;
        DOM.sectorSub.innerText = sub;
        DOM.sectorBanner.classList.remove('active');
        void DOM.sectorBanner.offsetWidth;
        DOM.sectorBanner.classList.add('active');
    }

    function initBackgroundEntities() {
        stars = [];
        const starCount = Math.min(180, Math.max(55, Math.floor((WIDTH * HEIGHT) / 7200)));
        for (let i = 0; i < starCount; i++) {
            const layer = (i % 3) + 1;
            stars.push({
                x: Math.random() * WIDTH,
                y: Math.random() * HEIGHT,
                layer,
                size: layer * 0.95 + Math.random() * 0.6,
                speed: layer * 0.85 + 0.45,
                alpha: 0.22 + layer * 0.22,
                seed: Math.random() * Math.PI * 2
            });
        }
        structures = [];
        for (let i = 0; i < 3; i++) {
            structures.push({
                x: Math.random() * WIDTH,
                y: Math.random() * HEIGHT,
                size: 55 + Math.random() * 75,
                speed: 0.22 + Math.random() * 0.16,
                rot: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.002,
                kind: i % 2
            });
        }
    }

    function updateBackground(step) {
        const isFast = currentState === STATE.STAGE_TRANSITION || currentState === STATE.WARNING;
        const targetWarp = currentState === STATE.STAGE_TRANSITION ? 1 : (currentState === STATE.WARNING ? 0.45 : 0);
        warpFactor += (targetWarp - warpFactor) * 0.06 * step;
        const speedMult = isFast ? 3.2 : (currentState === STATE.BOSS_FIGHT ? 1.45 : 1);
        bgScroll += 1.6 * speedMult * step;

        for (let i = 0; i < stars.length; i++) {
            const s = stars[i];
            s.y += s.speed * speedMult * step;
            if (s.y > HEIGHT + 20) {
                s.y = -20;
                s.x = Math.random() * WIDTH;
            }
        }
        for (let i = 0; i < structures.length; i++) {
            const st = structures[i];
            st.y += st.speed * speedMult * step;
            st.rot += st.rotSpeed * step;
            if (st.y - st.size > HEIGHT + 40) {
                st.y = -st.size - 40;
                st.x = Math.random() * WIDTH;
            }
        }
    }

    function createExplosion(x, y, color, amount = 14, speedScale = 1) {
        const maxParticles = 260;
        const count = Math.min(amount, Math.max(0, maxParticles - particles.length));
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = (Math.random() * 5.8 + 1.4) * speedScale;
            particles.push({
                x, y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                radius: Math.random() * 3.2 + 1.2,
                color,
                alpha: 1,
                decay: (Math.random() * 0.028 + 0.018)
            });
        }
    }

    function createShockwave(x, y, color, speed = 13, lineWidth = 5) {
        shockwaves.push({ x, y, color, radius: 10, alpha: 1, speed, lineWidth });
    }

    function spawnFloatText(x, y, text, color = '#fff', size = 14) {
        if (!StorageManager.data.settings.showDamageNumbers) return;
        if (floatTexts.length > 48) floatTexts.shift();
        floatTexts.push({ x, y, vy: -1.6, text, color, size, alpha: 1 });
    }

    function spawnLightning(x1, y1, x2, y2, color = '#c77dff', width = 3.5) {
        const points = [{ x: x1, y: y1 }];
        const segs = 6;
        for (let i = 1; i < segs; i++) {
            const t = i / segs;
            points.push({
                x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 26,
                y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 22
            });
        }
        points.push({ x: x2, y: y2 });
        lightningArcs.push({ points, color, width, alpha: 1 });
    }

    // 精準無負寬度碰撞判定
    function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
        return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    function checkPlayerHitCircle(cx, cy, radius) {
        const px = player.x + player.width / 2;
        const py = player.y + player.height / 2;
        const hitR = 6.5 + radius * 0.72; // 公平且具爽感的核心判定
        return Math.hypot(px - cx, py - cy) < hitR;
    }

    // ==========================================
    // 玩家戰機
    // ==========================================
    class Player {
        constructor() {
            const meta = StorageManager.data.meta;
            this.width = 52;
            this.height = 58;
            this.x = WIDTH / 2 - this.width / 2;
            this.y = HEIGHT - this.height - 64;
            this.vx = 0;
            this.vy = 0;
            this.baseSpeed = 7.4 * (1 + (meta.thruster || 0) * 0.06);

            this.maxLives = 3 + (meta.hull || 0);
            this.lives = this.maxLives;

            const pref = isDailyRun
                ? (Math.floor(rand() * 3)) // 每日挑戰統一於三大基礎武器公平競爭
                : StorageManager.data.preferredWeapon;
            const prefMeta = WEAPON_META[pref] || WEAPON_META[0];
            this.weaponType = (isDailyRun || StorageManager.data.unlockedWeapons[prefMeta.key]) ? pref : WPN_TYPE.SPREAD;
            this.weaponLevel = 1;
            this.evolvedWeapons = new Set();

            this.level = 1;
            this.exp = 0;
            this.maxExp = 6;
            this.energy = 0;
            this.maxEnergy = 100;

            // 局內疊加協同屬性
            this.fireRateMult = 1;
            this.damageMult = 1;
            this.critChance = 0.06 + (meta.optics || 0) * 0.06;
            this.critMult = 1.65 + (meta.optics || 0) * 0.1;
            this.magnetRadius = 190;
            this.expMult = 1;
            this.explosiveLevel = 0;
            this.overdriveAmp = 1;
            this.dashShockwave = false;
            this.tempWingmen = 0;
            this.passives = {};

            // 護盾系統
            const shieldLv = meta.shield || 0;
            this.shieldMaxCd = shieldLv > 0 ? Math.max(480, (22 - shieldLv * 3.5) * 60) : 0;
            this.hasShield = shieldLv > 0;
            this.shieldCd = 0;

            // 閃避系統 (Shift / Right-Click)
            this.dashMaxCd = Math.max(55, 118 * (1 - (meta.thruster || 0) * 0.1));
            this.dashCd = 0;
            this.dashTimer = 0;
            this.isDashing = false;
            this.afterimages = [];

            this.shotCooldown = 0;
            this.invulnerableTime = 0;
            this.evolutionAura = 0;
        }

        getFireIntervalFrames() {
            let base = 9.5;
            if (this.weaponType === WPN_TYPE.LASER) base = 17;
            if (this.weaponType === WPN_TYPE.MISSILE) base = Math.max(12, 24 - this.weaponLevel * 1.4);
            if (this.weaponType === WPN_TYPE.TESLA) base = Math.max(14, 24 - this.weaponLevel * 1.1);
            if (this.weaponLevel >= 6) base *= 0.88;
            if (this.weaponLevel >= 10) base *= 0.82;
            return Math.max(3, base / this.fireRateMult);
        }

        triggerDash(dirX, dirY) {
            if (this.dashCd > 0 || this.isDashing) return false;
            if (Math.hypot(dirX, dirY) < 0.05) {
                dirX = 0;
                dirY = -1;
            } else {
                const len = Math.hypot(dirX, dirY);
                dirX /= len;
                dirY /= len;
            }
            this.dashDx = dirX;
            this.dashDy = dirY;
            this.isDashing = true;
            this.dashTimer = 11;
            this.dashCd = this.dashMaxCd;
            this.invulnerableTime = Math.max(this.invulnerableTime, 18);
            AudioEngine.play('dash');
            addShake(0.14);
            if (this.dashShockwave) {
                const cx = this.x + this.width / 2;
                const cy = this.y + this.height / 2;
                createShockwave(cx, cy, '#00f2fe', 10, 4);
                clearNearbyBullets(cx, cy, 110);
            }
            return true;
        }

        update(step) {
            if (this.invulnerableTime > 0) this.invulnerableTime = Math.max(0, this.invulnerableTime - step);
            if (this.evolutionAura > 0) this.evolutionAura = Math.max(0, this.evolutionAura - step);
            if (this.dashCd > 0) this.dashCd = Math.max(0, this.dashCd - step);

            // 護盾自動充能
            if (!this.hasShield && this.shieldMaxCd > 0) {
                this.shieldCd -= step;
                if (this.shieldCd <= 0) {
                    this.hasShield = true;
                    this.shieldCd = 0;
                    createShockwave(this.x + this.width / 2, this.y + this.height / 2, '#00f2fe', 6, 3);
                    spawnFloatText(this.x + this.width / 2, this.y - 10, 'SHIELD READY', '#00f2fe', 12);
                }
            }

            // 殘影淡出
            for (let i = this.afterimages.length - 1; i >= 0; i--) {
                this.afterimages[i].alpha -= 0.09 * step;
                if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
            }

            const prevX = this.x;
            const prevY = this.y;

            if (this.isDashing) {
                this.dashTimer -= step;
                const dashSpeed = this.baseSpeed * 3.1;
                this.x += this.dashDx * dashSpeed * step;
                this.y += this.dashDy * dashSpeed * step;
                if (frameCount % 2 === 0) {
                    this.afterimages.push({ x: this.x, y: this.y, alpha: 0.9 });
                }
                if (this.dashTimer <= 0) {
                    this.isDashing = false;
                }
            } else if (isAutoMode) {
                this.updateAutoPilot(step);
            } else {
                const mode = StorageManager.data.settings.controlMode;
                let mx = 0;
                let my = 0;
                if (mode !== 'mouse') {
                    if (keys['arrowleft'] || keys['a']) mx -= 1;
                    if (keys['arrowright'] || keys['d']) mx += 1;
                    if (keys['arrowup'] || keys['w']) my -= 1;
                    if (keys['arrowdown'] || keys['s']) my += 1;
                    const gp = getActiveGamepad();
                    if (gp) {
                        const ax = gp.axes[0] || 0;
                        const ay = gp.axes[1] || 0;
                        if (Math.abs(ax) > 0.18) mx += ax;
                        if (Math.abs(ay) > 0.18) my += ay;
                        if (gp.buttons[14]?.pressed) mx -= 1;
                        if (gp.buttons[15]?.pressed) mx += 1;
                        if (gp.buttons[12]?.pressed) my -= 1;
                        if (gp.buttons[13]?.pressed) my += 1;
                    }
                }
                if (mx !== 0 || my !== 0) {
                    const len = Math.hypot(mx, my);
                    const mag = Math.min(1, len);
                    this.x += (mx / len) * mag * this.baseSpeed * step;
                    this.y += (my / len) * mag * this.baseSpeed * step;
                } else if (pointerActive && mode !== 'keyboard') {
                    const tx = pointerX - this.width / 2;
                    const ty = pointerY - this.height / 2;
                    const dx = tx - this.x;
                    const dy = ty - this.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist > 3) {
                        const move = Math.min(dist, this.baseSpeed * 1.45 * step);
                        this.x += (dx / dist) * move;
                        this.y += (dy / dist) * move;
                    }
                }
            }

            // 邊界限制
            this.x = Math.max(4, Math.min(WIDTH - this.width - 4, this.x));
            this.y = Math.max(4, Math.min(HEIGHT - this.height - 4, this.y));

            this.vx = (this.x - prevX) / Math.max(0.2, step);
            this.vy = (this.y - prevY) / Math.max(0.2, step);

            // 自動開火
            this.shotCooldown -= step;
            if (this.shotCooldown <= 0 && (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING)) {
                this.shoot();
                this.shotCooldown = this.getFireIntervalFrames();
            }
        }

        updateAutoPilot(step) {
            const cx = this.x + this.width / 2;
            const cy = this.y + this.height / 2;
            let repX = 0;
            let repY = 0;
            let danger = 0;

            const addRep = (ox, oy, safeDist, weight) => {
                const dx = cx - ox;
                const dy = cy - oy;
                const d = Math.hypot(dx, dy);
                if (d > 0.1 && d < safeDist) {
                    const f = weight / (d * d);
                    repX += (dx / d) * f;
                    repY += (dy / d) * f;
                    danger += f;
                }
            };

            for (let i = 0; i < enemyBullets.length; i++) {
                const eb = enemyBullets[i];
                addRep(eb.x, eb.y, 175, 9200);
            }
            for (let i = 0; i < enemies.length; i++) {
                const e = enemies[i];
                addRep(e.x + e.width / 2, e.y + e.height / 2, 165, 5800);
            }
            if (boss) {
                addRep(boss.x + boss.width / 2, boss.y + boss.height / 2, 260, 14000);
                if (boss.telegraph) {
                    addRep(boss.telegraph.x, cy, 130, 18000);
                }
            }

            // 牆壁斥力
            if (cx < 90) addRep(0, cy, 100, 3200);
            if (WIDTH - cx < 90) addRep(WIDTH, cy, 100, 3200);
            if (cy < 110) addRep(cx, 0, 110, 3200);
            if (HEIGHT - cy < 95) addRep(cx, HEIGHT, 100, 3200);

            if (danger > 2.8 && this.dashCd <= 0) {
                this.triggerDash(repX, repY);
                return;
            }
            if (this.energy >= 100 && (enemyBullets.length > 26 || (boss && this.lives <= 2))) {
                triggerUltimate();
            }

            let targetX = WIDTH / 2;
            let targetY = HEIGHT - 150;
            if (danger > 0.55) {
                targetX = cx + repX * 100;
                targetY = cy + repY * 100;
            } else {
                // 優先拾取道具與核心，再拾取星鑽，最後對齊敵人下方
                let best = null;
                let minD = Infinity;
                const pools = [items, cores, expGems];
                for (let p = 0; p < pools.length; p++) {
                    const arr = pools[p];
                    for (let i = 0; i < arr.length; i++) {
                        const obj = arr[i];
                        if (obj.y < 60 || obj.y > HEIGHT - 10) continue;
                        const d = Math.hypot(obj.x - cx, obj.y - cy) * (p === 2 ? 1.35 : 0.7);
                        if (d < minD) { minD = d; best = obj; }
                    }
                    if (best && p < 2) break;
                }
                if (best) {
                    targetX = best.x;
                    targetY = best.y;
                } else {
                    const foe = boss || (enemies.length ? enemies[0] : null);
                    if (foe) {
                        targetX = foe.x + foe.width / 2;
                        targetY = Math.min(HEIGHT - 90, Math.max(HEIGHT - 220, foe.y + 280));
                    }
                }
            }

            const dx = targetX - cx;
            const dy = targetY - cy;
            const dist = Math.hypot(dx, dy);
            if (dist > 6) {
                this.x += (dx / dist) * this.baseSpeed * step;
                this.y += (dy / dist) * this.baseSpeed * step;
            }
        }

        rollDamage(base) {
            const isCrit = Math.random() < this.critChance;
            const dmg = base * this.damageMult * (isCrit ? this.critMult : 1);
            return { dmg, isCrit };
        }

        shoot() {
            const cx = this.x + this.width / 2;
            const topY = this.y + 4;
            const wl = this.weaponLevel;
            const isEvo = this.evolvedWeapons.has(this.weaponType);
            AudioEngine.play('shoot', this.weaponType);

            if (this.weaponType === WPN_TYPE.SPREAD) {
                const addBullet = (ox, vx, vy, color = '#ffd84d', w = 6, h = 20, baseDmg = 1.05, piercing = false) => {
                    const { dmg, isCrit } = this.rollDamage(baseDmg);
                    bullets.push({
                        type: WPN_TYPE.SPREAD, x: cx + ox - w / 2, y: topY,
                        vx, vy, width: w, height: h, color: isCrit ? '#ffffff' : color,
                        damage: dmg, isCrit, piercing, hitSet: piercing ? new Set() : null
                    });
                };
                addBullet(0, 0, -15, isEvo ? '#00f2fe' : '#ffd84d', isEvo ? 9 : 6, 22, isEvo ? 1.5 : 1.15, isEvo);
                if (wl >= 2) { addBullet(-12, -0.6, -15, isEvo ? '#ffd000' : '#ffd84d', 6, 20, 1.05, isEvo); addBullet(12, 0.6, -15, isEvo ? '#ffd000' : '#ffd84d', 6, 20, 1.05, isEvo); }
                if (wl >= 4) { addBullet(-22, -2.2, -14.2); addBullet(22, 2.2, -14.2); }
                if (wl >= 6) { addBullet(-30, -4.0, -13.4, '#ffae00'); addBullet(30, 4.0, -13.4, '#ffae00'); }
                if (wl >= 8) { addBullet(-36, -6.0, -12.6, '#ff66aa'); addBullet(36, 6.0, -12.6, '#ff66aa'); }
                if (wl >= 10 || isEvo) {
                    const count = isEvo && wl >= 10 ? 18 : 12;
                    const offset = globalTime * (isEvo ? 3.2 : 2.4);
                    for (let i = 0; i < count; i++) {
                        const a = (i / count) * Math.PI * 2 + offset;
                        const { dmg, isCrit } = this.rollDamage(isEvo ? 1.65 : 1.3);
                        bullets.push({
                            type: WPN_TYPE.SPREAD, x: cx - 4, y: this.y + this.height / 2 - 4,
                            vx: Math.cos(a) * 11, vy: Math.sin(a) * 11,
                            width: isEvo ? 9 : 8, height: 14,
                            color: i % 2 === 0 ? '#00f2fe' : (isEvo ? '#ffd000' : '#00f2fe'),
                            damage: dmg, isCrit, piercing: isEvo, hitSet: isEvo ? new Set() : null
                        });
                    }
                }
            } else if (this.weaponType === WPN_TYPE.LASER) {
                const lw = wl >= 10 ? 96 : (10 + wl * 5.2);
                const { dmg, isCrit } = this.rollDamage((1.35 + wl * 0.24) * (isEvo ? 1.35 : 1));
                bullets.push({
                    type: WPN_TYPE.LASER, x: cx - lw / 2, y: topY - 12,
                    vx: 0, vy: -28, width: lw, height: isEvo ? 120 : 95,
                    color: isEvo ? '#00f2fe' : (wl >= 10 ? '#e040fb' : '#2be7ff'),
                    damage: dmg, isCrit: isEvo ? true : isCrit, piercing: true, hitSet: new Set()
                });
                if (isEvo) {
                    // PRISM 雙翼折射稜鏡光束
                    [-4.6, 4.6].forEach((vx) => {
                        const side = this.rollDamage(1.45 + wl * 0.2);
                        bullets.push({
                            type: WPN_TYPE.LASER, x: cx - 14, y: topY,
                            vx, vy: -26, width: 28, height: 92,
                            color: '#e040fb', damage: side.dmg, isCrit: true, piercing: true, hitSet: new Set()
                        });
                    });
                }
            } else if (this.weaponType === WPN_TYPE.MISSILE) {
                const count = (wl >= 10 ? 12 : Math.min(8, 1 + Math.ceil(wl * 0.75))) + (isEvo ? 3 : 0);
                for (let i = 0; i < count; i++) {
                    const spread = (i - (count - 1) / 2) * 1.9;
                    const { dmg, isCrit } = this.rollDamage((2.0 + wl * 0.28) * (isEvo ? 1.3 : 1));
                    bullets.push({
                        type: WPN_TYPE.MISSILE, x: cx - 5, y: topY,
                        vx: spread + (Math.random() - 0.5) * 2, vy: -6.5,
                        width: isEvo ? 12 : 10, height: isEvo ? 24 : 20,
                        color: isEvo ? '#ff6b35' : (wl >= 10 ? '#00f2fe' : '#3dff8c'),
                        damage: dmg, isCrit, piercing: false, target: null, cataclysm: isEvo
                    });
                }
            } else if (this.weaponType === WPN_TYPE.TESLA) {
                // 高壓電弧鎖鏈（進化後 TEMPEST 14 連鎖並引發磁暴）
                const chains = isEvo ? 14 : (wl >= 10 ? 9 : (2 + Math.floor(wl * 0.7)));
                const range = (isEvo ? 380 : 290) + wl * 28;
                const candidates = [...enemies, ...(boss ? [boss] : [])].filter(t => t && t.y + t.height > 0);
                if (candidates.length === 0) {
                    spawnLightning(cx, topY, cx + (Math.random() - 0.5) * 90, Math.max(0, topY - 220), isEvo ? '#00f2fe' : '#c77dff', isEvo ? 4.5 : 3);
                    return;
                }
                const hit = new Set();
                let sx = cx;
                let sy = topY;
                for (let c = 0; c < chains; c++) {
                    let best = null;
                    let bestD = Infinity;
                    for (let i = 0; i < candidates.length; i++) {
                        const t = candidates[i];
                        if (hit.has(t) || t.hp <= 0) continue;
                        const tx = t.x + t.width / 2;
                        const ty = t.y + t.height / 2;
                        const d = Math.hypot(tx - sx, ty - sy);
                        if (d < range && d < bestD) { bestD = d; best = t; }
                    }
                    if (!best) break;
                    hit.add(best);
                    const tx = best.x + best.width / 2;
                    const ty = best.y + best.height / 2;
                    spawnLightning(sx, sy, tx, ty, (isEvo && c % 2 === 0) ? '#00f2fe' : '#c77dff', Math.max(2.2, (isEvo ? 5.2 : 4.2) - c * 0.3));
                    const { dmg, isCrit } = this.rollDamage((2.2 + wl * 0.38) * (isEvo ? 1.4 : 1) * Math.pow(0.93, c));
                    damageTarget(best, dmg, isCrit, tx, ty, true);
                    if (isEvo) createShockwave(tx, ty, '#c77dff', 8, 2.5);
                    if (best !== boss) best.slowTimer = isEvo ? 40 : 25;
                    sx = tx;
                    sy = ty;
                }
            }
        }

        takeDamage(fromBoss = false) {
            if (this.invulnerableTime > 0 || currentState === STATE.LEVEL_UP) return;
            const cx = this.x + this.width / 2;
            const cy = this.y + this.height / 2;

            if (this.hasShield) {
                this.hasShield = false;
                this.shieldCd = this.shieldMaxCd;
                this.invulnerableTime = 65;
                AudioEngine.play('shieldBreak');
                addShake(0.35);
                createShockwave(cx, cy, '#00f2fe', 14, 6);
                clearNearbyBullets(cx, cy, 180);
                spawnFloatText(cx, cy - 26, 'SHIELD ABSORBED', '#00f2fe', 14);
                return;
            }

            if (fromBoss || currentState === STATE.BOSS_FIGHT) bossDamageTaken = true;
            this.lives--;
            combo = 0;
            comboTimer = 0;
            AudioEngine.play('hit');
            addShake(0.6);
            triggerFlash('#ff2a6d', 0.42);
            triggerHitstop(0.055);
            createExplosion(cx, cy, '#ff3366', 28, 1.3);
            clearNearbyBullets(cx, cy, 150);
            updateHUD();

            if (this.lives <= 0) {
                triggerGameOver();
            } else {
                this.invulnerableTime = 120;
            }
        }

        gainExp(amount) {
            this.exp += amount * this.expMult;
            AudioEngine.play('exp', Math.min(12, Math.floor(combo / 4)));
            while (this.exp >= this.maxExp) {
                this.exp -= this.maxExp;
                this.level++;
                this.maxExp = Math.floor(this.maxExp * 1.42) + 5;
                pendingLevelUps++;
                AudioEngine.play('levelup');
            }
            updateHUD();
            if (pendingLevelUps > 0 && (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING)) {
                openLevelUpUI();
            }
        }

        gainChips(amount) {
            const mult = 1 + (StorageManager.data.meta.greed || 0) * 0.2 + (combo >= 50 ? 0.25 : 0);
            const finalAmt = Math.max(1, Math.round(amount * mult));
            StorageManager.data.quantumChips += finalAmt;
            runChips += finalAmt;
            DOM.chipsEl.innerText = StorageManager.data.quantumChips;
            DOM.chipsEl.style.transform = 'scale(1.22)';
            setTimeout(() => { DOM.chipsEl.style.transform = 'scale(1)'; }, 90);
            AudioEngine.play('chip');
        }
    }

    function clearNearbyBullets(cx, cy, radius) {
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
            const eb = enemyBullets[i];
            if (Math.hypot(eb.x - cx, eb.y - cy) < radius) {
                createExplosion(eb.x, eb.y, eb.color, 3, 0.5);
                enemyBullets.splice(i, 1);
            }
        }
    }

    // ==========================================
    // 僚機系統
    // ==========================================
    function rebuildDrones() {
        drones = [];
        const dLv = StorageManager.data.drones;
        const active = StorageManager.data.activeDrones;
        if (dLv.pulse > 0 && active.pulse) drones.push(createDrone('pulse', dLv.pulse));
        if (dLv.aegis > 0 && active.aegis) drones.push(createDrone('aegis', dLv.aegis));
        if (dLv.collector > 0 && active.collector) drones.push(createDrone('collector', dLv.collector));
        if (player) {
            for (let i = 0; i < player.tempWingmen; i++) {
                drones.push(createDrone('pulse', Math.min(5, 2 + Math.floor(currentStage / 2))));
            }
        }
        drones.forEach((d, i) => {
            d.angle = (i / Math.max(1, drones.length)) * Math.PI * 2;
        });
    }

    function createDrone(type, level) {
        return {
            type, level,
            x: player ? player.x : WIDTH / 2,
            y: player ? player.y : HEIGHT / 2,
            angle: 0,
            orbitRadius: type === 'aegis' ? 76 : 64,
            color: type === 'aegis' ? '#e040fb' : (type === 'pulse' ? '#ff3366' : '#10f5a0'),
            cooldown: type === 'collector' ? Math.max(720, (28 - level * 3) * 60) : 24
        };
    }

    function updateDrones(step) {
        const px = player.x + player.width / 2;
        const py = player.y + player.height / 2;
        for (let i = 0; i < drones.length; i++) {
            const d = drones[i];
            d.angle += (0.036 + d.level * 0.004) * step;
            const tx = px + Math.cos(d.angle) * d.orbitRadius;
            const ty = py + Math.sin(d.angle) * d.orbitRadius;
            d.x += (tx - d.x) * Math.min(1, 0.22 * step);
            d.y += (ty - d.y) * Math.min(1, 0.22 * step);
            if (d.cooldown > 0) d.cooldown -= step;

            if (d.type === 'pulse' && d.cooldown <= 0) {
                let nearest = null;
                let minDist = 480;
                const list = boss ? [...enemies, boss] : enemies;
                for (let j = 0; j < list.length; j++) {
                    const e = list[j];
                    if (!e || e.y < 0 || e.hp <= 0) continue;
                    const dist = Math.hypot(e.x + e.width / 2 - d.x, e.y + e.height / 2 - d.y);
                    if (dist < minDist) { minDist = dist; nearest = e; }
                }
                if (nearest) {
                    const dx = nearest.x + nearest.width / 2 - d.x;
                    const dy = nearest.y + nearest.height / 2 - d.y;
                    const dist = Math.max(1, Math.hypot(dx, dy));
                    const { dmg, isCrit } = player.rollDamage(d.level * 0.55);
                    bullets.push({
                        type: WPN_TYPE.SPREAD, x: d.x - 3, y: d.y - 6,
                        vx: (dx / dist) * 12, vy: (dy / dist) * 12,
                        width: 6, height: 14, color: '#ff3366',
                        damage: dmg, isCrit, piercing: false
                    });
                    d.cooldown = Math.max(8, 34 - d.level * 5);
                }
            } else if (d.type === 'aegis') {
                const range = 34 + d.level * 8;
                for (let j = enemyBullets.length - 1; j >= 0; j--) {
                    const eb = enemyBullets[j];
                    if (Math.hypot(eb.x - d.x, eb.y - d.y) < range) {
                        createExplosion(eb.x, eb.y, '#e040fb', 4, 0.5);
                        enemyBullets.splice(j, 1);
                    }
                }
                for (let j = enemies.length - 1; j >= 0; j--) {
                    const e = enemies[j];
                    if (Math.hypot(e.x + e.width / 2 - d.x, e.y + e.height / 2 - d.y) < range + e.width * 0.35) {
                        damageTarget(e, 0.8 * d.level * (step / 6), false, e.x + e.width / 2, e.y + e.height / 2, true);
                    }
                }
            } else if (d.type === 'collector') {
                const absorb = 360 + d.level * 140;
                const attract = (arr) => {
                    for (let j = 0; j < arr.length; j++) {
                        const o = arr[j];
                        const dx = px - o.x;
                        const dy = py - o.y;
                        const dist = Math.hypot(dx, dy);
                        if (dist > 1 && dist < absorb) {
                            o.vx += (dx / dist) * 0.45 * d.level * step;
                            o.vy += (dy / dist) * 0.45 * d.level * step;
                        }
                    }
                };
                attract(expGems);
                attract(cores);
                if (d.cooldown <= 0 && (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT)) {
                    const roll = Math.random();
                    const type = roll < 0.45 ? 'magnet' : (roll < 0.85 ? 'bomb' : 'heal');
                    items.push({ x: d.x, y: d.y, type, radius: 15, vy: 1.6 });
                    d.cooldown = Math.max(720, (28 - d.level * 3) * 60);
                    spawnFloatText(d.x, d.y - 12, 'SUPPLY DROP', '#10f5a0', 11);
                }
            }
        }
    }

    // ==========================================
    // 敵軍與波次導演
    // ==========================================
    function spawnEnemy(cType, x, y, isElite = false) {
        const sizeMap = { interceptor: 36, bomber: 48, wraith: 40, cruiser: 58 };
        const baseSize = sizeMap[cType] || 40;
        const size = isElite ? baseSize * 1.24 : baseSize;
        const hpScale = getDifficultyScale(currentStage, 'HP');
        const speedScale = getDifficultyScale(currentStage, 'SPEED');
        const hpBase = { interceptor: 2.2, bomber: 4.5, wraith: 3.4, cruiser: 8.5 }[cType] || 3;
        const hp = Math.max(1, Math.round(hpBase * hpScale * (isElite ? 3.2 : 1)));
        const spdBase = { interceptor: 3.3, bomber: 1.6, wraith: 2.3, cruiser: 1.15 }[cType] || 2;
        const speed = spdBase * speedScale * (isElite ? 0.88 : 1);

        enemies.push({
            cType,
            x: Math.max(8, Math.min(WIDTH - size - 8, x)),
            y,
            baseX: Math.max(24, Math.min(WIDTH - size - 24, x)),
            width: size,
            height: size,
            hp,
            maxHp: hp,
            speed,
            color: isElite ? '#ffd000' : currentTheme.enemyColor,
            isElite,
            hitFlashTimer: 0,
            slowTimer: 0,
            phaseSeed: Math.random() * Math.PI * 2,
            fireTimer: 55 + Math.random() * 110
        });
    }

    function runWaveDirector(step) {
        if (currentState !== STATE.PLAYING) return;
        waveTimer -= step;
        if (waveTimer > 0) return;

        waveIndex++;
        const pattern = waveIndex % 5;
        const stageMod = Math.min(1.8, 1 + (currentStage - 1) * 0.14);

        if (pattern === 1) {
            // V 字俯衝編隊
            const count = Math.min(7, 3 + Math.floor(currentStage * 0.7));
            const center = WIDTH * (0.2 + rand() * 0.6);
            for (let i = 0; i < count; i++) {
                const offset = i - (count - 1) / 2;
                spawnEnemy('interceptor', center + offset * 52, -45 - Math.abs(offset) * 38, false);
            }
            waveTimer = Math.max(70, 130 / stageMod);
        } else if (pattern === 2) {
            // 重轟炸機橫隊
            const cols = Math.min(5, 2 + Math.floor(currentStage * 0.6));
            for (let i = 0; i < cols; i++) {
                spawnEnemy('bomber', (WIDTH / (cols + 1)) * (i + 1) - 24, -60, i === Math.floor(cols / 2) && currentStage >= 2 && rand() < 0.45);
            }
            waveTimer = Math.max(85, 145 / stageMod);
        } else if (pattern === 3) {
            // 幽靈蛇形側翼
            const side = rand() < 0.5 ? WIDTH * 0.25 : WIDTH * 0.75;
            for (let i = 0; i < 4; i++) {
                spawnEnemy('wraith', side + (i % 2 === 0 ? -36 : 36), -40 - i * 55, false);
            }
            waveTimer = Math.max(72, 128 / stageMod);
        } else if (pattern === 4) {
            // 巡洋艦護航 + 精英機率
            const cx = WIDTH * (0.28 + rand() * 0.44);
            const isEl = rand() < 0.4 + currentStage * 0.08;
            spawnEnemy('cruiser', cx - 29, -70, isEl);
            spawnEnemy('interceptor', cx - 100, -40, false);
            spawnEnemy('interceptor', cx + 64, -40, false);
            waveTimer = Math.max(95, 160 / stageMod);
        } else {
            // 隨機高速突襲
            const swarm = Math.min(8, 4 + Math.floor(currentStage * 0.5));
            for (let i = 0; i < swarm; i++) {
                spawnEnemy(i % 3 === 0 ? 'wraith' : 'interceptor', rand() * (WIDTH - 50), -30 - rand() * 140, false);
            }
            waveTimer = Math.max(68, 120 / stageMod);
        }
    }

    // ==========================================
    // 五大雙階段 Boss + 無盡強化
    // ==========================================
    function spawnBoss() {
        const idx = (currentStage - 1) % BOSS_POOL.length;
        const base = BOSS_POOL[idx];
        const loopTier = Math.floor((currentStage - 1) / BOSS_POOL.length);
        const name = loopTier > 0
            ? `${ENDLESS_BOSS_PREFIXES[(loopTier - 1) % ENDLESS_BOSS_PREFIXES.length]} ${base.name}`
            : base.name;
        const size = Math.min(230, Math.max(140, WIDTH * 0.34));
        const hpScale = getDifficultyScale(currentStage, 'HP') * 1.45;
        const maxHp = Math.round(base.hp * hpScale);

        boss = {
            stage: currentStage,
            patternIdx: idx,
            loopTier,
            name,
            zhName: base.zhName,
            cType: base.cType,
            color: base.color,
            width: size,
            height: size * 0.88,
            x: WIDTH / 2 - size / 2,
            y: -size - 40,
            targetY: 78,
            vx: 2.2 + Math.min(3.5, currentStage * 0.3),
            hp: maxHp,
            maxHp,
            phase: 1,
            attackTimer: 0,
            angle: 0,
            hitFlashTimer: 0,
            telegraph: null
        };
        bossDamageTaken = false;
        currentState = STATE.BOSS_FIGHT;
        DOM.bossName.innerText = `${name} // ${base.zhName}`;
        DOM.bossName.style.color = base.color;
        DOM.bossName.style.textShadow = `0 0 12px ${base.color}`;
        DOM.bossHpBar.style.width = '100%';
        DOM.bossHpBar.style.backgroundColor = base.color;
        DOM.bossPhaseBadge.innerText = 'PHASE I';
        DOM.bossUi.classList.remove('hidden');
        spawnBanner(`WARNING // ${name}`, `威脅等級 ${currentStage}・準備迎戰`, base.color);
    }

    function fireEnemyBullet(x, y, vx, vy, color, radius = 6.5) {
        if (enemyBullets.length > 260) return;
        enemyBullets.push({ x, y, vx, vy, color, radius, grazed: false });
    }

    function updateBoss(step) {
        if (!boss) return;
        if (boss.hitFlashTimer > 0) boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - step);
        if (boss.y < boss.targetY) {
            boss.y += 2.6 * step;
            return;
        }

        const p2 = boss.phase === 2;
        const rateMult = getDifficultyScale(boss.stage, 'FIRE_RATE') * (p2 ? 1.32 : 1);
        boss.x += boss.vx * (p2 ? 1.28 : 1) * step;
        if (boss.x <= 18) { boss.x = 18; boss.vx = Math.abs(boss.vx); }
        if (boss.x + boss.width >= WIDTH - 18) { boss.x = WIDTH - 18 - boss.width; boss.vx = -Math.abs(boss.vx); }

        const prevT = Math.floor(boss.attackTimer);
        boss.attackTimer += step * rateMult;
        const t = Math.floor(boss.attackTimer);
        if (t === prevT) return;

        const cx = boss.x + boss.width / 2;
        const cy = boss.y + boss.height / 2;
        const by = boss.y + boss.height - 10;
        const px = player.x + player.width / 2;
        const py = player.y + player.height / 2;
        const c = p2 ? '#ff2a6d' : boss.color;

        // 週期性雷射預警光束（所有 Boss 二階段或高關卡都有！）
        const laserPeriod = p2 ? 260 : 380;
        const lp = t % laserPeriod;
        if (lp >= laserPeriod - 95 && lp < laserPeriod - 40) {
            boss.telegraph = { x: cx, y: by - 12, width: p2 ? 56 : 42, length: HEIGHT, active: false };
        } else if (lp >= laserPeriod - 40 && lp < laserPeriod - 2) {
            boss.telegraph = { x: cx, y: by - 12, width: p2 ? 56 : 42, length: HEIGHT, active: true };
            if (Math.abs(px - cx) < (p2 ? 32 : 24) && py > by - 10) {
                player.takeDamage(true);
            }
            if (lp === laserPeriod - 39) { AudioEngine.play('shoot', WPN_TYPE.LASER); addShake(0.28); }
        } else {
            boss.telegraph = null;
        }

        // 各 Boss 獨特彈幕（無盡第 6 關起循環並疊加額外層數！）
        if (boss.patternIdx === 0) {
            if (t % 52 === 0) {
                const fan = p2 ? 7 : 5;
                for (let i = 0; i < fan; i++) {
                    const a = Math.PI / 2 + (i - (fan - 1) / 2) * 0.22;
                    fireEnemyBullet(cx, by, Math.cos(a) * 4.5, Math.sin(a) * 4.5, c, 7);
                }
            }
            if (p2 && t % 90 === 0) {
                for (let i = 0; i < 12; i++) {
                    const a = (i / 12) * Math.PI * 2 + boss.angle;
                    fireEnemyBullet(cx, cy, Math.cos(a) * 3.6, Math.sin(a) * 3.6, '#ffd000', 6);
                }
                boss.angle += 0.25;
            }
        } else if (boss.patternIdx === 1) {
            if (t % 12 === 0) {
                boss.angle += p2 ? 0.34 : 0.26;
                fireEnemyBullet(cx, by, Math.cos(boss.angle) * 4.3, Math.abs(Math.sin(boss.angle)) * 3.5 + 2.2, c, 6.5);
                if (p2) fireEnemyBullet(cx, by, Math.cos(-boss.angle) * 4.3, Math.abs(Math.sin(boss.angle)) * 3.5 + 2.2, '#e040fb', 6.5);
            }
        } else if (boss.patternIdx === 2) {
            if (t % 58 === 0) {
                const count = p2 ? 12 : 8;
                for (let i = 0; i < count; i++) {
                    const a = Math.PI * 0.12 + (i / (count - 1)) * Math.PI * 0.76;
                    fireEnemyBullet(cx, by, Math.cos(a) * 4.6, Math.sin(a) * 4.6, c, 7);
                }
            }
        } else if (boss.patternIdx === 3) {
            if (t % 38 === 0) {
                const dx = px - cx;
                const dy = py - by;
                const d = Math.max(1, Math.hypot(dx, dy));
                fireEnemyBullet(cx, by, (dx / d) * 6, (dy / d) * 6, '#ffffff', 7.5);
                fireEnemyBullet(cx - 56, by - 10, -1.2, 4.8, c, 6.5);
                fireEnemyBullet(cx + 56, by - 10, 1.2, 4.8, c, 6.5);
                if (p2) {
                    fireEnemyBullet(cx - 90, by - 22, -2.5, 4.2, '#ffd000', 6);
                    fireEnemyBullet(cx + 90, by - 22, 2.5, 4.2, '#ffd000', 6);
                }
            }
        } else {
            if (t % 16 === 0) {
                boss.angle += 0.3;
                fireEnemyBullet(cx, cy, Math.cos(boss.angle) * 4.4, Math.sin(boss.angle) * 4.4, c, 6.5);
                fireEnemyBullet(cx, cy, Math.cos(boss.angle + Math.PI) * 4.4, Math.sin(boss.angle + Math.PI) * 4.4, '#00f2fe', 6.5);
            }
            if (t % 85 === 0) {
                const n = p2 ? 16 : 12;
                for (let i = 0; i < n; i++) {
                    const a = (i / n) * Math.PI * 2;
                    fireEnemyBullet(cx, cy, Math.cos(a) * 3.8, Math.sin(a) * 3.8, '#ffffff', 6);
                }
            }
        }

        // 超過第 5 關額外追加狙擊彈
        if (boss.loopTier > 0 && t % Math.max(40, 88 - boss.loopTier * 10) === 0) {
            const dx = px - cx;
            const dy = py - by;
            const d = Math.max(1, Math.hypot(dx, dy));
            fireEnemyBullet(cx, by, (dx / d) * 5.6, (dy / d) * 5.6, '#ff3366', 7);
        }
    }

    // ==========================================
    // 統一傷害與擊殺管線
    // ==========================================
    function damageTarget(target, dmg, isCrit, hx, hy, skipSplash = false) {
        if (!target || target.hp <= 0) return false;
        target.hp -= dmg;
        target.hitFlashTimer = 3.5;

        if (isCrit) {
            spawnFloatText(hx + (Math.random() - 0.5) * 14, hy - 8, `${Math.ceil(dmg * 10)}!`, '#ffd000', 15);
        } else if (Math.random() < 0.25 || target === boss) {
            spawnFloatText(hx + (Math.random() - 0.5) * 12, hy - 6, `${Math.ceil(dmg * 10)}`, '#e2f1ff', 12);
        }

        if (target === boss) {
            const ratio = Math.max(0, boss.hp / boss.maxHp);
            DOM.bossHpBar.style.width = `${ratio * 100}%`;
            if (ratio <= 0.5 && boss.phase === 1) {
                boss.phase = 2;
                DOM.bossPhaseBadge.innerText = 'PHASE II // ENRAGED';
                DOM.bossHpBar.style.backgroundColor = '#ff2a6d';
                addShake(0.45);
                createShockwave(boss.x + boss.width / 2, boss.y + boss.height / 2, '#ff2a6d', 16, 7);
                clearNearbyBullets(boss.x + boss.width / 2, boss.y + boss.height / 2, 260);
                AudioEngine.play('warning');
                spawnFloatText(boss.x + boss.width / 2, boss.y + boss.height / 2, 'ENRAGED!!', '#ff2a6d', 24);
            }
            if (boss.hp <= 0) {
                handleBossDefeated();
                return true;
            }
            return false;
        }

        if (target.hp <= 0) {
            handleEnemyKilled(target, skipSplash);
            return true;
        }
        return false;
    }

    function handleEnemyKilled(e, skipSplash = false) {
        const cx = e.x + e.width / 2;
        const cy = e.y + e.height / 2;
        const idx = enemies.indexOf(e);
        if (idx !== -1) enemies.splice(idx, 1);

        runKills++;
        StorageManager.data.stats.totalKills++;
        combo++;
        comboTimer = 180; // 3 秒內持續擊殺延續連擊
        runMaxCombo = Math.max(runMaxCombo, combo);
        StorageManager.data.stats.bestCombo = Math.max(StorageManager.data.stats.bestCombo, combo);

        const mult = getComboMultiplier();
        const pts = (e.isElite ? 65 : (e.cType === 'cruiser' ? 30 : 12)) * mult;
        addScore(pts);

        player.energy = Math.min(player.maxEnergy, player.energy + (e.isElite ? 9 : 2.5) * player.overdriveAmp);
        updateHUD();

        createExplosion(cx, cy, e.isElite ? '#ffd000' : e.color, e.isElite ? 34 : 14, e.isElite ? 1.35 : 1);
        if (e.isElite || e.cType === 'cruiser') {
            createShockwave(cx, cy, e.isElite ? '#ffd000' : e.color, 9, 4);
            addShake(e.isElite ? 0.3 : 0.14);
            AudioEngine.play('explode', e.isElite ? 1.15 : 0.78);
        } else {
            AudioEngine.play('explode', 0.45);
        }

        // 掉落星鑽、核心、補給
        const gemCount = e.isElite ? 4 : (e.cType === 'cruiser' ? 2 : 1);
        for (let g = 0; g < gemCount; g++) {
            expGems.push({
                x: cx + (Math.random() - 0.5) * 14, y: cy,
                vx: (Math.random() - 0.5) * 4, vy: -2.4 - Math.random() * 1.5,
                radius: e.isElite ? 8 : 6.5, color: e.isElite ? '#ffd000' : '#00f2fe',
                angle: Math.random() * Math.PI
            });
        }
        if (e.isElite || Math.random() < (e.cType === 'cruiser' ? 0.45 : 0.12)) {
            const cCount = e.isElite ? 5 + Math.floor(Math.random() * 4) : (Math.floor(Math.random() * 2) + 1);
            for (let c = 0; c < cCount; c++) {
                cores.push({
                    x: cx, y: cy,
                    vx: (Math.random() - 0.5) * 6, vy: -4 - Math.random() * 2,
                    radius: 7.5, angle: Math.random() * Math.PI
                });
            }
        }
        if (e.isElite || Math.random() < 0.025) {
            const r = Math.random();
            const type = r < 0.42 ? 'magnet' : (r < 0.78 ? 'bomb' : 'heal');
            items.push({ x: cx, y: cy, type, radius: 15, vy: 1.8 });
        }

        // 連鎖引爆協同
        if (!skipSplash && player.explosiveLevel > 0) {
            const splashR = 68 + player.explosiveLevel * 24;
            const splashDmg = (1.5 + player.explosiveLevel * 0.9) * player.damageMult;
            createShockwave(cx, cy, '#ff8800', 11, 3);
            for (let j = enemies.length - 1; j >= 0; j--) {
                const other = enemies[j];
                if (Math.hypot(other.x + other.width / 2 - cx, other.y + other.height / 2 - cy) < splashR) {
                    damageTarget(other, splashDmg, false, other.x + other.width / 2, other.y + other.height / 2, true);
                }
            }
        }
    }

    function handleBossDefeated() {
        const bx = boss.x + boss.width / 2;
        const by = boss.y + boss.height / 2;
        const bColor = boss.color;
        boss = null;
        DOM.bossUi.classList.add('hidden');

        StorageManager.data.stats.totalBossKills++;
        if (!bossDamageTaken) {
            StorageManager.data.stats.flawlessBoss++;
            showToast('無傷斬王 BONUS!', '+60 量子晶片', '#ffd000', '💎');
            player.gainChips(60);
        }
        addScore(650 * currentStage);
        triggerHitstop(0.11);
        addShake(0.95);
        triggerFlash('#ffffff', 0.85);
        AudioEngine.play('bomb');

        createExplosion(bx, by, bColor, 95, 2.2);
        createExplosion(bx, by, '#ffffff', 45, 1.8);
        createShockwave(bx, by, bColor, 17, 9);
        createShockwave(bx, by, '#ffffff', 11, 5);
        enemyBullets = [];

        // 大量量子核心與星鑽噴發
        const coreCount = 24 + currentStage * 4;
        for (let i = 0; i < coreCount; i++) {
            cores.push({
                x: bx, y: by,
                vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 8 - 2,
                radius: 8, angle: Math.random() * Math.PI
            });
        }
        for (let i = 0; i < 10; i++) {
            expGems.push({
                x: bx, y: by,
                vx: (Math.random() - 0.5) * 9, vy: (Math.random() - 0.5) * 7 - 2,
                radius: 7.5, color: '#ffd000', angle: Math.random() * Math.PI
            });
        }

        checkAndNotifyAchievements();
        isStageClearPending = true;
        currentState = STATE.STAGE_TRANSITION;
        transitionTimer = 95;
        spawnBanner(`SECTOR ${String(currentStage).padStart(2, '0')} CLEARED`, '超空間引擎啟動・準備進入下一星域', '#ffd000');
    }

    function getComboMultiplier() {
        if (combo >= 80) return 5;
        if (combo >= 40) return 3;
        if (combo >= 15) return 2;
        return 1;
    }

    function addScore(pts) {
        score += Math.round(pts);
        DOM.scoreEl.innerText = score.toLocaleString();
        if (score > StorageManager.data.stats.highScore) {
            StorageManager.data.stats.highScore = score;
        }
        if (currentState === STATE.PLAYING && !boss && !isStageClearPending && score >= getNextBossThreshold(currentStage)) {
            currentState = STATE.WARNING;
            warningTimer = 155;
            AudioEngine.play('warning');
            spawnBanner('⚠ BOSS DETECTED', `大型虛空威脅接近中`, '#ff3366');
        }
    }

    function triggerUltimate() {
        if (!player || player.energy < 100) return;
        player.energy = 0;
        AudioEngine.play('bomb');
        addShake(0.85);
        triggerFlash('#00f2fe', 0.72);
        triggerHitstop(0.065);
        const cx = player.x + player.width / 2;
        const cy = player.y + player.height / 2;
        createShockwave(cx, cy, '#00f2fe', 22, 12);
        createShockwave(cx, cy, '#e040fb', 16, 7);

        // 敵彈轉換為分數與少量星鑽
        for (let i = 0; i < enemyBullets.length; i++) {
            const eb = enemyBullets[i];
            createExplosion(eb.x, eb.y, '#00f2fe', 2, 0.45);
            if (i % 4 === 0) addScore(5);
        }
        enemyBullets = [];

        for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            damageTarget(e, 9999, false, e.x + e.width / 2, e.y + e.height / 2, true);
        }
        if (boss) {
            damageTarget(boss, boss.maxHp * 0.14, true, boss.x + boss.width / 2, boss.y + boss.height / 2, true);
        }
        updateHUD();
    }

    // ==========================================
    // 升級卡牌與 Reroll
    // ==========================================
    function getAvailableEvolution() {
        if (!player) return null;
        const evo = SYNERGY_EVOLUTIONS[player.weaponType];
        if (!evo) return null;
        if (player.evolvedWeapons.has(player.weaponType)) return null;
        if (player.weaponLevel < evo.minWeaponLevel) return null;
        if ((player.passives[evo.requiresPassive] || 0) <= 0) return null;
        return {
            id: evo.id,
            title: evo.title,
            desc: evo.desc,
            icon: evo.icon,
            rarity: 'legendary',
            isEvolution: true,
            weaponType: evo.weaponType
        };
    }

    function buildUpgradeChoices() {
        const pool = UPGRADE_CARDS.filter((c) => {
            if (c.id === 'up_wpn' && player.weaponLevel >= 10) return false;
            if (c.id === 'sw_spread' && player.weaponType === WPN_TYPE.SPREAD) return false;
            if (c.id === 'sw_laser' && player.weaponType === WPN_TYPE.LASER) return false;
            if (c.id === 'sw_missile' && player.weaponType === WPN_TYPE.MISSILE) return false;
            if (c.id === 'sw_tesla' && (player.weaponType === WPN_TYPE.TESLA || (!StorageManager.data.unlockedWeapons.tesla && !isDailyRun))) return false;
            if (c.id === 'heal' && player.lives >= player.maxLives) return false;
            return true;
        });

        const selected = [];
        const evoCard = getAvailableEvolution();
        if (evoCard) {
            selected.push(evoCard);
        }
        // 確保高機率出現武器升級，維持成長節奏爽感
        if (selected.length < 3 && player.weaponLevel < 10 && Math.random() < 0.72) {
            const idx = pool.findIndex(c => c.id === 'up_wpn');
            if (idx !== -1) selected.push(pool.splice(idx, 1)[0]);
        }

        while (selected.length < 3 && pool.length > 0) {
            const totalW = pool.reduce((s, c) => s + RARITY_META[c.rarity].weight, 0);
            let r = Math.random() * totalW;
            let pick = 0;
            for (let i = 0; i < pool.length; i++) {
                r -= RARITY_META[pool[i].rarity].weight;
                if (r <= 0) { pick = i; break; }
            }
            selected.push(pool.splice(pick, 1)[0]);
        }
        return selected.sort(() => Math.random() - 0.5);
    }

    function openLevelUpUI() {
        if (currentState === STATE.LEVEL_UP) return;
        const header = DOM.levelUpScreen.querySelector('h2');
        if (pendingLevelUps > 0) {
            isShowingStageClearCard = false;
            header.innerText = I18N.t('levelUpTitle');
            pendingLevelUps--;
        } else if (isStageClearPending) {
            isShowingStageClearCard = true;
            header.innerText = I18N.t('stageClearTitle');
        } else {
            return;
        }

        currentState = STATE.LEVEL_UP;
        activeCardChoices = buildUpgradeChoices();
        renderUpgradeCards();
        DOM.levelUpScreen.classList.add('active');

        if (isAutoMode && activeCardChoices.length > 0) {
            setTimeout(() => {
                if (currentState !== STATE.LEVEL_UP || !isAutoMode) return;
                let idx = activeCardChoices.findIndex(c => c.isEvolution);
                if (idx === -1) idx = activeCardChoices.findIndex(c => c.id === 'up_wpn');
                if (idx === -1) idx = activeCardChoices.findIndex(c => c.id === 'dmg_up' || c.id === 'fire_rate');
                if (idx === -1) idx = 0;
                window.selectUpgradeCard(idx);
            }, 850);
        }
    }

    function renderUpgradeCards() {
        DOM.cardsContainer.innerHTML = '';
        activeCardChoices.forEach((card, i) => {
            const rm = RARITY_META[card.rarity] || RARITY_META.common;
            const dom = document.createElement('div');
            dom.className = `upgrade-card rarity-${card.rarity}${card.isEvolution ? ' evo-card' : ''}`;
            dom.style.borderColor = rm.color;
            dom.innerHTML = `
                <div class="card-hotkey">[${i + 1}]</div>
                <div class="card-rarity" style="color:${rm.color}">${card.isEvolution ? I18N.t('evolvedTag') : rm.label}</div>
                <div class="card-icon">${card.icon}</div>
                <div class="card-title">${card.title}</div>
                <div class="card-desc">${card.desc}</div>
            `;
            dom.onclick = () => window.selectUpgradeCard(i);
            DOM.cardsContainer.appendChild(dom);
        });
        if (DOM.rerollCount) DOM.rerollCount.innerText = rerollsLeft;
        if (DOM.rerollBtn) DOM.rerollBtn.disabled = rerollsLeft <= 0 && StorageManager.data.quantumChips < 30;
    }

    window.rerollUpgradeCards = function () {
        if (currentState !== STATE.LEVEL_UP) return;
        if (rerollsLeft > 0) {
            rerollsLeft--;
        } else if (StorageManager.data.quantumChips >= 30) {
            StorageManager.data.quantumChips -= 30;
            DOM.chipsEl.innerText = StorageManager.data.quantumChips;
        } else {
            showToast(I18N.t('toastRerollFail'), I18N.t('toastRerollNeed'), '#ff3366', '⚠️');
            return;
        }
        AudioEngine.play('ui');
        activeCardChoices = buildUpgradeChoices();
        renderUpgradeCards();
    };

    window.selectUpgradeCard = function (idx) {
        if (currentState !== STATE.LEVEL_UP || !activeCardChoices[idx]) return;
        const chosen = activeCardChoices[idx];
        const id = chosen.id;
        AudioEngine.play('ui');

        if (chosen.isEvolution) {
            player.evolvedWeapons.add(chosen.weaponType);
            player.evolutionAura = 55;
            AudioEngine.play('achievement');
            addShake(0.45);
            triggerFlash('#ffd000', 0.45);
            showToast(I18N.t('toastEvoTitle'), chosen.title, '#ffd000', chosen.icon, 4500);
        } else if (id === 'up_wpn') {
            player.weaponLevel = Math.min(10, player.weaponLevel + 1);
            player.evolutionAura = 40;
            StorageManager.data.stats.maxWeaponReached = Math.max(StorageManager.data.stats.maxWeaponReached, player.weaponLevel);
            if (player.weaponLevel === 10) {
                showToast(I18N.t('toastAwaken'), I18N.t('toastAwakenBody'), '#ffd000', '⚡');
            }
        } else if (id === 'sw_spread') player.weaponType = WPN_TYPE.SPREAD;
        else if (id === 'sw_laser') player.weaponType = WPN_TYPE.LASER;
        else if (id === 'sw_missile') player.weaponType = WPN_TYPE.MISSILE;
        else if (id === 'sw_tesla') player.weaponType = WPN_TYPE.TESLA;
        else if (id === 'fire_rate') player.fireRateMult *= 1.18;
        else if (id === 'dmg_up') player.damageMult *= 1.22;
        else if (id === 'crit_up') { player.critChance = Math.min(0.85, player.critChance + 0.12); player.critMult += 0.25; }
        else if (id === 'explosive') player.explosiveLevel++;
        else if (id === 'heal') { player.lives = Math.min(player.maxLives, player.lives + 1); player.invulnerableTime = 60; }
        else if (id === 'hp_max') { player.maxLives++; player.lives = player.maxLives; }
        else if (id === 'shield_boost') {
            player.shieldMaxCd = player.shieldMaxCd > 0 ? Math.max(300, player.shieldMaxCd * 0.8) : 960;
            player.hasShield = true;
            player.shieldCd = 0;
        } else if (id === 'magnet_up') { player.magnetRadius *= 1.45; player.expMult += 0.15; }
        else if (id === 'dash_up') { player.dashMaxCd = Math.max(36, player.dashMaxCd * 0.78); player.dashShockwave = true; }
        else if (id === 'overdrive_up') player.overdriveAmp += 0.3;
        else if (id === 'wingman') { player.tempWingmen++; rebuildDrones(); }

        if (!chosen.isEvolution && !['up_wpn', 'sw_spread', 'sw_laser', 'sw_missile', 'sw_tesla', 'heal'].includes(id)) {
            player.passives[id] = (player.passives[id] || 0) + 1;
        }

        DOM.levelUpScreen.classList.remove('active');
        updateHUD();
        checkAndNotifyAchievements();

        if (pendingLevelUps > 0) {
            setTimeout(() => openLevelUpUI(), 80);
            return;
        }
        if (isStageClearPending) {
            if (isShowingStageClearCard) {
                isShowingStageClearCard = false;
                isStageClearPending = false;
                startNextStage();
            } else {
                setTimeout(() => openLevelUpUI(), 80);
            }
            return;
        }
        currentState = boss ? STATE.BOSS_FIGHT : STATE.PLAYING;
    };

    // ==========================================
    // HUD、機庫、成就、設定與選單
    // ==========================================
    function updateHUD() {
        if (!player) return;
        let hearts = '';
        for (let i = 0; i < player.lives; i++) hearts += '❤️';
        for (let i = player.lives; i < player.maxLives; i++) hearts += '🖤';
        DOM.livesEl.innerText = hearts;

        const wm = WEAPON_META[player.weaponType] || WEAPON_META[0];
        const isEvo = player.evolvedWeapons.has(player.weaponType);
        DOM.weaponTypeEl.innerText = isEvo ? `★ ${wm.name}` : wm.name;
        DOM.weaponTypeEl.style.color = isEvo ? '#ffd000' : wm.color;
        DOM.weaponLevelEl.innerText = isEvo ? I18N.t('evolvedTag') : (player.weaponLevel >= 10 ? 'Lv.MAX' : `Lv.${player.weaponLevel}`);
        DOM.weaponLevelEl.style.color = (isEvo || player.weaponLevel >= 10) ? '#ffd000' : '#00f2fe';

        DOM.stageDisplay.innerText = isDailyRun ? `${currentStage} ★` : currentStage;
        DOM.scoreEl.innerText = score.toLocaleString();
        DOM.chipsEl.innerText = StorageManager.data.quantumChips;
        DOM.levelDisplay.innerText = `LV. ${player.level}`;
        DOM.expBar.style.width = `${Math.min(100, (player.exp / player.maxExp) * 100)}%`;

        const ePct = Math.min(100, player.energy);
        DOM.energyBar.style.width = `${ePct}%`;
        if (DOM.ultHint) DOM.ultHint.classList.toggle('ready', ePct >= 100);

        const dPct = player.dashCd <= 0 ? 100 : Math.max(0, (1 - player.dashCd / player.dashMaxCd) * 100);
        if (DOM.dashBar) DOM.dashBar.style.width = `${dPct}%`;

        if (DOM.comboBox) {
            DOM.comboBox.classList.toggle('active', combo >= 3);
            DOM.comboBox.classList.toggle('overdrive', combo >= 40);
            DOM.comboCount.innerText = combo;
            DOM.comboMult.innerText = `x${getComboMultiplier()}`;
        }

        if (DOM.buildStrip) {
            const icons = Object.entries(player.passives).map(([id, cnt]) => {
                const meta = UPGRADE_CARDS.find(c => c.id === id);
                if (!meta) return '';
                return `<span class="build-chip" title="${meta.title}">${meta.icon}${cnt > 1 ? `<sub>${cnt}</sub>` : ''}</span>`;
            }).join('');
            DOM.buildStrip.innerHTML = icons;
        }
    }

    function updateAutoUI() {
        if (!DOM.autoBtn) return;
        DOM.autoBtn.innerText = isAutoMode ? I18N.t('hudAutoOn') : I18N.t('hudAutoOff');
        DOM.autoBtn.classList.toggle('active-toggle', isAutoMode);
    }

    function updateMenuStats() {
        const d = StorageManager.data;
        if (DOM.menuBestScore) DOM.menuBestScore.innerText = d.stats.highScore.toLocaleString();
        if (DOM.menuBestStage) DOM.menuBestStage.innerText = `STAGE ${d.stats.bestStage}`;
        if (DOM.menuChips) DOM.menuChips.innerText = d.quantumChips.toLocaleString();
        if (DOM.menuAchCount) DOM.menuAchCount.innerText = `${Object.keys(d.achievements).length}/${ACHIEVEMENTS.length}`;
        DOM.startBtn.innerText = isSessionActive ? I18N.t('btnResume') : I18N.t('btnStart');
        const dailyBtn = document.getElementById('daily-btn');
        if (dailyBtn) {
            const today = getTodaySeed();
            const dBest = d.dailyBest[today] || 0;
            dailyBtn.innerText = dBest > 0
                ? `${I18N.t('btnDaily')} #${today.slice(4)} (${dBest.toLocaleString()})`
                : `${I18N.t('btnDaily')} #${today.slice(4)}`;
        }
        const langPill = document.getElementById('lang-toggle-btn');
        if (langPill) langPill.innerText = `🌐 ${I18N.t('langName')}`;
        if (DOM.crtOverlay) DOM.crtOverlay.classList.toggle('hidden', !d.settings.crtOverlay);
        I18N.applyDOM();
    }

    function renderHangar() {
        const d = StorageManager.data;
        DOM.hangarChips.innerText = d.quantumChips.toLocaleString();
        DOM.hangarDroneGrid.innerHTML = '';
        DOM.hangarMetaGrid.innerHTML = '';

        Object.values(HANGAR_ITEMS).forEach((item) => {
            const lv = item.category === 'drone' ? (d.drones[item.id] || 0) : (d.meta[item.id] || 0);
            const isMax = lv >= item.maxLevel;
            const cost = getHangarItemCost(item.id, lv);
            const active = item.category === 'drone' ? !!d.activeDrones[item.id] : true;

            const card = document.createElement('div');
            card.className = `hangar-card ${lv > 0 && active ? 'equipped' : ''} ${lv === 0 ? 'locked' : ''}`;
            card.innerHTML = `
                <div class="hangar-top">
                    <span class="hangar-icon">${item.icon}</span>
                    <span class="hangar-lv">${isMax ? 'Lv.MAX' : `Lv.${lv}/${item.maxLevel}`}</span>
                </div>
                <div class="hangar-name">${item.name}</div>
                <div class="hangar-desc">${item.desc}</div>
                <div class="hangar-stat">${item.effectText(lv)}</div>
                <div class="hangar-actions">
                    ${item.category === 'drone' && lv > 0 ? `<button class="chip-btn toggle ${active ? 'on' : ''}" data-toggle="${item.id}">${active ? I18N.t('droneOn') : I18N.t('droneOff')}</button>` : ''}
                    <button class="chip-btn upgrade" ${isMax ? 'disabled' : ''} data-upgrade="${item.id}">${isMax ? I18N.t('maxed') : `${I18N.t('upgradeBtn')} ${cost} 💎`}</button>
                </div>
            `;
            card.querySelectorAll('[data-toggle]').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    d.activeDrones[item.id] = !d.activeDrones[item.id];
                    StorageManager.save(currentStage);
                    AudioEngine.play('ui');
                    renderHangar();
                };
            });
            card.querySelectorAll('[data-upgrade]').forEach(btn => {
                btn.onclick = (e) => {
                    e.stopPropagation();
                    buyHangarUpgrade(item.id);
                };
            });
            (item.category === 'drone' ? DOM.hangarDroneGrid : DOM.hangarMetaGrid).appendChild(card);
        });

        // 起始武器選擇與解鎖
        DOM.weaponSelector.innerHTML = '';
        Object.values(WEAPON_META).forEach((w) => {
            const unlocked = !!d.unlockedWeapons[w.key];
            const selected = d.preferredWeapon === w.id;
            const el = document.createElement('button');
            el.className = `wpn-select-btn ${selected ? 'selected' : ''} ${!unlocked ? 'locked' : ''}`;
            el.style.borderColor = selected ? w.color : 'rgba(255,255,255,0.16)';
            el.innerHTML = `
                <strong style="color:${w.color}">${w.name}</strong>
                <span>${unlocked ? (selected ? I18N.t('equipped') : w.label) : `${I18N.t('unlockLabel')} ${w.unlockCost} 💎`}</span>
            `;
            el.onclick = () => {
                if (!unlocked) {
                    if (d.quantumChips < w.unlockCost) {
                        showToast(I18N.t('toastNoChips'), I18N.t('toastNeedChips', { n: w.unlockCost - d.quantumChips }), '#ff3366', '⚠️');
                        return;
                    }
                    d.quantumChips -= w.unlockCost;
                    d.unlockedWeapons[w.key] = true;
                    d.preferredWeapon = w.id;
                    AudioEngine.play('achievement');
                    showToast(I18N.t('toastWpnUnlock'), I18N.t('toastWpnUnlockBody', { w: w.label }), w.color, '⚡');
                } else {
                    d.preferredWeapon = w.id;
                    AudioEngine.play('ui');
                }
                StorageManager.save(currentStage);
                renderHangar();
            };
            DOM.weaponSelector.appendChild(el);
        });
    }

    function buyHangarUpgrade(id) {
        const d = StorageManager.data;
        const item = HANGAR_ITEMS[id];
        if (!item) return;
        const store = item.category === 'drone' ? d.drones : d.meta;
        const lv = store[id] || 0;
        if (lv >= item.maxLevel) return;
        const cost = getHangarItemCost(id, lv);
        if (d.quantumChips < cost) {
            showToast(I18N.t('toastNoChips'), I18N.t('toastNeedChips', { n: cost - d.quantumChips }), '#ff3366', '⚠️');
            return;
        }
        d.quantumChips -= cost;
        store[id] = lv + 1;
        d.stats.totalUpgradesBought++;
        StorageManager.save(currentStage);
        AudioEngine.play('levelup');
        showToast(I18N.t('toastUpgraded'), `${item.name} → Lv.${store[id]}`, '#00f2fe', item.icon);
        checkAndNotifyAchievements();
        renderHangar();
        updateMenuStats();
    }

    function renderAchievements() {
        const d = StorageManager.data;
        const unlockedCount = Object.keys(d.achievements).length;
        DOM.achSummary.innerText = I18N.t('achSummary', { done: unlockedCount, total: ACHIEVEMENTS.length });
        DOM.statsStrip.innerHTML = `
            <div class="stat-pill">${I18N.t('statBestScore')} <strong>${d.stats.highScore.toLocaleString()}</strong></div>
            <div class="stat-pill">${I18N.t('statBestStage')} <strong>STAGE ${d.stats.bestStage}</strong></div>
            <div class="stat-pill">${I18N.t('statTotalKills')} <strong>${d.stats.totalKills.toLocaleString()}</strong></div>
            <div class="stat-pill">${I18N.t('statBossKills')} <strong>${d.stats.totalBossKills}</strong></div>
            <div class="stat-pill">${I18N.t('statBestCombo')} <strong>${d.stats.bestCombo}</strong></div>
            <div class="stat-pill">${I18N.t('statGraze')} <strong>${d.stats.totalGraze}</strong></div>
        `;
        DOM.achGrid.innerHTML = '';
        ACHIEVEMENTS.forEach((a) => {
            const unlocked = !!d.achievements[a.id];
            const el = document.createElement('div');
            el.className = `ach-card ${unlocked ? 'unlocked' : 'locked'}`;
            el.innerHTML = `
                <div class="ach-icon">${a.icon}</div>
                <div class="ach-info">
                    <div class="ach-name">${a.name}</div>
                    <div class="ach-desc">${a.desc}</div>
                </div>
                <div class="ach-reward">${unlocked ? I18N.t('achDone') : `+${a.reward} 💎`}</div>
            `;
            DOM.achGrid.appendChild(el);
        });
    }

    function checkAndNotifyAchievements() {
        StorageManager.checkAchievements((ach) => {
            AudioEngine.play('achievement');
            if (window.steamAPI?.unlockAchievement) {
                window.steamAPI.unlockAchievement(ach.id);
            }
            showToast(I18N.t('toastAchUnlock', { name: ach.name }), I18N.t('toastAchReward', { r: ach.reward }), '#ffd000', ach.icon, 4200);
        });
    }

    function syncSettingsUI() {
        const s = StorageManager.data.settings;
        const lSel = document.getElementById('setting-lang');
        const mSel = document.getElementById('setting-music-mode');
        const mVol = document.getElementById('setting-music-vol');
        const sVol = document.getElementById('setting-sfx-vol');
        const cMode = document.getElementById('setting-control-mode');
        const shake = document.getElementById('setting-shake');
        const dmg = document.getElementById('setting-dmg');
        const crt = document.getElementById('setting-crt');
        if (lSel) lSel.value = s.lang || 'zh-TW';
        if (mSel) mSel.value = s.musicMode;
        if (mVol) mVol.value = s.musicVol;
        if (sVol) sVol.value = s.sfxVol;
        if (cMode) cMode.value = s.controlMode;
        if (shake) shake.checked = s.screenShake;
        if (dmg) dmg.checked = s.showDamageNumbers;
        if (crt) crt.checked = s.crtOverlay;
    }

    // ==========================================
    // 流程切換
    // ==========================================
    function hideAllScreens() {
        [
            DOM.startScreen, DOM.hangarScreen, DOM.achievementsScreen,
            DOM.pauseScreen, DOM.confirmPopup, DOM.levelUpScreen, DOM.gameOverScreen
        ].forEach(el => el && el.classList.remove('active'));
    }

    function startOrResumeGame(forceDaily = false) {
        AudioEngine.init(StorageManager.data.settings);
        hideAllScreens();

        if (forceDaily) {
            isSessionActive = false;
            isDailyRun = true;
            dailySeed = getTodaySeed();
            dailyRng = createSeededRng(dailySeed);
        } else if (!isSessionActive) {
            isDailyRun = false;
            dailyRng = null;
        }

        if (!isSessionActive) {
            player = new Player();
            currentStage = 1;
            score = 0;
            runKills = 0;
            runGraze = 0;
            runChips = 0;
            runMaxCombo = 0;
            runTime = 0;
            combo = 0;
            comboTimer = 0;
            pendingLevelUps = 0;
            isStageClearPending = false;
            isShowingStageClearCard = false;
            rerollsLeft = 1;
            StorageManager.data.stats.totalRuns++;
        } else {
            isSessionActive = false;
            player.invulnerableTime = 90;
            player.shotCooldown = 0;
        }

        bullets = [];
        enemyBullets = [];
        enemies = [];
        expGems = [];
        cores = [];
        items = [];
        particles = [];
        shockwaves = [];
        lightningArcs = [];
        floatTexts = [];
        boss = null;
        warningTimer = 0;
        waveTimer = 25;
        currentTheme = getSectorTheme(currentStage);
        DOM.bossUi.classList.add('hidden');

        rebuildDrones();
        updateHUD();
        updateAutoUI();
        currentState = STATE.PLAYING;
        if (isDailyRun) {
            spawnBanner(I18N.t('toastDailyStart', { seed: dailySeed }), I18N.t('toastDailySub'), '#ffd000');
        } else {
            spawnBanner(currentTheme.name, currentTheme.zhName, currentTheme.accent);
        }
    }

    window.startDailyRun = function () {
        startOrResumeGame(true);
    };

    window.cycleLanguage = function () {
        const next = I18N.cycle();
        StorageManager.data.settings.lang = next;
        StorageManager.save(currentStage);
        syncSettingsUI();
        updateMenuStats();
        updateAutoUI();
        if (player) updateHUD();
        if (currentState === STATE.HANGAR) renderHangar();
        if (currentState === STATE.ACHIEVEMENTS) renderAchievements();
        AudioEngine.play('ui');
    };

    function startNextStage() {
        currentStage++;
        rerollsLeft = Math.min(3, rerollsLeft + 1);
        StorageManager.data.stats.bestStage = Math.max(StorageManager.data.stats.bestStage, currentStage);
        StorageManager.save(currentStage);
        currentTheme = getSectorTheme(currentStage);
        waveTimer = 30;
        currentState = STATE.PLAYING;
        updateHUD();
        spawnBanner(currentTheme.name, `${currentTheme.zhName} // +DIFFICULTY`, currentTheme.accent);
        checkAndNotifyAchievements();
    }

    function triggerGameOver() {
        isSessionActive = false;
        currentState = STATE.GAME_OVER;
        DOM.bossUi.classList.add('hidden');
        StorageManager.data.stats.highScore = Math.max(StorageManager.data.stats.highScore, score);
        if (isDailyRun) {
            const prevBest = StorageManager.data.dailyBest[dailySeed] || 0;
            if (score > prevBest) StorageManager.data.dailyBest[dailySeed] = score;
        }
        StorageManager.save(currentStage);
        checkAndNotifyAchievements();

        // 若透過 Electron 整合 Steamworks，同步雲端存檔與成就
        if (window.steamAPI?.saveCloud) {
            window.steamAPI.saveCloud(StorageManager.data);
        }

        const titleEl = DOM.gameOverScreen.querySelector('h2');
        if (titleEl) {
            titleEl.innerText = isDailyRun
                ? `${I18N.t('dailyReportTitle')} #${dailySeed.slice(4)}`
                : I18N.t('gameOverTitle');
        }
        document.getElementById('final-stage').innerText = currentStage;
        document.getElementById('final-score').innerText = score.toLocaleString();
        document.getElementById('final-kills').innerText = runKills;
        document.getElementById('final-combo').innerText = runMaxCombo;
        document.getElementById('final-chips').innerText = isDailyRun
            ? `+${runChips} (${I18N.t('finalDailyBest')}: ${(StorageManager.data.dailyBest[dailySeed] || score).toLocaleString()})`
            : `+${runChips}`;
        DOM.gameOverScreen.classList.add('active');
    }

    function showConfirmDialog(msg, onYes) {
        previousModalState = currentState;
        currentState = STATE.CONFIRM;
        document.getElementById('confirm-msg').innerText = msg;
        DOM.confirmPopup.classList.add('active');
        const close = () => {
            DOM.confirmPopup.classList.remove('active');
            if (currentState === STATE.CONFIRM) currentState = previousModalState;
        };
        document.getElementById('confirm-yes').onclick = () => { close(); onYes(); };
        document.getElementById('confirm-no').onclick = close;
    }

    window.pauseGame = function () {
        if (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING) {
            prePauseState = currentState;
            currentState = STATE.PAUSED;
            syncSettingsUI();
            DOM.pauseScreen.classList.add('active');
        }
    };

    window.resumeGame = function () {
        if (currentState !== STATE.PAUSED) return;
        DOM.pauseScreen.classList.remove('active');
        currentState = prePauseState;
    };

    window.retreatToBase = function () {
        if (currentState === STATE.MENU || currentState === STATE.HANGAR || currentState === STATE.ACHIEVEMENTS || currentState === STATE.CONFIRM) return;
        showConfirmDialog(
            I18N.t('confirmMsg'),
            () => {
                isSessionActive = !isDailyRun;
                if (isDailyRun) isDailyRun = false;
                StorageManager.save(currentStage);
                hideAllScreens();
                DOM.bossUi.classList.add('hidden');
                currentState = STATE.MENU;
                updateMenuStats();
                DOM.startScreen.classList.add('active');
                showToast(I18N.t('toastRetreatTitle'), I18N.t('toastRetreatBody'), '#00f2fe', '🚀');
            }
        );
    };

    window.toggleAutoMode = function () {
        isAutoMode = !isAutoMode;
        updateAutoUI();
        AudioEngine.play('ui');
        showToast(
            isAutoMode ? I18N.t('toastAutoOn') : I18N.t('toastAutoOff'),
            isAutoMode ? I18N.t('toastAutoOnBody') : I18N.t('toastAutoOffBody'),
            isAutoMode ? '#3dff8c' : '#cbd5e1', isAutoMode ? '🤖' : '🎮', 2000
        );
    };

    window.toggleMiniMode = function () {
        const active = document.body.classList.toggle('mini-widget-mode');
        if (active && !isAutoMode) {
            isAutoMode = true;
            updateAutoUI();
        }
        if (window.electronAPI?.setMiniMode) {
            window.electronAPI.setMiniMode(active);
        }
        AudioEngine.play('ui');
        showToast(active ? I18N.t('toastMiniOn') : I18N.t('toastMiniOff'), active ? I18N.t('toastMiniOnBody') : '', '#00f2fe', '🎈', 2200);
        setTimeout(resizeCanvas, 80);
    };

    window.openHangar = function () {
        AudioEngine.init(StorageManager.data.settings);
        hideAllScreens();
        renderHangar();
        currentState = STATE.HANGAR;
        DOM.hangarScreen.classList.add('active');
    };

    window.openAchievements = function () {
        AudioEngine.init(StorageManager.data.settings);
        hideAllScreens();
        renderAchievements();
        currentState = STATE.ACHIEVEMENTS;
        DOM.achievementsScreen.classList.add('active');
    };

    window.backToMenu = function () {
        hideAllScreens();
        updateMenuStats();
        currentState = STATE.MENU;
        DOM.startScreen.classList.add('active');
    };

    window.restartFresh = function () {
        isSessionActive = false;
        startOrResumeGame();
    };

    window.triggerUltimateBtn = () => triggerUltimate();

    // ==========================================
    // 主模擬與渲染循環（Delta-Time 穩定 60Hz 基準）
    // ==========================================
    function simulate(dt) {
        const step = dt * 60;
        globalTime += dt;
        frameCount++;

        updateBackground(step);

        if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 2.4);
        if (shakeTrauma > 0) shakeTrauma = Math.max(0, shakeTrauma - dt * 2.2);

        const activePlay = currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING || currentState === STATE.STAGE_TRANSITION;
        if (!activePlay || !player) return;

        if (hitstopTimer > 0) {
            hitstopTimer = Math.max(0, hitstopTimer - dt);
            return;
        }

        runTime += dt;
        saveAccum += dt;
        if (saveAccum >= 10) {
            saveAccum = 0;
            StorageManager.data.stats.totalPlaySeconds += 10;
            StorageManager.save(currentStage);
        }

        // 連擊衰減
        if (combo > 0) {
            comboTimer -= step;
            if (comboTimer <= 0) {
                combo = 0;
                comboTimer = 0;
                updateHUD();
            }
        }

        // Warning / Stage Transition 計時
        if (currentState === STATE.WARNING) {
            warningTimer -= step;
            if (warningTimer <= 0) spawnBoss();
        } else if (currentState === STATE.STAGE_TRANSITION) {
            transitionTimer -= step;
            if (transitionTimer <= 0) openLevelUpUI();
        }

        player.update(step);
        updateDrones(step);
        runWaveDirector(step);

        // 經驗星鑽
        const px = player.x + player.width / 2;
        const py = player.y + player.height / 2;
        for (let i = expGems.length - 1; i >= 0; i--) {
            const g = expGems[i];
            g.vy += 0.08 * step;
            g.angle += 0.09 * step;
            const d = Math.hypot(px - g.x, py - g.y);
            if (d < player.magnetRadius) {
                g.vx += ((px - g.x) / Math.max(1, d)) * 0.72 * step;
                g.vy += ((py - g.y) / Math.max(1, d)) * 0.72 * step;
            }
            g.vx *= Math.pow(0.95, step);
            g.x += g.vx * step;
            g.y += g.vy * step;
            if (g.y > HEIGHT + 40) { expGems.splice(i, 1); continue; }
            if (d < 34) {
                expGems.splice(i, 1);
                player.gainExp(1);
            }
        }

        // 量子核心
        for (let i = cores.length - 1; i >= 0; i--) {
            const c = cores[i];
            c.vy += 0.07 * step;
            c.angle += 0.12 * step;
            const d = Math.hypot(px - c.x, py - c.y);
            if (d < player.magnetRadius * 1.45) {
                c.vx += ((px - c.x) / Math.max(1, d)) * 0.9 * step;
                c.vy += ((py - c.y) / Math.max(1, d)) * 0.9 * step;
            }
            c.vx *= Math.pow(0.95, step);
            c.x += c.vx * step;
            c.y += c.vy * step;
            if (c.y > HEIGHT + 40) { cores.splice(i, 1); continue; }
            if (d < 36) {
                cores.splice(i, 1);
                player.gainChips(2);
            }
        }

        // 道具
        for (let i = items.length - 1; i >= 0; i--) {
            const it = items[i];
            it.y += it.vy * step;
            const d = Math.hypot(px - it.x, py - it.y);
            if (d < 220) {
                it.x += ((px - it.x) / Math.max(1, d)) * 4.5 * step;
                it.y += ((py - it.y) / Math.max(1, d)) * 4.5 * step;
            }
            if (it.y > HEIGHT + 40) { items.splice(i, 1); continue; }
            if (d < 36) {
                items.splice(i, 1);
                if (it.type === 'magnet') {
                    AudioEngine.play('levelup');
                    expGems.forEach(g => { g.x = px; g.y = py; });
                    cores.forEach(c => { c.x = px; c.y = py; });
                    showToast('超磁力脈衝', '全圖資源已吸附', '#00f2fe', '🧲', 1800);
                } else if (it.type === 'heal') {
                    player.lives = Math.min(player.maxLives, player.lives + 1);
                    AudioEngine.play('levelup');
                    updateHUD();
                    spawnFloatText(px, py - 24, '+1 HP', '#ff4d6d', 16);
                } else {
                    AudioEngine.play('bomb');
                    addShake(0.65);
                    triggerFlash('#ffd000', 0.45);
                    enemyBullets = [];
                    for (let j = enemies.length - 1; j >= 0; j--) {
                        const e = enemies[j];
                        damageTarget(e, 9999, false, e.x + e.width / 2, e.y + e.height / 2, true);
                    }
                    if (boss) damageTarget(boss, boss.maxHp * 0.08, true, boss.x + boss.width / 2, boss.y + boss.height / 2, true);
                }
            }
        }

        // 玩家子彈
        for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            if (b.type === WPN_TYPE.MISSILE) {
                if (!b.target || b.target.hp <= 0 || b.target.y > HEIGHT) {
                    let best = null;
                    let bestD = Infinity;
                    const targets = boss ? [...enemies, boss] : enemies;
                    for (let j = 0; j < targets.length; j++) {
                        const t = targets[j];
                        if (!t || t.y < 0 || t.hp <= 0) continue;
                        const dist = Math.hypot(t.x - b.x, t.y - b.y);
                        if (dist < bestD) { bestD = dist; best = t; }
                    }
                    b.target = best;
                }
                if (b.target) {
                    const dx = b.target.x + b.target.width / 2 - (b.x + b.width / 2);
                    const dy = b.target.y + b.target.height / 2 - (b.y + b.height / 2);
                    const dist = Math.max(1, Math.hypot(dx, dy));
                    b.vx += (dx / dist) * 1.45 * step;
                    b.vy += (dy / dist) * 1.45 * step;
                    const spd = Math.hypot(b.vx, b.vy);
                    if (spd > 16) { b.vx = (b.vx / spd) * 16; b.vy = (b.vy / spd) * 16; }
                } else {
                    b.vy -= 0.45 * step;
                }
            }
            b.x += b.vx * step;
            b.y += b.vy * step;
            if (b.y + b.height < -120 || b.y > HEIGHT + 120 || b.x < -120 || b.x > WIDTH + 120) {
                bullets.splice(i, 1);
                continue;
            }

            // 與敵軍碰撞（安全 reverse 迴圈，命中非穿透即 break）
            let consumed = false;
            for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                if (b.piercing && b.hitSet && b.hitSet.has(e)) continue;
                if (rectsOverlap(b.x, b.y, b.width, b.height, e.x, e.y, e.width, e.height)) {
                    if (b.piercing) { if (!b.hitSet) b.hitSet = new Set(); b.hitSet.add(e); }
                    else consumed = true;
                    const hx = b.x + b.width / 2;
                    const hy = b.y;
                    createExplosion(hx, hy, b.isCrit ? '#ffd000' : '#ffffff', 3, 0.55);
                    damageTarget(e, b.damage, b.isCrit, hx, hy);
                    if (b.cataclysm) {
                        createShockwave(hx, hy, '#ff6b35', 13, 5);
                        createExplosion(hx, hy, '#ff6b35', 10, 1.1);
                        for (let k = enemies.length - 1; k >= 0; k--) {
                            const o = enemies[k];
                            if (o !== e && Math.hypot(o.x + o.width / 2 - hx, o.y + o.height / 2 - hy) < 105) {
                                damageTarget(o, b.damage * 0.65, false, o.x + o.width / 2, o.y + o.height / 2, true);
                            }
                        }
                    }
                    if (consumed) break;
                }
            }
            if (consumed) { bullets.splice(i, 1); continue; }

            // 與 Boss 碰撞
            if (boss && currentState === STATE.BOSS_FIGHT) {
                if (!(b.piercing && b.hitSet && b.hitSet.has(boss)) && rectsOverlap(b.x, b.y, b.width, b.height, boss.x, boss.y, boss.width, boss.height)) {
                    if (b.piercing) { if (!b.hitSet) b.hitSet = new Set(); b.hitSet.add(boss); }
                    else bullets.splice(i, 1);
                    const hx = b.x + b.width / 2;
                    createExplosion(hx, b.y, b.cataclysm ? '#ff6b35' : (b.isCrit ? '#ffd000' : '#ffffff'), b.cataclysm ? 10 : 3, b.cataclysm ? 1.05 : 0.55);
                    if (b.cataclysm) createShockwave(hx, b.y, '#ff6b35', 12, 4);
                    damageTarget(boss, b.damage, b.isCrit, hx, b.y);
                }
            }
        }

        // 敵方子彈 + 擦彈系統 (Graze)
        for (let i = enemyBullets.length - 1; i >= 0; i--) {
            const eb = enemyBullets[i];
            eb.x += eb.vx * step;
            eb.y += eb.vy * step;
            if (eb.y > HEIGHT + 30 || eb.y < -40 || eb.x < -40 || eb.x > WIDTH + 40) {
                enemyBullets.splice(i, 1);
                continue;
            }
            const dist = Math.hypot(px - eb.x, py - eb.y);
            if (!eb.grazed && dist < 42 && dist > 11 && player.invulnerableTime <= 0) {
                eb.grazed = true;
                runGraze++;
                StorageManager.data.stats.totalGraze++;
                player.energy = Math.min(player.maxEnergy, player.energy + 3.5 * player.overdriveAmp);
                addScore(15 * getComboMultiplier());
                AudioEngine.play('graze');
                createExplosion((px + eb.x) / 2, (py + eb.y) / 2, '#00f2fe', 4, 0.5);
                updateHUD();
            }
            if (checkPlayerHitCircle(eb.x, eb.y, eb.radius)) {
                enemyBullets.splice(i, 1);
                player.takeDamage(false);
            }
        }

        // 敵軍更新
        for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            const slow = e.slowTimer > 0 ? 0.55 : 1;
            if (e.slowTimer > 0) e.slowTimer -= step;
            if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - step);

            e.y += e.speed * slow * step;
            if (e.cType === 'wraith') {
                e.x = Math.max(8, Math.min(WIDTH - e.width - 8, e.baseX + Math.sin(globalTime * 2.8 + e.phaseSeed) * 65));
            }
            if (e.y > HEIGHT + 60) {
                enemies.splice(i, 1);
                continue;
            }

            // 敵軍射擊（真正有威脅但公平！）
            e.fireTimer -= step * getDifficultyScale(currentStage, 'FIRE_RATE');
            if (e.fireTimer <= 0 && e.y > 20 && e.y < HEIGHT * 0.68) {
                const ex = e.x + e.width / 2;
                const ey = e.y + e.height;
                if (e.cType === 'bomber') {
                    fireEnemyBullet(ex, ey, -1.6, 3.6, e.color, 6.5);
                    fireEnemyBullet(ex, ey, 1.6, 3.6, e.color, 6.5);
                    e.fireTimer = 145;
                } else if (e.cType === 'wraith' || e.cType === 'cruiser' || e.isElite) {
                    const dx = px - ex;
                    const dy = py - ey;
                    const d = Math.max(1, Math.hypot(dx, dy));
                    fireEnemyBullet(ex, ey, (dx / d) * 4.4, (dy / d) * 4.4, e.isElite ? '#ffd000' : e.color, e.isElite ? 7.5 : 6);
                    e.fireTimer = e.isElite ? 85 : 135;
                } else {
                    e.fireTimer = 200;
                }
            }

            // 撞機判定
            if (checkPlayerHitCircle(e.x + e.width / 2, e.y + e.height / 2, e.width * 0.36)) {
                createExplosion(e.x + e.width / 2, e.y + e.height / 2, e.color, 12);
                enemies.splice(i, 1);
                player.takeDamage(false);
            }
        }

        // Boss 更新與撞機判定
        if (boss && currentState === STATE.BOSS_FIGHT) {
            updateBoss(step);
            if (boss && checkPlayerHitCircle(boss.x + boss.width / 2, boss.y + boss.height / 2, boss.width * 0.34)) {
                player.takeDamage(true);
            }
        }

        // 粒子、震波、電弧、浮字
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx * step;
            p.y += p.vy * step;
            p.vx *= Math.pow(0.94, step);
            p.vy *= Math.pow(0.94, step);
            p.alpha -= p.decay * step;
            if (p.alpha <= 0) particles.splice(i, 1);
        }
        for (let i = shockwaves.length - 1; i >= 0; i--) {
            const sw = shockwaves[i];
            sw.radius += sw.speed * step;
            sw.alpha -= 0.036 * step;
            if (sw.alpha <= 0) shockwaves.splice(i, 1);
        }
        for (let i = lightningArcs.length - 1; i >= 0; i--) {
            lightningArcs[i].alpha -= 0.095 * step;
            if (lightningArcs[i].alpha <= 0) lightningArcs.splice(i, 1);
        }
        for (let i = floatTexts.length - 1; i >= 0; i--) {
            const ft = floatTexts[i];
            ft.y += ft.vy * step;
            ft.alpha -= 0.025 * step;
            if (ft.alpha <= 0) floatTexts.splice(i, 1);
        }

        if (frameCount % 6 === 0) updateHUD();
    }

    function render() {
        ctx.save();
        if (shakeTrauma > 0) {
            const shake = shakeTrauma * shakeTrauma * 18;
            ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        }

        Renderer.drawBackground(ctx, WIDTH, HEIGHT, currentTheme, globalTime, bgScroll, stars, structures, warpFactor);

        if (player && currentState !== STATE.MENU && currentState !== STATE.HANGAR && currentState !== STATE.ACHIEVEMENTS) {
            for (let i = 0; i < expGems.length; i++) Renderer.drawGem(ctx, expGems[i]);
            for (let i = 0; i < cores.length; i++) Renderer.drawCore(ctx, cores[i]);
            for (let i = 0; i < items.length; i++) Renderer.drawItem(ctx, items[i], globalTime);
            for (let i = 0; i < bullets.length; i++) Renderer.drawBullet(ctx, bullets[i]);
            for (let i = 0; i < lightningArcs.length; i++) Renderer.drawLightningArc(ctx, lightningArcs[i]);
            for (let i = 0; i < enemies.length; i++) Renderer.drawEnemy(ctx, enemies[i], globalTime);
            if (boss) Renderer.drawBoss(ctx, boss, globalTime);
            for (let i = 0; i < drones.length; i++) Renderer.drawDrone(ctx, drones[i], player, globalTime);
            Renderer.drawPlayer(ctx, player, globalTime, frameCount);
            for (let i = 0; i < enemyBullets.length; i++) Renderer.drawEnemyBullet(ctx, enemyBullets[i]);
            for (let i = 0; i < shockwaves.length; i++) {
                const sw = shockwaves[i];
                ctx.save();
                ctx.globalAlpha = Math.max(0, sw.alpha);
                ctx.strokeStyle = sw.color;
                ctx.lineWidth = sw.lineWidth;
                ctx.beginPath();
                ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                ctx.save();
                ctx.globalAlpha = Math.max(0, p.alpha);
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
            for (let i = 0; i < floatTexts.length; i++) {
                const ft = floatTexts[i];
                ctx.save();
                ctx.globalAlpha = Math.max(0, ft.alpha);
                ctx.font = `700 ${ft.size}px Orbitron, sans-serif`;
                ctx.textAlign = 'center';
                ctx.fillStyle = ft.color;
                ctx.fillText(ft.text, ft.x, ft.y);
                ctx.restore();
            }
        }

        // 全螢幕瞬閃
        if (flashAlpha > 0) {
            ctx.fillStyle = Renderer.hexToRgba(flashColor, flashAlpha);
            ctx.fillRect(0, 0, WIDTH, HEIGHT);
        }

        ctx.restore();
    }

    function getActiveGamepad() {
        if (!navigator.getGamepads) return null;
        const pads = navigator.getGamepads();
        for (let i = 0; i < pads.length; i++) {
            if (pads[i] && pads[i].connected) return pads[i];
        }
        return null;
    }

    function pollGamepad() {
        const gp = getActiveGamepad();
        if (!gp) return;
        if (!gamepadToastShown) {
            gamepadToastShown = true;
            showToast(I18N.t('toastGamepad'), I18N.t('toastGamepadBody'), '#00f2fe', '🎮', 3800);
        }
        const justPressed = (idx) => {
            const cur = !!gp.buttons[idx]?.pressed;
            const prev = !!prevPadButtons[idx];
            prevPadButtons[idx] = cur;
            return cur && !prev;
        };

        if (currentState === STATE.LEVEL_UP) {
            if (justPressed(2)) window.selectUpgradeCard(0); // X
            if (justPressed(3)) window.selectUpgradeCard(1); // Y
            if (justPressed(1)) window.selectUpgradeCard(2); // B
            if (justPressed(4)) window.rerollUpgradeCards(); // LB
            return;
        }
        if (justPressed(9)) { // Start
            if (currentState === STATE.PAUSED) window.resumeGame();
            else if (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING) window.pauseGame();
            else if (currentState === STATE.MENU) startOrResumeGame(false);
        }
        if (justPressed(3) && (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING)) {
            window.toggleAutoMode(); // Y
        }
        if (player && (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING)) {
            if (justPressed(0) || justPressed(5)) { // A / RB -> Dash
                player.triggerDash(gp.axes[0] || 0, gp.axes[1] || -1);
            }
            if ((justPressed(1) || justPressed(2) || justPressed(4)) && player.energy >= 100) { // B / X / LB -> Nova
                triggerUltimate();
            }
        }
    }

    function loop(timestamp) {
        if (!lastRafTime) lastRafTime = timestamp;
        const dt = Math.min(0.05, Math.max(0.001, (timestamp - lastRafTime) / 1000));
        lastRafTime = timestamp;
        pollGamepad();
        simulate(dt);
        render();
        requestAnimationFrame(loop);
    }

    // ==========================================
    // 事件綁定
    // ==========================================
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('beforeunload', () => StorageManager.save(currentStage));

    window.addEventListener('keydown', (e) => {
        AudioEngine.init(StorageManager.data.settings);
        const k = e.key.toLowerCase();
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
            e.preventDefault();
        }
        keys[k] = true;

        if (currentState === STATE.CONFIRM) {
            if (k === 'r' || e.key === 'Enter') document.getElementById('confirm-yes').click();
            if (e.key === 'Escape') document.getElementById('confirm-no').click();
            return;
        }
        if (currentState === STATE.LEVEL_UP) {
            if (k === '1') window.selectUpgradeCard(0);
            if (k === '2') window.selectUpgradeCard(1);
            if (k === '3') window.selectUpgradeCard(2);
            if (k === 'e') window.rerollUpgradeCards();
            return;
        }
        if (e.key === 'Escape') {
            if (currentState === STATE.HANGAR || currentState === STATE.ACHIEVEMENTS) { window.backToMenu(); return; }
            if (currentState === STATE.PAUSED) { window.resumeGame(); return; }
            if (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING) { window.pauseGame(); return; }
        }
        if (k === 'p') {
            if (currentState === STATE.PAUSED) window.resumeGame();
            else window.pauseGame();
        }
        if (k === 'f') window.toggleAutoMode();
        if (k === 'm') window.toggleMiniMode();
        if (k === 'r' && (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING || currentState === STATE.PAUSED)) {
            window.retreatToBase();
        }
        if (k === ' ' && player && player.energy >= 100 && (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING)) {
            triggerUltimate();
        }
        if (k === 'shift' && player && (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING)) {
            const dx = (keys['arrowright'] || keys['d'] ? 1 : 0) - (keys['arrowleft'] || keys['a'] ? 1 : 0);
            const dy = (keys['arrowdown'] || keys['s'] ? 1 : 0) - (keys['arrowup'] || keys['w'] ? 1 : 0);
            player.triggerDash(dx, dy);
        }
    });

    window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

    // 滑鼠 / 觸控滑動操控
    canvas.addEventListener('pointerdown', (e) => {
        AudioEngine.init(StorageManager.data.settings);
        if (e.button === 2 && player && (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT)) {
            player.triggerDash(e.clientX - (player.x + player.width / 2), e.clientY - (player.y + player.height / 2));
            return;
        }
        pointerActive = true;
        const rect = canvas.getBoundingClientRect();
        pointerX = e.clientX - rect.left;
        pointerY = e.clientY - rect.top;
    });
    canvas.addEventListener('pointermove', (e) => {
        if (!pointerActive) return;
        const rect = canvas.getBoundingClientRect();
        pointerX = e.clientX - rect.left;
        pointerY = e.clientY - rect.top;
    });
    window.addEventListener('pointerup', () => { pointerActive = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // 設定面板綁定
    function bindSettings() {
        const s = StorageManager.data.settings;
        const bind = (id, ev, fn) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener(ev, () => {
                fn(el);
                AudioEngine.applySettings(s);
                StorageManager.save(currentStage);
                if (DOM.crtOverlay) DOM.crtOverlay.classList.toggle('hidden', !s.crtOverlay);
            });
        };
        bind('setting-lang', 'change', (el) => {
            s.lang = el.value;
            I18N.setLang(s.lang);
            updateMenuStats();
            updateAutoUI();
            if (player) updateHUD();
        });
        bind('setting-music-mode', 'change', (el) => { s.musicMode = el.value; });
        bind('setting-music-vol', 'input', (el) => { s.musicVol = parseFloat(el.value); });
        bind('setting-sfx-vol', 'input', (el) => { s.sfxVol = parseFloat(el.value); });
        bind('setting-control-mode', 'change', (el) => { s.controlMode = el.value; });
        bind('setting-shake', 'change', (el) => { s.screenShake = el.checked; });
        bind('setting-dmg', 'change', (el) => { s.showDamageNumbers = el.checked; });
        bind('setting-crt', 'change', (el) => { s.crtOverlay = el.checked; });
    }

    DOM.startBtn.addEventListener('click', () => startOrResumeGame(false));
    const dailyBtnEl = document.getElementById('daily-btn');
    if (dailyBtnEl) dailyBtnEl.addEventListener('click', () => startOrResumeGame(true));
    const langBtnEl = document.getElementById('lang-toggle-btn');
    if (langBtnEl) langBtnEl.addEventListener('click', window.cycleLanguage);
    document.getElementById('hangar-btn').addEventListener('click', window.openHangar);
    document.getElementById('achievements-btn').addEventListener('click', window.openAchievements);
    document.getElementById('hangar-back-btn').addEventListener('click', window.backToMenu);
    document.getElementById('ach-back-btn').addEventListener('click', window.backToMenu);
    document.getElementById('restart-btn').addEventListener('click', () => startOrResumeGame(isDailyRun));
    document.getElementById('gameover-hangar-btn').addEventListener('click', window.openHangar);

    // 啟動初始化
    I18N.setLang(StorageManager.data.settings.lang || 'zh-TW');
    resizeCanvas();
    bindSettings();
    syncSettingsUI();
    updateMenuStats();

    const offline = StorageManager.consumeOfflineIncome();
    if (offline) {
        setTimeout(() => {
            showToast(
                I18N.t('toastOfflineTitle'),
                I18N.t('toastOfflineBody', { h: offline.hours.toFixed(1), c: offline.income }),
                '#10f5a0', '🛰️', 5200
            );
            updateMenuStats();
        }, 600);
    }

    requestAnimationFrame(loop);
})();
