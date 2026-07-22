import chalk from 'chalk';
import { setTimeout as sleep } from 'timers/promises';

const SPINNER = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

const FAKE_LOGS = [
  '$ pnpm install',
  'Scope: all 4 workspace projects',
  'Lockfile is up to date, resolution step is skipped',
  'Packages: +187',
  '++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++',
  'Progress: resolved 187, reused 183, downloaded 0, added 12',
  'Progress: resolved 187, reused 183, downloaded 0, added 48',
  'Progress: resolved 187, reused 183, downloaded 0, added 93',
  'Progress: resolved 187, reused 183, downloaded 0, added 187, done',
  '',
  '$ pnpm build',
  '> app-web@2.9.4 build /workspace/web',
  '> vite build && tsc -b',
  'vite v7.2.1 building for production。',
  '✓ 1254 modules transformed.',
  'dist/index.html                        0.73 kB │ gzip:   0.41 kB',
  'dist/assets/index-H4x8k2a.css        48.11 kB │ gzip:   8.35 kB',
  'dist/assets/index-p7L9azQx.js       612.23 kB │ gzip: 184.44 kB',
  '✓ built in 4.92s',
  '',
  '$ pnpm test --runInBand',
  'PASS packages/core/src/__tests__/order.service.test.ts',
  'PASS packages/api/src/__tests__/auth.guard.test.ts',
  'PASS packages/web/src/__tests__/settings.form.test.tsx',
  'Test Suites: 24 passed, 24 total',
  'Tests:       143 passed, 143 total',
  '',
  '$ docker compose up -d redis postgres',
  '[+] Running 3/3',
  ' ✔ Container local-redis      Healthy',
  ' ✔ Container local-postgres   Healthy',
  ' ✔ Network local_default      Created',
];

function footer(frame) {
  return `${chalk.gray(SPINNER[frame % SPINNER.length])} ${chalk.gray('watching src/** for changes  |  press any key to exit boss mode')}`;
}

async function waitForAnyKey() {
  return new Promise(resolve => {
    const stdin = process.stdin;
    const wasRaw = Boolean(stdin.isRaw);
    const onData = chunk => {
      const value = String(chunk);
      if (!value) return;
      cleanup();
      resolve();
    };
    const cleanup = () => {
      stdin.off('data', onData);
      if (stdin.isTTY) stdin.setRawMode(wasRaw);
      stdin.pause();
    };

    if (stdin.isTTY) stdin.setRawMode(true);
    stdin.resume();
    stdin.on('data', onData);
  });
}

export async function showBossMode() {
  console.clear();
  console.log(chalk.green('$ cd ~/workspace/enterprise-dashboard'));
  console.log(chalk.green('$ git pull --rebase'));
  console.log('Already up to date.');
  console.log();

  for (let i = 0; i < FAKE_LOGS.length; i += 1) {
    console.log(FAKE_LOGS[i]);
    await sleep(80 + (i % 4) * 40);
  }

  console.log();
  let stopped = false;
  const waiter = waitForAnyKey().then(() => { stopped = true; });
  let frame = 0;

  while (!stopped) {
    process.stdout.write(`\r${footer(frame)}   `);
    await sleep(120);
    frame += 1;
    if (frame % 30 === 0) {
      process.stdout.write('\n');
      console.log(chalk.gray(`[${new Date().toLocaleTimeString('zh-CN', { hour12: false })}] incremental rebuild complete in ${((frame % 7) + 1)}.${frame % 10}s`));
    }
  }

  await waiter;
  process.stdout.write('\n');
}
