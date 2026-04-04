/**
 * 虛空收割者：天頂突擊 - Void Harvester
 * 3A 等級視覺翻新與 AI 修復版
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

// ==========================================
// 放置養成系統與存檔 Persistence
// ==========================================
let savedData = JSON.parse(localStorage.getItem('cyberpunk_save')) || {
    quantumChips: 0,
    maxStage: 1,
    lastOffline: Date.now(),
    drones: { pulse: 0, aegis: 0, collector: 0 },
    activeDrones: { pulse: true, aegis: true, collector: true }
};
if(!savedData.drones) savedData.drones = { pulse: 0, aegis: 0, collector: 0 };
if(!savedData.activeDrones) savedData.activeDrones = { pulse: true, aegis: true, collector: true };
let quantumChips = savedData.quantumChips;
let maxCompletedStage = savedData.maxStage;
let droneLevels = savedData.drones;
let activeDrones = savedData.activeDrones;

function checkOfflineIncome() {
    let now = Date.now();
    let diffHours = (now - savedData.lastOffline) / (1000 * 60 * 60);
    if (diffHours > 0.05 && maxCompletedStage > 0) { // 離線超過3分鐘
        let income = Math.floor(diffHours * maxCompletedStage * 20);
        if (income > 0) {
            quantumChips += income;
            alert(`[離線收益系統] 偵測到您離線了 ${diffHours.toFixed(1)} 小時，自律無人機自動為您蒐集了 ${income} 個量子晶片！`);
            saveGame();
        }
    }
    const c = document.getElementById('chips-display');
    if(c) c.innerText = quantumChips;
}

function saveGame() {
    savedData.quantumChips = quantumChips;
    savedData.maxStage = Math.max(maxCompletedStage, currentStage);
    savedData.lastOffline = Date.now();
    savedData.drones = droneLevels;
    savedData.activeDrones = activeDrones;
    localStorage.setItem('cyberpunk_save', JSON.stringify(savedData));
    const c = document.getElementById('chips-display');
    if(c) c.innerText = quantumChips;
}
window.addEventListener('beforeunload', saveGame);
setInterval(saveGame, 10000); // 每 10 秒自動存檔
checkOfflineIncome(); // 遊戲啟動時檢查
// ==========================================

const hangarScreen = document.getElementById('hangar-screen');
const hangarBtn = document.getElementById('hangar-btn');
const hangarBackBtn = document.getElementById('hangar-back-btn');

if (hangarBtn) {
    hangarBtn.addEventListener('click', () => {
        startScreen.classList.remove('active');
        hangarScreen.classList.add('active');
        updateHangarUI();
    });
}
if (hangarBackBtn) {
    hangarBackBtn.addEventListener('click', () => {
        hangarScreen.classList.remove('active');
        startScreen.classList.add('active');
    });
}

function getDroneCost(type) {
    return (droneLevels[type] + 1) * 100;
}
function updateHangarUI() {
    document.getElementById('hangar-chips').innerText = quantumChips;
    ['pulse', 'aegis', 'collector'].forEach(type => {
        const lvElem = document.getElementById(`${type}-lv`);
        const costElem = document.getElementById(`${type}-cost`);
        const cardElem = lvElem ? lvElem.closest('.hangar-card') : null;
        
        if(lvElem) lvElem.innerText = droneLevels[type] >= 5 ? 'Lv.MAX' : `Lv.${droneLevels[type]}`;
        if(costElem) costElem.innerText = droneLevels[type] >= 5 ? '---' : getDroneCost(type);
        
        if (cardElem) {
            cardElem.classList.remove('equipped', 'locked');
            if (droneLevels[type] > 0) {
                if (activeDrones[type]) cardElem.classList.add('equipped');
            } else {
                cardElem.classList.add('locked');
            }
            
            // 更換描述或按鈕狀態
            const desc = cardElem.querySelector('.card-desc');
            const descriptions = {
                pulse: '鎖定最近的敵人並進行高火力射擊。',
                aegis: '生成高能雷射連線護盾，抵擋子彈與撞擊。',
                collector: '擴大全圖吸寶範圍，定時生成核彈與磁鐵。'
            };
            if (droneLevels[type] > 0) {
                desc.innerHTML = `${descriptions[type]}<br><br>
                    <button onclick="event.stopPropagation(); toggleDrone('${type}')" style="margin-top:10px; padding:5px 15px; font-size:12px; font-family:inherit; cursor:pointer; color:#fff; border:1px solid #ff00ff; border-radius:5px; background:${activeDrones[type]?'rgba(255,0,255,0.6)':'#222'}">
                    ${activeDrones[type]?'狀態: 出擊中 (ON)':'狀態: 待機中 (OFF)'}</button><br><br>
                    升級花費: <span style="color: #00ffff; font-weight:bold;">${getDroneCost(type)}</span> 晶片`;
            } else {
                desc.innerHTML = `${descriptions[type]}<br><br>
                    升級花費: <span style="color: #00ffff; font-weight:bold;">${getDroneCost(type)}</span> 晶片`;
            }
        }
    });
}
window.toggleDrone = function(type) {
    if (droneLevels[type] <= 0) return;
    activeDrones[type] = !activeDrones[type];
    saveGame();
    updateHangarUI();
};
window.upgradeDrone = function(type) {
    if (droneLevels[type] >= 5) return;
    let cost = getDroneCost(type);
    if (quantumChips >= cost) {
        quantumChips -= cost;
        droneLevels[type]++;
        saveGame();
        playSound('levelup');
        updateHangarUI();
    } else {
        alert('警告：量子晶片餘額不足！');
    }
};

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

const STATE = { MENU: 0, PLAYING: 1, WARNING: 2, BOSS_FIGHT: 3, GAME_OVER: 4, VICTORY: 5, LEVEL_UP: 6, STAGE_TRANSITION: 7, PAUSED: 8, CONFIRM: 9 };
const WPN_TYPE = { SPREAD: 0, LASER: 1, MISSILE: 2 };
// 無盡模式：不再使用固定門檻，改用動態計算
function getNextBossThreshold() {
    // 基礎 2000，隨關卡數增加難度，採平滑指數增長
    return Math.floor(2000 + (currentStage - 1) * 1500 * Math.pow(1.15, currentStage - 1));
}

// 實作全域難度係數 (Endless Scaling Factor)
function getDifficultyScale(stage, type = 'HP') {
    if (type === 'HP') return 1 + (stage - 1) * 0.35; // HP 增幅較快
    if (type === 'SPEED') return 1 + (stage - 1) * 0.12; // 速度增幅較緩
    if (type === 'FIRE_RATE') return 1 + (stage - 1) * 0.08; // 射速增幅
    return 1 + (stage - 1) * 0.1;
}

let currentState = STATE.MENU;
let currentStage = 1;
let score = 0;
let animationId;
let frameCount = 0;
let warningTimer = 0;
let isAutoMode = false;
let isSessionActive = false; // 新增：是否正處於某次戰役中（戰術撤退）

// [DEBUG] 日誌系統
const DEBUG = true;
function log(msg, type = 'INFO') {
    if (!DEBUG) return;
    const time = new Date().toLocaleTimeString();
    console.log(`[${time}] [${type}] ${msg}`);
}

// 全域錯誤捕獲
window.onerror = function(message, source, lineno, colno, error) {
    log(`ERROR: ${message} at ${source}:${lineno}:${colno}`, 'CRITICAL');
    if (DEBUG) {
        alert(`檢測到系統異常：\n${message}\n請查看 Console 並回報。`);
    }
    return false;
};

let player;
let boss = null;
let bullets = []; let enemyBullets = []; let enemies = []; let expGems = []; let particles = []; let stars = []; let shockwaves = []; let items = []; let drones = []; let cores = []; // 新增量子核心掉落物

// 升級隊列與過關狀態管理 (Fix: 解決同時過關與升級的 Bug)
let pendingLevelUps = 0;
let isStageClearPending = false;

// 物件池回收陣列 (效能優化)
const deadPools = { bullets:[], enemyBullets:[], enemies:[], expGems:[], particles:[], items:[], cores:[] };

// 音效合成器 (Web Audio API) - 侘寂風格 (Wabi-sabi Soft Organic Sounds)
let _audioCtx = null;
let _masterGain = null;
let _lpFilter = null; // 全域低通濾波器，營造 Lo-Fi 質感

function playSound(type) {
    if(!_audioCtx) return;
    if(_audioCtx.state === 'suspended') _audioCtx.resume();
    
    let now = _audioCtx.currentTime;
    let osc = _audioCtx.createOscillator();
    let gn = _audioCtx.createGain();
    
    // 所有音效均通過 Master Gain 與 Filter
    osc.connect(gn);
    gn.connect(_lpFilter || _audioCtx.destination);
    
    if (type === 'shoot') {
        // 木質感輕敲 (Soft Wood Click)
        osc.type = 'sine'; osc.frequency.setValueAtTime(800, now); osc.frequency.exponentialRampToValueAtTime(400, now + 0.05);
        gn.gain.setValueAtTime(0.015, now); gn.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
        osc.start(); osc.stop(now + 0.05);
    } else if (type === 'hit') {
        // 悶雷低響 (Muffled Deep Thud)
        osc.type = 'triangle'; osc.frequency.setValueAtTime(100, now); osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
        gn.gain.setValueAtTime(0.03, now); gn.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
        osc.start(); osc.stop(now + 0.15);
    } else if (type === 'exp') {
        // 水滴/清亮鈴聲 (Aquatic Drip/Bell)
        osc.type = 'sine'; osc.frequency.setValueAtTime(1600, now); osc.frequency.exponentialRampToValueAtTime(800, now + 0.1);
        gn.gain.setValueAtTime(0.02, now); gn.gain.linearRampToValueAtTime(0, now + 0.1);
        osc.start(); osc.stop(now + 0.1);
    } else if (type === 'levelup') {
        // 禪意空靈鼓/風鈴 (Zen Tank Drum)
        [523.25, 659.25, 783.99].forEach((f, i) => { // C Major Chord
            let o = _audioCtx.createOscillator(); let g = _audioCtx.createGain();
            o.connect(g); g.connect(_lpFilter || _audioCtx.destination);
            o.type = 'sine'; o.frequency.setValueAtTime(f, now + i*0.15);
            g.gain.setValueAtTime(0.04, now + i*0.15); g.gain.linearRampToValueAtTime(0, now + i*0.15 + 0.8);
            o.start(now + i*0.15); o.stop(now + i*0.15 + 0.8);
        });
    } else if (type === 'bomb') {
        // 深遠的鐘鳴 (Distant Deep Bell)
        osc.type = 'sine'; osc.frequency.setValueAtTime(60, now); osc.frequency.exponentialRampToValueAtTime(20, now + 2);
        gn.gain.setValueAtTime(0.1, now); gn.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
        osc.start(); osc.stop(now + 2.5);
    }
}

// BGM 音序器系統 (Lo-Fi Ambient Sequencer)
const BGM_TRACKS = [
    // Stage 1: Pentatonic Peace (75 BPM)
    [60, 62, 64, 67, 69, 67, 64, 60,  null, 62, 67, null, 64, 62, 60, null],
    // Stage 2: Minor Chill
    [57, 59, 60, 64, 57, 60, 64, null,  53, 57, 60, 64, 52, 57, 60, null],
    // Stage 3: Mystical
    [52, 57, 60, 64, 52, 57, 64, null,  52, 57, 60, 64, 55, 60, 67, null],
    // Stage 4: Warm Pad
    [60, 64, 67, 72, 60, 64, 67, 72,  62, 65, 69, 74, 59, 62, 67, 71],
    // Stage 5: Boss Calm (Still Peaceful)
    [60, 64, 60, 67, 60, 64, 60, 72,  59, 62, 59, 67, 59, 62, 59, 71]
];

const BASS_TRACKS = [
    [48, null, 48, null, 45, null, 45, null],
    [45, null, 45, null, 41, null, 41, null],
    [40, null, 40, null, 40, null, 40, null],
    [48, null, 41, null, 43, null, 40, null],
    [48, null, 48, null, 47, null, 47, null]
];

let bgmInterval = null;
let bgmStep = 0;
let bgmEnabled = false;

function startBGM() {
    if(bgmEnabled) return;
    bgmEnabled = true; bgmStep = 0;
    
    // 初始化 Lo-Fi 全域音感
    if(!_masterGain) _masterGain = _audioCtx.createGain();
    _masterGain.connect(_audioCtx.destination);
    _masterGain.gain.value = 0.6; // 低響度設定

    if(!_lpFilter) _lpFilter = _audioCtx.createBiquadFilter();
    _lpFilter.type = 'lowpass';
    _lpFilter.frequency.value = 1800; // 悶掉高頻，Lo-Fi 靈魂
    _lpFilter.connect(_masterGain);

    // 加入背景 Vinyl Crackle (黑膠底噪)
    const noiseNode = _audioCtx.createBufferSource();
    const bufferSize = _audioCtx.sampleRate * 2;
    const buffer = _audioCtx.createBuffer(1, bufferSize, _audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        // 隨機碎裂聲模擬
        if (Math.random() > 0.99) data[i] = Math.random() * 0.1;
        else data[i] = Math.random() * 0.005; // 微弱底噪
    }
    noiseNode.buffer = buffer;
    noiseNode.loop = true;
    const noiseGain = _audioCtx.createGain();
    noiseGain.gain.value = 0.03;
    noiseNode.connect(noiseGain);
    noiseGain.connect(_masterGain);
    noiseNode.start();

    bgmInterval = setInterval(() => {
        if(currentState !== STATE.PLAYING && currentState !== STATE.BOSS_FIGHT && currentState !== STATE.WARNING && currentState !== STATE.MENU) return;
        if(!_audioCtx || _audioCtx.state === 'suspended') return;
        
        let stageIdx = Math.min(currentStage - 1, 4);
        let track = BGM_TRACKS[stageIdx];
        let bass = BASS_TRACKS[stageIdx];
        let note = track[bgmStep % track.length];
        let bassNote = bass[Math.floor(bgmStep / 2) % bass.length]; 
        
        let now = _audioCtx.currentTime;
        
        // 侘寂主旋律 (Sine/Triangle)
        if(note) {
            let freq = 440 * Math.pow(2, (note - 69) / 12);
            let osc = _audioCtx.createOscillator();
            let gn = _audioCtx.createGain();
            osc.connect(gn); gn.connect(_lpFilter);
            osc.type = 'triangle'; osc.frequency.value = freq;
            // 緩入緩出，不要有尖銳感
            gn.gain.setValueAtTime(0, now);
            gn.gain.linearRampToValueAtTime(0.012, now + 0.1);
            gn.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
            osc.start(); osc.stop(now + 0.6);
        }
        
        // 低音 (Sine)
        if(bgmStep % 2 === 0 && bassNote) {
            let freq = 440 * Math.pow(2, (bassNote - 69) / 12);
            let osc = _audioCtx.createOscillator();
            let gn = _audioCtx.createGain();
            osc.connect(gn); gn.connect(_lpFilter);
            osc.type = 'sine'; 
            osc.frequency.value = freq / 2;
            gn.gain.setValueAtTime(0.025, now); gn.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
            osc.start(); osc.stop(now + 1.0);
        }
        
        bgmStep++;
    }, 200); // 慢節奏 75 BPM 左右
}

const keys = {}; let isMouseDown = false;
window.addEventListener('keydown', e => {
    if(!_audioCtx) { 
        _audioCtx = new (window.AudioContext || window.webkitAudioContext)(); 
        startBGM(); 
    }
    let k = e.key.toLowerCase();
    keys[k] = true;
    
    // 自定義確認視窗的快捷鍵處理
    if (currentState === STATE.CONFIRM) {
        if (k === 'r' || e.key === 'Enter') document.getElementById('confirm-yes').click();
        if (e.key === 'Escape') document.getElementById('confirm-no').click();
        return;
    }

    if (k === 'f') toggleAutoMode();
    if (k === 'm') toggleMiniMode();
    if (k === 'r') retreatToBase();
    if (e.key === 'Escape') {
        if (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING) {
            pauseGame();
        } else if (currentState === STATE.PAUSED) {
            resumeGame();
        }
    }
    // 啟動終極大招
    if (k === ' ' && player && player.energy >= 100) triggerUltimate();
});
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
window.addEventListener('mousedown', () => { 
    if(!_audioCtx) { _audioCtx = new (window.AudioContext || window.webkitAudioContext)(); startBGM(); }
    isMouseDown = true; 
});
window.addEventListener('mouseup', () => isMouseDown = false);

const pauseScreen = document.getElementById('pause-screen');

function toggleAutoMode() {
    isAutoMode = !isAutoMode;
    updateAutoModeUI();
}

function updateAutoModeUI() {
    const ad = document.getElementById('auto-display');
    if (ad) {
        ad.innerText = isAutoMode ? "AUTO: ON (F)" : "AUTO: OFF (F)";
        ad.style.color = isAutoMode ? "#00ff00" : "#aaa";
        ad.style.boxShadow = isAutoMode ? "0 0 10px rgba(0,255,0,0.5)" : "none";
    }
}

let prePauseState = STATE.PLAYING;
function pauseGame() {
    if (currentState === STATE.PAUSED) return;
    prePauseState = currentState;
    currentState = STATE.PAUSED;
    pauseScreen.classList.add('active');
}

window.resumeGame = function() {
    if (currentState !== STATE.PAUSED) return;
    currentState = prePauseState;
    pauseScreen.classList.remove('active');
};

window.retreatToBase = function() {
    if (currentState === STATE.MENU || currentState === STATE.CONFIRM) return;
    
    // 使用自定義彈窗取代瀏覽器原生 confirm
    showConfirmDialog(
        '確認要進行戰略撤退返回基地嗎？\n您的武器強度與目前關卡將會保留，量子晶片也會全數入庫！',
        () => {
            isSessionActive = true;
            saveGame();
            cancelAnimationFrame(animationId);
            
            // 清除畫面上所有選單
            [pauseScreen, gameOverScreen, victoryScreen, levelUpScreen, hangarScreen, document.getElementById('confirm-popup')].forEach(s => s.classList.remove('active'));
            bossUi.classList.add('hidden');
            
            // 更新起始按鈕文字
            if (isSessionActive) {
                startBtn.innerText = "回到前線 (RESUME)";
                startBtn.style.background = "linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)";
                startBtn.style.boxShadow = "0 0 20px #00f2fe";
            }

            currentState = STATE.MENU;
            startScreen.classList.add('active');
            bgmStep = 0;
        }
    );
};

// [NEW] 自定義確認彈窗邏輯
function showConfirmDialog(msg, onYes) {
    const popup = document.getElementById('confirm-popup');
    const msgElem = document.getElementById('confirm-msg');
    const yesBtn = document.getElementById('confirm-yes');
    const noBtn = document.getElementById('confirm-no');
    
    msgElem.innerText = msg;
    const previousState = currentState;
    currentState = STATE.CONFIRM;
    popup.classList.add('active');
    
    const close = () => {
        popup.classList.remove('active');
        if (currentState === STATE.CONFIRM) currentState = previousState;
    };
    
    yesBtn.onclick = () => { close(); onYes(); };
    noBtn.onclick = () => { close(); };
}


function toggleMiniMode() {
    document.body.classList.toggle('mini-widget-mode');
    
    // 如果進入小窗模式，強制開啟 AUTO，並彈窗提示
    if (document.body.classList.contains('mini-widget-mode')) {
        if (!isAutoMode) toggleAutoMode();
        alert('🎈 小窗電子雞模式已啟動！\n您可以縮小瀏覽器視窗並放在螢幕角落，AI 會幫您自動戰鬥與收集資源！');
    }
    
    // 強制觸發 resize 讓畫布重繪符合小視窗大小
    setTimeout(() => window.dispatchEvent(new Event('resize')), 100);
}

/**
 * 類別定義
 */
