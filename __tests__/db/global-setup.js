import { execFileSync } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';

const IMAGE =
  'postgres:18.7-alpine@sha256:8b91ad9fee480dd9c050dd82285299bd6922db2a7cf19afb00fdb936ec561ce5';

const docker = (...args) =>
  execFileSync('docker', args, { encoding: 'utf8', stdio: 'pipe' }).trim();

async function waitUntilReadyOverTcp(container) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      docker('exec', container, 'pg_isready', '--host', '127.0.0.1');
      return;
    } catch (error) {
      if (attempt === 60) throw error;
      await setTimeout(250);
    }
  }
}

export default async function globalSetup() {
  const container = docker(
    'run',
    '--rm',
    '--detach',
    '--tmpfs',
    '/var/lib/postgresql',
    '--env',
    'POSTGRES_PASSWORD=test',
    '--publish',
    '127.0.0.1::5432',
    IMAGE,
  );
  globalThis.stopDatabase = () => docker('stop', '--time', '1', container);

  try {
    await waitUntilReadyOverTcp(container);

    const address = docker('port', container, '5432/tcp');
    process.env.DATABASE_URL = `postgres://postgres:test@${address}/postgres`;
    execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
      encoding: 'utf8',
      stdio: 'pipe',
    });
  } catch (error) {
    globalThis.stopDatabase();
    throw error;
  }
}
