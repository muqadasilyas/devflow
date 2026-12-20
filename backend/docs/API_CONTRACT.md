# DevFlow API Contract

Version 1.0.0. Last verified against the backend code: **20 December 2026**. Every endpoint below is **built and tested**. Interactive documentation is served by the running API at `/docs` (Swagger UI) and `/openapi.json`.

## 1. General rules

- Base URL: `http://127.0.0.1:8000`. All feature routes start with `/api`.
- JSON bodies, `snake_case` fields, dates `YYYY-MM-DD`, timestamps in UTC ISO 8601.
- Authentication: header `Authorization: Bearer <Firebase ID token>` on every route except `GET /`.
- Creator, reporter, executor and actor IDs always come from the token, never from the request body. Unknown body fields are ignored.
- **Success envelope:** `{"success": true, "message": "...", "data": ...}`. Read endpoints may omit `message`. The user profile routes (section 2) return plain objects instead.
- **Error shapes.** Most errors are `{"detail": "<message>"}`. Validation errors (422) have `detail` as a list of `{loc, msg, type}`. A global handler for `DevFlowException` returns `{"success": false, "message": "...", "error_code": "..."}`, but no endpoint raises it today, so clients should handle both shapes.
- Common status codes: 400 invalid business input, 401 missing or invalid token, 403 not allowed, 404 not found, 409 conflict, 422 schema validation.
- A request without a token is rejected with 401 or 403 depending on the FastAPI version. An invalid or expired token returns 401 `Invalid or expired authentication token`. A valid token with no profile returns 404 `User profile not found`.
- Roles: `project_manager`, `developer`, `qa_engineer`. A **project manager** for a project is the user whose ID is in the project's `manager_id`.
- CORS origins come from the `CORS_ORIGINS` environment variable (comma separated).

## 2. Users

| Method and path | Who | Body / notes | Response |
|---|---|---|---|
| POST `/api/users/profile` | any signed-in user (token only, no profile yet) | `full_name` (2-100), `role` (`project_manager`, `developer`, `qa_engineer`; default `developer`), `photo_url?` | `{message, user}`; 409 if the profile exists |
| GET `/api/users/me` | signed-in user | | profile object; 404 if none |
| PUT `/api/users/me` | signed-in user | any of `full_name`, `photo_url`, `title` (max 100), `avatar_color` (`#RRGGBB`), `activity_status` (`online`, `away`, `offline`), `notification_preferences` | `{message, user}`; 400 if no fields |

`notification_preferences`: booleans `task_assignments`, `project_updates`, `deadlines`, `test_results`, `defect_updates`, `email_digest`. Send the whole object.

> Security note: the sign-up role is chosen by the user, so anyone can register as `project_manager`. See the quality reports; changing this is a planned fix.

## 3. Projects

| Method and path | Who | Notes |
|---|---|---|
| POST `/api/projects` | global role `project_manager` | 201. `member_ids` must be existing users, otherwise 400 `Unknown member ID` |
| GET `/api/projects` | any user | projects where the user is a member |
| GET `/api/projects/{id}` | members | 404 / 403 |
| PATCH `/api/projects/{id}` | project's manager | send only fields to change |
| DELETE `/api/projects/{id}` | project's manager | also deletes tasks, test cases, test runs, test executions and defects. Rewards, notifications, activities and invitations are **not** deleted |
| GET `/api/projects/{id}/members` | members | public profile fields plus `is_manager` |
| POST `/api/projects/{id}/members` | project's manager | body `{"email": "..."}`. 404 if no account, 409 if already a member. 201 |
| DELETE `/api/projects/{id}/members/{user_id}` | project's manager | 400 if removing the manager; 404 if not a member |

Create fields: `name` (1-70), `description` (1-220), optional `key` (max 10), `priority` (default `medium`), `budget` (>= 0, default 0), `milestones`, `status` (default `planning`), `start_date` (default today), `due_date`, `member_ids`. The creator becomes manager and member.

Update: any create field plus `manager_id` (must be, or become, a member). `member_ids` replaces the list and always keeps the manager in it. Null values are ignored.

`status`: `planning`, `active`, `on_hold`, `completed`. `priority`: `low`, `medium`, `high`, `critical`. Milestone: `{id, title, due_date, done}`; send the whole list on update.

## 4. Tasks

| Method and path | Who | Notes |
|---|---|---|
| POST `/api/tasks` | project's manager | 201. 404 project not found; 403 if not manager or the assignee is not a member |
| GET `/api/tasks?project_id&assignee_id&status&priority` | any user | tasks of the user's own projects only; a foreign `project_id` yields an empty list |
| GET `/api/tasks/{id}` | members | |
| PATCH `/api/tasks/{id}` | project's manager | 400 if the new assignee is not a member |
| PATCH `/api/tasks/{id}/status` | project's manager or the assignee | body `{"status": "..."}` |
| DELETE `/api/tasks/{id}` | project's manager | |

