const { contextBridge } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
  version: process.version,
  isElectron: true,
  
  // Add more APIs here as needed for desktop-specific functionality
  showSaveDialog: () => {
    // TODO: Implement save dialog for exports
  },
  
  showOpenDialog: () => {
    // TODO: Implement open dialog for imports
  }
});

// Security: Remove Node.js access from renderer
delete global.require;
delete global.exports;
delete global.module;
delete global.__dirname;
delete global.__filename;
delete global.global;
delete global.Buffer;
delete global.process;