/**
 * 終極雷電突擊戰 - 3A 等級視覺翻新與 AI 修復版
 */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let WIDTH = window.innerWidth; let HEIGHT = window.innerHeight;
canvas.width = WIDTH; canvas.height = HEIGHT;

const scoreElement = document.getElementById('score');
const livesElement = document.getElementById('lives');
const weaponTypeElement = document.getElementById('weapon-type');
const weaponLevelElement = document.getElementById('weapon-level');
const expBar = document.getElementById('exp-bar');
const levelDisplay = document.getElementById('level-display');
const stageDisplay = document.getElementById('stage-display');

const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const victoryScreen = document.getElementById('victory-screen');
const levelUpScreen = document.getElementById('level-up-screen');
const cardsContainer = document.getElementById('cards-container');

const bossUi = document.getElementById('boss-ui');
const bossHpBar = document.getElementById('boss-hp-bar');
const bossNameDisplay = document.getElementById('boss-name');

const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const victoryRestartBtn = document.getElementById('victory-restart-btn');

window.addEventListener('resize', () => {
    WIDTH = window.innerWidth; HEIGHT = window.innerHeight;
    canvas.width = WIDTH; canvas.height = HEIGHT;
    if (player) {
        if (player.x > WIDTH) player.x = WIDTH - player.width;
        if (player.y > HEIGHT) player.y = HEIGHT - player.height;
    }
});

const STATE = { MENU: 0, PLAYING: 1, WARNING: 2, BOSS_FIGHT: 3, GAME_OVER: 4, VICTORY: 5, LEVEL_UP: 6, STAGE_TRANSITION: 7 };
const WPN_TYPE = { SPREAD: 0, LASER: 1, MISSILE: 2 };
const MAX_STAGE = 5;
const STAGE_THRESHOLDS = [1500, 3500, 6000, 9000, 13000];

let currentState = STATE.MENU;
let currentStage = 1;
let score = 0;
let animationId;
let frameCount = 0;
let warningTimer = 0;
let isAutoMode = false;

let player;
let boss = null;
let bullets = []; let enemyBullets = []; let enemies = []; let expGems = []; let particles = []; let stars = []; let shockwaves = []; let items = []; // 新增掉落物

// 物件池回收陣列 (效能優化)
const deadPools = { bullets:[], enemyBullets:[], enemies:[], expGems:[], particles:[], items:[] };

// 音效合成器 (Web Audio API)
let _audioCtx = null;
function playSound(type) {
    if(!_audioCtx) return;
    if(_audioCtx.state === 'suspended') _audioCtx.resume();
    let osc = _audioCtx.createOscillator();
    let gn = _audioCtx.createGain();
    osc.connect(gn); gn.connect(_audioCtx.destination);
    let now = _audioCtx.currentTime;
    
    if (type === 'shoot') {
        osc.type = 'square'; osc.frequency.setValueAtTime(600, now); osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
        gn.gain.setValueAtTime(0.02, now); gn.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(); osc.stop(now + 0.1);
    } else if (type === 'hit') {
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(200, now); osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);
        gn.gain.setValueAtTime(0.05, now); gn.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(); osc.stop(now + 0.1);
    } else if (type === 'exp') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(1200, now); osc.frequency.exponentialRampToValueAtTime(600, now+0.1);
        gn.gain.setValueAtTime(0.03, now); gn.gain.linearRampToValueAtTime(0, now + 0.1);
        osc.start(); osc.stop(now + 0.1);
    } else if (type === 'levelup') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(440, now); osc.frequency.setValueAtTime(659, now+0.1); osc.frequency.setValueAtTime(880, now+0.2);
        gn.gain.setValueAtTime(0.06, now); gn.gain.linearRampToValueAtTime(0, now + 0.5);
        osc.start(); osc.stop(now + 0.5);
    } else if (type === 'bomb') {
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(150, now); osc.frequency.exponentialRampToValueAtTime(10, now + 1.2);
        gn.gain.setValueAtTime(0.2, now); gn.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        osc.start(); osc.stop(now + 1.2);
    }
}

// BGM 音序器系統 (8-bit Sequencer)
const BGM_TRACKS = [
    // Stage 1: C Minor Neon Awakening 
    [60, null, 63, null, 67, 63, 60, 67,  58, null, 62, null, 67, 62, 58, 62],
    // Stage 2: D Phrygian Void Suspense
    [62, 63, 62, 63, 56, null, 56, null,  62, 63, 62, 63, 68, null, 68, null],
    // Stage 3: E Diminished Mechanical
    [52, 55, 52, 51, 52, 58, 52, 55,  52, 55, 52, 51, 61, 58, 55, 51],
    // Stage 4: A Minor Synthwave
    [57, 60, 64, 60, 53, 57, 60, 57,  55, 59, 62, 59, 52, 55, 59, 55],
    // Stage 5: G Harmonic Minor Boss Fast
    [67, 66, 67, 70, 74, 70, 67, 70,  79, 78, 79, 74, 70, 67, 66, 67]
];

const BASS_TRACKS = [
    [48, 48, 48, 48, 46, 46, 46, 46],
    [50, 50, 44, 44, 50, 50, 44, 44],
    [40, 40, 40, 40, 40, 40, 40, 40],
    [45, 45, 41, 41, 43, 43, 40, 40],
    [43, 43, 43, 43, 43, 43, 43, 43]
];

let bgmInterval = null;
let bgmStep = 0;
let bgmEnabled = false;

function startBGM() {
    if(bgmEnabled) return;
    bgmEnabled = true; bgmStep = 0;
    
    bgmInterval = setInterval(() => {
        if(currentState !== STATE.PLAYING && currentState !== STATE.BOSS_FIGHT && currentState !== STATE.WARNING) return;
        if(!_audioCtx || _audioCtx.state === 'suspended') return;
        
        let stageIdx = Math.min(currentStage - 1, 4);
        let track = BGM_TRACKS[stageIdx];
        let bass = BASS_TRACKS[stageIdx];
        let note = track[bgmStep % track.length];
        let bassNote = bass[Math.floor(bgmStep / 2) % bass.length]; // 低音半速
        
        let now = _audioCtx.currentTime;
        
        // 主旋律 (Square)
        if(note) {
            let freq = 440 * Math.pow(2, (note - 69) / 12);
            let osc = _audioCtx.createOscillator();
            let gn = _audioCtx.createGain();
            osc.connect(gn); gn.connect(_audioCtx.destination);
            osc.type = 'square'; osc.frequency.value = freq;
            gn.gain.setValueAtTime(0.01, now); gn.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            osc.start(); osc.stop(now + 0.15);
        }
        
        // 低音 (Sawtooth)
        if(bgmStep % 2 === 0 && bassNote) {
            let freq = 440 * Math.pow(2, (bassNote - 69) / 12);
            let osc = _audioCtx.createOscillator();
            let gn = _audioCtx.createGain();
            osc.connect(gn); gn.connect(_audioCtx.destination);
            // 讓 Boss 期間低音加重 (用以區別氣氛)
            osc.type = currentState === STATE.BOSS_FIGHT ? 'triangle' : 'sawtooth'; 
            osc.frequency.value = currentState === STATE.BOSS_FIGHT ? freq/2 : freq;
            gn.gain.setValueAtTime(0.02, now); gn.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
            osc.start(); osc.stop(now + 0.3);
        }
        
        bgmStep++;
    }, 115); // 約莫 130 BPM
}

