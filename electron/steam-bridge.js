/**
 * Steamworks.js 選用整合橋接器
 * 若在未安裝 steamworks.js 或無 Steam Client 環境下執行，自動安全降級為 no-op。
 */

const fs = require('fs');
const path = require('path');

let steamClient = null;
const CLOUD_FILE = 'void_harvester_save.json';

function initSteam() {
    try {
        const steamworks = require('steamworks.js');
        const appIdPath = path.join(__dirname, '..', 'steam_appid.txt');
        const appId = fs.existsSync(appIdPath)
            ? parseInt(fs.readFileSync(appIdPath, 'utf8').trim(), 10)
            : 480; // Spacewar 測試 AppID，正式上架請改為自己的 Steam AppID
        steamClient = steamworks.init(appId);
        console.log(`[Steam] Initialized as ${steamClient.localplayer.getName()}`);
        return true;
    } catch (_err) {
        steamClient = null;
        console.log('[Steam] Running in standalone offline mode.');
        return false;
    }
}

function saveCloudData(data) {
    if (!steamClient || !steamClient.cloud) return false;
    try {
        steamClient.cloud.writeFile(CLOUD_FILE, JSON.stringify(data));
        return true;
    } catch (_err) {
        return false;
    }
}

function unlockSteamAchievement(achId) {
    if (!steamClient || !steamClient.achievement) return false;
    try {
        return steamClient.achievement.activate(String(achId));
    } catch (_err) {
        return false;
    }
}

module.exports = { initSteam, saveCloudData, unlockSteamAchievement };
