/**
 * 虛空收割者：天頂突擊 - Void Harvester
 * 全域設定、武器/天賦/機庫/成就/關卡資料表
 */

const GAME_VERSION = '2.5.0';

const STATE = {
    MENU: 0,
    PLAYING: 1,
    WARNING: 2,
    BOSS_FIGHT: 3,
    GAME_OVER: 4,
    LEVEL_UP: 5,
    STAGE_TRANSITION: 6,
    PAUSED: 7,
    CONFIRM: 8,
    HANGAR: 9,
    ACHIEVEMENTS: 10
};

const WPN_TYPE = {
    SPREAD: 0,
    LASER: 1,
    MISSILE: 2,
    TESLA: 3
};

const WEAPON_META = {
    [WPN_TYPE.SPREAD]: {
        id: WPN_TYPE.SPREAD,
        key: 'spread',
        name: 'SPREAD',
        label: '脈衝散彈',
        color: '#ffd84d',
        desc: '廣角高密度彈幕，貼臉爆發極高，Lv.10 解鎖 360° 賽博彈陣。',
        unlockCost: 0
    },
    [WPN_TYPE.LASER]: {
        id: WPN_TYPE.LASER,
        key: 'laser',
        name: 'LASER',
        label: '貫穿雷射',
        color: '#2be7ff',
        desc: '直線全穿透能量束，清怪與貫穿 Boss 利器，Lv.10 覺醒星系死光。',
        unlockCost: 0
    },
    [WPN_TYPE.MISSILE]: {
        id: WPN_TYPE.MISSILE,
        key: 'missile',
        name: 'MISSILE',
        label: '追蹤蜂群',
        color: '#3dff8c',
        desc: '自動索敵高爆飛彈，走位無壓力，Lv.10 覺醒無限蜂群。',
        unlockCost: 0
    },
    [WPN_TYPE.TESLA]: {
        id: WPN_TYPE.TESLA,
        key: 'tesla',
        name: 'TESLA',
        label: '電弧鎖鏈',
        color: '#c77dff',
        desc: '高壓連鎖閃電跳躍擊穿群敵，並附帶減速干擾，Lv.10 覺醒雷暴領域。',
        unlockCost: 250
    }
};

// 關卡星域主題（循環並持續增強）
const SECTOR_THEMES = [
    {
        name: 'SECTOR 01 // AZURE DRIFT',
        zhName: '湛藍漂流區',
        bgTop: '#020714',
        bgBottom: '#07142e',
        nebulaA: 'rgba(0, 180, 255, 0.14)',
        nebulaB: 'rgba(0, 255, 210, 0.08)',
        accent: '#00f2fe',
        grid: 'rgba(0, 242, 254, 0.05)',
        enemyColor: '#00f2fe'
    },
    {
        name: 'SECTOR 02 // VIOLET RIFT',
        zhName: '紫晶裂隙',
        bgTop: '#10031c',
        bgBottom: '#1c0629',
        nebulaA: 'rgba(210, 0, 255, 0.14)',
        nebulaB: 'rgba(80, 140, 255, 0.09)',
        accent: '#d946ef',
        grid: 'rgba(217, 70, 239, 0.05)',
        enemyColor: '#ff4df0'
    },
    {
        name: 'SECTOR 03 // EMERALD CORE',
        zhName: '翠綠反應爐',
        bgTop: '#021611',
        bgBottom: '#06261d',
        nebulaA: 'rgba(0, 255, 140, 0.12)',
        nebulaB: 'rgba(0, 200, 220, 0.08)',
        accent: '#10f5a0',
        grid: 'rgba(16, 245, 160, 0.05)',
        enemyColor: '#3dff8c'
    },
    {
        name: 'SECTOR 04 // CRIMSON FORGE',
        zhName: '赤紅熔爐',
        bgTop: '#1b0209',
        bgBottom: '#2d0611',
        nebulaA: 'rgba(255, 40, 80, 0.16)',
        nebulaB: 'rgba(255, 140, 30, 0.09)',
        accent: '#ff3366',
        grid: 'rgba(255, 51, 102, 0.05)',
        enemyColor: '#ff3366'
    },
    {
        name: 'SECTOR 05 // SOLAR ZENITH',
        zhName: '曜金天頂',
        bgTop: '#1a1102',
        bgBottom: '#2b1b04',
        nebulaA: 'rgba(255, 195, 0, 0.15)',
        nebulaB: 'rgba(255, 80, 40, 0.08)',
        accent: '#ffd000',
        grid: 'rgba(255, 208, 0, 0.05)',
        enemyColor: '#ffd000'
    }
];

