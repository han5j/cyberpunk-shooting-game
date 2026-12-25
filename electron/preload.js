const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    setMiniMode: (enabled) => ipcRenderer.send('app:set-mini-mode', Boolean(enabled))
});

contextBridge.exposeInMainWorld('steamAPI', {
    saveCloud: (data) => ipcRenderer.invoke('steam:save-cloud', data),
    unlockAchievement: (achId) => ipcRenderer.invoke('steam:unlock-achievement', achId)
});
