const path = require('node:path');
const common = {
  cwd: __dirname,
  interpreter: process.execPath,
  instances: 1,
  exec_mode: 'fork',
  autorestart: true,
  restart_delay: 5000,
  time: true,
  env: { NODE_ENV: 'production' },
};
module.exports = { apps: [
  { ...common, name: 'tidefolio-web', script: require.resolve('next/dist/bin/next'), args: 'start -H 127.0.0.1 -p 3002' },
  { ...common, name: 'tidefolio-worker', script: path.join(__dirname, 'src/workers/index.ts'), node_args: '--import tsx' },
] };