const BOSS_POOL = [
    { name: 'TITAN OMEGA', zhName: '泰坦歐米茄', cType: 'boss1', color: '#ff3366', hp: 190 },
    { name: 'VOID SERAPHIM', zhName: '虛空熾天使', cType: 'boss2', color: '#00f2fe', hp: 270 },
    { name: 'CYBER LEVIATHAN', zhName: '賽博利維坦', cType: 'boss3', color: '#10f5a0', hp: 380 },
    { name: 'SYNTH DREADNOUGHT', zhName: '合成無畏艦', cType: 'boss4', color: '#e040fb', hp: 520 },
    { name: 'HOLOGRAPHIC OVERLORD', zhName: '全息霸主', cType: 'boss5', color: '#ffd000', hp: 680 }
];

const ENDLESS_BOSS_PREFIXES = ['OVERCLOCKED', 'APEX', 'ECLIPSE', 'SINGULARITY', 'NEMESIS', 'TRANSCENDENT'];

// 機庫永久升級項目
const HANGAR_ITEMS = {
    pulse: {
        id: 'pulse',
        category: 'drone',
        icon: '🔴',
        name: '脈衝火炮僚機',
        maxLevel: 5,
        baseCost: 80,
        costStep: 90,
        desc: '自動鎖定最近敵人高速射擊。',
        effectText: (lv) => lv <= 0 ? '未部署' : `傷害 ${ (lv * 0.55).toFixed(2) } / 冷卻 ${ Math.max(8, 34 - lv * 5) }f`
    },
    aegis: {
        id: 'aegis',
        category: 'drone',
        icon: '🛡️',
        name: '神盾防禦僚機',
        maxLevel: 5,
        baseCost: 90,
        costStep: 100,
        desc: '展開高能護盾連結並自動銷毀敵彈、灼傷貼身敵機。',
        effectText: (lv) => lv <= 0 ? '未部署' : `護盾半徑 ${ 34 + lv * 8 }px / 灼傷 ${ (0.8 * lv).toFixed(1) }`
    },
    collector: {
        id: 'collector',
        category: 'drone',
        icon: '🧲',
        name: '採集支援僚機',
        maxLevel: 5,
        baseCost: 80,
        costStep: 90,
        desc: '大範圍吸附星鑽與核心，並定時投送磁鐵或核彈。',
        effectText: (lv) => lv <= 0 ? '未部署' : `磁吸 ${ 360 + lv * 140 }px / 補給 ${ Math.max(12, 28 - lv * 3) }s`
    },
    hull: {
        id: 'hull',
        category: 'meta',
        icon: '❤️',
        name: '奈米裝甲核心',
        maxLevel: 5,
        baseCost: 100,
        costStep: 120,
        desc: '出擊時永久提升最大生命上限。',
        effectText: (lv) => `初始生命 +${lv}`
    },
    shield: {
        id: 'shield',
        category: 'meta',
        icon: '💠',
        name: '偏轉力場發生器',
        maxLevel: 4,
        baseCost: 140,
        costStep: 160,
        desc: '提供可自動充能的能量護盾，優先吸收一次傷害。',
        effectText: (lv) => lv <= 0 ? '未安裝' : `充能時間 ${ Math.max(8, 22 - lv * 3.5).toFixed(1) }s`
    },
    optics: {
        id: 'optics',
        category: 'meta',
        icon: '🎯',
        name: '量子暴擊瞄具',
        maxLevel: 5,
        baseCost: 110,
        costStep: 130,
        desc: '永久提升所有武器的暴擊率與傷害倍率。',
        effectText: (lv) => `暴擊率 +${lv * 6}%`
    },
    greed: {
        id: 'greed',
        category: 'meta',
        icon: '💎',
        name: '收割者晶片模組',
        maxLevel: 5,
        baseCost: 120,
        costStep: 140,
        desc: '提升敵人掉落量子晶片的數量與離線產能。',
        effectText: (lv) => `晶片收益 +${lv * 20}%`
    },
    thruster: {
        id: 'thruster',
        category: 'meta',
        icon: '⚡',
        name: '相位推進器',
        maxLevel: 5,
        baseCost: 90,
        costStep: 110,
        desc: '提升移動速度並縮短相位閃避 (Shift) 冷卻。',
        effectText: (lv) => `移速 +${lv * 6}% / 閃避冷卻 -${lv * 10}%`
    }
};