const keys = {}; let isMouseDown = false;
window.addEventListener('keydown', e => {
    if(!_audioCtx) { _audioCtx = new (window.AudioContext || window.webkitAudioContext)(); startBGM(); }
    let k = e.key.toLowerCase();
    keys[k] = true;
    if (k === 'f') toggleAutoMode();
    // 啟動終極大招
    if (k === ' ' && player && player.energy >= 100) triggerUltimate();
});
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
window.addEventListener('mousedown', () => { 
    if(!_audioCtx) { _audioCtx = new (window.AudioContext || window.webkitAudioContext)(); startBGM(); }
    isMouseDown = true; 
});
window.addEventListener('mouseup', () => isMouseDown = false);

function toggleAutoMode() {
    isAutoMode = !isAutoMode;
    const ad = document.getElementById('auto-display');
    if (ad) {
        ad.innerText = isAutoMode ? "AUTO: ON (F)" : "AUTO: OFF (F)";
        ad.style.color = isAutoMode ? "#00ff00" : "#aaa";
        ad.style.boxShadow = isAutoMode ? "0 0 10px rgba(0,255,0,0.5)" : "none";
    }
}

/**
 * 類別定義
 */
class Star {
    constructor() {
        this.x = Math.random() * WIDTH; this.y = Math.random() * HEIGHT;
        this.layer = Math.floor(Math.random() * 3) + 1; // 1, 2, 3 層視差
        this.size = this.layer * 1.2; this.speed = this.layer * 1.5;
        this.baseAlpha = this.layer * 0.3;
    }
    update() {
        let currentSpeed = (currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING || currentState === STATE.STAGE_TRANSITION) 
                           ? this.speed * 1.5 : this.speed;
        this.y += currentSpeed;
        if (this.y > HEIGHT) { this.y = 0; this.x = Math.random() * WIDTH; }
    }
    draw() {
        ctx.fillStyle = `rgba(255, 255, 255, ${this.baseAlpha})`;
        ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); ctx.fill();
    }
}

class Player {
    constructor() {
        this.width = 50; this.height = 60;
        this.x = WIDTH / 2 - this.width / 2; this.y = HEIGHT - this.height - 40;
        this.speed = 8;
        
        this.lives = 3; this.maxLives = 3;
        this.weaponType = WPN_TYPE.SPREAD; 
        this.weaponLevel = 1; 
        this.fireRateBuff = 0; 
        
        this.level = 1;
        this.exp = 0;
        this.maxExp = 5; 

        this.lastShot = 0; this.invulnerableTime = 0; 
        this.evolutionAura = 0; 
        this.energy = 0; this.maxEnergy = 100; // 大招能量條
    }

    getFireRate() {
        let baseRate = 10;
        if (this.weaponType === WPN_TYPE.LASER) baseRate = 20;
        if (this.weaponType === WPN_TYPE.MISSILE) baseRate = Math.max(15, 30 - this.weaponLevel * 2);
        if (this.weaponLevel >= 6) baseRate -= 2;
        if (this.weaponLevel >= 10) baseRate -= 3; // Lv.10 終極減少冷卻
        return Math.max(2, baseRate - this.fireRateBuff); 
    }

    update() {
        if (this.invulnerableTime > 0) this.invulnerableTime--;

        if (isAutoMode) {
            let cx = this.x + this.width/2;
            let cy = this.y + this.height/2;
            let targetX = cx;
            let targetY = cy;

            // 自動邏輯 1：計算力場 (Potential Field) 進行精密群體閃避
            let repX = 0, repY = 0;
            let dangerLevel = 0;
            const addRepulsion = (ox, oy, safeDist, weight) => {
                let dx = cx - ox; let dy = cy - oy;
                let d = Math.hypot(dx, dy);
                if (d > 0 && d < safeDist) {
                    let force = weight / (d * d); // 距離越近斥力呈平方倍增
                    repX += (dx / d) * force;
                    repY += (dy / d) * force;
                    dangerLevel += force;
                }
            };

            // 敵方子彈極度危險
            enemyBullets.forEach(b => addRepulsion(b.x, b.y, 250, 8000));
            // 敵方機體也很危險
            enemies.forEach(e => addRepulsion(e.x + e.width/2, e.y + e.height/2, 200, 5000));
            // Boss 本體超危險
            if (boss) addRepulsion(boss.x + boss.width/2, boss.y + boss.height/2, 350, 15000);
            
            // 牆壁斥力避免被逼到死角撞彈
            if (cx < 120) addRepulsion(0, cy, 150, 3000);
            if (WIDTH - cx < 120) addRepulsion(WIDTH, cy, 150, 3000);
            if (cy < 120) addRepulsion(cx, 0, 150, 3000);
            if (HEIGHT - cy < 120) addRepulsion(cx, HEIGHT, 150, 3000);

            if (dangerLevel > 0.5) {
                // 情勢危險，以脫離彈幕網為第一優先
                targetX = cx + repX * 100;
                targetY = cy + repY * 100;
            } else {
                // 安全狀態，自動邏輯 2：找最近的寶石
                let closestGem = null; let minDist = Infinity;
                expGems.forEach(gem => {
                    let d = Math.hypot(gem.x - cx, gem.y - cy);
                    if(d < minDist) { minDist = d; closestGem = gem; }
                });

                if (closestGem) {
                    targetX = closestGem.x; targetY = closestGem.y;
                } else {
                    // 自動邏輯 3：沒寶石時，去對齊 Boss 或小怪的下方
                    let enemy = boss || (enemies.length ? enemies[0] : null);
                    if (enemy) {
                        targetX = enemy.x + enemy.width/2;
                        targetY = Math.max(HEIGHT - 250, enemy.y + 300);
                    } else {
                        targetX = WIDTH/2; targetY = HEIGHT - 150;
                    }
                }
            }

            // 控制移動
            let dx = targetX - cx;
            let dy = targetY - cy;
            let dist = Math.hypot(dx, dy);
            
            if (dist > 5) { // 避免原地劇烈抖動
                this.x += (dx/dist) * this.speed;
                this.y += (dy/dist) * this.speed;
            }

            // 邊界防護
            if (this.x < 0) this.x = 0;
            if (this.x + this.width > WIDTH) this.x = WIDTH - this.width;
            if (this.y < 0) this.y = 0;
            if (this.y + this.height > HEIGHT) this.y = HEIGHT - this.height;

        } else {
            // 玩家自己手動玩
            if ((keys['arrowleft'] || keys['a']) && this.x > 0) this.x -= this.speed;
            if ((keys['arrowright'] || keys['d']) && this.x + this.width < WIDTH) this.x += this.speed;
            if ((keys['arrowup'] || keys['w']) && this.y > 0) this.y -= this.speed;
            if ((keys['arrowdown'] || keys['s']) && this.y + this.height < HEIGHT) this.y += this.speed;
        }

        // 改為全自動發射，讓玩家專注走位
        if (frameCount - this.lastShot >= this.getFireRate()) {
            this.shoot(); this.lastShot = frameCount;
        }
    }

