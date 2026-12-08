// Preloaded into the Metro dev server (see scripts/dev.js). On Windows, Metro's bursts of
// parallel file reads exceed the process's open-file limit ("EMFILE: too many open files") and
// kill the server. Two layers fix that:
//  1. graceful-fs queues and retries the callback-based fs API;
//  2. the promise API (fs.promises / fs/promises), which graceful-fs does not cover and which
//     Metro uses for source reads, gets a concurrency cap plus a retry on EMFILE.
const fs = require('fs');
require('graceful-fs').gracefulify(fs);

const fsp = fs.promises; // the same object as require('fs/promises')
const MAX_CONCURRENT = 128;
let active = 0;
const waiting = [];

function limited(name) {
  const original = fsp[name].bind(fsp);
  fsp[name] = async function (...args) {
    while (active >= MAX_CONCURRENT) await new Promise((resolve) => waiting.push(resolve));
    active++;
    try {
      for (let attempt = 0; ; attempt++) {
        try {
          return await original(...args);
        } catch (error) {
          if (error && error.code === 'EMFILE' && attempt < 60) {
            await new Promise((resolve) => setTimeout(resolve, 20 + attempt * 10));
            continue;
          }
          throw error;
        }
      }
    } finally {
      active--;
      const next = waiting.shift();
      if (next) next();
    }
  };
}

['open', 'readFile', 'writeFile', 'readdir', 'copyFile'].forEach(limited);