// Roguelike 局內升級卡牌池（支援稀有度與疊加協同）
const RARITY_META = {
    common: { label: 'STANDARD', color: '#45d9e8', weight: 1 },
    rare: { label: 'RARE', color: '#5b8cff', weight: 0.7 },
    epic: { label: 'EPIC', color: '#d946ef', weight: 0.45 },
    legendary: { label: 'APEX', color: '#ffd000', weight: 0.28 }
};

const UPGRADE_CARDS = [
    { id: 'up_wpn', title: '武器超頻', desc: '目前武器等級 +1（Lv.10 解鎖終極覺醒形態）', icon: '⬆️', rarity: 'epic' },
    { id: 'sw_spread', title: '散彈核心', desc: '切換為脈衝散彈，保留當前武器等級', icon: '🟡', rarity: 'rare' },
    { id: 'sw_laser', title: '雷射核心', desc: '切換為貫穿雷射，保留當前武器等級', icon: '🔵', rarity: 'rare' },
    { id: 'sw_missile', title: '導彈核心', desc: '切換為追蹤蜂群，保留當前武器等級', icon: '🟢', rarity: 'rare' },
    { id: 'sw_tesla', title: '電弧核心', desc: '切換為連鎖閃電，保留當前武器等級', icon: '🟣', rarity: 'rare' },
    { id: 'fire_rate', title: '射頻壓縮', desc: '所有武器發射頻率 +18%', icon: '⚡', rarity: 'common' },
    { id: 'dmg_up', title: '電漿增幅', desc: '所有武器與僚機傷害 +22%', icon: '🔥', rarity: 'rare' },
    { id: 'crit_up', title: '獵鷹鎖定', desc: '暴擊率 +12%、暴擊傷害 +25%', icon: '🎯', rarity: 'rare' },
    { id: 'explosive', title: '連鎖引爆', desc: '擊殺敵軍時觸發範圍等離子爆炸', icon: '💥', rarity: 'epic' },
    { id: 'heal', title: '裝甲修復', desc: '立即恢復 1 點生命並短暫無敵', icon: '❤️', rarity: 'common' },
    { id: 'hp_max', title: '反應堆擴展', desc: '最大生命 +1 並立即回復至滿血', icon: '🛡️', rarity: 'epic' },
    { id: 'shield_boost', title: '護盾矩陣', desc: '獲得/強化偏轉護盾，立即充能並縮短 20% 冷卻', icon: '💠', rarity: 'epic' },
    { id: 'magnet_up', title: '重力牽引', desc: '星鑽與核心磁吸半徑 +45%、經驗值 +15%', icon: '🧲', rarity: 'common' },
    { id: 'dash_up', title: '虛空滑步', desc: '閃避冷卻 -22%，閃避結束釋放小型震波', icon: '💨', rarity: 'rare' },
    { id: 'overdrive_up', title: '狂熱延長', desc: '大招充能速度 +30%，擦彈收益翻倍', icon: '🌟', rarity: 'legendary' },
    { id: 'wingman', title: '臨時護衛機', desc: '本局額外獲得 1 架自動鎖敵脈衝僚機', icon: '🤖', rarity: 'legendary' }
];

