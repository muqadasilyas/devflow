# DevFlow Firestore Schema

Last verified against the backend code: **20 December 2026**. Every collection below is written by current code (`app/modules/*/service.py`).

## Conventions

- "ID" means a Firestore document ID stored as a string. Relationships are plain ID strings or arrays of IDs. **Firestore does not enforce them**, so the backend checks them in code.
- Calendar dates (`due_date`, `start_date`, `execution_date`) are `YYYY-MM-DD` strings.
- Timestamps are UTC. Most collections use Firestore timestamps for `created_at` and `updated_at`. Exceptions are listed in the table in section 2.
- Fields marked *optional* may be missing from older documents. Readers must tolerate that.
- Access is only through the FastAPI backend using the Firebase Admin SDK. Client-side Firestore access should be denied (see section 4).

## 1. Entity-relationship overview

```mermaid
erDiagram
    users ||--o{ projects : "manages (manager_id)"
    users }o--o{ projects : "member_ids[]"
    projects ||--o{ tasks : project_id
    projects ||--o{ test_cases : project_id
    projects ||--o{ test_runs : project_id
    projects ||--o{ defects : project_id
    projects ||--o{ activities : project_id
    projects ||--o{ invitations : project_id
    projects ||--o{ reward_points : project_id
    users ||--o{ tasks : assignee_id
    users ||--o{ defects : "assignee_id / reporter_id"
    users ||--o{ notifications : user_id
    users ||--o{ reward_points : user_id
    tasks ||--o{ test_cases : "task_id (optional)"
    tasks ||--o{ defects : "task_id (optional)"
    test_cases ||--o{ test_executions : test_case_id
    test_runs ||--o{ test_executions : "test_run_id (optional)"
    test_runs }o--o{ test_cases : "test_case_ids[]"
    test_cases ||--o{ defects : "test_case_id (optional)"
    test_runs ||--o{ defects : "test_run_id (optional)"
    defects ||--o{ reward_points : defect_id
```

## 2. Collections

Timestamp exceptions: `activities.created_at` is an ISO 8601 **string** and there is no `updated_at`; `notifications` and `invitations` have no `updated_at`; `invitations` has no `created_at`.

### users/{firebase_uid}

| Field | Type | Notes |
|---|---|---|
| uid | string | Same as the document ID |
| email | string | From the verified token; stored as given by Firebase |
| full_name | string | 2-100 characters |
| role | string | `project_manager`, `developer`, `qa_engineer`. Chosen at sign-up |
| photo_url | string or null | |
| created_at, updated_at | timestamp | |
| title | string | optional, max 100 |
| avatar_color | string | optional, `#RRGGBB` |
| activity_status | string | optional: `online`, `away`, `offline` |
| notification_preferences | map | optional: booleans `task_assignments`, `project_updates`, `deadlines`, `test_results`, `defect_updates`, `email_digest` |

### projects/{id}

| Field | Type | Notes |
|---|---|---|
| name | string | 1-70 characters |
| description | string | 1-220 characters |
| key | string | max 10, may be empty |
| manager_id, created_by | string | user ID. Invariant: `manager_id` is always in `member_ids` |
| member_ids | array of string | includes the manager. Queried with `array_contains` |
| status | string | `planning`, `active`, `on_hold`, `completed` |
| priority | string | `low`, `medium`, `high`, `critical` |
| budget | number | >= 0 |
| progress | number | starts at 0 |
| start_date | string | defaults to today |
| due_date | string or null | |
| milestones | array of map | `{id, title, due_date, done}` |
| created_at, updated_at | timestamp | |

### tasks/{id}

| Field | Type | Notes |
|---|---|---|
| project_id, assignee_id, created_by | string | assignee must be a project member |
| title | string | 1-100 |
| description | string | 1-260 |
| priority | string | `low`, `medium`, `high`, `critical` |
| status | string | `backlog`, `to_do`, `in_progress`, `in_review`, `done` |
| due_date | string or null | |
| labels | array of string | |
| comments_count | number | |
| deadline_notice | string | optional. Marker such as `soon:2026-12-25` or `overdue:2026-12-25`, so each reminder stage is sent once |
| created_at, updated_at | timestamp | |

### test_cases/{id}

| Field | Type | Notes |
|---|---|---|
| project_id, created_by | string | |
| task_id, assignee_id | string or null | |
| title | string | 1-100 |
| description | string | 1-300 |
| preconditions | string | max 500 |
| steps | array of string | at least 1 |
| expected_result | string | 1-500 |
| actual_result | string | max 1000 |
| priority | string | `low`, `medium`, `high`, `critical` |
| type | string | `functional`, `integration`, `regression`, `ui`, `performance`, `security` |
| status | string | `active`, `inactive` |
| last_status | string | `not_run`, `passed`, `failed`, `blocked`. Updated by every execution |
| last_executed_at | timestamp or null | set by every execution |
| created_at, updated_at | timestamp | |

Documents created before `type` and `last_status` existed lack them. Treat them as `functional` and `not_run`.

### test_runs/{id}

