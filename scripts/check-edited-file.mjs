#!/usr/bin/env node
/**
 * PostToolUse hook for Edit|Write: formats the edited file and lints it.
 *
 * Reads the hook payload from stdin. Exit code 2 sends stderr back to the agent.
 * Only paths covered by `npm run format:check` are touched, so Markdown (including
 * the profile README) is never rewritten. Knip needs the whole project and stays in CI.
 */

import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { json } from 'node:stream/consumers';
import { fileURLToPath } from 'node:url';

const FORMATTED =
  /^(src\/.+\.(astro|css|ts|js|mjs|json)|scripts\/[^/]+\.mjs|tests\/e2e\/[^/]+\.ts|tests\/unit\/[^/]+\.mjs|astro\.config\.mjs|playwright\.config\.ts|package\.json|\.prettierrc\.json|\.claude\/settings\.json)$/;
const LINTED = /^(src|scripts|tests)\/.+\.(ts|js|mjs)$/;

const root = process.env.CLAUDE_PROJECT_DIR ?? dirname(dirname(fileURLToPath(import.meta.url)));

/** Runs a tool from the project root; resolves to its output when it fails, else null. */
function failureOf(command, args) {
  return new Promise((done) => {
    execFile(command, args, { cwd: root }, (error, stdout, stderr) => {
      done(error ? `${stdout}${stderr}`.trim() || error.message : null);
    });
  });
}

const bin = (name) => join(root, 'node_modules', '.bin', name);

function fail(output) {
  console.error(output);
  process.exit(2);
}

const payload = await json(process.stdin);
const filePath = payload.tool_input?.file_path;
if (typeof filePath !== 'string') process.exit(0);

const absolute = resolve(root, filePath);
const file = relative(root, absolute).split(sep).join('/');
if (!FORMATTED.test(file) || !existsSync(absolute)) process.exit(0);

if (!existsSync(bin('prettier'))) fail('Dependencies are missing: run `npm ci`.');

const formatFailure = await failureOf(bin('prettier'), ['--write', file]);
if (formatFailure) fail(formatFailure);

if (LINTED.test(file)) {
  const linters = [failureOf(bin('depcruise'), ['--config', '.dependency-cruiser.cjs', file])];
  // Semgrep is an optional local install (`npm run security:semgrep:setup`); CI always runs it.
  const semgrep = join(root, '.tools', 'semgrep-venv', 'bin', 'semgrep');
  if (existsSync(semgrep)) {
    const options = ['--error', '--strict', '--quiet', '--metrics=off', '--disable-version-check'];
    linters.push(
      failureOf(semgrep, ['scan', '--config', '.semgrep/security.yml', ...options, file]),
    );
  }
  const failures = (await Promise.all(linters)).filter(Boolean);
  if (failures.length > 0) fail(failures.join('\n\n'));
}
