
# DevFlow API Contract

## 1. General API Rules

- Base URL: `/api`
- All protected endpoints require Firebase ID token authentication.
- Header: `Authorization: Bearer <FIREBASE_ID_TOKEN>`
- Request and response format: JSON.
- Use snake_case for backend field names.
- The backend obtains the authenticated user's UID from the verified token.
- Never trust the frontend to provide the creator's identity or role.

---

## 2. Projects API

### 2.1 Create Project

**Endpoint:** `POST /api/projects`

**Authentication:** Required

**Request body:**

{
  "name": "Mobile Onboarding",
  "description": "Build a mobile onboarding experience"
}

**Validation:**
- name: Required, 1–70 characters.
- description: Required, 1–220 characters.

**Backend-generated fields:**
- id
- manager_id (authenticated user's UID)
- status (default: planning)
- start_date (current date)
- due_date (null initially)
- progress (0)
- member_ids (initially includes the creator's UID)
- created_by
- created_at
- updated_at

**Success response:** HTTP 201

{
  "success": true,
  "message": "Project created successfully",
  "data": {
    "id": "firestore-document-id",
    "name": "Mobile Onboarding",
    "description": "Build a mobile onboarding experience",
    "status": "planning",
    "manager_id": "firebase-user-uid",
    "start_date": "2026-12-12",
    "due_date": null,
    "progress": 0,
    "member_ids": ["firebase-user-uid"]
  }
}

### 2.2 Get All Projects

**Endpoint:** `GET /api/projects`

**Authentication:** Required

Returns projects accessible to the authenticated user.

**Success response:** HTTP 200

{
  "success": true,
  "data": []
}

### 2.3 Get Project Details

**Endpoint:** `GET /api/projects/{project_id}`

**Authentication:** Required

Returns the details of one project.

**Success response:** HTTP 200

**If the project does not exist:** HTTP 404

### 2.4 Update Project

**Endpoint:** `PATCH /api/projects/{project_id}`

**Authentication:** Required

Allows permitted users to update project information.

**Possible editable fields:**
- name
- description
- status
- due_date

**Success response:** HTTP 200

**If the project does not exist:** HTTP 404

---

## 3. Project Status Values

Backend values:

- planning
- active
- on_hold
- completed

Frontend display labels:

- Planning
- Active
- On hold
- Completed


---

## 4. Tasks API

### 4.1 Create Task

**Endpoint:** `POST /api/tasks`

**Authentication:** Required

**Request body:**

{
  "title": "Validate saved payment methods",
  "description": "Confirm cards remain available after sign-in.",
  "project_id": "project-document-id",
  "assignee_id": "firebase-user-uid",
  "priority": "high",
  "due_date": "2026-12-18",
  "status": "to_do"
}

**Validation:**
- title: Required.
- description: Required.
- project_id: Required; project must exist.
- assignee_id: Required; user must be a member of the project.
- priority: low, medium, high, critical.
- due_date: YYYY-MM-DD.
- status: backlog, to_do, in_progress, in_review, done.

**Backend-generated fields:**
- id
- created_by
- comments_count (default: 0)
- created_at
- updated_at

**Success response:** HTTP 201

{
  "success": true,
  "message": "Task created successfully",
  "data": {
    "id": "task-document-id",
    "title": "Validate saved payment methods",
    "project_id": "project-document-id",
    "assignee_id": "firebase-user-uid",
    "priority": "high",
    "status": "to_do",
    "comments_count": 0
  }
}

### 4.2 Get Tasks

**Endpoint:** `GET /api/tasks`

**Authentication:** Required

Returns tasks from projects the authenticated user is allowed to access.

Optional query parameters:
- project_id
- assignee_id
- status
- priority

**Success response:** HTTP 200

{
  "success": true,
  "data": []
}

### 4.3 Get Task Details

**Endpoint:** `GET /api/tasks/{task_id}`

**Authentication:** Required

Returns details of a specific task.

**If the task does not exist:** HTTP 404.

### 4.4 Update Task

**Endpoint:** `PATCH /api/tasks/{task_id}`

**Authentication:** Required

Allows permitted users to update:
- title
- description
- assignee_id
- priority
- due_date

**Success response:** HTTP 200.

### 4.5 Update Task Status

**Endpoint:** `PATCH /api/tasks/{task_id}/status`

**Authentication:** Required

This endpoint supports the frontend's drag-and-drop task board.

**Request body:**

{
  "status": "in_progress"
}

Allowed values:
- backlog
- to_do
- in_progress
- in_review
- done

**Success response:** HTTP 200.

{
  "success": true,
  "message": "Task status updated successfully",
  "data": {
    "id": "task-document-id",
    "status": "in_progress"
  }
}

---

## 5. Task Status Mapping

| Frontend label | Backend value |
|---|---|
| Backlog | backlog |
| To Do | to_do |
| In Progress | in_progress |
| In Review | in_review |
| Done | done |

## 6. Task Priority Mapping

| Frontend label | Backend value |
|---|---|
| Low | low |
| Medium | medium |
| High | high |
| Critical | critical |


---

## 7. Test Cases API

### 7.1 Create Test Case

**Endpoint:** POST /api/test-cases

**Authentication:** Required

**Request body:**

{
  "title": "Complete checkout with a saved card",
  "description": "Verify the saved-card purchase journey.",
  "project_id": "project-document-id",
  "module": "Checkout",
  "priority": "critical",
  "type": "regression",
  "assigned_to": "firebase-user-uid",
  "preconditions": "A signed-in customer has a saved card.",
  "steps": [
    "Open the cart.",
    "Select the saved card.",
    "Place the order."
  ],
  "expected": "The order is created successfully."
}

**Validation:**
- title: Required, maximum 120 characters.
- description: Required, maximum 260 characters.
- project_id: Required.
- module: Required, maximum 60 characters.
- priority: low, medium, high, critical.
- type: functional, regression, smoke, integration.
- assigned_to: Must identify a QA engineer.
- preconditions: Required.
- steps: At least one step.
- expected: Required.

**Backend-generated fields:**
- id
- last_status (not_run)
- created_by
- created_at
- updated_at

**Success response:** HTTP 201.

### 7.2 Get Test Cases

**Endpoint:** GET /api/test-cases

**Authentication:** Required

Optional query parameters:
- project_id
- assigned_to
- priority
- last_status

Returns test cases accessible to the authenticated user.

**Success response:** HTTP 200.

### 7.3 Get Test Case Details

**Endpoint:** GET /api/test-cases/{test_case_id}

**Authentication:** Required

Returns the complete test case, including its steps and expected result.

### 7.4 Update Test Case

**Endpoint:** PATCH /api/test-cases/{test_case_id}

**Authentication:** Required

Editable fields:
- title
- description
- module
- priority
- type
- assigned_to
- preconditions
- steps
- expected

---

## 8. Test Runs API

### 8.1 Execute Test Case / Record Test Run

**Endpoint:** POST /api/test-runs

**Authentication:** Required

**Request body:**

{
  "test_case_id": "test-case-document-id",
  "result": "failed",
  "actual": "The checkout displays a payment error.",
  "notes": "Tested on Chrome using the latest build."
}

**Validation:**
- test_case_id: Required; test case must exist.
- result: passed, failed, blocked.
- actual: Required.
- notes: Optional.

**Backend-generated fields:**
- id
- project_id
- tester_id (authenticated user's UID)
- executed_at
- created_at

**Additional behaviour:**
- Update the test case's last_status.
- Preserve the execution as a separate test run.
- A failed result can be linked to a reported defect.

**Success response:** HTTP 201.

### 8.2 Get Test Runs

**Endpoint:** GET /api/test-runs

**Authentication:** Required

Optional query parameters:
- project_id
- test_case_id
- result
- tester_id

Returns execution history accessible to the user.

### 8.3 Get Test Run Details

**Endpoint:** GET /api/test-runs/{test_run_id}

**Authentication:** Required

Returns the execution details, actual result, notes and related test case.

---

## 9. Defects API

### 9.1 Report Defect

**Endpoint:** POST /api/defects

**Authentication:** Required

**Request body:**

{
  "title": "Checkout fails with a declined card",
  "project_id": "project-document-id",
  "related_case_id": "test-case-document-id",
  "severity": "high",
  "priority": "high",
  "assignee_id": "firebase-user-uid",
  "description": "Checkout does not recover after payment failure.",
  "steps": "1. Open checkout. 2. Use a declined card.",
  "expected": "Customer can retry payment.",
  "actual": "The checkout remains blocked."
}

**Validation:**
- title: Required, maximum 120 characters.
- project_id: Required.
- related_case_id: Optional.
- severity: low, medium, high, critical.
- priority: low, medium, high, critical.
- assignee_id: Required.
- description: Required.
- steps: Required.
- expected: Required.
- actual: Required.

**Backend-generated fields:**
- id
- status (open)
- reported_by
- reported_at
- comments_count (0)
- created_at
- updated_at

**Success response:** HTTP 201.

### 9.2 Get Defects

**Endpoint:** GET /api/defects

**Authentication:** Required

Optional query parameters:
- project_id
- status
- severity
- assignee_id

### 9.3 Get Defect Details

**Endpoint:** GET /api/defects/{defect_id}

**Authentication:** Required

### 9.4 Update Defect

**Endpoint:** PATCH /api/defects/{defect_id}

**Authentication:** Required

Editable fields:
- title
- description
- severity
- priority
- assignee_id
- steps
- expected
- actual

### 9.5 Update Defect Status

**Endpoint:** PATCH /api/defects/{defect_id}/status

**Authentication:** Required

**Request body:**

{
  "status": "in_progress"
}

Allowed values:
- open
- assigned
- in_progress
- resolved
- closed
- reopened

**Success response:** HTTP 200.

---

## 10. QA Status and Type Mappings

### Test Case Status

| Frontend label | Backend value |
|---|---|
| Not Run | not_run |
| Passed | passed |
| Failed | failed |
| Blocked | blocked |

### Test Run Result

| Frontend label | Backend value |
|---|---|
| Passed | passed |
| Failed | failed |
| Blocked | blocked |

### Test Case Type

| Frontend label | Backend value |
|---|---|
| Functional | functional |
| Regression | regression |
| Smoke | smoke |
| Integration | integration |

### Defect Status

| Frontend label | Backend value |
|---|---|
| Open | open |
| Assigned | assigned |
| In Progress | in_progress |
| Resolved | resolved |
| Closed | closed |
| Reopened | reopened |


---

## 11. Activity API

### 11.1 Get Workspace Activity

**Endpoint:** GET /api/activities

**Authentication:** Required

Returns the activity timeline visible to the authenticated user.

Optional query parameter:
- kind: task, test, defect, project, team

**Activity document fields:**

| Field | Type | Description |
|---|---|---|
| id | string | Activity document ID |
| actor_id | string | Firebase UID of the user who performed the action |
| actor_name | string | Display name of the actor |
| detail | string | Description of the action |
| context | string | Related project, task, test or defect |
| kind | string | task, test, defect, project, team |
| created_at | timestamp | Event creation time |

**Success response:** HTTP 200

{
  "success": true,
  "data": []
}

Activities should be generated by backend operations, not manually submitted by the frontend.

---

## 12. Notifications API

### 12.1 Get Notifications

**Endpoint:** GET /api/notifications

**Authentication:** Required

Returns notifications belonging to the authenticated user.

Optional query parameter:
- read: true or false

**Notification document fields:**

| Field | Type | Description |
|---|---|---|
| id | string | Notification document ID |
| user_id | string | Recipient's Firebase UID |
| title | string | Notification title |
| detail | string | Notification description |
| type | string | Task, Test, Defect, Deadline, Comment |
| created_at | timestamp | Notification creation time |
| read | boolean | Whether notification has been read |
| related_id | string or null | Related resource ID |

**Success response:** HTTP 200

{
  "success": true,
  "data": []
}

### 12.2 Mark One Notification as Read

**Endpoint:** PATCH /api/notifications/{notification_id}/read

**Authentication:** Required

Marks one notification as read.

The backend must verify that the notification belongs to the authenticated user.

**Success response:** HTTP 200

{
  "success": true,
  "message": "Notification marked as read"
}

### 12.3 Mark All Notifications as Read

**Endpoint:** PATCH /api/notifications/read-all

**Authentication:** Required

Marks all notifications belonging to the authenticated user as read.

**Success response:** HTTP 200

{
  "success": true,
  "message": "All notifications marked as read"
}

### 12.4 Notification Types

- Task
- Test
- Defect
- Deadline
- Comment

---

## 13. Reports and Analytics API

### 13.1 Get Project Quality Report

**Endpoint:** GET /api/analytics/reports

**Authentication:** Required

Optional query parameter:
- project_id

If project_id is omitted, return workspace-wide metrics.

If project_id is provided, calculate metrics for that project only.

### Metrics Required by the Frontend

**1. Test Pass Rate**

Calculate:

pass_rate = (passed test cases / executed test cases) × 100

Executed test cases include:
- Passed
- Failed
- Blocked

Not Run cases are excluded.

If no cases have been executed, pass_rate = 0.

**2. Executed Cases**

Number of test cases whose last_status is not "not_run".

**3. Failed Runs**

Number of test run records whose result is "failed".

This metric counts execution records, not unique test cases.

**4. Open Defects**

Count defects whose status is not:
- resolved
- closed

### Chart 1: Test Case Health

Return counts for:
- passed
- failed
- blocked
- not_run

### Chart 2: Project Quality Comparison

For each accessible project, return:
- project_id
- project_name
- pass_rate
- open_defects

### Example Success Response

HTTP 200

{
  "success": true,
  "data": {
    "summary": {
      "pass_rate": 85,
      "passed": 17,
      "failed": 2,
      "blocked": 1,
      "not_run": 3,
      "total": 23,
      "executed": 20,
      "failed_runs": 4,
      "open_defects": 5
    },
    "test_case_health": {
      "passed": 17,
      "failed": 2,
      "blocked": 1,
      "not_run": 3
    },
    "project_comparison": []
  }
}

The example numbers are illustrative, not actual project data.

---

## 14. Module Ownership

| Module | Responsible member |
|---|---|
| Projects | Member 1 |
| Tasks | Member 1 |
| Test Cases | Member 2 |
| Test Runs | Member 2 |
| Defects | Member 2 |
| Activities | Member 3 |
| Notifications | Member 3 |
| Reports and Analytics | Member 3 |
| Authentication and Users | Shared |

---

## 15. Team API

The Team page represents a workspace-wide team directory. It is not limited to an individual project.

### 15.1 Get Workspace Team Members

**Endpoint:** `GET /api/team/members`

**Authentication:** Required

Returns all members of the authenticated user's workspace.

Each member should include:

- user_id
- name
- email
- role
- project_count
- active_task_count
- membership_status

Optional query parameters:

- search: Search by member name or email.
- role: Filter by project_manager, developer, or qa_engineer.

**Success response:** HTTP 200

### 15.2 Invite a Team Member

**Endpoint:** `POST /api/team/invitations`

**Authentication:** Required

**Request body:**

```json
{
  "name": "Sarah Ahmed",
  "email": "sarah@example.com",
  "role": "developer"
}