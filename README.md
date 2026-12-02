# Ultimate Web Development Engineer

A reusable Agent Skills package for investigating, improving, testing, and reviewing web applications. It includes one portable skill and five focused specialist profiles for design, frontend debugging, databases, backend work, and QA/security review.

## Project layout

- `skills/ultimate-web-development-engineer/` is the canonical skill source.
- `agents/source/` contains platform-neutral instructions for each specialist.
- `.claude/`, `.agents/`, and `.github/` contain generated platform copies and agent adapters.
- `references/platform-support.md` records documented paths and the verification status.
- `scripts/sync-platforms.mjs` previews or safely synchronizes generated files.

## Requirements

- Node.js 18 or newer to run the dependency-free sync script and its tests.
- A compatible agent product to load the skill. Availability and behavior depend on that product, its version, and enabled features.

## Install into the repository

From the repository root, preview the files the script would create or update:

```sh
node scripts/sync-platforms.mjs
```

Apply the sync after reviewing the preview:

```sh
node scripts/sync-platforms.mjs --apply
```

The script never deletes files. It updates an existing generated file only when its contents still match the last recorded generated version. If a destination was edited or cannot be identified as managed, the script reports a conflict and writes nothing. Resolve conflicts manually after reviewing both copies.

To check whether the generated copies match the canonical sources:

```sh
node scripts/sync-platforms.mjs --check
```

## Use the skill and specialists

Ask your agent to use the skill for a substantial web project task, for example:

> Use `ultimate-web-development-engineer` to inspect this application, find the cause of the broken registration flow, fix it, and report the checks you ran.

The skill coordinates the five roles when the selected product supports delegation. You can also select a specialist directly for a bounded task, such as asking the Database Specialist to review a migration. The skill uses those same perspectives itself when delegation is unavailable. Agent delegation, tool permissions, and automatic selection differ by product.

## Supported platform layouts

This repository generates skill copies for Claude Code, Antigravity, and VS Code Copilot using each product's documented workspace location. Agent adapters use the native workspace folder and filename pattern for each product. The files follow the formats described in `references/platform-support.md`.

These layout choices do not prove runtime compatibility. See the platform support notes for what was actually checked in the current environment. Verify discovery in a fresh session with the intended product before relying on it.

## Validation

Run the dependency-free tests and sync check:

```sh
node --test
node scripts/sync-platforms.mjs --check
```

The tests exercise repository structure, frontmatter shape, relative links, preview, first sync, repeat sync, safe updates, and conflict handling in temporary fixture folders. They do not launch Claude Code, Antigravity, or VS Code.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before changing the skill, agent sources, or generated platform copies. The canonical sources are the skill folder and `agents/source/`; do not hand-edit generated adapters.

## License

Released under the [MIT License](LICENSE).
