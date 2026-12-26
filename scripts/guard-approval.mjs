// Looks for the owner's approval of one commit: the label that they add to the pull request.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const LABEL = 'guard-change-approved';

/**
 * The label must be on the pull request, added by the owner without a GitHub App, and later than the last push of the commit.
 * Dates inside a commit can be made up, so the push is dated by the Gameplay runs that GitHub started for it.
 */
export function approves(events, runs, owner) {
  const last = events.filter(({ label }) => label?.name === LABEL).at(-1);
  return last?.event === 'labeled' && last.actor?.login === owner && last.performed_via_github_app === null &&
    runs.length > 0 && runs.every(({ created_at }) => Date.parse(last.created_at) > Date.parse(created_at));
}

/** Checks the open pull request of a commit. A label that does not count is taken off, so that the owner can add it again. */
export function decide(api, { repo, owner, author, branch, sha }) {
  const head = encodeURIComponent(`${author}:${branch}`);
  const pull = api(`repos/${repo}/pulls?state=open&per_page=100&head=${head}`).find((one) => one.head.sha === sha);
  if (!pull) return false;
  const issue = `repos/${repo}/issues/${pull.number}`;
  const events = [];
  for (let page = 1; events.length === (page - 1) * 100; page++) events.push(...api(`${issue}/events?per_page=100&page=${page}`));
  const runs = api(`repos/${repo}/actions/workflows/gameplay.yml/runs?event=pull_request&per_page=100&head_sha=${sha}`).workflow_runs;
  if (approves(events, runs, owner)) return true;
  if (pull.labels.some(({ name }) => name === LABEL)) api(`${issue}/labels/${LABEL}`, 'DELETE');
  return false;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { REPO: repo, OWNER: owner, HEAD_OWNER: author, HEAD_BRANCH: branch, HEAD_SHA: sha } = process.env;
  const api = (path, method = 'GET') => JSON.parse(execFileSync('gh', ['api', '-X', method, path], { encoding: 'utf8', maxBuffer: 1 << 28 }));
  const approved = decide(api, { repo, owner, author, branch, sha });
  console.log(approved ? `Approved by ${owner}` : `Waiting for ${owner} to add the label ${LABEL}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `approved=${approved}\n`);
}
