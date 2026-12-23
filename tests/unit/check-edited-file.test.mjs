import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { text } from 'node:stream/consumers';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
let project;

/** Writes the file in a throwaway project and runs the hook as the agent would. */
async function edit(file, content) {
  const path = join(project, file);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
  const hook = spawn(process.execPath, [join(repo, 'scripts', 'check-edited-file.mjs')], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: project },
  });
  hook.stdin.end(JSON.stringify({ tool_name: 'Write', tool_input: { file_path: path } }));
  const [stderr, code] = await Promise.all([
    text(hook.stderr),
    new Promise((done) => hook.on('close', done)),
  ]);
  return { code, stderr, content: await readFile(path, 'utf8') };
}

describe('hook for edited files', { concurrency: true }, () => {
  before(async () => {
    project = await mkdtemp(join(tmpdir(), 'edited-file-'));
    await symlink(join(repo, 'node_modules'), join(project, 'node_modules'));
    for (const config of ['.prettierrc.json', '.dependency-cruiser.cjs', 'tsconfig.json']) {
      await copyFile(join(repo, config), join(project, config));
    }
  });

  after(() => rm(project, { recursive: true, force: true }));

  it('formats an edited script and passes when lint is clean', async () => {
    const result = await edit('src/lib/clean.ts', 'export const a = "b"');
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.content, "export const a = 'b';\n");
  });

  it('formats Astro components', async () => {
    const result = await edit('src/components/Card.astro', '<p   class="a">Oi</p>');
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.content, '<p class="a">Oi</p>\n');
  });

  it('reports a dependency rule violation to the agent', async () => {
    const result = await edit('src/lib/broken.ts', "import './missing';\n");
    assert.equal(result.code, 2);
    assert.match(result.stderr, /no-unresolved/);
  });

  it('reports a syntax error to the agent', async () => {
    const result = await edit('scripts/syntax.mjs', 'const = ;\n');
    assert.equal(result.code, 2);
    assert.match(result.stderr, /SyntaxError/);
  });

  it('leaves the profile README untouched', async () => {
    const result = await edit('README.md', '*  item\n');
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.content, '*  item\n');
  });
});