// 成就系統（Steam 成就風格）
const ACHIEVEMENTS = [
    { id: 'first_blood', icon: '💀', name: '初次狩獵', desc: '累計擊殺 10 架敵機', reward: 50, check: (s) => s.totalKills >= 10 },
    { id: 'hunter_500', icon: '⚔️', name: '軌道清道夫', desc: '累計擊殺 500 架敵機', reward: 200, check: (s) => s.totalKills >= 500 },
    { id: 'boss_slayer', icon: '👑', name: '泰坦終結者', desc: '首次擊敗任意 Boss', reward: 120, check: (s) => s.totalBossKills >= 1 },
    { id: 'stage_5', icon: '🚀', name: '天頂突破者', desc: '抵達第 5 關 (SOLAR ZENITH)', reward: 250, check: (s) => s.bestStage >= 5 },
    { id: 'stage_8', icon: '🌌', name: '無盡行者', desc: '抵達第 8 關', reward: 400, check: (s) => s.bestStage >= 8 },
    { id: 'combo_50', icon: '🔥', name: '狂熱收割', desc: '單局達成 50 連擊', reward: 120, check: (s) => s.bestCombo >= 50 },
    { id: 'combo_120', icon: '☄️', name: '虛空風暴', desc: '單局達成 120 連擊', reward: 280, check: (s) => s.bestCombo >= 120 },
    { id: 'graze_30', icon: '✨', name: '刀鋒舞者', desc: '累計擦彈 (Graze) 30 次', reward: 100, check: (s) => s.totalGraze >= 30 },
    { id: 'untouchable_boss', icon: '💎', name: '無傷斬王', desc: '無傷擊敗一隻 Boss', reward: 300, check: (s) => s.flawlessBoss >= 1 },
    { id: 'weapon_max', icon: '⚡', name: '終極覺醒', desc: '將任意武器升至 Lv.10 MAX', reward: 200, check: (s) => s.maxWeaponReached >= 10 },
    { id: 'score_50k', icon: '🏆', name: '星際傳說', desc: '單局得分突破 50,000', reward: 300, check: (s) => s.highScore >= 50000 },
    { id: 'engineer', icon: '🛠️', name: '首席機庫長', desc: '累計購買 5 次機庫永久升級', reward: 180, check: (s) => s.totalUpgradesBought >= 5 }
];

// 雙生武器協同進化（武器 Lv.6+ 且擁有對應被動強化時出現）
const SYNERGY_EVOLUTIONS = {
    [WPN_TYPE.SPREAD]: {
        id: 'evo_supernova',
        weaponType: WPN_TYPE.SPREAD,
        requiresPassive: 'fire_rate',
        minWeaponLevel: 6,
        icon: '☀️',
        title: 'SUPERNOVA 超新星',
        color: '#ffd000',
        desc: '【雙生進化】散彈進化為螺旋雙環超新星貫穿彈幕！'
    },
    [WPN_TYPE.LASER]: {
        id: 'evo_prism',
        weaponType: WPN_TYPE.LASER,
        requiresPassive: 'crit_up',
        minWeaponLevel: 6,
        icon: '🌈',
        title: 'PRISM 稜鏡殲滅',
        color: '#00f2fe',
        desc: '【雙生進化】雷射折射為三束全屏高暴擊稜鏡死光！'
    },
    [WPN_TYPE.MISSILE]: {
        id: 'evo_cataclysm',
        weaponType: WPN_TYPE.MISSILE,
        requiresPassive: 'explosive',
        minWeaponLevel: 6,
        icon: '☢️',
        title: 'CATACLYSM 災厄核彈',
        color: '#ff6b35',
        desc: '【雙生進化】飛彈命中必引發大型電漿核爆震波！'
    },
    [WPN_TYPE.TESLA]: {
        id: 'evo_tempest',
        weaponType: WPN_TYPE.TESLA,
        requiresPassive: 'overdrive_up',
        minWeaponLevel: 6,
        icon: '🌀',
        title: 'TEMPEST 風暴奇點',
        color: '#c77dff',
        desc: '【雙生進化】電弧倍增至 14 連鎖並觸發高壓磁暴！'
    }
};

function getTodaySeed() {
    const d = new Date();
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}${m}${day}`;
}

function createSeededRng(seedStr) {
    let a = parseInt(seedStr, 10) || 20260101;
    return function () {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// 難度與 Boss 門檻
function getNextBossThreshold(stage) {
    // 每關所需新增分數（使用累計 score 門檻）
    let total = 0;
    for (let s = 1; s <= stage; s++) {
        total += Math.floor(1400 + (s - 1) * 900 * Math.pow(1.12, s - 1));
    }
    return total;
}

function getDifficultyScale(stage, type = 'HP') {
    const s = Math.max(0, stage - 1);
    if (type === 'HP') return 1 + s * 0.42 + Math.pow(s, 1.45) * 0.08;
    if (type === 'SPEED') return Math.min(2.6, 1 + s * 0.09);
    if (type === 'FIRE_RATE') return Math.min(2.8, 1 + s * 0.11);
    return 1 + s * 0.12;
}

function getHangarItemCost(id, currentLevel) {
    const item = HANGAR_ITEMS[id];
    if (!item || currentLevel >= item.maxLevel) return 0;
    return item.baseCost + currentLevel * item.costStep;
}

function getSectorTheme(stage) {
    return SECTOR_THEMES[(Math.max(1, stage) - 1) % SECTOR_THEMES.length];
}
