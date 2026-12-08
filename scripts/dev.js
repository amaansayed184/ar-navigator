// Starts the Expo dev server with the Windows-safe settings (see graceful-fs-preload.js and
// metro.config.js). Usage: npm run dev [-- --tunnel]
const { spawnSync } = require('child_process');
const path = require('path');

// forward slashes: backslashes inside NODE_OPTIONS quotes are treated as escapes
const preload = path.join(__dirname, 'graceful-fs-preload.js').split(path.sep).join('/');
const env = {
  ...process.env,
  NODE_OPTIONS: [process.env.NODE_OPTIONS, `--require "${preload}"`].filter(Boolean).join(' '),
  METRO_NO_FILE_CACHE: '1',
};
const mode = process.argv.includes('--tunnel') ? '--tunnel' : '--lan';
const r = spawnSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['expo', 'start', mode, '--port', '8082', '--clear', '--max-workers', '2'],
  { stdio: 'inherit', env, shell: process.platform === 'win32' },
);
process.exit(r.status ?? 1);
