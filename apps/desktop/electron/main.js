const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

let serverProcess = null;
let serverUrl = null;

async function waitForHealth(url, maxAttempts = 50, delayMs = 200) {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const res = await fetch(`${url}/api/v1/health`);
      if (res.ok) return true;
    } catch {
      // server not ready yet
    }
    await new Promise((r) => setTimeout(r, delayMs));
  }
  return false;
}

function startServerSidecar() {
  return new Promise((resolve, reject) => {
    // Find the built cosmos-server binary
    const possiblePaths = [
      path.join(__dirname, '../../../tmp/cosmos-server'),
      path.join(__dirname, '../../../cosmos-server'),
      path.join(__dirname, '../../../../tmp/cosmos-server'),
      '/tmp/cosmos-server',
    ];
    const serverBin = possiblePaths.find((p) => {
      try {
        return require('fs').existsSync(p) && require('fs').statSync(p).isFile();
      } catch { return false; }
    });

    if (!serverBin) {
      reject(new Error('cosmos-server binary not found'));
      return;
    }

    const port = 0; // ephemeral port
    serverProcess = spawn(serverBin, [], {
      env: {
        ...process.env,
        COSMOS_PORT: String(port),
        COSMOS_DATA_DIR: process.env.COSMOS_DATA_DIR || path.join(__dirname, '../../../.cosmos-data'),
        COSMOS_WEB_DIST: path.join(__dirname, '../../../frontend/dist'),
        COSMOS_PUBLIC_ORIGIN: 'http://127.0.0.1',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    serverProcess.stdout.on('data', (data) => {
      const text = data.toString();
      const match = text.match(/COSMOS_SERVER_URL=http:\/\/([^\s]+)/);
      if (match) {
        serverUrl = `http://${match[1]}`;
        resolve(serverUrl);
      }
    });

    serverProcess.stderr.on('data', (data) => {
      // ignore stderr noise
    });

    serverProcess.on('error', (err) => {
      reject(err);
    });

    serverProcess.on('exit', (code) => {
      serverProcess = null;
      if (code !== 0 && code !== null) {
        console.error(`cosmos-server exited with code ${code}`);
      }
    });
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 860,
    minHeight: 560,
    title: 'Cosmos Desktop',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  // Load live Cosmos Blood server URL when provided; auto-start sidecar if unset
  (async () => {
    if (process.env.COSMOS_SERVER_URL) {
      win.loadURL(process.env.COSMOS_SERVER_URL);
    } else {
      try {
        await startServerSidecar();
        if (serverUrl) {
          const healthy = await waitForHealth(serverUrl);
          if (healthy) {
            win.loadURL(serverUrl);
          } else {
            const frontendDist = path.join(__dirname, '../../../frontend/dist/index.html');
            win.loadFile(frontendDist);
          }
        } else {
          const frontendDist = path.join(__dirname, '../../../frontend/dist/index.html');
          win.loadFile(frontendDist);
        }
      } catch {
        const frontendDist = path.join(__dirname, '../../../frontend/dist/index.html');
        win.loadFile(frontendDist);
      }
    }
  })();

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    win.webContents.openDevTools();
  }

  return win;
}

app.whenReady().then(() => {
  const win = createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (serverProcess) {
    try { serverProcess.kill('SIGTERM'); } catch { }
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  if (serverProcess) {
    try { serverProcess.kill('SIGTERM'); } catch { }
  }
});

// IPC: report desktop app info to renderer
ipcMain.handle('desktop-get-info', () => {
  return {
    appName: 'Cosmos Desktop',
    version: app.getVersion(),
    platform: process.platform,
    arch: process.arch,
  };
});

// IPC: request window controls
ipcMain.handle('desktop-window-action', (event, action) => {
  const win = BrowserWindow.getFocusedWindow();
  if (!win) return { success: false };
  switch (action) {
    case 'minimize': win.minimize(); return { success: true };
    case 'maximize': win.isMaximized() ? win.unmaximize() : win.maximize(); return { success: true };
    case 'close': win.close(); return { success: true };
    default: return { success: false };
  }
});