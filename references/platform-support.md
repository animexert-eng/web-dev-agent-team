# Platform support and verification

## Shared skill format

The canonical skill uses the Agent Skills layout: a folder containing `SKILL.md`, YAML frontmatter with `name` and `description`, and Markdown instructions. Optional Codex UI metadata remains in `agents/openai.yaml`; it is not required by the shared skill format.

## Documented workspace paths

| Product | Skill directory | Specialist agent files |
| --- | --- | --- |
| Claude Code | `.claude/skills/ultimate-web-development-engineer/` | `.claude/agents/<name>.md` using Claude agent frontmatter |
| Antigravity | `.agents/skills/ultimate-web-development-engineer/` | `.agents/agents/<name>.md` with `name` and `description` frontmatter |
| VS Code Copilot | `.github/skills/ultimate-web-development-engineer/` | `.github/agents/<name>.agent.md` using VS Code custom-agent frontmatter |

VS Code also recognizes skills in `.agents/skills` and `.claude/skills`; this project generates its requested native workspace location for Copilot. A shared `.md` body does not guarantee identical agent behavior: each host decides which header fields, tools, delegation features, and discovery rules it supports.

## Verification status

Repository checks can confirm file placement, frontmatter shape, and synchronization. Runtime compatibility is verified only after opening a fresh session in the named product and confirming that the skill and agent profiles are discovered and usable. Record product version, harness, and result when doing that check. Do not describe documentation-based path checks as runtime tests.

Current local verification: VS Code 1.148.0 is installed and its workspace is open, but the Copilot pane requests sign-in, so skill and agent discovery could not be confirmed. The Antigravity desktop app is present but no runtime session was tested. Claude Code was not available as a command in this environment. Their generated file layouts were checked against the product documentation; runtime compatibility remains unverified for all three.

No full YAML parser was available locally without adding a dependency. The repository tests check the restricted frontmatter syntax used here: plain required skill fields, a simple metadata mapping, and JSON-quoted strings for generated agent metadata. This is not a general YAML validator.

## Primary documentation

- [Agent Skills specification](https://agentskills.io/specification)
- [Claude Code subagents](https://code.claude.com/docs/en/sub-agents)
- [Antigravity customization discovery](https://antigravity.google/docs/customization-discovery?tab=cli)
- [Antigravity custom subagents](https://antigravity.google/docs/subagents)
- [VS Code Agent Skills](https://code.visualstudio.com/docs/agent-customization/agent-skills)
- [VS Code custom agent file reference](https://code.visualstudio.com/docs/agents/reference/custom-agent-file-reference)
