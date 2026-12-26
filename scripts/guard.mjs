// Finds changes that could loosen the checks: node scripts/guard.mjs origin/main HEAD
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseAst } from 'vite';

// How the checks run. Any change asks, also a new file.
const SETUP = /^(\.github\/|tsconfig[^/]*\.json$|vite\.config\.|docs\/regression\/main-ruleset\.json$)|(^|\/)\.npmrc$/;
// What GitHub runs. The other scripts/check-*.mjs are diagnostics: they only ask when they are removed.
const REQUIRED = /^(tests\/|scripts\/(guard(-approval)?|check-(bandera|punto|menu|return))\.mjs$)/;
const DIAGNOSTIC = /^scripts\/check-/;
const COMMANDS = /^(test|build)(:|$)/;
// npm runs these by itself.
const HOOKS = /^(pre|post|install$|prepare$)/;

const POSITION = ['start', 'end', 'range', 'loc', 'raw'];

// Formatting and comments do not count.
const code = (text) => JSON.stringify(parseAst(text).body, (key, value) => (POSITION.includes(key) ? undefined : value));

function sameChecks(before, after) {
  try {
    return code(before) === code(after);
  } catch {
    return false;
  }
}

function commands(before, after) {
  const read = (text) => {
    try {
      return JSON.parse(text).scripts ?? {};
    } catch {
      return {};
    }
  };
  const [old, now] = [read(before), read(after)];
  return [...new Set([...Object.keys(old), ...Object.keys(now)])]
    .filter((name) => old[name] !== now[name] && (HOOKS.test(name) || (COMMANDS.test(name) && name in old)));
}

/** Reasons to ask for approval. Each file is { path, before, after }; null means that it does not exist. */
export function review(files) {
  return files.flatMap(({ path, before, after }) => {
    if (SETUP.test(path)) return [`${path}: decides how the checks run`];
    if (path === 'package.json') return commands(before, after).map((name) => `${path}: the "${name}" command changes`);
    if (before === null || !(REQUIRED.test(path) || DIAGNOSTIC.test(path))) return [];
    if (after === null) return [`${path}: removed or renamed`];
    return REQUIRED.test(path) && !sameChecks(before, after) ? [`${path}: an existing check changes`] : [];
  });
}

export function changes(base, head) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
  const from = git('merge-base', base, head).trim();
  const fields = git('diff', '--name-status', '--no-renames', '-z', from, head).split('\0');
  const files = [];
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const [status, path] = [fields[i], fields[i + 1]];
    const relevant = path === 'package.json' || REQUIRED.test(path);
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
    : 'No existing check is loosened.';
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Guard for ${head}\n\n${text}\n`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `verdict=${reasons.length ? 'approval' : 'clear'}\n`);
}
