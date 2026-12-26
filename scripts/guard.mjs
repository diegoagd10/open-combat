// Finds changes that could weaken the checks: node scripts/guard.mjs origin/main HEAD
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseAst } from 'vite';

const WHOLE = /^(\.github\/|tsconfig\.json$|scripts\/guard\.mjs$|docs\/regression\/main-ruleset\.json$)/;
const CHECKS = /^(tests\/|scripts\/check-)/;
const COMMANDS = /^(pre|post)?(test|build)(:|$)/;

// Formatting, comments and quotes do not count.
const plain = (node) => JSON.stringify(node, (key, value) => (['start', 'end', 'range', 'loc', 'raw'].includes(key) ? undefined : value));

function names(node, found = new Set()) {
  if (Array.isArray(node)) for (const item of node) names(item, found);
  else if (node && typeof node === 'object') {
    if (node.type === 'Identifier') found.add(node.name);
    for (const value of Object.values(node)) names(value, found);
  }
  return found;
}

function harmless(node, used) {
  if (node.type === 'ExpressionStatement') {
    // test('name', fn), without options such as skip.
    const { type, callee, arguments: args } = node.expression;
    return type === 'CallExpression' && callee.name === 'test' && args.length === 2 && /Function/.test(args[1].type);
  }
  const declared = {
    ImportDeclaration: () => node.specifiers.map(({ local }) => local),
    FunctionDeclaration: () => [node.id],
    VariableDeclaration: () => node.declarations.map(({ id }) => id),
  }[node.type]?.();
  return Boolean(declared) && ![...names(declared)].some((name) => used.has(name));
}

/** What an existing check file loses, or null if it only gains tests. */
export function weakened(before, after) {
  let old;
  let now;
  try {
    old = parseAst(before).body;
    now = parseAst(after).body;
  } catch {
    return 'cannot be compared';
  }
  const used = names(old);
  let kept = 0;
  for (const node of now) {
    if (kept < old.length && plain(node) === plain(old[kept])) kept++;
    else if (!harmless(node, used)) return 'changes existing code';
  }
  return kept < old.length ? 'changes or removes existing code' : null;
}

/** Commands of the checks that change, other than adding more steps at the end. */
export function commands(before, after) {
  const old = JSON.parse(before).scripts ?? {};
  let now;
  try {
    now = JSON.parse(after).scripts ?? {};
  } catch {
    return ['cannot be read'];
  }
  return [...new Set([...Object.keys(old), ...Object.keys(now)])].filter((name) => {
    if (!COMMANDS.test(name)) return false;
    if (!(name in old)) return /^(pre|post)/.test(name);
    return now[name] !== old[name] && !now[name]?.startsWith(old[name] + ' && ');
  }).map((name) => `the "${name}" command changes`);
}

/** Reasons to ask for approval. Each file is { path, before, after }; null means that it does not exist. */
export function review(files) {
  return files.flatMap(({ path, before, after }) => {
    if (WHOLE.test(path)) return [`${path}: protected file`];
    if (path === 'package.json') return commands(before ?? '{}', after ?? '').map((reason) => `${path}: ${reason}`);
    if (!CHECKS.test(path) || before === null) return [];
    if (after === null) return [`${path}: removed or renamed`];
    const reason = weakened(before, after);
    return reason ? [`${path}: ${reason}`] : [];
  });
}

export function changes(base, head) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
  const from = git('merge-base', base, head).trim();
  const fields = git('diff', '--name-status', '--no-renames', '-z', from, head).split('\0');
  const files = [];
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const [status, path] = [fields[i], fields[i + 1]];
    const relevant = path === 'package.json' || CHECKS.test(path);
    const read = (commit) => (relevant ? git('show', `${commit}:${path}`) : '');
    files.push({ path, before: status === 'A' ? null : read(from), after: status === 'D' ? null : read(head) });
  }
  return files;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [base = 'origin/main', head = 'HEAD'] = process.argv.slice(2);
  const reasons = review(changes(base, head));
  const text = reasons.length
    ? ['These changes to the checks need the approval of the owner:', '', ...reasons.map((reason) => `- ${reason}`)].join('\n')
    : 'No existing check is weakened.';
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Guard for ${head}\n\n${text}\n`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `verdict=${reasons.length ? 'approval' : 'clear'}\n`);
}
