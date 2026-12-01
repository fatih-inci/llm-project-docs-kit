---
name: wiki
description: Keep the project wiki in docs/wiki/ up to date. Use before every git commit (pre-commit mode), or when asked to "wiki ingest", "wiki query" or "wiki lint". Based on Karpathy's LLM Wiki pattern.
---

# Project wiki

The code and the docs in docs/*.md are the sources; never edit them from this skill.
You own docs/wiki/:

- index.md: one line per page with a link, a one-line summary and the last update date.
- log.md: append-only; every entry starts with "## [YYYY-MM-DD] <op> | <title>",
  where <op> is precommit, ingest, query or lint.
- One page per module, flow or decision. Its front matter lists the source files it describes.

Write only facts you can find in the sources. Never write secrets.
If docs/wiki/ doesn't exist yet, create index.md and log.md first.

## Pre-commit mode

1. List the files going into the commit: git diff --cached --name-only
   (and git diff --name-only too if the commit will use -a).
2. Skip lockfiles, .gitignore and docs/wiki itself.
3. Map each remaining file to its wiki page, and create the page if there is none.
4. Read the diff. Edit a page only where a fact it states has changed; update its
   sources and date. Don't add content just to have a change.
5. Append one entry to log.md for this commit, even when no page changed.
   Update index.md if a page was added or its summary changed.
6. If the change contradicts docs/PRD.md, ERD.md, ARCHITECTURE.md, API.md, RUNBOOK.md
   or DESIGN.md, don't edit those files. Add a line starting with "Conflict:" to the log entry that names
   the doc and what differs, and say it in your reply.
7. Stage the wiki in its own command: git add docs/wiki. Stage nothing else.
   Then run the commit.

## Other modes

- wiki ingest <path>: read the source, update or create the pages it affects, log it.
- wiki query <question>: read index.md, then the pages; answer with links.
- wiki lint: find contradictions between pages, claims the code no longer supports,
  pages without links to them and pages whose sources are gone. Fix what is certain,
  list the rest, log it.