    draw() {
        if (this.invulnerableTime > 0 && Math.floor(frameCount / 4) % 2 === 0) return;
        ctx.save(); ctx.translate(this.x, this.y);
        
        const cx = this.width / 2; const h = this.height;

        // Lv.10 專屬終極神環
        if (this.weaponLevel >= 10 && this.evolutionAura <= 0) {
            ctx.save(); ctx.translate(cx, h/2); ctx.rotate(frameCount * 0.05);
            ctx.shadowBlur = 15; ctx.shadowColor = '#00ffff';
            ctx.strokeStyle = '#ff00ff'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI); ctx.stroke();
            ctx.restore();
        }

        // 進化光暈動畫
        if (this.evolutionAura > 0) {
            ctx.save(); ctx.globalAlpha = this.evolutionAura / 40;
            ctx.shadowBlur = 20 + (40 - this.evolutionAura) * 2; ctx.shadowColor = '#00ffff';
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(cx, h / 2, 50 + (40 - this.evolutionAura), 0, Math.PI*2); ctx.fill();
            ctx.restore();
            this.evolutionAura--;
        }

        // 賽博機身本體
        ctx.fillStyle = '#1f2833'; ctx.beginPath(); 
        ctx.moveTo(cx, 0); ctx.lineTo(this.width, h - 20); ctx.lineTo(cx, h - 10); ctx.lineTo(0, h - 20); ctx.closePath(); ctx.fill();
        
        // 霓虹駕駛艙
        ctx.fillStyle = '#66fcf1'; ctx.beginPath();
        ctx.moveTo(cx, 10); ctx.lineTo(cx + 8, h - 25); ctx.lineTo(cx - 8, h - 25); ctx.closePath(); ctx.fill();

        if (this.weaponLevel >= 3) {
            ctx.fillStyle = '#45a29e'; ctx.beginPath();
            ctx.moveTo(0, h - 30); ctx.lineTo(-15, h - 10); ctx.lineTo(10, h - 15); ctx.fill();
            ctx.beginPath(); ctx.moveTo(this.width, h - 30); ctx.lineTo(this.width+15, h - 10); ctx.lineTo(this.width-10, h - 15); ctx.fill();
        }
        if (this.weaponLevel >= 5) {
            ctx.fillStyle = '#c5c6c7'; 
            ctx.fillRect(cx - 20, 20, 6, 25); ctx.fillRect(cx + 14, 20, 6, 25);
        }
        if (this.weaponLevel >= 7) {
            ctx.fillStyle = '#ff003c'; 
            ctx.beginPath(); ctx.moveTo(cx - 25, h - 15); ctx.lineTo(cx - 15, h - 5); ctx.lineTo(cx - 35, h - 5); ctx.fill();
            ctx.beginPath(); ctx.moveTo(cx + 25, h - 15); ctx.lineTo(cx + 15, h - 5); ctx.lineTo(cx + 35, h - 5); ctx.fill();
        }
        if (this.weaponLevel >= 9) {
            ctx.shadowBlur = 15; ctx.shadowColor = '#00ffff'; ctx.strokeStyle = 'rgba(0, 255, 255, 0.4)';
            ctx.beginPath(); ctx.arc(cx, h / 2, 40, 0, Math.PI*2); ctx.stroke(); ctx.shadowBlur = 0;
        }

        // 等離子尾焰
        let flameSize = 15 + this.weaponLevel * 2;
        ctx.fillStyle = (this.weaponLevel >= 10) ? '#00ffff' : '#ff9900'; 
        ctx.beginPath(); ctx.moveTo(cx - 8, h - 15); ctx.lineTo(cx + 8, h - 15); ctx.lineTo(cx, h - 15 + Math.random() * flameSize); ctx.fill();

        // Lv.10 浮游砲 (Funnels)
        if (this.weaponLevel >= 10) {
            let t = frameCount * 0.1;
            ctx.fillStyle = '#ff00ff'; ctx.shadowBlur = 10; ctx.shadowColor = '#ff00ff';
            ctx.beginPath(); ctx.arc(cx - 45 + Math.cos(t)*10, h/2 + Math.sin(t)*15, 6, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(cx + 45 - Math.cos(t)*10, h/2 + Math.sin(t)*15, 6, 0, Math.PI*2); ctx.fill();
            ctx.shadowBlur = 0;
        }
        ctx.restore();
    }

    shoot() {
        const cx = this.x + this.width / 2; const topY = this.y;
        playSound('shoot'); // 射擊音效
        
        let wl = this.weaponLevel;
        if (this.weaponType === WPN_TYPE.SPREAD) {
            if (wl >= 1) bullets.push(new Bullet(cx, topY, 0, WPN_TYPE.SPREAD));
            if (wl >= 2) { bullets.push(new Bullet(cx - 10, topY, 0, WPN_TYPE.SPREAD)); bullets.push(new Bullet(cx + 10, topY, 0, WPN_TYPE.SPREAD)); }
            if (wl >= 4) { bullets.push(new Bullet(cx - 20, topY, -2, WPN_TYPE.SPREAD)); bullets.push(new Bullet(cx + 20, topY, 2, WPN_TYPE.SPREAD)); }
            if (wl >= 6) { bullets.push(new Bullet(cx - 35, topY, -4, WPN_TYPE.SPREAD)); bullets.push(new Bullet(cx + 35, topY, 4, WPN_TYPE.SPREAD)); }
            if (wl >= 8) { bullets.push(new Bullet(cx - 45, topY, -6, WPN_TYPE.SPREAD)); bullets.push(new Bullet(cx + 45, topY, 6, WPN_TYPE.SPREAD)); }
            
            if (wl >= 10) { // Lv.10 擴散覺醒神明模式：360度賽博圓陣
                let t = frameCount * 0.1;
                for(let i=0; i<16; i++) {
                    let a = (i/16)*Math.PI*2 + t;
                    let b = new Bullet(cx, topY + this.height/2, Math.cos(a)*8, WPN_TYPE.SPREAD);
                    b.vy = Math.sin(a)*8; b.color = '#00ffff'; bullets.push(b);
                }
            }
        } 
        else if (this.weaponType === WPN_TYPE.LASER) {
            let lw = 6 + (wl * 4);
            if (wl >= 10) lw = 120; // Lv.10 終極星系死光
            let b = new Bullet(cx, topY, 0, WPN_TYPE.LASER, lw);
            if (wl >= 10) b.color = '#ff00ff';
            bullets.push(b);
        }
        else if (this.weaponType === WPN_TYPE.MISSILE) {
            let mCount = wl;
            if (wl >= 10) mCount = 16; // Lv.10 無限蜂群
            for(let i=0; i<mCount; i++) {
                let b = new Bullet(cx, topY, (Math.random() - 0.5) * 15, WPN_TYPE.MISSILE);
                if (wl >= 10) b.color = '#00ffff';
                bullets.push(b);
            }
        }
    }

