# 🧾 Branch and Commit Naming Conventions

This document describes naming conventions enforced

## 🔀 Branch Naming

**Format:**
JIRA-ID-short-meaningful-branch-name

- The JIRA ID must begin with `RD`, in uppercase, followed by a dash and a number (e.g., `RD-1234`).
- Use lowercase and hyphen-separated words for clarity.

**Example:**
RD-1234-adding-support-mail-sending

---

## 📝 Commit Naming

**Format:**
JIRA-ID type: meaningful message describing the change

- The JIRA ID must match the pattern above (`RD-xxxx`).
- `type:` should be one of the following:

| Type        | Description                              |
| ----------- | ---------------------------------------- |
| `feat:`     | New feature                              |
| `fix:`      | Bug fix                                  |
| `refactor:` | Code restructure, no behavior change     |
| `docs:`     | Documentation only                       |
| `test:`     | Test-related changes                     |
| `chore:`    | Build, tooling, or configuration changes |

**Example:**
RD-1234 feat: auto-calculate carousel title height

---

## 🔗 PR Title (required check)

**Format:** `RD-1234 type: summary`. PRs are squash-merged with their title, so it is what lands on `main`.

The `Jira issue` status check (`.github/workflows/check-pr-jira-issue.yaml`) blocks merging unless the PR title starts with the key of an **existing** Jira issue that is in the **active sprint** and not **Done** or **Cancelled**. Missing, malformed or placeholder keys (`RD-0000`) fail. To fix a failure, edit the PR title: the check reruns on edit, no new PR needed. Dependabot PRs skip the check.

---
