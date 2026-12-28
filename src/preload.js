'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('nexora', Object.freeze({
  execute: (command, payload = {}) => ipcRenderer.invoke('nexora:command', command, payload),
  onState: callback => { const listener=(_event,state)=>callback(state); ipcRenderer.on('nexora:state',listener); return ()=>ipcRenderer.removeListener('nexora:state',listener); },
  onNotice: callback => { const listener=(_event,notice)=>callback(notice); ipcRenderer.on('nexora:notice',listener); return ()=>ipcRenderer.removeListener('nexora:notice',listener); },
  onShortcut: callback => { const listener=(_event,command)=>callback(command); ipcRenderer.on('nexora:shortcut',listener); return ()=>ipcRenderer.removeListener('nexora:shortcut',listener); }
}));