    takeDamage() {
        if (this.invulnerableTime > 0) return;
        this.lives--; updateHUD();
        playSound('hit'); // 受傷音效
        createExplosion(this.x + this.width/2, this.y + this.height/2, '#66fcf1', 30);
        if (this.lives <= 0) { triggerGameOver(); } 
        else { this.invulnerableTime = 120; } 
    }

    gainExp(amount) {
        this.exp += amount;
        playSound('exp'); // 吸取經驗音效
        if (this.exp >= this.maxExp) {
            this.exp -= this.maxExp;
            this.level++;
            playSound('levelup');
            this.maxExp = Math.floor(this.maxExp * 1.5) + 5; 
            levelDisplay.innerText = `LV. ${this.level}`;
            triggerLevelUp();
        }
        expBar.style.width = `${(this.exp / this.maxExp) * 100}%`;
    }
}

class ExpGem {
    constructor(x, y) {
        this.radius = 7; this.x = x; this.y = y;
        this.vx = (Math.random() - 0.5) * 4; this.vy = -3;
        this.color = '#00f2fe';
        this.angle = Math.random() * Math.PI; // 重繪寶石特效，加上自轉
    }
    update() {
        this.vy += 0.15;
        this.angle += 0.1;
        const dist = Math.hypot(player.x+player.width/2 - this.x, player.y+player.height/2 - this.y);
        if (dist < 350) { 
            this.vx += (player.x+player.width/2 - this.x) * 0.015;
            this.vy += (player.y+player.height/2 - this.y) * 0.015;
        }
        this.x += this.vx; this.y += this.vy;
    }
    draw() {
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.angle);
        ctx.fillStyle = this.color; ctx.shadowBlur = 15; ctx.shadowColor = this.color;
        ctx.beginPath(); 
        ctx.moveTo(0, -this.radius*1.5); ctx.lineTo(this.radius, 0); 
        ctx.lineTo(0, this.radius*1.5); ctx.lineTo(-this.radius, 0); 
        ctx.closePath(); ctx.fill();
        ctx.restore();
    }
}

// 道具 (磁鐵 / 炸彈) 類別
class Item {
    constructor(x, y, type) {
        this.x = x; this.y = y; this.type = type; // 'magnet' or 'bomb'
        this.radius = 15; this.vy = 2; this.angle = 0;
    }
    update() {
        this.y += this.vy; this.angle += 0.05;
        const dist = Math.hypot(player.x+player.width/2 - this.x, player.y+player.height/2 - this.y);
        if (dist < 300) { 
            this.x += (player.x+player.width/2 - this.x) * 0.02;
            this.y += (player.y+player.height/2 - this.y) * 0.02;
        }
    }
    draw() {
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.angle);
        ctx.font = '24px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(this.type === 'magnet' ? '🧲' : '💣', 0, 0);
        ctx.restore();
    }
}

class Bullet {
    constructor(x, y, vx, type, customWidth = null) {
        this.type = type; this.x = x; this.y = y; this.vx = vx;
        if (type === WPN_TYPE.SPREAD) { this.width = 6; this.height = 20; this.vy = -14; this.color = '#ffff00'; this.x -= this.width/2; this.damage = 1; } 
        else if (type === WPN_TYPE.LASER) { this.width = customWidth; this.height = 80; this.vy = -30; this.color = '#33ccff'; this.x -= this.width/2; this.piercing = true; this.hitSet = new Set(); this.damage = 0.5; }
        else if (type === WPN_TYPE.MISSILE) { this.width = 8; this.height = 20; this.vy = -5; this.color = '#33ff33'; this.x -= this.width/2; this.damage = 2; this.target = null; }
    }
    update() {
        if (this.type === WPN_TYPE.MISSILE) {
            if (!this.target || this.target.hp <= 0 || (this.target.y > HEIGHT)) this.findTarget();
            if (this.target) {
                const tx = this.target.x + this.target.width/2; const ty = this.target.y + this.target.height/2;
                const dx = tx - (this.x + this.width/2); const dy = ty - (this.y + this.height/2);
                const dist = Math.hypot(dx, dy);
                if (dist > 0) { this.vx += (dx / dist) * 1.5; this.vy += (dy / dist) * 1.5; } 
                const maxSpeed = 15; const spd = Math.hypot(this.vx, this.vy);
                if (spd > maxSpeed) { this.vx = (this.vx / spd) * maxSpeed; this.vy = (this.vy / spd) * maxSpeed; }
            } else { this.vy -= 0.5; }
        }
        this.x += this.vx; this.y += this.vy;
    }
    findTarget() {
        let nearest = null; let minDist = Infinity;
        const targets = boss ? [...enemies, boss] : enemies;
        targets.forEach(e => {
            if(e.y < 0) return;
            const dist = Math.hypot(e.x - this.x, e.y - this.y);
            if (dist < minDist) { minDist = dist; nearest = e; }
        });
        this.target = nearest;
    }
    draw() {
        ctx.fillStyle = this.color; ctx.shadowBlur = 10; ctx.shadowColor = this.color;
        if (this.type === WPN_TYPE.LASER) ctx.fillRect(this.x, this.y, this.width, this.height);
        else if (this.type === WPN_TYPE.MISSILE) { ctx.beginPath(); ctx.arc(this.x + this.width/2, this.y + this.height/2, this.width, 0, Math.PI*2); ctx.fill(); } 
        else ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.shadowBlur = 0;
    }
}

class EnemyBullet {
    constructor(x, y, vx, vy, color = '#ff3366') {
        this.radius = 7; this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.color = color;
    }
    update() { this.x += this.vx; this.y += this.vy; }
    draw() {
        ctx.save(); ctx.translate(this.x, this.y);
        ctx.fillStyle = this.color; ctx.shadowBlur = 10; ctx.shadowColor = this.color;
        // 繪製賽博龐克菱形 (深空水晶破片)
        ctx.rotate(Math.atan2(this.vy, this.vx) + Math.PI/2); 
        ctx.beginPath();
        ctx.moveTo(0, -this.radius * 2);
        ctx.lineTo(this.radius, 0);
        ctx.lineTo(0, this.radius * 2);
        ctx.lineTo(-this.radius, 0);
        ctx.closePath(); ctx.fill();
        // 內核高光
        ctx.fillStyle = '#ffffff'; ctx.beginPath();
        ctx.moveTo(0, -this.radius * 0.8); ctx.lineTo(this.radius*0.4, 0);
        ctx.lineTo(0, this.radius * 0.8); ctx.lineTo(-this.radius*0.4, 0);
        ctx.closePath(); ctx.fill();
        ctx.restore();
    }
}

