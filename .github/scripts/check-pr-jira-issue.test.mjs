import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findIssueProblem, parseJiraKey } from './check-pr-jira-issue.mjs';

test('accepts a PR title that starts with a Jira key', () => {
  assert.deepEqual(parseJiraKey('RD-4675 chore: require a Jira issue'), { key: 'RD-4675' });
});

test('rejects missing, malformed and placeholder keys', () => {
  const titles = [
    'chore: no key',
    'rd-4675 chore: lowercase',
    'RD4675 chore: no dash',
    'RD-0000 chore: placeholder',
  ];
  for (const title of titles) {
    assert.ok(parseJiraKey(title).error, title);
  }
});

const inProgress = { name: 'Development', statusCategory: { key: 'indeterminate' } };
const activeSprint = { state: 'active' };
const closedSprint = { state: 'closed' };

test('accepts an open issue in the active sprint', () => {
  const fields = { status: inProgress, customfield_10020: [closedSprint, activeSprint] };
  assert.equal(findIssueProblem('RD-1', fields), undefined);
});

test('rejects done, cancelled and out-of-sprint issues', () => {
  const issues = [
    {
      status: { name: 'Done', statusCategory: { key: 'done' } },
      customfield_10020: [activeSprint],
    },
    {
      status: { name: 'Cancelled', statusCategory: { key: 'done' } },
      customfield_10020: [activeSprint],
    },
    { status: inProgress, customfield_10020: [closedSprint] },
    { status: inProgress, customfield_10020: null },
  ];
  for (const fields of issues) {
    assert.ok(findIssueProblem('RD-1', fields), JSON.stringify(fields));
  }
});
