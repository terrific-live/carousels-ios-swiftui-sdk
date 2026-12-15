/**
 * Fails a PR unless its title starts with the key of an existing Jira issue
 * (`RD-1234 type: summary`) that is in an active sprint and not Done or Cancelled. PRs are
 * squash-merged with their title, so it is what lands on main.
 *
 * Auth: an Atlassian service account with a scoped API token (read:jira-work). Scoped tokens
 * only work through the api.atlassian.com gateway, hence the cloud ID in the URL.
 */

const JIRA_CLOUD_ID = 'eded63b4-f201-4caf-b015-a53de6b7c07b';
const JIRA_BROWSE_URL = 'https://terrificlive-team.atlassian.net/browse';
const TITLE_KEY_PATTERN = /^(RD-\d+)\s/;
const PLACEHOLDER_KEY_PATTERN = /^RD-0+$/;
const SPRINT_FIELD = 'customfield_10020';
const ACTIVE_SPRINT_STATE = 'active';
const DONE_STATUS_CATEGORY = 'done';
const FIX_HINT =
  'Start the PR title with the Jira issue that tracks this change, e.g. `RD-1234 feat: summary` ' +
  '(see Documentation/COMMIT_CONVENTION.md). Edit the title: this check reruns.';

export function parseJiraKey(title) {
  const key = title.match(TITLE_KEY_PATTERN)?.[1];
  if (!key) {
    return { error: `PR title "${title}" does not start with a Jira key.` };
  }
  if (PLACEHOLDER_KEY_PATTERN.test(key)) {
    return { error: `${key} is a placeholder, not a real Jira issue.` };
  }
  return { key };
}

export function findIssueProblem(key, fields) {
  if (fields.status.statusCategory.key === DONE_STATUS_CATEGORY) {
    return `Jira issue ${key} is ${fields.status.name}; reopen it or use an open issue for this work.`;
  }
  const sprints = fields[SPRINT_FIELD] ?? [];
  if (!sprints.some(({ state }) => state === ACTIVE_SPRINT_STATE)) {
    return `Jira issue ${key} is not in the current sprint; add it to the active sprint.`;
  }
  return undefined;
}

async function fetchJiraIssue(key, { email, apiToken }) {
  const auth = Buffer.from(`${email}:${apiToken}`).toString('base64');
  const url = `https://api.atlassian.com/ex/jira/${JIRA_CLOUD_ID}/rest/api/3/issue/${key}?fields=summary,status,${SPRINT_FIELD}`;
  return fetch(url, { headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' } });
}

export async function checkPrJiraIssue(core, title, jiraAuth) {
  const { key, error } = parseJiraKey(title);
  if (error) {
    core.setFailed(`${error}\n${FIX_HINT}`);
    return;
  }

  const response = await fetchJiraIssue(key, jiraAuth);
  if (response.status === 404) {
    core.setFailed(
      `Jira issue ${key} does not exist, or the github-ci-cd service account cannot browse its project.\n${FIX_HINT}`
    );
    return;
  }
  if (response.status === 401) {
    throw new Error(
      'Jira rejected the credentials (401): check the JIRA_SA_EMAIL variable and the JIRA_SA_API_TOKEN secret.'
    );
  }
  if (!response.ok) {
    throw new Error(`Jira lookup for ${key} failed: ${response.status} ${await response.text()}`);
  }

  const { fields } = await response.json();
  const problem = findIssueProblem(key, fields);
  if (problem) {
    core.setFailed(`${problem} (${JIRA_BROWSE_URL}/${key})`);
    return;
  }
  core.info(`Jira issue ${key}: ${fields.summary} (${JIRA_BROWSE_URL}/${key})`);
}
