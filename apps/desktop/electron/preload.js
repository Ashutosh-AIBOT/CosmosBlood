const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('cosmosDesktop', {
  getInfo: () => ipcRenderer.invoke('desktop-get-info'),
  windowAction: (action) => ipcRenderer.invoke('desktop-window-action', action),
  onAppReady: (callback) => {
    ipcRenderer.on('app-ready', callback);
  },
});