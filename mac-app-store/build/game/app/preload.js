// What the game's menu may ask the program for (the entries Levels and Quit).
const {contextBridge, ipcRenderer} = require('electron');
// levels: the floors reached so far. floors: all of them, from the ground up, for a friend's code (core/coop/play.js)
const {reached, all} = ipcRenderer.sendSync('levels');
contextBridge.exposeInMainWorld('desktop', {quit: () => ipcRenderer.send('quit'), levels: reached, floors: all});