Create: `title` (1-100), `description` (1-260), `project_id`, `assignee_id`, `priority`, optional `due_date`, `status` (default `to_do`), `labels`.
Update: `title`, `description`, `assignee_id`, `priority`, `due_date`, `labels`.
`status`: `backlog`, `to_do`, `in_progress`, `in_review`, `done`.
Side effects: activity entry; the assignee is notified on assignment; the manager is notified when someone else moves a task.

## 5. Test cases

| Method and path | Who | Notes |
|---|---|---|
| POST `/api/test-cases` | project's manager, or a `qa_engineer` member | 201 |
| GET `/api/test-cases?project_id&task_id&status&priority&assignee_id&last_status` | members | developers see cases without a task and cases whose task is assigned to them |
| GET `/api/test-cases/{id}` | members with access | |
| PATCH `/api/test-cases/{id}` | project's manager, or a `qa_engineer` member | |
| DELETE `/api/test-cases/{id}` | project's manager, or a `qa_engineer` member | |

Create: `project_id`, `title` (1-100), `description` (1-300), `steps` (at least 1), `expected_result` (1-500), `priority`, optional `task_id`, `preconditions` (max 500), `type` (default `functional`), `assignee_id` (a member), `actual_result` (max 1000), `last_status` (default `not_run`).
Update: all of these except `project_id` and `task_id`, plus `status`.
`type`: `functional`, `integration`, `regression`, `ui`, `performance`, `security`. `status`: `active`, `inactive`. `last_status`: `not_run`, `passed`, `failed`, `blocked`.

## 6. Test runs and executions

| Method and path | Who | Notes |
|---|---|---|
| POST `/api/test-runs` | project's manager, or a `qa_engineer` member | 201. All `test_case_ids` must belong to the project |
| GET `/api/test-runs?project_id` | members | newest `execution_date` first |
| GET `/api/test-runs/{id}` | members | |
| PATCH `/api/test-runs/{id}` | manager or QA member | at least one field; changing `test_case_ids` drops results of removed cases |
| DELETE `/api/test-runs/{id}` | manager or QA member | executions are kept as history |
| PUT `/api/test-runs/{id}/results/{test_case_id}` | manager or QA member | records a result; 400 if the case is not in the run. Returns `{run, execution}` |
| POST `/api/test-cases/{id}/executions` | manager or QA member | single execution outside a run; 201 |
| GET `/api/test-cases/{id}/executions` | members | execution history, newest first |

Create: `name` (1-100), `project_id`, optional `execution_date`, `test_case_ids`, `notes` (max 500).
Result / execution body: `status` (`passed`, `failed`, `blocked`), `actual_result` (max 1000), `notes` (max 500).
Every result adds a `test_executions` record, updates the case's `last_status`, `actual_result` and `last_executed_at`, writes an activity entry and, when the status is `failed`, notifies the manager.

## 7. Defects

| Method and path | Who | Notes |
|---|---|---|
| POST `/api/defects` | project's manager, or a `qa_engineer` member | 201 |
| GET `/api/defects?project_id&status&severity&assignee_id` | members | newest `reported_at` first; without `project_id`, defects from all the user's projects |
| GET `/api/defects/workload?project_id` | members | developers with `score`, `open_tasks`, `open_defects`, `overdue_tasks`, `overloaded`, sorted by score |
| GET `/api/defects/leaderboard?project_id` | members | `{user_id, full_name, points}` sorted by points |
| GET `/api/defects/{id}` | members | |
| PATCH `/api/defects/{id}` | see rules below | at least one field |
| DELETE `/api/defects/{id}` | project's manager | |

Create: `title` (1-120), `description` (max 1000), `project_id`, `severity`, `priority` (default `medium`), `steps_to_reproduce` (max 2000), optional `assignee_id`, `test_case_id`, `test_run_id`, `task_id`. Linked IDs must belong to the same project (400 otherwise).
`severity`, `priority`: `low`, `medium`, `high`, `critical`. `status`: `open` (default), `in_progress`, `resolved`, `closed`.

**Assignment.** `assignee_id` must be a developer who is a project member (400 otherwise). If it is omitted the system picks the developer with the lowest workload score (ties: fewer open items, then user ID) and sets `auto_assigned` to true. If the project has no developer the defect stays unassigned.

**Update rules.** The project's manager and QA engineers may change any field. A developer may only change the `status` of a defect assigned to them and may not set `closed` (403 otherwise).

