// Compendio della Forgia per PC: apre l'app in una finestra propria, anche senza internet
const { app, BrowserWindow, protocol, net, shell, session } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, 'app');
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }
]);

function createWindow() {
  const win = new BrowserWindow({
    width: 1320, height: 880, minWidth: 380, minHeight: 500,
    title: 'Compendio della Forgia', icon: path.join(ROOT, 'icon-512.png'),
    autoHideMenuBar: true, backgroundColor: '#E8EDF2',
    webPreferences: { contextIsolation: true, sandbox: true }
  });
  // i link esterni si aprono nel browser
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.loadURL('app://compendio/index.html');
}

app.whenReady().then(async () => {
  // i file sono già nel programma: niente service worker né cache del browser, così ogni installazione nuova si vede subito
  // (localStorage e IndexedDB, cioè mappe, party e schede, restano)
  try { await session.defaultSession.clearStorageData({ storages: ['serviceworkers', 'cachestorage'] }); } catch (e) {}
  try { await session.defaultSession.clearCache(); } catch (e) {}
  protocol.handle('app', req => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname);
    if (p === '/' || p === '') p = '/index.html';
    const file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT)) return new Response('Accesso negato', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