class Enemy {
    constructor() {
        this.width = Math.random() * 20 + 35; this.height = this.width;
        this.x = Math.random() * (WIDTH - this.width); this.y = -this.height;
        
        // 賽博龐克星艦艦隊
        const types = ['interceptor', 'bomber', 'wraith', 'cruiser'];
        this.cType = types[Math.floor(Math.random() * types.length)];

        let hpMultiplier = 1 + currentStage * 0.2; 
        if (this.cType === 'cruiser') hpMultiplier *= 2.5; 
        this.hp = (1 + Math.floor(score / 500)) * hpMultiplier; 
        
        this.speed = (Math.random() * 2 + 1.5) * (1 + currentStage * 0.1); 
        if (this.cType === 'interceptor') this.speed *= 1.5; 
        if (this.cType === 'cruiser') this.speed *= 0.5; 
        
        this.color = ['#00ffff', '#ff003c', '#ff00ff', '#f5d300', '#ffffff'][currentStage - 1];
        this.hitFlashTimer = 0; 
    }
    update() {
        this.y += this.speed;
        if (this.hitFlashTimer > 0) this.hitFlashTimer--;
        if (Math.random() < 0.0001) { 
            enemyBullets.push(new EnemyBullet(this.x + this.width/2, this.y + this.height, 0, this.speed + 2, this.color));
        }
    }
    draw() {
        ctx.save(); ctx.translate(this.x, this.y); 
        drawCyberpunkEnemy(ctx, this.width, this.height, this.cType, this.hitFlashTimer, this.color);
        ctx.restore();
    }
}

class Boss {
    constructor(stage) {
        this.stage = stage;
        this.width = Math.min(250, WIDTH * 0.4); 
        this.height = this.width; 
        this.x = WIDTH / 2 - this.width / 2; 
        this.y = -300; 
        this.vx = 2 + stage * 0.5; 
        this.targetY = 60; 
        this.attackTimer = 0; 
        this.angle = 0;
        this.hitFlashTimer = 0; 
        
        let meta = [
            { name: "TITAN OMEGA", cType: "boss1", color: "#ff003c", hp: 120 },
            { name: "VOID SERAPHIM", cType: "boss2", color: "#00ffff", hp: 180 },
            { name: "CYBER LEVIATHAN", cType: "boss3", color: "#00ff66", hp: 250 },
            { name: "SYNTH DREADNOUGHT", cType: "boss4", color: "#ff00ff", hp: 350 },
            { name: "HOLOGRAPHIC OVERLORD", cType: "boss5", color: "#f5d300", hp: 500 }
        ][stage - 1];
        
        this.cType = meta.cType;
        this.maxHp = meta.hp; this.hp = meta.hp;
        this.color = meta.color;
        bossNameDisplay.innerText = "WARNING: " + meta.name;
        bossNameDisplay.style.color = meta.color;
        bossNameDisplay.style.textShadow = `0 0 10px ${meta.color}`;
        document.getElementById('boss-hp-bar').style.backgroundColor = meta.color;
        document.getElementById('boss-hp-bar').style.boxShadow = `0 0 15px ${meta.color}`;
    }

    update() {
        if (this.y < this.targetY) { this.y += 2; return; }
        this.x += this.vx; if (this.x <= 20 || this.x + this.width >= WIDTH - 20) this.vx *= -1; 
        this.attackTimer++;
        if (this.hitFlashTimer > 0) this.hitFlashTimer--;

        const cx = this.x + this.width / 2; const by = this.y + this.height;

        if (this.stage === 1 && this.attackTimer % 60 === 0) {
            [-3, -1.5, 1.5, 3].forEach(vx => enemyBullets.push(new EnemyBullet(cx, by, vx, 4, this.color)));
        } 
        else if (this.stage === 2 && this.attackTimer % 15 === 0) {
            this.angle += 0.25;
            enemyBullets.push(new EnemyBullet(cx, by, Math.cos(this.angle)*4, Math.abs(Math.sin(this.angle))*4+2, this.color));
        }
        else if (this.stage === 3 && this.attackTimer % 70 === 0) {
            for(let i=0; i<8; i++) {
                const a = Math.PI + (i/7) * Math.PI;
                enemyBullets.push(new EnemyBullet(cx, by, Math.cos(a)*5, -Math.sin(a)*5 + 3, this.color));
            }
        }
        else if (this.stage === 4 && this.attackTimer % 40 === 0) {
            const dx = (player.x + player.width/2) - cx; const dy = (player.y + player.height/2) - by;
            const dist = Math.hypot(dx, dy);
            enemyBullets.push(new EnemyBullet(cx, by, (dx/dist)*6, (dy/dist)*6, this.color));
            enemyBullets.push(new EnemyBullet(cx-50, by, 0, 5, this.color));
            enemyBullets.push(new EnemyBullet(cx+50, by, 0, 5, this.color));
        }
        else if (this.stage === 5) {
            if (this.attackTimer % 20 === 0) {
                this.angle += 0.3;
                enemyBullets.push(new EnemyBullet(cx, by, Math.cos(this.angle)*5, Math.abs(Math.sin(this.angle))*5+2, this.color));
            }
            if (this.attackTimer % 100 === 0) {
                for(let i=0; i<12; i++) {
                    const a = (i/12) * Math.PI * 2;
                    enemyBullets.push(new EnemyBullet(cx, by, Math.cos(a)*4, Math.sin(a)*4 + 2, '#fff'));
                }
            }
        }
    }
    
    draw() {
        ctx.save(); ctx.translate(this.x, this.y);
        drawCyberpunkBoss(ctx, this.width, this.height, this.cType, this.hitFlashTimer, this.color);
        ctx.restore();
    }
    
    takeDamage(amount) {
        this.hp -= amount; bossHpBar.style.width = `${Math.max(0, (this.hp / this.maxHp) * 100)}%`;
        if (this.hp <= 0) {
            createExplosion(this.x + this.width/2, this.y + this.height/2, this.color, 150);
            shockwaves.push(new Shockwave(this.x + this.width/2, this.y + this.height/2, this.color));
            boss = null; bossUi.classList.add('hidden');
            if (currentStage >= 5) triggerVictory(); else triggerStageTransition(); 
        }
    }
}

