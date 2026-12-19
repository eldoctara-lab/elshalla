// The page was written for the phone (window.Android). This shim gives the same object
// on the desktop, backed by Electron IPC, so the exact same UI runs here.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

let INFO = null, PIN = '', UPLOAD = '';
try {
  INFO = ipcRenderer.sendSync('info-sync');
  PIN = ipcRenderer.sendSync('pin-sync');
  UPLOAD = ipcRenderer.sendSync('upload-url-sync');
} catch (e) { }

const bridge = {
  isDesktop: true,
  apkInfo: n => ipcRenderer.invoke('apk-info', String(n || '')),
  cancelSend: () => ipcRenderer.send('cancel-send'),
  sendFiles: (url, files) => ipcRenderer.invoke('send-files', { url: String(url || ''), files: files || [] }),
  checkUpdate: () => ipcRenderer.invoke('check-update'),
  openExternal: u => ipcRenderer.invoke('open-external', String(u || '')),
  showInFolder: n => ipcRenderer.sendSync('show-in-folder', String(n || '')),
  addApps: () => undefined,
  addClipboardText: () => undefined,
  addMedia: () => undefined,
  askCamera: () => undefined,
  askMediaPermission: () => undefined,
  askPermission: () => undefined,
  checkUpdateNow: () => ipcRenderer.invoke('check-update'),
  clearTemp: () => undefined,
  copyText: t => ipcRenderer.sendSync("copy-sync", String(t || "")),
  openDoc: n => ipcRenderer.sendSync("open-doc-sync", String(n || "")),
  discover: () => ipcRenderer.send('discover'),
  exportBackup: () => undefined,
  forgetDevice: () => undefined,
  getProfile: () => JSON.stringify({ name: '', device: '' }),
  getSettings: () => { let s = {}; try { s = JSON.parse(ipcRenderer.sendSync('settings-sync') || '{}'); } catch (e) { } return JSON.stringify(Object.assign({ chunkMB: 4, theme: 'dark', fontScale: 1, palette: 'navy', workers: 12, name: '' }, s, { pin: PIN })); },
  hotspotState: () => JSON.stringify({ on: false, ssid: '', pass: '', ip: '', supported: false }),
  importBackup: () => undefined,
  incoming: () => undefined,
  info: () => JSON.stringify(INFO || {}),
  installApks: () => undefined,
  installUpdate: () => undefined,
  listApps: () => '[]',
  listAppsAsync: () => { setTimeout(() => window.onAppsLoaded && window.onAppsLoaded('[]'), 20); },
  mediaPage: () => undefined,
  mediaPageAsync: () => { },
  openAppSettings: () => undefined,
  openInstallSettings: () => undefined,
  permissionsState: () => '[]',
  pickFiles: () => { const r = ipcRenderer.sendSync("pick-sync"); return r; },
  pickFilesOf: () => { const r = ipcRenderer.sendSync("pick-sync"); return r; },
  pickFolder: () => { const r = ipcRenderer.sendSync("pickfolder-sync"); return r; },
  pickProfilePhoto: () => undefined,
  pickSaveDir: () => undefined,
  pin: () => PIN,
  removeApp: () => undefined,
  removeFile: () => undefined,
  resend: () => undefined,
  resetApp: () => undefined,
  resetSaveDir: () => undefined,
  rotatePin: () => undefined,
  saveFile: () => undefined,
  saveFileC: () => undefined,
  sendTo: () => undefined,
  setAdBar: () => undefined,
  setPinTtl: () => undefined,
  setProfile: () => undefined,
  setSetting: (k, v) => ipcRenderer.send('setting-set', String(k || ''), String(v == null ? '' : v)),
  setVisible: () => undefined,
  showAdLog: () => undefined,
  startHotspot: () => undefined,
  stats: () => JSON.stringify({ transfers: 0, bytes: 0, avg: 0, day: 0, week: 0, trusted: 0, history: [] }),
  stopHotspot: () => undefined,
  takeShared: () => 0,
  trustedDevices: () => '[]',
  uploadUrl: () => UPLOAD
};

contextBridge.exposeInMainWorld('Android', bridge);
