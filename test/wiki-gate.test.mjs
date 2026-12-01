// Runs kit/.claude/hooks/wiki-gate.mjs against real git repos in a temp folder.
// Exit 0 lets the Bash command run; exit 2 blocks it and sends stderr to Claude.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const hook = join(dirname(fileURLToPath(import.meta.url)), "../kit/.claude/hooks/wiki-gate.mjs");

// A repo with one commit; `staged` files are written and added, `changed` files are
// tracked files edited but not staged.
function repo({ staged = [], changed = [] } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "wiki-gate-"));
  const git = (args) => execSync(`git ${args}`, { cwd: dir, stdio: "pipe" });
  const write = (file, text) => {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
  };
  git("init -q");
  git("config core.autocrlf false");
  git("config user.name test");
  git("config user.email test@example.com");
  write("src/app.js", "export const a = 1;\n");
  git("add -A");
  git("commit -qm init");
  for (const file of changed) write(file, "export const a = 2;\n");
  for (const file of staged) {
    write(file, "node_modules\n");
    git(`add ${file}`);
  }
  return dir;
}

function run(dir, command) {
  const result = spawnSync("node", [hook], {
    cwd: dir,
    input: JSON.stringify({ tool_input: { command } }),
    encoding: "utf8",
  });
  return { status: result.status, stderr: result.stderr };
}

const cases = [
  ["not a commit", {}, "git status", 0],
  ['"commit" inside another git command', {}, "git log --grep commit", 0],
  ['"git commit" inside a string', { staged: ["src/b.js"] }, 'echo "git commit"', 0],
  ["git commit-tree", { staged: ["src/b.js"] }, "git commit-tree HEAD^{tree} -m x", 0],
  ["nothing staged", {}, 'git commit -m "x"', 0],
  ["code staged, no wiki", { staged: ["src/b.js"] }, 'git commit -m "x"', 2],
  ["code and wiki staged", { staged: ["src/b.js", "docs/wiki/log.md"] }, 'git commit -m "x"', 0],
  ["wiki staged in the same command", { staged: ["src/b.js"] }, 'git add docs/wiki && git commit -m "x"', 0],
  ["only .gitignore", { staged: [".gitignore"] }, 'git commit -m "x"', 0],
  ["only a lockfile", { staged: ["package-lock.json"] }, 'git commit -m "x"', 0],
  ["git -C with code staged", { staged: ["src/b.js"] }, 'git -C . commit -m "x"', 2],
  ["git -c option with code staged", { staged: ["src/b.js"] }, 'git -c user.name=x commit -m "x"', 2],
  ["commit -am with an unstaged change", { changed: ["src/app.js"] }, 'git commit -am "x"', 2],
  ["commit -m without -a ignores unstaged changes", { changed: ["src/app.js"] }, 'git commit -m "x"', 0],
];

for (const [name, setup, command, want] of cases) {
  test(`${name}: ${command} -> exit ${want}`, () => {
    const dir = repo(setup);
    try {
      const { status, stderr } = run(dir, command);
      assert.equal(status, want);
      if (want === 2) assert.match(stderr, /^wiki-gate:/m);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}
