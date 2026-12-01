// Claude Code PreToolUse hook: a git commit must carry a docs/wiki update.
import { execSync } from "node:child_process";

let input = "";
for await (const chunk of process.stdin) input += chunk;
const command = JSON.parse(input).tool_input?.command ?? "";

// Only `git [options] commit`, not other git commands that mention the word.
if (!/(^|[\s;&|(])git(\s+(-[cC]\s+("[^"]*"|'[^']*'|\S+)|--\S+))*\s+commit(?![\w-])/.test(command)) process.exit(0);

const git = (args) => execSync(`git ${args}`, { encoding: "utf8" }).split("\n").filter(Boolean);
const files = new Set(git("diff --cached --name-only"));
// `git commit -a` also commits tracked changes that aren't staged yet.
if (/\scommit\b[^;&|]*\s(-[a-zA-Z]*a[a-zA-Z]*|--all)\b/.test(command))
  for (const file of git("diff --name-only")) files.add(file);

// Changes that can't affect the wiki don't need an entry.
const ignorable = /^(docs\/wiki\/|\.gitignore$|\.gitattributes$|.*(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|\.lock)$)/;
const relevant = [...files].filter((file) => !ignorable.test(file));
const wikiStaged = [...files].some((file) => file.startsWith("docs/wiki/"));
// The same command may stage the wiki right before committing.
const wikiInCommand = /\bgit\s+add\b[^;&|]*docs\/wiki/.test(command);

if (relevant.length === 0 || wikiStaged || wikiInCommand) process.exit(0);

console.error("wiki-gate: run the wiki skill in pre-commit mode, stage docs/wiki, then commit again.");
process.exit(2);
