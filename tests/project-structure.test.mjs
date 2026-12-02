import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillName = 'ultimate-web-development-engineer';

function extractFrontmatter(markdown, filename) {
  const normalized = markdown.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  assert.ok(normalized.startsWith('---\n'), filename + ' must start with YAML frontmatter');
  const end = normalized.indexOf('\n---\n', 4);
  assert.notEqual(end, -1, filename + ' must have a closing frontmatter delimiter');
  return normalized.slice(4, end);
}

function parseRepositoryYamlSubset(frontmatter, filename) {
  const fields = {};
  let currentParent = null;
  for (const line of frontmatter.split('\n')) {
    if (!line.trim()) continue;
    const nested = line.match(/^  ([a-z][a-z0-9-]*):(?:\s*(.*))?$/);
    if (nested) {
      assert.ok(currentParent, filename + ' has an indented field without a mapping parent');
      if (!fields[currentParent] || typeof fields[currentParent] !== 'object') fields[currentParent] = {};
      fields[currentParent][nested[1]] = parseScalar(nested[2] ?? '', filename);
      currentParent = null;
      continue;
    }
    const top = line.match(/^([a-z][a-z0-9-]*):(?:\s*(.*))?$/);
    assert.ok(top, filename + ' contains unsupported or invalid YAML mapping syntax: ' + line);
    currentParent = top[1];
    if (top[2]) fields[top[1]] = parseScalar(top[2], filename);
    else fields[top[1]] = {};
  }
  return fields;
}

function parseScalar(value, filename) {
  if (value.startsWith('"')) {
    let result;
    try {
      result = JSON.parse(value);
    } catch (error) {
      assert.fail(filename + ' has an invalid double-quoted YAML scalar: ' + error.message);
    }
    assert.equal(typeof result, 'string', filename + ' metadata values must be strings');
    return result;
  }
  assert.ok(value.length > 0, filename + ' has an empty scalar');
  assert.doesNotMatch(value, /:\s|\s#/, filename + ' plain scalars must not contain YAML mapping or comment markers');
  assert.doesNotMatch(value, /^[\[\]{}!,&*#|>@`%]/, filename + ' plain scalar starts with a YAML indicator');
  return value;
}

test('requested repository directories and documentation exist', () => {
  const required = [
    'skills/' + skillName,
    'references',
    'scripts',
    '.claude/skills',
    '.claude/agents',
    '.agents/skills',
    '.agents/agents',
    '.github/skills',
    '.github/agents',
  ];
  for (const relative of required) assert.ok(existsSync(path.join(root, relative)), 'missing directory: ' + relative);
  for (const filename of ['README.md', 'LICENSE', 'CHANGELOG.md', 'CONTRIBUTING.md']) {
    assert.ok(existsSync(path.join(root, filename)), 'missing documentation: ' + filename);
  }
});

test('canonical Agent Skills frontmatter has required fields and valid YAML syntax for the supported subset', () => {
  const filename = 'skills/' + skillName + '/SKILL.md';
  const frontmatter = extractFrontmatter(readFileSync(path.join(root, filename), 'utf8'), filename);
  const fields = parseRepositoryYamlSubset(frontmatter, filename);
  assert.equal(fields.name, skillName);
  assert.equal(statSync(path.join(root, 'skills', skillName)).isDirectory(), true);
  assert.equal(typeof fields.description, 'string');
  assert.ok(fields.description.length > 0 && fields.description.length <= 1024);
  assert.equal(typeof fields.metadata, 'object');
  assert.equal(typeof fields.metadata['short-description'], 'string');
});

test('all five specialist source profiles and platform adapters are present', () => {
  const ids = ['ui-ux-designer', 'frontend-debugger', 'database-specialist', 'backend-specialist', 'qa-security-reviewer'];
  const sources = readdirSync(path.join(root, 'agents', 'source')).filter((name) => name.endsWith('.md'));
  assert.deepEqual(sources.sort(), ids.map((id) => id + '.md').sort());
  const targetFiles = [
    ['.claude/agents', '.md'],
    ['.agents/agents', '.md'],
    ['.github/agents', '.agent.md'],
  ];
  for (const [directory, suffix] of targetFiles) {
    for (const id of ids) {
      const filename = path.join(root, directory, id + suffix);
      assert.ok(existsSync(filename), 'missing agent adapter: ' + filename);
      const frontmatter = extractFrontmatter(readFileSync(filename, 'utf8'), filename);
      const fields = parseRepositoryYamlSubset(frontmatter, filename);
      assert.equal(fields.name, id);
      assert.equal(typeof fields.description, 'string');
    }
  }
});

test('local Markdown links resolve inside the repository', () => {
  const markdownFiles = ['README.md', 'CONTRIBUTING.md', 'CHANGELOG.md', 'references/platform-support.md'];
  for (const relativeMarkdown of markdownFiles) {
    const source = path.join(root, relativeMarkdown);
    const contents = readFileSync(source, 'utf8');
    for (const match of contents.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      const target = match[1].trim();
      if (/^(?:[a-z]+:|#|\/)/i.test(target)) continue;
      const filePart = target.split('#')[0].split('?')[0];
      if (!filePart) continue;
      const resolved = path.resolve(path.dirname(source), filePart);
      assert.ok(resolved.startsWith(root + path.sep), 'link escapes repository in ' + relativeMarkdown + ': ' + target);
      assert.ok(existsSync(resolved), 'broken relative link in ' + relativeMarkdown + ': ' + target);
    }
  }
});