// 物理感重構的爆炸例子
class Particle {
    constructor(x, y, color) {
        this.x = x; this.y = y; this.radius = Math.random() * 4 + 1.5;
        this.velocity = { x: (Math.random() - 0.5) * 15, y: (Math.random() - 0.5) * 15 }; // 爆炸更強烈
        this.color = color; this.alpha = 1; this.decay = Math.random() * 0.03 + 0.015;
    }
    update() { 
        this.x += this.velocity.x; this.y += this.velocity.y; 
        this.velocity.x *= 0.95; this.velocity.y *= 0.95; // 增加空氣阻力減速拖尾
        this.alpha -= this.decay; 
    }
    draw() {
        ctx.save(); ctx.globalAlpha = Math.max(0, this.alpha); ctx.fillStyle = this.color;
        ctx.shadowBlur = 10; ctx.shadowColor = this.color;
        ctx.beginPath(); ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
}

// 震波擴散特效
class Shockwave {
    constructor(x, y, color) {
        this.x = x; this.y = y; this.color = color;
        this.radius = 10;
        this.alpha = 1; this.speed = 15;
    }
    update() {
        this.radius += this.speed;
        this.alpha -= 0.04;
    }
    draw() {
        ctx.save(); ctx.globalAlpha = Math.max(0, this.alpha);
        ctx.strokeStyle = this.color; ctx.lineWidth = 6;
        ctx.shadowBlur = 20; ctx.shadowColor = this.color;
        ctx.beginPath(); ctx.arc(this.x, this.y, this.radius, 0, Math.PI*2); ctx.stroke();
        ctx.restore();
    }
}

// 繪製賽博龐克風格的小怪 / Boss
function drawCyberpunkEnemy(ctx, w, h, type, hitFlashTimer, color) {
    let mainColor = (hitFlashTimer > 0) ? '#fff' : color;
    let secColor = (hitFlashTimer > 0) ? '#fff' : '#2b2b2b';
    ctx.shadowBlur = (hitFlashTimer > 0) ? 20 : 0;
    ctx.shadowColor = '#fff';

    ctx.fillStyle = secColor;
    ctx.beginPath();
    if(type === 'interceptor') {
        ctx.moveTo(w/2, h); ctx.lineTo(w, 0); ctx.lineTo(w/2, h*0.3); ctx.lineTo(0, 0);
    } else if(type === 'bomber') {
        ctx.moveTo(w*0.2, 0); ctx.lineTo(w*0.8, 0); ctx.lineTo(w, h/2); ctx.lineTo(w*0.8, h); ctx.lineTo(w*0.2, h); ctx.lineTo(0, h/2);
    } else if(type === 'wraith') {
        ctx.moveTo(w/2, h); ctx.lineTo(w, h*0.2); ctx.lineTo(w*0.5, 0); ctx.lineTo(0, h*0.2);
    } else { // cruiser
        ctx.rect(0, 0, w, h*0.8);
    }
    ctx.closePath(); ctx.fill();

    if(hitFlashTimer <= 0) {
        ctx.shadowBlur = 15; ctx.shadowColor = color;
        ctx.strokeStyle = color; ctx.lineWidth = 3;
        ctx.stroke(); ctx.shadowBlur = 0;
        
        // 核心發光點
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(w/2, h/2, w*0.15, 0, Math.PI*2); ctx.fill();
    }
}

function drawCyberpunkBoss(ctx, w, h, type, hitFlash, color) {
    let c = hitFlash > 0 ? '#fff' : color;
    ctx.fillStyle = hitFlash > 0 ? '#fff' : '#111';
    ctx.strokeStyle = c; ctx.lineWidth = 4;
    ctx.shadowBlur = hitFlash > 0 ? 30 : 15; ctx.shadowColor = c;

    if (type === 'boss1') {
        ctx.beginPath(); ctx.moveTo(w/2, h); ctx.lineTo(w, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = c; ctx.fillRect(w*0.3, h*0.1, w*0.4, h*0.3);
    } else if (type === 'boss2') {
        ctx.beginPath(); ctx.moveTo(w/2, h*0.8); ctx.lineTo(w, h*0.4); ctx.lineTo(w/2, 0); ctx.lineTo(0, h*0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Plasma wings
        ctx.fillStyle = 'rgba(0,255,255,0.4)'; ctx.beginPath(); ctx.moveTo(w/2, h*0.4); ctx.lineTo(w*1.5, -h*0.2); ctx.lineTo(w, h*0.4); ctx.fill();
        ctx.beginPath(); ctx.moveTo(w/2, h*0.4); ctx.lineTo(-w*0.5, -h*0.2); ctx.lineTo(0, h*0.4); ctx.fill();
    } else if (type === 'boss5') {
        // Holographic core
        let t = frameCount * 0.05;
        ctx.save(); ctx.translate(w/2, h/2); ctx.rotate(t);
        ctx.strokeRect(-w*0.3, -h*0.3, w*0.6, h*0.6);
        ctx.rotate(-t*2); ctx.strokeRect(-w*0.2, -h*0.2, w*0.4, h*0.4);
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, w*0.15, 0, Math.PI*2); ctx.fill();
        ctx.restore();
    } else {
        ctx.fillRect(w*0.1, h*0.1, w*0.8, h*0.8); ctx.strokeRect(w*0.1, h*0.1, w*0.8, h*0.8);
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(w/2, h/2, w*0.2, 0, Math.PI*2); ctx.fill();
    }
    ctx.shadowBlur = 0;
}

function createExplosion(x, y, color, amount = 15) {
    for (let i = 0; i < amount; i++) particles.push(new Particle(x, y, color));
}

function checkCollision(r1, r2, isCircleR2 = false, shrinkHitbox = false) {
    const rx = isCircleR2 ? r2.x - r2.radius : r2.x; const ry = isCircleR2 ? r2.y - r2.radius : r2.y;
    const rw = isCircleR2 ? r2.radius * 2 : (r2.width || r2.radius*2); const rh = isCircleR2 ? r2.radius * 2 : (r2.height || r2.radius*2);
    
    let target1X = r1.x; let target1Y = r1.y; let target1W = r1.width; let target1H = r1.height;
    if (shrinkHitbox) {
        target1X += 20; target1Y += 20; target1W -= 40; target1H -= 40; 
    }

    return !(rx > target1X + target1W || rx + rw < target1X || ry > target1Y + target1H || ry + rh < target1Y);
}

function updateHUD() {
    let hearts = '';
    for(let i=0; i<player.lives; i++) hearts += '❤️';
    for(let i=player.lives; i<player.maxLives; i++) hearts += '🖤';
    livesElement.innerText = hearts;

    const map = { [WPN_TYPE.SPREAD]: {name:'SPREAD', c:'#ffff00'}, [WPN_TYPE.LASER]: {name:'LASER', c:'#33ccff'}, [WPN_TYPE.MISSILE]: {name:'MISSILE', c:'#33ff33'} };
    weaponTypeElement.innerText = map[player.weaponType].name; weaponTypeElement.style.color = map[player.weaponType].color;
    weaponLevelElement.innerText = player.weaponLevel >= 10 ? `Lv.MAX` : `Lv.${player.weaponLevel}`;
    weaponLevelElement.style.color = player.weaponLevel >= 10 ? '#ff00ff' : '#00ffff';
    stageDisplay.innerText = currentStage;
}

function killAllEnemies() {
    playSound('bomb');
    let flash = document.createElement('div');
    flash.style = "position:fixed;top:0;left:0;width:100%;height:100%;background:#fff;z-index:9999;opacity:1;transition:opacity 0.2s;pointer-events:none;";
    document.body.appendChild(flash);
    setTimeout(()=>flash.style.opacity="0", 50);
    setTimeout(()=>flash.remove(), 250);
    
    enemyBullets = [];
    enemies.forEach(e => {
        e.hp -= 5000; e.hitFlashTimer = 5;
        if(e.hp <= 0) {
            expGems.push(new ExpGem(e.x + e.width/2, e.y + e.height/2));
            createExplosion(e.x + e.width/2, e.y + e.height/2, e.color, 15);
        }
    });
    enemies = enemies.filter(e => e.hp > 0);
}

function triggerUltimate() {
    player.energy = 0; document.getElementById('energy-bar').style.width = '0%';
    killAllEnemies();
}

function addScore(pts) {
    score += pts; scoreElement.innerText = score;
    // 檢查階段門檻
    if (currentStage <= MAX_STAGE && score >= STAGE_THRESHOLDS[currentStage - 1] && !boss && currentState === STATE.PLAYING) {
        triggerBossWarning();
    }
}

/**
 * Roguelike 升級系統邏輯
 */
function triggerLevelUp() {
    currentState = STATE.LEVEL_UP; levelUpScreen.classList.add('active');
    
const allPool = [
        { id: 'up_wpn', title: '武器升級', desc: '目前武器等級 +1 (終極覺醒 Lv.10)', icon: '⬆️' },
        { id: 'sw_spread', title: '散彈核心', desc: '切換為散彈，並保留當場等級', icon: '🟡' },
        { id: 'sw_laser', title: '雷射核心', desc: '切換為穿透雷射，並保留當前等級', icon: '🔵' },
        { id: 'sw_missile', title: '導彈核心', desc: '切換為追蹤飛彈，並保留當前等級', icon: '🟢' },
        { id: 'heal', title: '裝甲修復', desc: '恢復 1 點生命值', icon: '❤️' },
        { id: 'hp_max', title: '反應堆擴展', desc: '提升最大生命值 +1，並恢復滿血', icon: '🛡️' },
        { id: 'fire_rate', title: '超頻冷卻', desc: '飛機整體發射頻率提昇', icon: '⚡' }
    ];

    let validPool = allPool.filter(t => {
        if (t.id === 'up_wpn' && player.weaponLevel >= 10) return false;
        if (t.id === 'sw_spread' && player.weaponType === WPN_TYPE.SPREAD) return false;
        if (t.id === 'sw_laser' && player.weaponType === WPN_TYPE.LASER) return false;
        if (t.id === 'sw_missile' && player.weaponType === WPN_TYPE.MISSILE) return false;
        if (t.id === 'heal' && player.lives === player.maxLives) return false;
        return true;
    });

    let selectedCards = [];
    
    if (player.weaponLevel < 10) {
        let wpnIdx = validPool.findIndex(t => t.id === 'up_wpn');
        if (wpnIdx !== -1) {
            selectedCards.push(validPool.splice(wpnIdx, 1)[0]);
        }
    }

    while(selectedCards.length < 3 && validPool.length > 0) {
        let idx = Math.floor(Math.random() * validPool.length);
        selectedCards.push(validPool.splice(idx, 1)[0]);
    }

    selectedCards.sort(() => Math.random() - 0.5);

    cardsContainer.innerHTML = '';
    selectedCards.forEach(card => {
        const dom = document.createElement('div');
        dom.className = 'upgrade-card';
        dom.innerHTML = `<div class="card-icon">${card.icon}</div><div class="card-title">${card.title}</div><div class="card-desc">${card.desc}</div>`;
        dom.onclick = () => applyUpgrade(card.id);
        cardsContainer.appendChild(dom);
    });

    // 修復 Bug：給予 AI 絕對的優先選擇邏輯 (優先升武器!)
    if (isAutoMode && selectedCards.length > 0) {
        setTimeout(() => {
            if (currentState === STATE.LEVEL_UP) {
                // 自動優先選武器強化，其次射速，最後防禦
                let targetIdx = selectedCards.findIndex(c => c.id === 'up_wpn');
                if (targetIdx === -1) targetIdx = selectedCards.findIndex(c => c.id === 'fire_rate');
                if (targetIdx === -1) targetIdx = 0; // 若無核心卡，再盲猜第一張
                applyUpgrade(selectedCards[targetIdx].id);
            }
        }, 1000);
    }
}

function applyUpgrade(id) {
    if (id === 'up_wpn') { player.weaponLevel++; player.evolutionAura = 40; } // 觸發戰機升級爆氣特效
    if (id === 'sw_spread') player.weaponType = WPN_TYPE.SPREAD;
    if (id === 'sw_laser') player.weaponType = WPN_TYPE.LASER;
    if (id === 'sw_missile') player.weaponType = WPN_TYPE.MISSILE;
    if (id === 'heal') player.lives = Math.min(player.maxLives, player.lives + 1);
    if (id === 'hp_max') { player.maxLives++; player.lives = player.maxLives; }
    if (id === 'fire_rate') player.fireRateBuff += 2;

    updateHUD(); levelUpScreen.classList.remove('active');
    
    if (currentState === STATE.STAGE_TRANSITION) startNextStage();
    else currentState = STATE.PLAYING;
}

/**
 * 流程控制函數
 */
function initGame() {
    player = new Player();
    bullets = []; enemyBullets = []; enemies = []; expGems = []; particles = []; boss = null; shockwaves = []; items = [];
    score = 0; frameCount = 0; currentStage = 1; warningTimer = 0;
    
    canvas.className = 'stage1';
    document.getElementById('boss-hp-bar').style.backgroundColor = '#ff66b2';
    document.getElementById('energy-bar').style.width = '0%';
    
    player.exp = 0; expBar.style.width = '0%'; levelDisplay.innerText = `LV. 1`; bossUi.classList.add('hidden');
    updateHUD();
    stars = []; for (let i = 0; i < Math.floor((WIDTH*HEIGHT)/5000); i++) stars.push(new Star()); 
    currentState = STATE.PLAYING; animate();
}

function triggerBossWarning() { currentState = STATE.WARNING; warningTimer = 180; }
function spawnBoss() {
    boss = new Boss(currentStage); 
    currentState = STATE.BOSS_FIGHT; bossHpBar.style.width = '100%'; bossUi.classList.remove('hidden');
}

function triggerStageTransition() {
    currentState = STATE.STAGE_TRANSITION;
    setTimeout(() => {
        levelUpScreen.querySelector('h2').innerText = "STAGE CLEAR! 史詩升級";
        triggerLevelUp();
        currentState = STATE.STAGE_TRANSITION; 
    }, 2000);
}

function startNextStage() {
    currentStage++; updateHUD();
    levelUpScreen.querySelector('h2').innerText = "機體升級 LEVEL UP"; 
    canvas.className = `stage${currentStage}`; 
    createExplosion(WIDTH/2, HEIGHT/2, '#ffffff', 80);
    shockwaves.push(new Shockwave(WIDTH/2, HEIGHT/2, '#ffffff'));
    currentState = STATE.PLAYING;
}

function triggerGameOver() {
    currentState = STATE.GAME_OVER; cancelAnimationFrame(animationId);
    document.getElementById('final-stage').innerText = currentStage;
    document.getElementById('final-score').innerText = score; 
    gameOverScreen.classList.add('active');
}
function triggerVictory() {
    currentState = STATE.VICTORY; cancelAnimationFrame(animationId);
    document.getElementById('victory-score').innerText = score;
    setTimeout(() => victoryScreen.classList.add('active'), 2000);
}

/**
 * 主要循環
 */
function animate() {
    if (currentState === STATE.GAME_OVER || currentState === STATE.VICTORY) {
        animationId = requestAnimationFrame(animate); return;
    }

    if (currentState === STATE.LEVEL_UP) {
        // level up 特效：畫面上產生子彈時間的暗化凍結感
        ctx.fillStyle = 'rgba(0, 5, 15, 0.4)';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        animationId = requestAnimationFrame(animate); 
        return;
    }
    
    animationId = requestAnimationFrame(animate); frameCount++; ctx.clearRect(0, 0, WIDTH, HEIGHT);
    stars.forEach(star => { star.update(); star.draw(); });

    if (currentState === STATE.WARNING) {
        warningTimer--;
        if (warningTimer % 30 < 15) { ctx.fillStyle = '#ff0000'; ctx.font = 'bold 8vw Orbitron'; ctx.textAlign = 'center'; ctx.fillText('WARNING!!', WIDTH/2, HEIGHT/2); }
        if (warningTimer <= 0) spawnBoss();
    }

    player.update(); player.draw();

    expGems.forEach((gem, idx) => {
        gem.update(); gem.draw();
        if (gem.y > HEIGHT) { expGems.splice(idx, 1); return; }
        if (checkCollision(player, gem, true)) {
            player.gainExp(1); expGems.splice(idx, 1);
        }
    });

    items.forEach((item, idx) => {
        item.update(); item.draw();
        if (item.y > HEIGHT) { items.splice(idx, 1); return; }
        if (checkCollision(player, item, true)) {
            items.splice(idx, 1);
            if(item.type === 'magnet') {
                playSound('levelup');
                expGems.forEach(g => { g.x = player.x+player.width/2; g.y = player.y+player.height/2; });
            } else if(item.type === 'bomb') {
                killAllEnemies();
            }
        }
    });

    bullets.forEach((b, bIdx) => { b.update(); b.draw(); if (b.y + b.height < -100 || b.x < -100 || b.x > WIDTH + 100) bullets.splice(bIdx, 1); });
    enemyBullets.forEach((eb, index) => {
        eb.update(); eb.draw();
        if (eb.y > HEIGHT || eb.x < 0 || eb.x > WIDTH) { enemyBullets.splice(index, 1); return; }
        if (checkCollision(player, eb, true, true)) {
            enemyBullets.splice(index, 1); player.takeDamage();
        }
    });

    if (currentState === STATE.PLAYING) {
        let baseRate = 12 - currentStage; // 越來越密
        let spawnRate = Math.max(2, baseRate - Math.floor(score / 1500)); 
        if (frameCount % spawnRate === 0) enemies.push(new Enemy());
    }

    enemies.forEach((enemy, eIdx) => {
        enemy.update(); enemy.draw();
        if (enemy.y > HEIGHT) { enemies.splice(eIdx, 1); return; }

        if (checkCollision(enemy, player, false, true)) {
            createExplosion(enemy.x + enemy.width/2, enemy.y + enemy.height/2, enemy.color);
            enemies.splice(eIdx, 1); player.takeDamage();
        }

        bullets.forEach((b, bIdx) => {
            if (b.piercing && b.hitSet.has(enemy)) return; 
            if (checkCollision(enemy, b)) {
                if (b.piercing) b.hitSet.add(enemy); else bullets.splice(bIdx, 1); 
                enemy.hp -= b.damage; 
                enemy.hitFlashTimer = 3; 
                createExplosion(b.x, b.y, '#fff', 2);
                if (enemy.hp <= 0) {
                    expGems.push(new ExpGem(enemy.x + enemy.width/2, enemy.y + enemy.height/2));
                    createExplosion(enemy.x + enemy.width/2, enemy.y + enemy.height/2, enemy.color, 12);
                    enemies.splice(eIdx, 1); addScore(10);
                    
                    player.energy = Math.min(player.maxEnergy, player.energy + 2);
                    document.getElementById('energy-bar').style.width = player.energy + '%';
                    
                    if(Math.random() < 0.02) {
                        items.push(new Item(enemy.x + enemy.width/2, enemy.y + enemy.height/2, Math.random() < 0.5 ? 'magnet':'bomb'));
                    }
                }
            }
        });
    });

    if (boss && currentState === STATE.BOSS_FIGHT) {
        boss.update(); boss.draw();
        bullets.forEach((b, bIdx) => {
            if (b.piercing && b.hitSet.has(boss)) return; 
            if (checkCollision(boss, b)) {
                if (b.piercing) b.hitSet.add(boss); else bullets.splice(bIdx, 1);
                createExplosion(Math.max(boss.x, Math.min(b.x, boss.x+boss.width)), b.y, '#fff', 2);
                boss.takeDamage(b.damage);
                boss.hitFlashTimer = 3; // Boss 受擊閃白
            }
        });
        if (checkCollision(boss, player, false, true)) player.takeDamage();
    }

    particles.forEach((p, idx) => { p.update(); p.draw(); if (p.alpha <= 0) particles.splice(idx, 1); });
    shockwaves.forEach((sw, idx) => { sw.update(); sw.draw(); if (sw.alpha <= 0) shockwaves.splice(idx, 1); });
}

startBtn.addEventListener('click', () => { startScreen.classList.remove('active'); initGame(); });
restartBtn.addEventListener('click', () => { gameOverScreen.classList.remove('active'); initGame(); });
victoryRestartBtn.addEventListener('click', () => { victoryScreen.classList.remove('active'); initGame(); });

stars = []; for (let i = 0; i < Math.floor((WIDTH*HEIGHT)/5000); i++) stars.push(new Star()); stars.forEach(s => s.draw());
