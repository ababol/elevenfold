// What the game's menu may ask the program for (the entries Levels and Quit).
const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('desktop', {quit: () => ipcRenderer.send('quit'), levels: ipcRenderer.sendSync('levels')});
