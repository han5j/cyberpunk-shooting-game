/**
 * Void Harvester - Electron Desktop Wrapper (Steam Ready)
 * 支援 F11 全螢幕與 M 鍵「右下角置頂透明小窗伴隨模式」
 */

const { app, BrowserWindow, ipcMain, screen } = require('electron');
const path = require('path');
const { initSteam, saveCloudData, unlockSteamAchievement } = require('./steam-bridge');

let mainWindow = null;
let normalBounds = { width: 1280, height: 800 };

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 340,
        minHeight: 500,
        backgroundColor: '#020714',
        title: 'Void Harvester',
        autoHideMenuBar: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
        }
    });

    mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));

    // F11 全螢幕切換
    mainWindow.webContents.on('before-input-event', (event, input) => {
        if (input.type === 'keyDown' && input.key === 'F11') {
            mainWindow.setFullScreen(!mainWindow.isFullScreen());
            event.preventDefault();
        }
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

ipcMain.on('app:set-mini-mode', (_event, enabled) => {
    if (!mainWindow) return;
    if (enabled) {
        if (!mainWindow.isFullScreen()) {
            normalBounds = mainWindow.getBounds();
        } else {
            mainWindow.setFullScreen(false);
        }
        const display = screen.getPrimaryDisplay().workArea;
        const w = 360;
        const h = 520;
        mainWindow.setAlwaysOnTop(true, 'floating');
        mainWindow.setResizable(false);
        mainWindow.setBounds({
            x: display.x + display.width - w - 18,
            y: display.y + display.height - h - 18,
            width: w,
            height: h
        });
    } else {
        mainWindow.setAlwaysOnTop(false);
        mainWindow.setResizable(true);
        mainWindow.setBounds(normalBounds);
        mainWindow.center();
    }
});

ipcMain.handle('steam:save-cloud', (_event, payload) => {
    return saveCloudData(payload);
});

ipcMain.handle('steam:unlock-achievement', (_event, achId) => {
    return unlockSteamAchievement(achId);
});

app.whenReady().then(() => {
    initSteam();
    createWindow();
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