**Rewards.** When a defect first becomes `resolved`, its assignee gets points once (see `FIRESTORE_SCHEMA.md`, `reward_points`). Taking a defect while at full capacity (workload score >= 15) gives a bonus. The reporter and the linked test case's QA owner are asked to retest on `resolved`; moving a resolved defect back to `open` or `in_progress` is reported as a failed retest.

## 8. Team

| Method and path | Who | Notes |
|---|---|---|
| GET `/api/team/members?search&role` | any user | people who share a project with you, with `project_ids` and `active_task_count` |
| PATCH `/api/team/members/{user_id}` | global role `project_manager` | any of `title`, `role`, `project_ids` (own projects only); 400 for your own role or for a user who manages a project |
| DELETE `/api/team/members/{user_id}` | global role `project_manager` | removes the person from all projects you manage; the account stays. 400 for yourself, 404 if not found |

## 9. Activities

- GET `/api/activities?project_id&kind&limit`: `project_id` is required; `kind` is `task`, `test`, `defect`, `project` or `team`; `limit` is clamped to 1-200. Newest first. 404 `Project not found or access denied`.
- Entries are created by the backend only: `{id, actor_id, actor_name, detail, context, kind, project_id, created_at}`.

## 10. Notifications

| Method and path | Notes |
|---|---|
| GET `/api/notifications` | the caller's notifications, newest first. Also creates "due soon" (within 2 days) and "overdue" reminders for the caller's tasks, once per stage |
| PATCH `/api/notifications/read-all` | returns `{updated_count}` |
| PATCH `/api/notifications/{id}/read` | 404 if missing or not yours |
| DELETE `/api/notifications/{id}` | 404 if missing or not yours |

Types: `task_assigned`, `project_update`, `deadline`, `test_result`, `defect_reported`, `defect_status`, `reward`. A type is skipped when the user switched it off in `notification_preferences`.

## 11. Invitations

| Method and path | Who | Notes |
|---|---|---|
| POST `/api/invitations` | project's manager | body `email` (5-254), `role` (`member`, `tester`, `developer`; default `member`), `project_id`. 409 if a pending invitation exists. Expires after 7 days. If the person already has an account they are notified |
| GET `/api/invitations` | signed-in user | invitations you sent and invitations addressed to your e-mail, with `project_name` and `invited_by_name` |
| POST `/api/invitations/{id}/accept` | the invited e-mail only | adds the user to the project; 403 other user, 400 not pending or expired |
| POST `/api/invitations/{id}/reject` | the invited e-mail only | |

`status`: `pending`, `accepted`, `rejected`, `expired`. The invitation `role` is informational: accepting does not change the user's account role.

## 12. Analytics

GET `/api/analytics/reports?project_id` (members only) returns:

```json
{
  "success": true,
  "message": "Project analytics retrieved successfully",
  "data": {
    "project_id": "...",
    "task_metrics": {"total": 0, "completed": 0, "overdue": 0, "completion_rate": 0},
    "test_metrics": {"total_test_cases": 0, "executed_test_cases": 0, "passed": 0, "failed": 0,
                     "blocked": 0, "not_run": 0, "pass_rate": 0, "total_test_runs": 0},
    "defect_metrics": {"total": 0, "active": 0, "resolved": 0, "resolution_rate": 0},
    "member_task_statistics": [
      {"user_id": "...", "full_name": "...", "total_tasks": 0, "completed_tasks": 0,
       "pending_tasks": 0, "overdue_tasks": 0}
    ]
  }
}
```

Pass rate = passed / executed x 100 (blocked counts as executed; not-run is excluded). Resolution rate = (resolved + closed) / total x 100. Rates are rounded to two decimals and are 0 when the denominator is 0.

## 13. Utility endpoints

- GET `/`: `{"message": "DevFlow API is running"}` (no token).
- GET `/api/protected`: returns `{message, uid, email}` for a valid token and profile. Useful for checking authentication.

## 14. Known limitations

- Role chosen at sign-up is not restricted (section 2).
- No rate limiting.
- No transactions: concurrent writes to a test run's results, to project member lists and to defect rewards can conflict.
- Invalid task assignee on create returns 403 (400 would be more accurate).
- Two error shapes (section 1).

## 15. Change log

| Date | Change |
|---|---|
| 2026-12-20 | All sections marked built. Added defect auto-assignment, workload, leaderboard and rewards; `/api/team`, `/api/activities`, `/api/notifications`, `/api/invitations`, `/api/analytics/reports` details; permission rules checked against the code; known limitations. Fixed the analytics path (`/api/analytics/reports`) |