class Drone {
    constructor(type, level) {
        this.type = type;
        this.level = level;
        this.x = player.x; this.y = player.y;
        this.angle = Math.random() * Math.PI * 2;
        this.orbitRadius = 60;
        if(this.type === 'aegis') this.color = '#ff00ff';
        else if(this.type === 'pulse') this.color = '#ff003c';
        else this.color = '#00ff66';
        this.cooldown = 100;
        this.activeAegisLine = false;
    }
    update() {
        this.angle += 0.05 + (this.level * 0.005);
        let targetX = player.x + player.width/2 + Math.cos(this.angle) * this.orbitRadius;
        let targetY = player.y + player.height/2 + Math.sin(this.angle) * this.orbitRadius;
        this.x += (targetX - this.x) * 0.2;
        this.y += (targetY - this.y) * 0.2;

        if (this.cooldown > 0) this.cooldown--;
        this.activeAegisLine = false;

        if (this.type === 'pulse') {
            if (this.cooldown <= 0) {
                let nearest = null; let minDist = Infinity;
                [...enemies, ...(boss?[boss]:[])].forEach(e => {
                    if (e.y < 0) return;
                    let d = Math.hypot(e.x - this.x, e.y - this.y);
                    if(d < 400 && d < minDist) { minDist = d; nearest = e; }
                });
                if (nearest) {
                    let dx = (nearest.x+nearest.width/2) - this.x; let dy = (nearest.y+nearest.height/2) - this.y;
                    let dist = Math.hypot(dx, dy);
                    let b = new Bullet(this.x, this.y, (dx/dist)*10, WPN_TYPE.SPREAD);
                    b.vy = (dy/dist)*10; b.color = '#ff003c'; b.damage = this.level * 0.4; b.width = 5; b.height = 15;
                    bullets.push(b);
                    this.cooldown = Math.max(10, 35 - this.level * 5);
                }
            }
        }
        else if (this.type === 'aegis') {
            this.activeAegisLine = true;
            let range = 35 + this.level*8;
            enemyBullets.forEach((eb, idx) => {
                let d = Math.hypot(eb.x - this.x, eb.y - this.y);
                if (d < range) {
                    createExplosion(eb.x, eb.y, '#ff00ff', 5);
                    enemyBullets.splice(idx, 1);
                }
            });
            enemies.forEach(e => {
                let d = Math.hypot((e.x+e.width/2) - this.x, (e.y+e.height/2) - this.y);
                if (d < range+10) {
                    e.hp -= 0.5 * this.level;
                    e.hitFlashTimer = 2;
                }
            });
        }
        else if (this.type === 'collector') {
            let absorbRange = 400 + this.level * 200;
            expGems.forEach((gem) => {
                let d = Math.hypot(gem.x - this.x, gem.y - this.y);
                if (d < absorbRange) {
                    gem.vx += (this.x - gem.x) * 0.05 * this.level;
                    gem.vy += (this.y - gem.y) * 0.05 * this.level;
                }
            });
            if (this.cooldown <= 0) {
                items.push(new Item(this.x, this.y, Math.random() < 0.5 ? 'magnet':'bomb'));
                this.cooldown = 1800 - (this.level * 200); 
            }
        }
    }
    draw() {
        ctx.save(); ctx.translate(this.x, this.y);
        ctx.shadowBlur = 15; ctx.shadowColor = this.color;
        ctx.fillStyle = this.color;
        if (this.activeAegisLine) {
            ctx.beginPath();
            ctx.strokeStyle = '#ff00ff'; ctx.lineWidth = 2;
            ctx.arc(0, 0, 35 + this.level*8, 0, Math.PI*2); ctx.stroke();
            ctx.fillStyle = 'rgba(255,0,255,0.2)';
            ctx.fill();
            ctx.fillStyle = this.color;
        }
        
        ctx.beginPath();
        if (this.type === 'pulse') {
            ctx.moveTo(0, -12); ctx.lineTo(10, 8); ctx.lineTo(-10, 8);
        } else if (this.type === 'aegis') {
            ctx.arc(0, 0, 8, 0, Math.PI*2);
        } else if (this.type === 'collector') {
            ctx.fillRect(-8, -8, 16, 16);
            if(Math.floor(frameCount/10)%2===0) { ctx.fillStyle='#fff'; ctx.fillRect(-4,-4,8,8); }
        }
        ctx.fill();
        ctx.restore();
    }
}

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
        playSound('exp'); 
        if (this.exp >= this.maxExp) {
            this.exp -= this.maxExp;
            this.level++;
            log(`Player Leveled Up to LV.${this.level}`, 'LEVEL');
            playSound('levelup');
            this.maxExp = Math.floor(this.maxExp * 1.5) + 5; 
            levelDisplay.innerText = `LV. ${this.level}`;
            
            pendingLevelUps++; 
            log(`Pending Level Ups: ${pendingLevelUps}`, 'QUEUE');
            if (currentState === STATE.PLAYING || currentState === STATE.BOSS_FIGHT || currentState === STATE.WARNING || currentState === STATE.STAGE_TRANSITION) {
                triggerLevelUp();
            }
        }
        expBar.style.width = `${(this.exp / this.maxExp) * 100}%`;
    }

    gainChips(amount) {
        quantumChips += amount;
        const c = document.getElementById('chips-display');
        if(c) {
            c.innerText = quantumChips;
            c.style.transform = 'scale(1.2)';
            setTimeout(() => c.style.transform = 'scale(1)', 100);
        }
        saveGame();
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

class QuantumCore {
    constructor(x, y) {
        this.radius = 8; this.x = x; this.y = y;
        this.vx = (Math.random() - 0.5) * 6; this.vy = -5;
        this.color = '#ff00ff';
        this.angle = Math.random() * Math.PI;
    }
    update() {
        this.vy += 0.1;
        this.angle += 0.15;
        const dist = Math.hypot(player.x+player.width/2 - this.x, player.y+player.height/2 - this.y);
        if (dist < 450) { 
            this.vx += (player.x+player.width/2 - this.x) * 0.025;
            this.vy += (player.y+player.height/2 - this.y) * 0.025;
        }
        this.x += this.vx; this.y += this.vy;
    }
    draw() {
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.angle);
        ctx.fillStyle = this.color; ctx.shadowBlur = 20; ctx.shadowColor = '#ff00ff';
        // 繪製六角核心
        ctx.beginPath();
        for(let i=0; i<6; i++) {
            let a = (i/6)*Math.PI*2;
            ctx.lineTo(Math.cos(a)*this.radius, Math.sin(a)*this.radius);
        }
        ctx.closePath(); ctx.fill();
        // 亮白中心
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(0, 0, this.radius/3, 0, Math.PI*2); ctx.fill();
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

        // 強度隨里程碑動態提升 (使用統一難度係數)
        let stageScale = getDifficultyScale(currentStage, 'HP'); 
        let speedScale = getDifficultyScale(currentStage, 'SPEED');

        let hpMultiplier = 1 * stageScale; 
        if (this.cType === 'cruiser') hpMultiplier *= 2.5; 
        this.hp = Math.floor((1 + Math.random() * 2) * hpMultiplier); this.maxHp = this.hp;
        
        this.speed = (Math.random() * 2 + 1.5) * speedScale; 
        if (this.cType === 'interceptor') this.speed *= 1.5; 
        if (this.cType === 'cruiser') this.speed *= 0.5; 
        
        const colors = ['#00ffff', '#ff003c', '#ff00ff', '#f5d300', '#ffffff'];
        this.color = colors[(currentStage - 1) % colors.length];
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
        
        let bossPool = [
            { name: "TITAN OMEGA", cType: "boss1", color: "#ff003c", hp: 150 },
            { name: "VOID SERAPHIM", cType: "boss2", color: "#00ffff", hp: 220 },
            { name: "CYBER LEVIATHAN", cType: "boss3", color: "#00ff66", hp: 320 },
            { name: "SYNTH DREADNOUGHT", cType: "boss4", color: "#ff00ff", hp: 450 },
            { name: "HOLOGRAPHIC OVERLORD", cType: "boss5", color: "#f5d300", hp: 600 }
        ];
        
        // 超過 5 關後隨機選擇並強化
        let meta;
        if (stage <= 5) {
            meta = bossPool[stage - 1];
        } else {
            meta = JSON.parse(JSON.stringify(bossPool[Math.floor(Math.random() * bossPool.length)]));
            const prefixes = ["VOID", "CHAOS", "ULTRA", "NEEDS-REBOOT", "ZENITH"];
            meta.name = prefixes[Math.floor(Math.random() * prefixes.length)] + ": " + meta.name;
            // 隨機變色，增加新鮮感
            const randomHues = ["#ff00ff", "#00ffff", "#ffff00", "#ff3333", "#33ff33"];
            meta.color = randomHues[Math.floor(Math.random() * randomHues.length)];
        }

        // Boss 血量隨關卡數與統一係數增強
        let bossScale = getDifficultyScale(stage, 'HP') * 1.5;
        this.cType = meta.cType;
        this.maxHp = Math.floor(meta.hp * bossScale); 
        this.hp = this.maxHp;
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
            const px = player ? (player.x + player.width/2) : 0;
            const py = player ? (player.y + player.height/2) : 0;
            const dx = px - cx; const dy = py - by;
            const dist = Math.max(1, Math.hypot(dx, dy));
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
            
            // Boss 核心大噴發 (40~80個核心)
            let coreCount = 40 + Math.floor(Math.random() * 40);
            for(let i=0; i<coreCount; i++) {
                cores.push(new QuantumCore(this.x + this.width/2, this.y + this.height/2));
            }

            boss = null; bossUi.classList.add('hidden');
            triggerStageTransition(); // 無盡模式：不再有強制勝場，持續進化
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
    // 無盡模式：檢查是否達到下一個自定義里程碑
    if (score >= getNextBossThreshold() && !boss && currentState === STATE.PLAYING && !isStageClearPending) {
        triggerBossWarning();
    }
}

/**
 * Roguelike 升級系統邏輯
 */
function triggerLevelUp() {
    if (currentState === STATE.LEVEL_UP) {
        log('triggerLevelUp blocked: Already in LEVEL_UP state', 'WARNING');
        return;
    }
    if (pendingLevelUps <= 0 && !isStageClearPending) {
        log('triggerLevelUp blocked: Nothing pending', 'WARNING');
        return;
    }

    log(`Triggering Level Up UI. Pending: ${pendingLevelUps}, StageClear: ${isStageClearPending}`, 'UI');
    
    // 優先順序：先處理一般等級，最後處理 Stage Clear 獎勵
    if (pendingLevelUps > 0) {
        levelUpScreen.querySelector('h2').innerText = "機體升級 LEVEL UP";
        pendingLevelUps--; 
        log(`Consuming level up. Remaining pending: ${pendingLevelUps}`, 'QUEUE');
    } else if (isStageClearPending) {
        levelUpScreen.querySelector('h2').innerText = "STAGE CLEAR! 史詩升級";
    }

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
    if (id === 'up_wpn') { player.weaponLevel++; player.evolutionAura = 40; } 
    if (id === 'sw_spread') player.weaponType = WPN_TYPE.SPREAD;
    if (id === 'sw_laser') player.weaponType = WPN_TYPE.LASER;
    if (id === 'sw_missile') player.weaponType = WPN_TYPE.MISSILE;
    if (id === 'heal') player.lives = Math.min(player.maxLives, player.lives + 1);
    if (id === 'hp_max') { player.maxLives++; player.lives = player.maxLives; }
    if (id === 'fire_rate') player.fireRateBuff += 2;

    log(`Applying Upgrade: ${id}. Remaining Pending: ${pendingLevelUps}, StageClear: ${isStageClearPending}`, 'UI');
    updateHUD(); levelUpScreen.classList.remove('active');
    
    // 檢查隊列中是否還有升級
    if (pendingLevelUps > 0) {
        log('Next level up in queue...', 'QUEUE');
        setTimeout(() => triggerLevelUp(), 100); 
        return;
    }

    // 若所有一般升級都處理完畢，檢查是否需要處理過關跳轉
    if (isStageClearPending) {
        // 先顯示過關特殊的升級卡 (如果剛才那張不是的話)
        if (levelUpScreen.querySelector('h2').innerText.includes("STAGE CLEAR")) {
            log('Stage Clear Reward processed. Advancing stage...', 'FLOW');
            isStageClearPending = false;
            startNextStage();
        } else {
            log('Exp levels done. Now triggering Stage Clear reward.', 'QUEUE');
            setTimeout(() => triggerLevelUp(), 100);
        }
        return;
    }

    log('All rewards done. Returning to PLAYING.', 'FLOW');
    currentState = STATE.PLAYING;
}

/**
 * 流程控制函數
 */
function initGame() {
    log('-----------------------------------', 'SYSTEM');
    log(`Initializing Game. Mode: ${isSessionActive ? 'RESUME' : 'NEW'}`, 'SYSTEM');
    
    // 如果不是從暫停/撤退回歸，才重設玩家與進度
    if (!isSessionActive) {
        player = new Player();
        score = 0; currentStage = 1;
        pendingLevelUps = 0; isStageClearPending = false;
        player.exp = 0; 
        expBar.style.width = '0%'; 
        levelDisplay.innerText = `LV. 1`;
    } else {
        // 回歸時清理戰場，但保留機體與數值
        log('Resuming with current player levels', 'FLOW');
        isSessionActive = false; // 消費旗標
        startBtn.innerText = "開始第一關"; // 重啟後文字改回預設
        startBtn.style.background = ""; // 恢復原始樣式
        startBtn.style.boxShadow = "";
        if (player) player.lastShot = 0; // FIX: 重置最後射擊時間，避免 frameCount 歸零造成的數千幀延遲
    }

    bullets = []; enemyBullets = []; enemies = []; expGems = []; particles = []; boss = null; shockwaves = []; items = []; drones = []; cores = [];
    frameCount = 0; warningTimer = 0;
    
    // 每次開始或是恢復時，重新載入當前最強的僚機
    log(`Loading Drones: Pulse Lv.${droneLevels.pulse}, Aegis Lv.${droneLevels.aegis}, Collector Lv.${droneLevels.collector}`, 'SYSTEM');
    if(droneLevels.pulse > 0 && activeDrones.pulse) drones.push(new Drone('pulse', droneLevels.pulse));
    if(droneLevels.aegis > 0 && activeDrones.aegis) drones.push(new Drone('aegis', droneLevels.aegis));
    if(droneLevels.collector > 0 && activeDrones.collector) drones.push(new Drone('collector', droneLevels.collector));

    canvas.className = `stage${currentStage}`; // FIX: 根據目前關卡設定背景 class，而非強制 stage1
    updateAutoModeUI(); // 同步自動模式 UI
    document.getElementById('boss-hp-bar').style.backgroundColor = '#ff66b2';
    document.getElementById('energy-bar').style.width = '0%';
    
    player.exp = 0; expBar.style.width = '0%'; levelDisplay.innerText = `LV. 1`; bossUi.classList.add('hidden');
    updateHUD();
    stars = []; for (let i = 0; i < Math.floor((WIDTH*HEIGHT)/5000); i++) stars.push(new Star()); 
    currentState = STATE.PLAYING; animate();
}

function triggerBossWarning() { 
    log(`Triggering Boss Warning for Stage ${currentStage}`, 'FLOW');
    currentState = STATE.WARNING; warningTimer = 180; 
}
function spawnBoss() {
    log(`Spawning Boss for Stage ${currentStage}`, 'FLOW');
    boss = new Boss(currentStage); 
    currentState = STATE.BOSS_FIGHT; bossHpBar.style.width = '100%'; bossUi.classList.remove('hidden');
}

function triggerStageTransition() {
    log(`Boss Defeated! Triggering Stage Clear for Stage ${currentStage}`, 'FLOW');
    isStageClearPending = true;
    currentState = STATE.STAGE_TRANSITION;
    
    // [NEW] 轉場瞬間增加空間震盪特效
    createExplosion(WIDTH/2, HEIGHT/2, '#ffffff', 100);
    shockwaves.push(new Shockwave(WIDTH/2, HEIGHT/2, '#ffffff'));
    
    setTimeout(() => {
        log('Transition timer done. Opening Clear Reward.', 'QUEUE');
        triggerLevelUp(); 
    }, 1500);
}

function startNextStage() {
    currentStage++; updateHUD();
    levelUpScreen.querySelector('h2').innerText = "機體升級 LEVEL UP"; 
    
    // 隨機選擇一種星系背景色，確保與前一個不同
    let nextStyle;
    const currentStyleStr = canvas.className.replace('stage', '');
    const currentStyle = parseInt(currentStyleStr) || 1;
    do {
        nextStyle = Math.floor(Math.random() * 5) + 1;
    } while (nextStyle === currentStyle);
    
    canvas.className = `stage${nextStyle}`; 
    
    createExplosion(WIDTH/2, HEIGHT/2, '#ffffff', 80);
    shockwaves.push(new Shockwave(WIDTH/2, HEIGHT/2, '#ffffff'));
    currentState = STATE.PLAYING;
    log(`Arrived at New Sector. Difficulty Increased. Current Stage: ${currentStage}`, 'SYSTEM');
}

function triggerGameOver() {
    log('Game Over! Ending current session.', 'FLOW');
    isSessionActive = false;
    startBtn.innerText = "重新開始第一關";
    startBtn.style.background = ""; startBtn.style.boxShadow = "";

    currentState = STATE.GAME_OVER; cancelAnimationFrame(animationId);
    document.getElementById('final-stage').innerText = currentStage;
    document.getElementById('final-score').innerText = score; 
    gameOverScreen.classList.add('active');
}
function triggerVictory() {
    log('Congratulation! Ending session on Victory.', 'FLOW');
    isSessionActive = false;
    startBtn.innerText = "再戰一次 (START)";
    startBtn.style.background = ""; startBtn.style.boxShadow = "";

    currentState = STATE.VICTORY; cancelAnimationFrame(animationId);
    document.getElementById('victory-score').innerText = score;
    setTimeout(() => victoryScreen.classList.add('active'), 2000);
}

/**
 * 主要循環
 */
function animate() {
    try {
        if (currentState === STATE.GAME_OVER || currentState === STATE.VICTORY || currentState === STATE.PAUSED || currentState === STATE.CONFIRM) {
            animationId = requestAnimationFrame(animate); 
            if (currentState === STATE.PAUSED || currentState === STATE.CONFIRM) {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
                ctx.fillRect(0, 0, WIDTH, HEIGHT);
            }
            return;
        }

        if (currentState === STATE.LEVEL_UP) {
            ctx.fillStyle = 'rgba(0, 5, 15, 0.4)';
            ctx.fillRect(0, 0, WIDTH, HEIGHT);
            animationId = requestAnimationFrame(animate); 
            return;
        }
        
        animationId = requestAnimationFrame(animate); frameCount++; ctx.clearRect(0, 0, WIDTH, HEIGHT);
        stars.forEach(star => { star.update(); star.draw(); });

        if (currentState === STATE.WARNING) {
            warningTimer--;
            if (warningTimer % 30 < 15) { 
                ctx.fillStyle = '#ff0000'; ctx.font = 'bold 8vw Orbitron'; ctx.textAlign = 'center'; 
                ctx.fillText('WARNING!!', WIDTH/2, HEIGHT/2); 
            }
            if (warningTimer <= 0) spawnBoss();
        }

        player.update(); player.draw();
        drones.forEach(d => { d.update(); d.draw(); });

        expGems.forEach((gem, idx) => {
            gem.update(); gem.draw();
            if (gem.y > HEIGHT) { expGems.splice(idx, 1); return; }
            if (checkCollision(player, gem, true)) {
                player.gainExp(1); expGems.splice(idx, 1);
            }
        });

        cores.forEach((core, idx) => {
            core.update(); core.draw();
            if (core.y > HEIGHT) { cores.splice(idx, 1); return; }
            if (checkCollision(player, core, true)) {
                player.gainChips(1); cores.splice(idx, 1);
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
                        
                        // 10% 機率掉落量子核心
                        if(Math.random() < 0.1) {
                            let count = Math.floor(Math.random() * 3) + 1; // 隨機掉落 1~3 個
                            for(let i=0; i<count; i++) {
                                cores.push(new QuantumCore(enemy.x + enemy.width/2, enemy.y + enemy.height/2));
                            }
                        }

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
                if (!boss) return; // 如果 Boss 在同一幀已被擊倒，跳過後端判定
                if (b.piercing && b.hitSet.has(boss)) return; 
                if (checkCollision(boss, b)) {
                    if (b.piercing) b.hitSet.add(boss); else bullets.splice(bIdx, 1);
                    createExplosion(Math.max(boss.x, Math.min(b.x, boss.x+boss.width)), b.y, '#fff', 2);
                    boss.hitFlashTimer = 3; 
                    boss.takeDamage(b.damage);
                }
            });
            if (boss && checkCollision(boss, player, false, true)) player.takeDamage();
        }

        particles.forEach((p, idx) => { p.update(); p.draw(); if (p.alpha <= 0) particles.splice(idx, 1); });
        shockwaves.forEach((sw, idx) => { sw.update(); sw.draw(); if (sw.alpha <= 0) shockwaves.splice(idx, 1); });
    } catch (e) {
        log(`CRASH in animate loop: ${e.message}`, 'CRITICAL');
        cancelAnimationFrame(animationId);
        alert(`遊戲循環崩潰：${e.message}\n請查看控制台獲取詳細日誌。`);
        throw e;
    }
}

startBtn.addEventListener('click', () => { startScreen.classList.remove('active'); initGame(); });
restartBtn.addEventListener('click', () => { gameOverScreen.classList.remove('active'); initGame(); });
victoryRestartBtn.addEventListener('click', () => { victoryScreen.classList.remove('active'); initGame(); });

stars = []; for (let i = 0; i < Math.floor((WIDTH*HEIGHT)/5000); i++) stars.push(new Star()); stars.forEach(s => s.draw());
