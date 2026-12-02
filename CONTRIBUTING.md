# Contributing

Thanks for helping improve Ultimate Web Development Engineer.

## Source files

- Edit `skills/ultimate-web-development-engineer/SKILL.md` for shared skill behavior.
- Edit `agents/source/` for platform-neutral specialist instructions.
- Edit the platform adapters in `scripts/sync-platforms.mjs` only when a documented native format needs different frontmatter, locations, or filenames.
- Do not edit generated files in `.claude/`, `.agents/`, or `.github/` by hand. Make source changes, review the preview, and regenerate them.

## Before submitting a change

1. Keep changes within the stated purpose and preserve existing behavior unless the change is intentional.
2. Review the generated-file preview:

   ```sh
   node scripts/sync-platforms.mjs
   ```

3. After reviewing it, regenerate copies and run checks:

   ```sh
   node scripts/sync-platforms.mjs --apply
   node scripts/sync-platforms.mjs --check
   node --test
   ```

4. For platform-specific changes, record the product and version used to verify discovery and behavior. If you could only check file layout, say that runtime behavior remains unverified.
5. Do not include secrets, personal data, production credentials, or unapproved live-system testing in examples or reports.

Keep pull requests focused and explain the reason for any generated-file or compatibility changes.
