/**
 * 虛空收割者：天頂突擊 - Void Harvester
 * 安全存檔、離線收益、成就檢查、設定管理
 */

const SAVE_KEY = 'cyberpunk_save';

function createDefaultSave() {
    return {
        version: GAME_VERSION,
        quantumChips: 0,
        maxStage: 1,
        lastOffline: Date.now(),
        drones: { pulse: 0, aegis: 0, collector: 0 },
        activeDrones: { pulse: true, aegis: true, collector: true },
        meta: { hull: 0, shield: 0, optics: 0, greed: 0, thruster: 0 },
        unlockedWeapons: { spread: true, laser: true, missile: true, tesla: false },
        preferredWeapon: WPN_TYPE.SPREAD,
        achievements: {},
        dailyBest: {},
        stats: {
            highScore: 0,
            bestStage: 1,
            bestCombo: 0,
            totalKills: 0,
            totalBossKills: 0,
            totalGraze: 0,
            totalRuns: 0,
            totalUpgradesBought: 0,
            flawlessBoss: 0,
            maxWeaponReached: 1,
            totalPlaySeconds: 0
        },
        settings: {
            lang: 'zh-TW',
            musicMode: 'synthwave', // 'synthwave' | 'lofi' | 'off'
            musicVol: 0.45,
            sfxVol: 0.7,
            screenShake: true,
            controlMode: 'hybrid', // 'hybrid' | 'keyboard' | 'mouse'
            showDamageNumbers: true,
            crtOverlay: true
        }
    };
}

function loadSaveData() {
    let raw = null;
    try {
        raw = JSON.parse(localStorage.getItem(SAVE_KEY));
    } catch (e) {
        raw = null;
    }
    const def = createDefaultSave();
    if (!raw || typeof raw !== 'object') return def;

    return {
        ...def,
        ...raw,
        version: GAME_VERSION,
        quantumChips: Number.isFinite(raw.quantumChips) ? Math.max(0, Math.floor(raw.quantumChips)) : 0,
        maxStage: Number.isFinite(raw.maxStage) ? Math.max(1, Math.floor(raw.maxStage)) : 1,
        lastOffline: Number.isFinite(raw.lastOffline) ? raw.lastOffline : Date.now(),
        drones: { ...def.drones, ...(raw.drones || {}) },
        activeDrones: { ...def.activeDrones, ...(raw.activeDrones || {}) },
        meta: { ...def.meta, ...(raw.meta || {}) },
        unlockedWeapons: { ...def.unlockedWeapons, ...(raw.unlockedWeapons || {}) },
        preferredWeapon: typeof raw.preferredWeapon === 'number' ? raw.preferredWeapon : WPN_TYPE.SPREAD,
        achievements: { ...(raw.achievements || {}) },
        dailyBest: { ...(raw.dailyBest || {}) },
        stats: { ...def.stats, ...(raw.stats || {}) },
        settings: { ...def.settings, ...(raw.settings || {}) }
    };
}

const StorageManager = {
    data: loadSaveData(),

    save(currentStage = 1) {
        this.data.maxStage = Math.max(this.data.maxStage, this.data.stats.bestStage, currentStage);
        this.data.stats.bestStage = Math.max(this.data.stats.bestStage, this.data.maxStage);
        this.data.lastOffline = Date.now();
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
        } catch (e) {
            // 忽略隱私視窗配額異常
        }
    },

    consumeOfflineIncome() {
        const now = Date.now();
        const diffMs = Math.max(0, now - this.data.lastOffline);
        const diffHours = Math.min(24, diffMs / (1000 * 60 * 60)); // 上限 24 小時防止異常暴衝
        this.data.lastOffline = now;
        if (diffHours < 0.05 || this.data.maxStage < 1 || this.data.stats.totalRuns < 1) {
            return null;
        }
        const greedMult = 1 + (this.data.meta.greed || 0) * 0.2;
        const droneBonus = (this.data.drones.collector || 0) * 10;
        const income = Math.floor(diffHours * (this.data.maxStage * 22 + droneBonus) * greedMult);
        if (income <= 0) return null;
        this.data.quantumChips += income;
        this.save(this.data.maxStage);
        return { hours: diffHours, income };
    },

    checkAchievements(onUnlock) {
        const newlyUnlocked = [];
        for (const ach of ACHIEVEMENTS) {
            if (this.data.achievements[ach.id]) continue;
            if (ach.check(this.data.stats)) {
                this.data.achievements[ach.id] = Date.now();
                this.data.quantumChips += ach.reward;
                newlyUnlocked.push(ach);
                if (typeof onUnlock === 'function') onUnlock(ach);
            }
        }
        if (newlyUnlocked.length > 0) this.save(this.data.maxStage);
        return newlyUnlocked;
    },

    resetAll() {
        this.data = createDefaultSave();
        this.save(1);
    }
};
