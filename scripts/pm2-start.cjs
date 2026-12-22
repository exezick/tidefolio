const pm2 = require('pm2');
const { spawn } = require('node:child_process');
const net = require('node:net');
const config = require('../ecosystem.config.js');
process.chdir(config.apps[0].cwd);
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const call = (method, ...args) => new Promise((resolve, reject) => pm2[method](...args, (error, result) => error ? reject(error) : resolve(result)));
async function main() {
  await call('connect');
  try {
    const list = await call('list');
    for (const app of config.apps) {
      const existing = list.find(p => p.name === app.name);
      if (!existing) await call('start', app);
      else if (existing.pm2_env.status !== 'online') await call('restart', app.name);
    }
    await call('dump');
  } finally { pm2.disconnect(); }
  // Open the dashboard only once the app and database respond.
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      const response = await fetch('http://127.0.0.1:3002/api/positions', { signal: AbortSignal.timeout(5000) });
      if (response.ok && Array.isArray(await response.json())) {
        if (process.platform === 'win32') spawn('explorer.exe', ['http://localhost:3002/dashboard'], { windowsHide: true, stdio: 'ignore' }).unref();
        return;
      }
    } catch {}
    await pause(3000);
  }
  console.error('Tidefolio started under PM2; dashboard is not ready. Check MySQL and PM2 logs.');
}
// Prevent simultaneous sign-in launchers; PM2 owns the long-running processes.
const lock = net.createServer(socket => socket.destroy());
lock.once('error', () => process.exit(1));
lock.listen(43002, '127.0.0.1', () => main().catch(error => {
  console.error(error.message); process.exitCode = 1;
}).finally(() => lock.close()));
