/** @jest-environment node */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('the recording a parity run compares with', () => {
  let recording: string;

  beforeEach(() => {
    recording = mkdtempSync(join(tmpdir(), 'parity-recording-'));
  });

  afterEach(() => rmSync(recording, { recursive: true, force: true }));

  function describeRecording() {
    const { stdout, stderr } = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `import { describeRecording } from './tests/parity/recording.mjs';
        console.log(describeRecording());`,
      ],
      { env: { ...process.env, PARITY_DIR: recording }, encoding: 'utf8' },
    );
    return stdout + stderr;
  }

  it('is named by its commit', () => {
    mkdirSync(join(recording, 'data'));
    writeFileSync(
      join(recording, 'recording.json'),
      JSON.stringify({
        commit: '0123456789abcdef',
        subject: 'feat: x',
        recordedAt: '2026-01-02',
      }),
    );

    expect(describeRecording()).toContain(
      'Comparing with 012345678 "feat: x", recorded 2026-01-02.',
    );
  });

  it('is required, with the command that makes one', () => {
    expect(describeRecording()).toMatch(
      /No parity recording in .*Run `pnpm parity:record` first/,
    );
  });
});
