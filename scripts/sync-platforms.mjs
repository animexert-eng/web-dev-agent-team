#!/usr/bin/env node
import { createHash } from 'node:crypto';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const skillName = 'ultimate-web-development-engineer';
const generatedBy = 'ultimate-web-development-engineer sync script';
const root = realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const canonicalSkill = path.join(root, 'skills', skillName);
const sourceAgents = path.join(root, 'agents', 'source');

const agents = [
  {
    id: 'ui-ux-designer',
    name: 'UI/UX Designer',
    description: 'Improve responsive, accessible web interfaces while preserving the product brand.',
    source: 'ui-ux-designer.md',
  },
  {
    id: 'frontend-debugger',
    name: 'Frontend Debugger',
    description: 'Find root causes and repair JavaScript, TypeScript, rendering, and browser issues.',
    source: 'frontend-debugger.md',
  },
  {
    id: 'database-specialist',
    name: 'Database Specialist',
    description: 'Review schemas, migrations, queries, persistence, and database security safely.',
    source: 'database-specialist.md',
  },
  {
    id: 'backend-specialist',
    name: 'Backend Specialist',
    description: 'Review and repair server routes, APIs, validation, authentication, and integrations.',
    source: 'backend-specialist.md',
  },
  {
    id: 'qa-security-reviewer',
    name: 'QA and Security Reviewer',
    description: 'Verify important flows, run relevant checks, and report evidence-based security findings.',
    source: 'qa-security-reviewer.md',
  },
];

const platforms = [
  {
    id: 'claude-code',
    skillDirectory: path.join('.claude', 'skills', skillName),
    agentDirectory: path.join('.claude', 'agents'),
    agentSuffix: '.md',
  },
  {
    id: 'antigravity',
    skillDirectory: path.join('.agents', 'skills', skillName),
    agentDirectory: path.join('.agents', 'agents'),
    agentSuffix: '.md',
  },
  {
    id: 'vscode-copilot',
    skillDirectory: path.join('.github', 'skills', skillName),
    agentDirectory: path.join('.github', 'agents'),
    agentSuffix: '.agent.md',
  },
];

const args = new Set(process.argv.slice(2));
const validArgs = new Set(['--apply', '--check']);
for (const arg of args) {
  if (!validArgs.has(arg)) {
    console.error('Unknown option: ' + arg);
    console.error('Usage: node scripts/sync-platforms.mjs [--check | --apply]');
    process.exit(2);
  }
}
if (args.has('--apply') && args.has('--check')) {
  console.error('Choose either --check or --apply.');
  process.exit(2);
}

const mode = args.has('--apply') ? 'apply' : args.has('--check') ? 'check' : 'preview';

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function isWithin(parent, candidate) {
  const relative = path.relative(parent, candidate);
  return relative === '' || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative));
}

function assertSafePath(candidate, expectDirectory = false) {
  const resolved = path.resolve(candidate);
  if (!isWithin(root, resolved)) {
    throw new Error('Refusing a path outside the repository: ' + resolved);
  }

  let cursor = root;
  const relativeParts = path.relative(root, resolved).split(path.sep).filter(Boolean);
  for (let index = 0; index < relativeParts.length; index += 1) {
    const part = relativeParts[index];
    cursor = path.join(cursor, part);
    if (!existsSync(cursor)) continue;
    const stat = lstatSync(cursor);
    if (stat.isSymbolicLink()) throw new Error('Refusing to follow a symlink in a generated path: ' + cursor);
    if (index < relativeParts.length - 1 && !stat.isDirectory()) {
      throw new Error('Refusing to write through a non-directory path: ' + cursor);
    }
    if (index === relativeParts.length - 1 && expectDirectory && !stat.isDirectory()) {
      throw new Error('Expected a directory path: ' + cursor);
    }
    if (index === relativeParts.length - 1 && !expectDirectory && !stat.isFile() && !stat.isSymbolicLink()) {
      throw new Error('Refusing to overwrite a non-file path: ' + cursor);
    }
  }
  return resolved;
}

function walkFiles(directory, relativeTo) {
  if (!existsSync(directory)) throw new Error('Missing source directory: ' + directory);
  const result = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error('Refusing symlink in source tree: ' + absolute);
    if (entry.isDirectory()) result.push(...walkFiles(absolute, relativeTo));
    else if (entry.isFile()) result.push({ absolute, relative: path.relative(relativeTo, absolute) });
  }
  return result;
}

function yamlScalar(value) {
  return JSON.stringify(value);
}

function renderAgent(platformId, agent) {
  const body = readFileSync(path.join(sourceAgents, agent.source), 'utf8').trim();
  const commonHeader = [
    '---',
    'name: ' + yamlScalar(agent.id),
    'description: ' + yamlScalar(agent.description),
  ];
  // Native directories and suffixes are selected by the platform adapter.
  // Only common required metadata is emitted until product-specific options are tested.
  if (!platforms.some((platform) => platform.id === platformId)) throw new Error('Unknown platform adapter: ' + platformId);
  commonHeader.push('---');
  return commonHeader.join('\n') + '\n\n<!-- Generated by ' + generatedBy + '. Edit agents/source instead. -->\n\n' + body + '\n';
}

