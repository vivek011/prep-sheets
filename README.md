# Prep Sheets

Personal cheat sheets, interview questions and notes. It is a static site: no login, no database, no server.

- Sheets, questions and notes are files in this repository.
- Progress stays in the browser. The Progress page can back it up and restore it.

## Run it

Needs Node.js 22 or newer.

```bash
npm install
npm run dev        # http://localhost:3000, refreshes when you save content
```

Always use the same address and port, because saved progress belongs to one address.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the site while you write |
| `npm run check` | Checks content, types and unit tests |
| `npm run check:java` | Runs every Java example and compares its output. Needs JDK 21 or newer |
| `npm run build` | Checks content and writes the site to `out/` |
| `npm run preview` | Serves `out/` at http://localhost:3000 |
| `npm run test:e2e` | Browser tests against `out/`. Build first, and run `npx playwright install chromium` once |
| `npm run new:sheet -- spring` | Creates a sheet for a topic in `content/technologies.yaml` |
| `npm run new:note -- "Title"` | Creates a note. Add `--private` to keep it out of Git |

## Write content

**Sheets** are in `content/sheets/<topic>.yaml`. `java.yaml` is the example to follow. The checks enforce these limits:

- Quick reference: 20 lines. Detailed example: 60 lines. Both: 80 characters a line.
- Up to four notes a block, 120 characters each.
- Section, block and question IDs are unique within a sheet. They are links and progress keys, so never rename or reuse one.
- Add `since: Java 16+` to a block that needs a newer version.

Write in your own words, link the official documentation under `sources`, and run the examples.

**Notes** are in `content/notes/<name>.md`. Set `sheet: java` at the top to show a note on that sheet.

## Publish it

Every push to `main` runs all the checks in `.github/workflows/site.yml`. If they pass, the site at https://vivek011.github.io/prep-sheets/ is updated. Pull requests run the checks only.

**The repository and the site are public, and so is every note you commit.** To keep a note on your computer only:

```bash
npm run new:note -- --private "Title"
```

Git ignores files that end in `.private.md`. You see them only when you run the site yourself, so back them up another way.

To test a build the way GitHub Pages serves it, from a folder:

```bash
export BASE_PATH=/prep-sheets
npm run build && npm run test:e2e
```

## Find your way around

```text
content/             everything you write
.github/workflows/   the pipeline that checks and publishes the site
src/app/             pages
src/features/        search, sheet, practice, progress and notes
src/lib/progress.ts  progress and practice schedule rules
src/lib/storage.ts   the only code that uses localStorage
src/lib/content/     reading, checking and rendering content
scripts/             content checks and generators
tests/               unit and browser tests
```

## Status

- [x] Project, content checks and pages
- [x] Java sheet: 31 blocks, 20 questions. Every example has been run; the explanations still need a read against the documentation
- [x] Progress, practice schedule, backup and restore
- [x] Search, home page and notes
- [x] Pipeline that checks every push and publishes the site
- [ ] Core backend sheets: Spring, SQL, MySQL, Redis, HTTP, Docker, Kubernetes, Git, Linux
- [ ] Two-page PDF for each sheet
- [ ] Other sheets: MongoDB, JavaScript, Node.js, React, Python, HTML, CSS, Bootstrap
