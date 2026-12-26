import assert from 'node:assert/strict';
import test from 'node:test';
import { LABEL, approves, decide } from '../scripts/guard-approval.mjs';

const at = (minute) => `2026-12-26T21:${String(minute).padStart(2, '0')}:00Z`;
const pushed = (...minutes) => minutes.map((minute) => ({ created_at: at(minute) }));
const labeled = (minute, change = {}) => ({
  event: 'labeled', label: { name: LABEL }, actor: { login: 'owner' }, performed_via_github_app: null, created_at: at(minute), ...change,
});
const accepts = (events, runs = pushed(10)) => approves(events, runs, 'owner');

test('The label of the owner approves the commit that they saw', () => {
  assert(accepts([labeled(20)]));
  assert(accepts([labeled(5), labeled(6, { event: 'unlabeled' }), labeled(20), labeled(21, { label: { name: 'bug' } })]));
});

test('Nothing else approves', () => {
  assert(!accepts([]));
  assert(!accepts([labeled(20, { label: { name: 'bug' } })]));
  assert(!accepts([labeled(20, { actor: { login: 'someone' } })]));
  assert(!accepts([labeled(20, { performed_via_github_app: { slug: 'claude' } })]), 'An agent with the login of the owner');
  assert(!accepts([labeled(20, { performed_via_github_app: undefined })]), 'GitHub does not say how it was added');
  assert(!accepts([labeled(20), labeled(21, { event: 'unlabeled' })]), 'Taken off');
  assert(!accepts([labeled(20), labeled(21, { event: 'unlabeled' }), labeled(22, { performed_via_github_app: { slug: 'claude' } })]));
  assert(!accepts([labeled(5)]), 'Pushed after the label');
  assert(!accepts([labeled(20)], pushed(10, 30)), 'An older commit pushed again');
  assert(!accepts([labeled(20)], []), 'No run says when it was pushed');
});

test('Only the open pull request of that commit counts, and a label that does not count is taken off', () => {
  const ask = (events, sha = 'new') => {
    const removed = [];
    const api = (path, method = 'GET') => {
      if (method === 'DELETE') return removed.push(path);
      if (path.includes('/pulls?')) return [{ number: 7, head: { sha: 'new' }, labels: [{ name: LABEL }] }];
      if (path.includes('/events?')) return path.endsWith('page=1') ? events : [];
      return { workflow_runs: pushed(10) };
    };
    return { approved: decide(api, { repo: 'owner/game', owner: 'owner', author: 'owner', branch: 'work', sha }), removed };
  };
  assert.deepEqual(ask([labeled(20)]), { approved: true, removed: [] });
  assert.deepEqual(ask([labeled(5)]), { approved: false, removed: [`repos/owner/game/issues/7/labels/${LABEL}`] });
  assert.deepEqual(ask([labeled(20)], 'old'), { approved: false, removed: [] });
});