function readManifest(manifestPath, platformId) {
  assertSafePath(manifestPath);
  if (!existsSync(manifestPath)) return { exists: false, hashes: {} };
  try {
    const value = JSON.parse(readFileSync(manifestPath, 'utf8'));
    if (value.generatedBy !== generatedBy || value.skill !== skillName || value.platform !== platformId || !value.files || typeof value.files !== 'object') {
      throw new Error('manifest identity does not match this target');
    }
    return { exists: true, hashes: value.files };
  } catch (error) {
    throw new Error('Cannot safely use sync manifest ' + manifestPath + ': ' + error.message);
  }
}

function makeTargetPlan(platform) {
  const skillRoot = assertSafePath(path.join(root, platform.skillDirectory), true);
  const agentRoot = assertSafePath(path.join(root, platform.agentDirectory), true);
  const skillManifestPath = path.join(skillRoot, '.sync-manifest.json');
  const agentManifestPath = path.join(agentRoot, '.' + skillName + '.sync-manifest.json');
  const skillPrior = readManifest(skillManifestPath, platform.id);
  const agentPrior = readManifest(agentManifestPath, platform.id);

  const skillFiles = walkFiles(canonicalSkill, canonicalSkill);
  const wanted = [];
  for (const item of skillFiles) {
    wanted.push({ root: skillRoot, relative: item.relative, contents: readFileSync(item.absolute) });
  }
  for (const agent of agents) {
    const destination = agent.id + platform.agentSuffix;
    wanted.push({ root: agentRoot, relative: destination, contents: Buffer.from(renderAgent(platform.id, agent), 'utf8') });
  }

  return {
    platform,
    skillManifestPath,
    agentManifestPath,
    skillPrior,
    agentPrior,
    wanted: wanted.map((item) => {
      const destination = assertSafePath(path.join(item.root, item.relative));
      const isSkill = item.root === skillRoot;
      const prior = isSkill ? skillPrior : agentPrior;
      const priorKey = item.relative.split(path.sep).join('/');
      const desiredHash = sha256(item.contents);
      let action = 'create';
      if (existsSync(destination)) {
        const actualHash = sha256(readFileSync(destination));
        if (actualHash === desiredHash) action = 'unchanged';
        else if (prior.hashes[priorKey] && prior.hashes[priorKey] === actualHash) action = 'update';
        else action = 'conflict';
      }
      return { ...item, destination, desiredHash, priorKey, action, group: isSkill ? 'skill' : 'agents' };
    }),
  };
}

function manifestContents(platformId, files) {
  return JSON.stringify({
    generatedBy,
    skill: skillName,
    platform: platformId,
    files,
  }, null, 2) + '\n';
}

function writeFile(destination, contents) {
  assertSafePath(destination);
  mkdirSync(path.dirname(destination), { recursive: true });
  writeFileSync(destination, contents);
}

try {
  if (!existsSync(path.join(canonicalSkill, 'SKILL.md'))) throw new Error('Canonical SKILL.md is missing.');
  for (const agent of agents) {
    if (!existsSync(path.join(sourceAgents, agent.source))) throw new Error('Missing agent source: ' + agent.source);
  }
  const plans = platforms.map(makeTargetPlan);
  const conflicts = plans.flatMap((plan) => plan.wanted.filter((item) => item.action === 'conflict').map((item) => item.destination));

  for (const plan of plans) {
    console.log('\n[' + plan.platform.id + ']');
    for (const item of plan.wanted) console.log(item.action.toUpperCase() + ' ' + path.relative(root, item.destination));
  }

  if (conflicts.length) {
    console.error('\nConflicts found. No files were written. Review these existing files before syncing:');
    for (const file of conflicts) console.error('  ' + path.relative(root, file));
    process.exit(2);
  }

  if (mode === 'check') {
    const drift = plans.some((plan) => plan.wanted.some((item) => item.action !== 'unchanged'));
    if (drift) {
      console.error('\nGenerated files are missing or out of date. Preview, then run with --apply to sync.');
      process.exit(1);
    }
    console.log('\nAll generated platform files match their canonical sources.');
    process.exit(0);
  }

  if (mode === 'preview') {
    console.log('\nPreview only; no files were changed. Run with --apply to create or safely update generated files.');
    process.exit(0);
  }

  for (const plan of plans) {
    const skillHashes = {};
    const agentHashes = {};
    for (const item of plan.wanted) {
      if (item.action !== 'unchanged') writeFile(item.destination, item.contents);
      (item.group === 'skill' ? skillHashes : agentHashes)[item.priorKey] = item.desiredHash;
    }
    writeFile(plan.skillManifestPath, manifestContents(plan.platform.id, skillHashes));
    writeFile(plan.agentManifestPath, manifestContents(plan.platform.id, agentHashes));
  }
  console.log('\nSync completed. No existing files were deleted.');
} catch (error) {
  console.error(error.message);
  process.exit(2);
}
