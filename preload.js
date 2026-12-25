const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desk', {
  load: () => ipcRenderer.invoke('load'),
  save: (kind, meta, objects) => ipcRenderer.invoke('save', kind, meta, objects),
});
