# DevFlow Firestore Schema

All documents have `created_at` and `updated_at` timestamps unless noted. "ID" means a document ID stored as a string. Calendar dates are `YYYY-MM-DD` strings. **Built** collections are written by current code; **Planned** ones are the design to follow.

## users/{firebase_uid} (Built)
| Field | Type | Notes |
|---|---|---|
| uid, email, full_name | string | |
| role | string | project_manager, developer, qa_engineer |
| photo_url | string or null | |
| title | string | optional, set by profile update |
| avatar_color | string | optional |
| activity_status | string | optional: online, away, offline |
| notification_preferences | map | optional, 6 booleans |

Missing optional fields: the frontend applies its own defaults.

## projects/{id} (Built)
| Field | Type | Notes |
|---|---|---|
| name, description, key | string | |
| manager_id, created_by | string | user ID |
| member_ids | array of string | includes manager |
| status | string | planning, active, on_hold, completed |
| priority | string | low, medium, high, critical |
| budget | number | |
| progress | number | starts at 0 |
| start_date | string | |
| due_date | string or null | |
| milestones | array of map | id, title, due_date, done |

## tasks/{id} (Built)
| Field | Type | Notes |
|---|---|---|
| project_id, assignee_id, created_by | string | |
| title, description | string | |
| priority | string | low, medium, high, critical |
| status | string | backlog, to_do, in_progress, in_review, done |
| due_date | string or null | |
| labels | array of string | |
| comments_count | number | |

## test_cases/{id} (Built)
| Field | Type | Notes |
|---|---|---|
| project_id, created_by | string | |
| task_id, assignee_id | string or null | |
| title, description, preconditions | string | |
| steps | array of string | |
| expected_result, actual_result | string | |
| priority | string | low, medium, high, critical |
| type | string | functional, integration, regression, ui, performance, security |
| status | string | active, inactive |
| last_status | string | not_run, passed, failed, blocked |
| last_executed_at | timestamp or null | set by test execution |

Documents created before these changes lack `type`, `last_status` and the other new fields. Treat them as `functional` and `not_run`, or recreate test data. Filtering by `last_status` will not return them.

## test_runs/{id} (Planned)
`project_id`, `name`, `executed_by_id`, `execution_date`, `notes`: string. `test_case_ids`: array. `results`: map of test case ID to `{status, actual_result, notes, executed_at}`.

## test_executions/{id} (Planned, never updated)
`project_id`, `test_case_id`, `test_run_id` (or null), `executed_by_id`, `status` (passed, failed, blocked), `actual_result`, `notes`, `executed_at`.

## defects/{id} (Planned)
`project_id`, `title`, `description`, `steps_to_reproduce`, `assignee_id`, `reporter_id`: string. `severity`, `priority`: low, medium, high, critical. `status`: open, in_progress, resolved, closed. `test_case_id`, `test_run_id`, `task_id`: string or null. `reported_at`: timestamp.

## activities/{id} (Planned)
`project_id`, `actor_id`, `actor_name`, `detail`, `context`, `kind` (task, test, defect, project, team), `created_at`.

## notifications/{id} (Planned)
`user_id`, `type` (task_assigned, project_update, deadline, test_result, defect_reported, defect_status), `title`, `message`, `link`, `read` (boolean), `created_at`.

## invitations/{id} (Planned)
`project_id`, `email`, `role`, `invited_by`, `status` (pending, accepted, rejected, expired), `expires_at`.