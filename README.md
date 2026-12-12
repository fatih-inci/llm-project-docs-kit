# LLM project docs kit

One prompt that sets up planning docs and a self-updating wiki for a project you build with Claude Code.

Paste [`prompts/setup.txt`](prompts/setup.txt) into Claude Code in your project. It writes:

| File | What it answers |
| --- | --- |
| `docs/PRD.md` | What are we building, and what not? |
| `docs/ERD.md` | How is the data laid out? |
| `docs/ARCHITECTURE.md` | What is the system made of, and why? |
| `docs/API.md` | Which endpoints are exposed, and how do errors look? |
| `docs/RUNBOOK.md` | How do you run, deploy, roll back and restore it? |
| `docs/DESIGN.md` | What does the interface look like? In the open [DESIGN.md format](https://github.com/google-labs-code/design.md) |
| `docs/wiki/` | What the code does right now, kept up to date on every commit |
| `CLAUDE.md` | Imports the six docs and asks for the wiki skill before every commit |

It also adds a wiki skill and a hook to `.claude/`, so a commit can't go through without a wiki update.

The idea and how I tested it are in the article: [Which 6 Docs Should You Write Before an LLM Builds Your App?](https://fatihinci.com/blog/project-docs-for-llm-coding/) ([Türkçe](https://fatihinci.com/tr/blog/llm-icin-proje-dokumanlari/)).

## Use it

1. Open your project in a terminal and start `claude`. The project can be empty; then it asks you up to five questions first.
2. Paste the whole of [`prompts/setup.txt`](prompts/setup.txt).
3. Claude Code asks before it writes to `.claude/`. Approve the skill, the hook and the settings file.
4. Read the docs it wrote and fix them. Decisions you didn't make are marked as proposed or open.
5. Commit the setup, then restart `claude` so the hook is loaded.

The hook runs on Node.js. The prompt doesn't change application code and doesn't commit.

Only want the six docs, without the wiki and the hook? Use [`prompts/docs-only.txt`](prompts/docs-only.txt).

## What's in this repo

| Path | What it is |
| --- | --- |
| [`prompts/setup.txt`](prompts/setup.txt) | The full setup prompt. The skill, hook and settings below are inside it word for word |
| [`prompts/docs-only.txt`](prompts/docs-only.txt) | Only the six docs and the `CLAUDE.md` lines |
| [`kit/.claude/skills/wiki/SKILL.md`](kit/.claude/skills/wiki/SKILL.md) | The wiki skill, after [Andrej Karpathy's LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) idea |
| [`kit/.claude/hooks/wiki-gate.mjs`](kit/.claude/hooks/wiki-gate.mjs) | A `PreToolUse` hook that blocks `git commit` when code changes but `docs/wiki/` doesn't |
| [`kit/.claude/settings.json`](kit/.claude/settings.json) | Registers the hook |
| [`example/`](example/) | A small payments API with a checkout page, after a real run of the setup prompt |
| [`test/wiki-gate.test.mjs`](test/wiki-gate.test.mjs) | Runs the hook against real git repos: `npm test` |

You can also copy `kit/.claude/` into your project by hand and write the docs yourself.

## How the wiki stays current

The docs say what should be; the wiki says what the code does now. Before every commit the skill reads the staged diff, edits only the wiki pages whose facts changed and appends one entry to `docs/wiki/log.md`.

It never edits the six docs. When a change contradicts one of them, it writes a `Conflict:` line in the log and tells you, and you decide whether the doc or the code changes. In my tests on the example project, for instance, making the pay button green logged a conflict with `DESIGN.md`.

A rule in `CLAUDE.md` alone isn't a guarantee: a smaller model skipped it in my tests. The hook is. It stops a `git commit` with relevant changes and no `docs/wiki/` update, and tells Claude to run the skill first. It lets these through:

- commands that aren't `git commit`, such as `git log --grep commit` or `git commit-tree`
- commits that only touch `.gitignore`, `.gitattributes` or lockfiles
- `git add docs/wiki && git commit ...` in one command

Other commands in the skill: `wiki ingest <path>`, `wiki query <question>` and `wiki lint`.

## License

MIT

---

Made by [Fatih İnci](https://fatihinci.com).
