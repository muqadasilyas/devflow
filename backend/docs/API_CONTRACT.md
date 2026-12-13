# DevFlow API Contract

Status: **Built** = in the backend once the Member 1 changes are applied. **Planned** = not coded yet.

## 1. General rules
- Base URL `/api`. JSON, `snake_case` fields, dates `YYYY-MM-DD`, timestamps UTC.
- Header: `Authorization: Bearer <Firebase ID token>`.
- Creator, reporter and tester IDs come from the token, never the request body.
- Success: `{"success": true, "message": "...", "data": {}}` (reads may omit `message`).
- Errors: `{"detail": "..."}` or `{"success": false, "message": "...", "error_code": "..."}`. Validation errors are 422.
- Exception: the user profile routes do not use the success format.
- Roles: `project_manager`, `developer`, `qa_engineer`.

## 2. Users (Built)

| Method and path | Body / notes | Response |
|---|---|---|
| POST `/users/profile` | `full_name` (2-100), `role` (default `developer`), `photo_url?` | `{message, user}`; 409 if it exists |
| GET `/users/me` | | profile object; 404 if none |
| PUT `/users/me` | any of `full_name`, `photo_url`, `title` (max 100), `avatar_color` (`#RRGGBB`), `activity_status` (`online`, `away`, `offline`), `notification_preferences` | `{message, user}` |

`notification_preferences`: booleans `task_assignments`, `project_updates`, `deadlines`, `test_results`, `defect_updates`, `email_digest`. Send the whole object.

## 3. Projects (Built)

| Method and path | Who | Notes |
|---|---|---|
| POST `/projects` | project_manager role | 201 |
| GET `/projects` | members | own projects |
| GET `/projects/{id}` | members | |
| PATCH `/projects/{id}` | project manager | |
| DELETE `/projects/{id}` | project manager | also deletes tasks, test cases, runs, executions, defects |
| GET `/projects/{id}/members` | members | |
| POST `/projects/{id}/members` | project manager | `{"email": "..."}` |
| DELETE `/projects/{id}/members/{user_id}` | project manager | manager cannot be removed |

Create: `name` (1-70), `description` (1-220), optional `key` (max 10), `priority` (default `medium`), `budget` (>= 0), `milestones`, `status` (default `planning`), `start_date` (default today), `due_date`, `member_ids`. The creator becomes manager and member.

Update: any create field plus `manager_id`. Null values are ignored.

`status`: `planning`, `active`, `on_hold`, `completed`. `priority`: `low`, `medium`, `high`, `critical`. Milestone: `{id, title, due_date, done}`; send the whole list on update.

## 4. Tasks (Built)

| Method and path | Who |
|---|---|
| POST `/tasks` | project manager |
| GET `/tasks?project_id&assignee_id&status&priority` | members |
| GET `/tasks/{id}` | members |
| PATCH `/tasks/{id}` | project manager |
| PATCH `/tasks/{id}/status` | project manager or assignee |
| DELETE `/tasks/{id}` | project manager |

Create: `title` (1-100), `description` (1-260), `project_id`, `assignee_id` (a member), `priority`, optional `due_date`, `status` (default `to_do`), `labels`.
Update: `title`, `description`, `assignee_id`, `priority`, `due_date`, `labels`.
`status`: `backlog`, `to_do`, `in_progress`, `in_review`, `done`.

## 5. Test cases (Built)

| Method and path | Who |
|---|---|
| POST `/test-cases` | project manager, or QA engineer member |
| GET `/test-cases?project_id&task_id&status&priority&assignee_id&last_status` | members with access |
| GET `/test-cases/{id}` | members with access |
| PATCH `/test-cases/{id}` | project manager, or QA engineer member |
| DELETE `/test-cases/{id}` | project manager, or QA engineer member |

Developers see cases without a task, and cases whose task is assigned to them.

Create: `project_id`, `title` (1-100), `description` (1-300), `steps` (at least 1), `expected_result` (1-500), `priority`, optional `task_id`, `preconditions` (max 500), `type` (default `functional`), `assignee_id` (a member), `actual_result` (max 1000), `last_status` (default `not_run`).
Update: all of these except `project_id` and `task_id`, plus `status`.
`type`: `functional`, `integration`, `regression`, `ui`, `performance`, `security`.
`status`: `active`, `inactive`. `last_status`: `not_run`, `passed`, `failed`, `blocked`.

## 6. Test runs (Planned)
- POST, GET `/test-runs` (filter `project_id`)
- GET, PATCH, DELETE `/test-runs/{id}`
- PUT `/test-runs/{id}/results/{test_case_id}`: `status`, `actual_result`, `notes`
- POST, GET `/test-cases/{id}/executions`: single execution and history

Create: `name`, `project_id`, `execution_date`, `test_case_ids`, `notes`. Every saved result adds an execution and updates `last_status` and `last_executed_at`.

## 7. Defects (Planned)
- POST, GET `/defects` (filter `project_id`, `status`, `severity`, `assignee_id`)
- GET, PATCH, DELETE `/defects/{id}`

Create: `title`, `description`, `project_id`, `severity`, `priority`, `assignee_id`, `steps_to_reproduce`, optional `test_case_id`, `test_run_id`, `task_id`.
`status`: `open` (default), `in_progress`, `resolved`, `closed`.

## 8. Team (Planned)
- GET `/team/members?search&role`: people sharing a project with you, with `project_ids`, `active_task_count`
- PATCH `/team/members/{user_id}`: `title`, `role`, `project_ids` (manager, own projects only)
- DELETE `/team/members/{user_id}`: removes from your projects, keeps the account

## 9. Activities (Planned)
- GET `/activities?kind` where kind is `task`, `test`, `defect`, `project`, `team`. Created by the backend only.

## 10. Notifications (Planned)
- GET `/notifications?read`
- PATCH `/notifications/{id}/read`, PATCH `/notifications/read-all`
- DELETE `/notifications/{id}`

Types: `task_assigned`, `project_update`, `deadline`, `test_result`, `defect_reported`, `defect_status`.

## 11. Invitations (Planned)
- POST `/invitations`: `email`, `role`, `project_id`
- GET `/invitations`
- POST `/invitations/{id}/accept`, `/invitations/{id}/reject`

## 12. Reports (Planned)
- GET `/analytics/reports?project_id`: pass rate (passed / executed x 100), counts by `last_status`, active defects (`open`, `in_progress`), defect resolution %, overdue tasks, per-project completion, per-member open and done tasks.