| Field | Type | Notes |
|---|---|---|
| project_id, executed_by_id | string | |
| name | string | 1-100 |
| execution_date | string | defaults to today |
| notes | string | max 500 |
| test_case_ids | array of string | de-duplicated; every case must belong to the same project |
| results | map | test case ID to `{status, actual_result, notes, executed_at}`. Removing a case from the run removes its result |
| created_at, updated_at | timestamp | |

### test_executions/{id}

Append-only history. Never updated, and kept when a run is deleted.

| Field | Type | Notes |
|---|---|---|
| project_id, test_case_id | string | |
| test_run_id | string or null | null for a single execution outside a run |
| executed_by_id | string | from the token |
| status | string | `passed`, `failed`, `blocked` |
| actual_result | string | max 1000 |
| notes | string | max 500 |
| executed_at | timestamp | |
| created_at, updated_at | timestamp | |

### defects/{id}

| Field | Type | Notes |
|---|---|---|
| project_id | string | |
| title | string | 1-120 |
| description | string | max 1000 |
| steps_to_reproduce | string | max 2000 |
| severity, priority | string | `low`, `medium`, `high`, `critical` (priority defaults to `medium`) |
| status | string | `open` (default), `in_progress`, `resolved`, `closed` |
| reporter_id | string | from the token |
| reported_at | timestamp | |
| assignee_id | string or null | must be a developer in the project. Null if nobody could be assigned |
| assigned_at | timestamp or null | set whenever the assignee is set |
| auto_assigned | boolean | true when the system chose the developer with the lowest workload |
| assigned_while_overloaded | boolean | true when the assignee's workload score was >= 15 at assignment |
| resolved_at | timestamp or null | set on the first move to `resolved` |
| reward_paid | boolean | true once the fix reward has been written |
| test_case_id, test_run_id, task_id | string or null | each must belong to the same project |
| created_at, updated_at | timestamp | |

### reward_points/{id}

One document per award. Written by the defect workflow.

| Field | Type | Notes |
|---|---|---|
| user_id, project_id, defect_id | string | |
| points | number | integer |
| reason | string | for example `Resolved a high bug, assigned while at full capacity, fixed within 48 hours` |
| created_at, updated_at | timestamp | |

Point rules (constants in `defects/service.py`): fix points low 2, medium 4, high 6, critical 10; x1.5 (rounded) if assigned while overloaded; +2 if fixed within 48 hours of assignment; +5 for taking a defect while at full capacity (workload score >= 15). Workload score = open task weights (low 1, medium 2, high 3, critical 4) + 2 per overdue task + open defect weights (low 1, medium 2, high 3, critical 5).

### activities/{id}

| Field | Type | Notes |
|---|---|---|
| project_id | string | |
| actor_id, actor_name | string | who did it |
| detail | string | for example `created task` |
| context | string or null | title of the item |
| kind | string | `task`, `test`, `defect`, `project`, `team` |
| created_at | **string** | ISO 8601 UTC. No `updated_at` |

### notifications/{id}

| Field | Type | Notes |
|---|---|---|
| user_id | string | recipient |
| type | string | `task_assigned`, `project_update`, `deadline`, `test_result`, `defect_reported`, `defect_status`, `reward` |
| title, message | string | |
| link | string or null | front-end route such as `/tasks` |
| read | boolean | |
| created_at | timestamp | No `updated_at` |

Preference switches: `task_assigned` -> `task_assignments`, `project_update` -> `project_updates`, `deadline` -> `deadlines`, `test_result` -> `test_results`, `defect_reported` and `defect_status` -> `defect_updates`. `reward` has no switch.

### invitations/{id}

| Field | Type | Notes |
|---|---|---|
| project_id | string | |
| email | string | lower-cased |
| role | string | `member`, `tester`, `developer` (not the same list as `users.role`) |
| invited_by | string | user ID of the manager |
| status | string | `pending`, `accepted`, `rejected`, `expired` |
| expires_at | timestamp | seven days after creation |

## 3. Indexes and queries

All queries use equality filters (`==`, `array_contains`) on a single collection and sort in Python, so **no composite indexes are required**. Frequent filters: `projects.member_ids`, `tasks.project_id`, `tasks.assignee_id`, `defects.project_id`, `defects.assignee_id`, `notifications.user_id`, `invitations.email`, `invitations.invited_by`, `users.email`.

## 4. Integrity and security notes

- **No transactions are used.** Concurrent writes can overwrite each other in `test_runs.results`, `projects.member_ids` (invitation accept, team update) and can double-pay `reward_points`. See the project quality reports.
- **Project delete** removes `tasks`, `test_cases`, `test_runs`, `test_executions`, `defects` and the project. It does **not** remove `reward_points`, `notifications`, `activities` or `invitations` for that project.
- Recommended Firestore security rules: deny all client reads and writes (`allow read, write: if false;`). The backend uses the Admin SDK, which bypasses rules.
- The service-account key is never stored in the repository. See the README.

## 5. Change log

| Date | Change |
|---|---|
| 2026-12-20 | Marked every collection as built. Added `reward_points`, defect assignment and reward fields, `tasks.deadline_notice`, `reward` notification type, the `invitations` role list, timestamp exceptions, indexes and integrity notes. Added the ER diagram |