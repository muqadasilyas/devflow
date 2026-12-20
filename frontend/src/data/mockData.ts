import type {
  Defect,
  Notification,
  Project,
  Task,
  TestCase,
  TestRun,
  User,
} from "../types";

const day = 24 * 60 * 60 * 1000;
const now = Date.now();
export const daysAgo = (n: number) => new Date(now - n * day).toISOString().slice(0, 10);
export const daysAhead = (n: number) => new Date(now + n * day).toISOString().slice(0, 10);

export const seedUsers: User[] = [
  { id: "u-1", name: "Sarah Mitchell", email: "sarah.mitchell@devflow.io", role: "admin", title: "Engineering Director", avatarColor: "#22d3ee", activityStatus: "online", projectIds: ["p-1", "p-2", "p-3"], joinedDate: daysAgo(720) },
  { id: "u-2", name: "James Carter", email: "james.carter@devflow.io", role: "project-manager", title: "Senior Project Manager", avatarColor: "#ffc43d", activityStatus: "online", projectIds: ["p-1", "p-2"], joinedDate: daysAgo(650) },
  { id: "u-3", name: "Priya Sharma", email: "priya.sharma@devflow.io", role: "developer", title: "Frontend Engineer", avatarColor: "#ff3d9a", activityStatus: "away", projectIds: ["p-1", "p-3"], joinedDate: daysAgo(540) },
  { id: "u-4", name: "Marcus Lee", email: "marcus.lee@devflow.io", role: "developer", title: "Backend Engineer", avatarColor: "#22d3ee", activityStatus: "online", projectIds: ["p-2", "p-3"], joinedDate: daysAgo(480) },
  { id: "u-5", name: "Elena Rodriguez", email: "elena.rodriguez@devflow.io", role: "qa-engineer", title: "QA Lead", avatarColor: "#ff3d9a", activityStatus: "online", projectIds: ["p-1", "p-2", "p-3"], joinedDate: daysAgo(430) },
  { id: "u-6", name: "Tom Becker", email: "tom.becker@devflow.io", role: "qa-engineer", title: "QA Engineer", avatarColor: "#ff5a5f", activityStatus: "offline", projectIds: ["p-1", "p-2"], joinedDate: daysAgo(310) },
  { id: "u-7", name: "Aisha Okafor", email: "aisha.okafor@devflow.io", role: "developer", title: "Full-stack Engineer", avatarColor: "#8a90b4", activityStatus: "away", projectIds: ["p-2", "p-3"], joinedDate: daysAgo(260) },
  { id: "u-8", name: "Daniel Novak", email: "daniel.novak@devflow.io", role: "viewer", title: "Product Analyst", avatarColor: "#8a90b4", activityStatus: "offline", projectIds: ["p-1"], joinedDate: daysAgo(120) },
];

export const seedProjects: Project[] = [
  {
    id: "p-1", key: "APX", name: "Apex Commerce Platform",
    description: "Rebuild of the customer-facing e-commerce storefront with a new design system and checkout flow.",
    ownerId: "u-2", memberIds: ["u-1", "u-2", "u-3", "u-5", "u-6", "u-8"],
    startDate: daysAgo(90), deadline: daysAhead(45), status: "active", priority: "critical", budget: 240000,
    milestones: [
      { id: "m-1", title: "Design system complete", dueDate: daysAgo(45), done: true },
      { id: "m-2", title: "Checkout flow beta", dueDate: daysAhead(10), done: false },
      { id: "m-3", title: "Public launch", dueDate: daysAhead(45), done: false },
    ],
  },
  {
    id: "p-2", key: "MRB", name: "Mobile Banking Revamp",
    description: "Native mobile banking app overhaul: biometric login, instant transfers and spending insights.",
    ownerId: "u-1", memberIds: ["u-1", "u-2", "u-4", "u-5", "u-6", "u-7"],
    startDate: daysAgo(60), deadline: daysAhead(75), status: "active", priority: "high", budget: 310000,
    milestones: [
      { id: "m-4", title: "Auth & onboarding", dueDate: daysAgo(20), done: true },
      { id: "m-5", title: "Transfers module", dueDate: daysAhead(25), done: false },
      { id: "m-6", title: "App store submission", dueDate: daysAhead(75), done: false },
    ],
  },
  {
    id: "p-3", key: "INS", name: "Insights Analytics Dashboard",
    description: "Internal analytics workspace with real-time KPI tracking and exportable reports for operations teams.",
    ownerId: "u-4", memberIds: ["u-1", "u-3", "u-4", "u-5", "u-7"],
    startDate: daysAgo(120), deadline: daysAhead(-14), status: "on-hold", priority: "medium", budget: 95000,
    milestones: [
      { id: "m-7", title: "Data pipeline", dueDate: daysAgo(70), done: true },
      { id: "m-8", title: "Chart library rollout", dueDate: daysAgo(14), done: false },
    ],
  },
  {
    id: "p-4", key: "HLP", name: "Helpdesk Migration",
    description: "Migration of the legacy support ticketing system to a modern self-hosted helpdesk with SLA tracking.",
    ownerId: "u-2", memberIds: ["u-2", "u-4", "u-6"],
    startDate: daysAgo(200), deadline: daysAgo(30), status: "completed", priority: "low", budget: 48000,
    milestones: [
      { id: "m-9", title: "Data import", dueDate: daysAgo(120), done: true },
      { id: "m-10", title: "Cutover", dueDate: daysAgo(30), done: true },
    ],
  },
];

const t = (
  id: string, title: string, projectId: string, assigneeId: string,
  status: Task["status"], priority: Task["priority"], dueIn: number,
  labels: string[], description: string, createdAgo: number,
): Task => ({
  id, title, projectId, assigneeId, status, priority,
  dueDate: daysAhead(dueIn), labels, description,
  createdAt: daysAgo(createdAgo),
});

export const seedTasks: Task[] = [
  t("t-1", "Implement passwordless login screen", "p-1", "u-3", "in-progress", "high", 4, ["frontend", "auth"], "Build the new login screen with magic-link support and error states.", 12),
  t("t-2", "Cart micro-animations", "p-1", "u-3", "done", "low", -3, ["frontend", "polish"], "Add subtle transition animations to the cart drawer and mini cart.", 20),
  t("t-3", "Checkout API integration", "p-1", "u-4", "in-review", "critical", 2, ["backend", "payments"], "Wire the checkout form to the payments service with retry logic.", 15),
  t("t-4", "Product grid virtualization", "p-1", "u-7", "todo", "medium", 9, ["frontend", "performance"], "Virtualize the product grid to keep 60fps scrolling on large catalogs.", 6),
  t("t-5", "Empty states copy review", "p-1", "u-8", "todo", "low", 14, ["design", "content"], "Review and finalize copy for all empty states in the storefront.", 4),
  t("t-6", "Rate-limit checkout endpoint", "p-1", "u-4", "todo", "high", 6, ["backend", "security"], "Add rate limiting to the public checkout endpoint to stop card testing.", 3),
  t("t-7", "Biometric authentication flow", "p-2", "u-4", "in-progress", "critical", 5, ["mobile", "auth"], "Face ID and fingerprint login with secure enclave key storage.", 10),
  t("t-8", "Instant transfer screen", "p-2", "u-7", "in-progress", "high", 8, ["mobile"], "New transfer screen with contact picker and amount keypad.", 8),
  t("t-9", "Spending insights charts", "p-2", "u-3", "in-review", "medium", 3, ["mobile", "charts"], "Category donut and monthly trend charts for the insights tab.", 18),
  t("t-10", "Push notification service", "p-2", "u-4", "done", "medium", -6, ["backend"], "FCM integration for transaction alerts and device token management.", 30),
  t("t-11", "Offline transaction queue", "p-2", "u-7", "todo", "high", 12, ["mobile"], "Queue transfers made offline and sync when connectivity returns.", 5),
  t("t-12", "Accessibility audit fixes", "p-2", "u-3", "todo", "medium", 16, ["mobile", "a11y"], "Fix screen-reader labels and focus order across main flows.", 2),
  t("t-13", "KPI widget library", "p-3", "u-3", "done", "high", -20, ["frontend"], "Reusable KPI card components with sparklines and delta indicators.", 40),
  t("t-14", "CSV export service", "p-3", "u-7", "in-progress", "medium", 7, ["backend"], "Streaming CSV export for large report datasets.", 22),
  t("t-15", "Realtime websocket layer", "p-3", "u-4", "in-review", "high", 1, ["backend"], "Socket layer for live KPI updates with reconnection backoff.", 25),
  t("t-16", "Legacy ticket import script", "p-4", "u-4", "done", "high", -35, ["backend"], "One-time migration script for 40k legacy tickets with attachments.", 60),
  t("t-17", "SLA dashboard", "p-4", "u-6", "done", "medium", -40, ["frontend"], "Agent-facing SLA compliance dashboard with breach alerts.", 55),
  t("t-18", "Retire legacy database", "p-4", "u-4", "done", "low", -28, ["infra"], "Decommission the legacy Postgres instance after cutover verification.", 32),
];

const tc = (
  id: string, title: string, projectId: string, assigneeId: string,
  type: TestCase["type"], priority: TestCase["priority"], status: TestCase["status"],
  description: string, preconditions: string, steps: string[],
  expectedResult: string, actualResult: string, executedAgo: number | null,
): TestCase => ({
  id, title, projectId, assigneeId, type, priority, status, description,
  preconditions, steps, expectedResult, actualResult,
  lastExecutedAt: executedAgo === null ? null : daysAgo(executedAgo),
});

export const seedTestCases: TestCase[] = [
  tc("tc-1", "Guest checkout with credit card", "p-1", "u-5", "functional", "critical", "passed",
    "Verify a guest can complete a purchase with a credit card without creating an account.",
    "Storefront deployed to staging; test card 4242 available.",
    ["Add any product to cart", "Proceed to checkout as guest", "Enter card 4242 4242 4242 4242", "Place order"],
    "Order confirmation page appears with order number and email receipt.",
    "Order confirmed in 3.2s. Receipt email received.", 2),
  tc("tc-2", "Checkout with expired card", "p-1", "u-5", "functional", "high", "failed",
    "Verify the checkout shows a friendly error when the card is expired.",
    "Storefront deployed to staging.",
    ["Add product to cart", "Checkout with card expiring 01/2020", "Submit payment"],
    "Inline error 'Your card has expired' and no charge created.",
    "Generic 500 error page shown; bug reported as DEF-003.", 2),
  tc("tc-3", "Product grid loads 10k products", "p-1", "u-6", "performance", "medium", "passed",
    "Verify the product grid stays under 2s first contentful paint with 10,000 products.",
    "Seeded catalog with 10k products.",
    ["Open /catalog", "Measure FCP in devtools", "Scroll through 5 pages"],
    "FCP under 2s and no frame drops above 100ms.",
    "FCP 1.6s, no long tasks over 90ms.", 5),
  tc("tc-4", "Cart persists across sessions", "p-1", "u-6", "regression", "high", "not-run",
    "Verify the cart survives a full page reload and browser restart.",
    "User has one item in cart.",
    ["Add item to cart", "Reload the page", "Close and reopen the browser"],
    "Cart contents identical after reload and restart.", "", null),
  tc("tc-5", "Face ID login", "p-2", "u-5", "functional", "critical", "passed",
    "Verify a user can log in with Face ID after enrolling.",
    "Biometrics enrolled on test device.",
    ["Launch app", "Tap Log in with Face ID", "Authenticate"],
    "User lands on the accounts overview within 2 seconds.",
    "Login succeeded in 1.1s on test device.", 1),
  tc("tc-6", "Transfer above daily limit", "p-2", "u-5", "functional", "critical", "failed",
    "Verify transfers above the daily limit are rejected with a clear message.",
    "Account with standard daily limit of 5,000.",
    ["Open transfers", "Enter amount 6,000", "Confirm"],
    "Rejection message with remaining daily allowance shown.",
    "Transfer was processed; limit not enforced. DEF-001.", 1),
  tc("tc-7", "Transfer to unsaved contact", "p-2", "u-6", "integration", "high", "blocked",
    "Verify a transfer to a new payee triggers name-check verification.",
    "Contact service sandbox is down for maintenance.",
    ["Open transfers", "Enter unsaved IBAN", "Confirm payee"],
    "Name-check dialog shown before confirming.", "", 3),
  tc("tc-8", "Login screen keyboard navigation", "p-2", "u-6", "ui", "medium", "passed",
    "Verify the login screen is fully operable with keyboard only.",
    "App installed on test device.",
    ["Tab through all controls", "Submit with Enter", "Verify focus order"],
    "Logical focus order and visible focus rings throughout.",
    "All controls reachable; one minor focus-ring gap logged.", 4),
  tc("tc-9", "KPI widget realtime update", "p-3", "u-5", "integration", "high", "passed",
    "Verify KPI widgets update within 5s of an upstream data change.",
    "Websocket layer connected.",
    ["Open dashboard", "Trigger upstream event", "Watch widget"],
    "Widget reflects new value in under 5s without reload.",
    "Update landed in 1.8s.", 6),
  tc("tc-10", "CSV export of 1M rows", "p-3", "u-6", "performance", "medium", "not-run",
    "Verify a 1M-row export completes without exhausting browser memory.",
    "Dataset with 1M rows prepared.",
    ["Open reports", "Export CSV", "Monitor memory"],
    "Export completes and file opens with 1M rows.", "", null),
  tc("tc-11", "SQL injection in report filters", "p-3", "u-5", "security", "critical", "not-run",
    "Verify report filter inputs are parameterized against SQL injection.",
    "Access to staging reports.",
    ["Open report filters", "Submit payloads from OWASP list", "Check server logs"],
    "All payloads safely parameterized; no errors.", "", null),
  tc("tc-12", "Legacy ticket field mapping", "p-4", "u-6", "regression", "high", "passed",
    "Verify all legacy ticket fields map to the new schema after migration.",
    "Migration dry run completed.",
    ["Run import on legacy snapshot", "Compare field counts", "Spot-check 20 tickets"],
    "100% field mapping accuracy on sampled tickets.",
    "All 20 sampled tickets mapped correctly.", 9),
];

export const seedTestRuns: TestRun[] = [
  {
    id: "tr-1", name: "Checkout regression — Sprint 24", projectId: "p-1", executedById: "u-5",
    executionDate: daysAgo(2), testCaseIds: ["tc-1", "tc-2", "tc-3", "tc-4"],
    results: {
      "tc-1": { status: "passed", actualResult: "Order confirmed in 3.2s. Receipt received.", notes: "", executedAt: daysAgo(2) },
      "tc-2": { status: "failed", actualResult: "Generic 500 error page.", notes: "Escalated to backend, see DEF-003.", executedAt: daysAgo(2) },
      "tc-3": { status: "passed", actualResult: "FCP 1.6s.", notes: "", executedAt: daysAgo(2) },
      "tc-4": { status: "blocked", actualResult: "", notes: "Waiting on staging redeploy.", executedAt: daysAgo(2) },
    },
    notes: "Sprint 24 regression pass. One critical failure on expired-card handling.",
  },
  {
    id: "tr-2", name: "Mobile auth & transfers — Release 3.2", projectId: "p-2", executedById: "u-6",
    executionDate: daysAgo(1), testCaseIds: ["tc-5", "tc-6", "tc-7", "tc-8"],
    results: {
      "tc-5": { status: "passed", actualResult: "Login succeeded in 1.1s.", notes: "", executedAt: daysAgo(1) },
      "tc-6": { status: "failed", actualResult: "Transfer above limit processed.", notes: "Critical: daily limit not enforced. DEF-001.", executedAt: daysAgo(1) },
      "tc-7": { status: "blocked", actualResult: "", notes: "Contact sandbox offline.", executedAt: daysAgo(1) },
      "tc-8": { status: "passed", actualResult: "Keyboard operable.", notes: "", executedAt: daysAgo(1) },
    },
    notes: "Release candidate blocked until transfer limit fix lands.",
  },
  {
    id: "tr-3", name: "Insights smoke suite", projectId: "p-3", executedById: "u-5",
    executionDate: daysAgo(6), testCaseIds: ["tc-9", "tc-10"],
    results: {
      "tc-9": { status: "passed", actualResult: "Update in 1.8s.", notes: "", executedAt: daysAgo(6) },
      "tc-10": { status: "blocked", actualResult: "", notes: "Dataset regeneration pending.", executedAt: daysAgo(6) },
    },
    notes: "Smoke suite for websocket layer. Performance test deferred.",
  },
];

export const seedDefects: Defect[] = [
  {
    id: "DEF-001", title: "Daily transfer limit not enforced",
    description: "The mobile app allows transfers above the configured daily limit of 5,000. The limit check is skipped when confirmation happens within 5 seconds of opening the screen.",
    severity: "critical", priority: "critical", status: "in-progress",
    assigneeId: "u-4", reporterId: "u-5", projectId: "p-2", testCaseId: "tc-6",
    reportedAt: daysAgo(1),
    stepsToReproduce: "1. Open transfers\n2. Enter 6,000\n3. Confirm within 5 seconds",
  },
  {
    id: "DEF-002", title: "Focus ring missing on amount keypad",
    description: "Keyboard users cannot see which keypad key is focused when entering a transfer amount.",
    severity: "low", priority: "medium", status: "open",
    assigneeId: "u-7", reporterId: "u-6", projectId: "p-2", testCaseId: "tc-8",
    reportedAt: daysAgo(2),
    stepsToReproduce: "1. Open transfers\n2. Tab to the keypad\n3. Observe no visible focus indicator",
  },
  {
    id: "DEF-003", title: "Checkout 500 on expired card",
    description: "Submitting an expired card during guest checkout returns an unhandled 500 instead of an inline validation error.",
    severity: "high", priority: "high", status: "in-progress",
    assigneeId: "u-3", reporterId: "u-5", projectId: "p-1", testCaseId: "tc-2",
    reportedAt: daysAgo(2),
    stepsToReproduce: "1. Guest checkout\n2. Use card expiring 01/2020\n3. Submit payment",
  },
  {
    id: "DEF-004", title: "Cart badge count wrong after merge",
    description: "When two tabs are open, the cart badge shows a stale count after items merge on reload.",
    severity: "medium", priority: "low", status: "open",
    assigneeId: "u-3", reporterId: "u-6", projectId: "p-1", testCaseId: "tc-4",
    reportedAt: daysAgo(4),
    stepsToReproduce: "1. Open cart in two tabs\n2. Add items in both\n3. Reload one tab",
  },
  {
    id: "DEF-005", title: "Websocket reconnect storms under flaky network",
    description: "On 3G with packet loss the websocket layer reconnects in a tight loop, briefly saturating CPU.",
    severity: "high", priority: "high", status: "resolved",
    assigneeId: "u-4", reporterId: "u-5", projectId: "p-3", testCaseId: "tc-9",
    reportedAt: daysAgo(8),
    stepsToReproduce: "1. Throttle to 3G\n2. Introduce 40% packet loss\n3. Observe reconnect loop",
  },
  {
    id: "DEF-006", title: "Ticket count mismatch on dashboard",
    description: "The helpdesk dashboard undercounts open tickets when tickets are moved between queues concurrently.",
    severity: "medium", priority: "medium", status: "closed",
    assigneeId: "u-4", reporterId: "u-8", projectId: "p-4", testCaseId: "tc-12",
    reportedAt: daysAgo(15),
    stepsToReproduce: "1. Move tickets between queues\n2. Refresh dashboard\n3. Compare counts",
  },
  {
    id: "DEF-007", title: "Export timeouts on very large reports",
    description: "Reports over 500k rows time out at the gateway before the CSV stream finishes.",
    severity: "medium", priority: "medium", status: "open",
    assigneeId: "u-7", reporterId: "u-5", projectId: "p-3", testCaseId: "tc-10",
    reportedAt: daysAgo(3),
    stepsToReproduce: "1. Open large report\n2. Export CSV\n3. Request times out after 60s",
  },
];

export const seedNotifications: Notification[] = [
  { id: "n-1", type: "defect-reported", title: "Critical defect reported", message: "DEF-001 — Daily transfer limit not enforced (Mobile Banking Revamp).", createdAt: daysAgo(1), read: false, link: "/defects" },
  { id: "n-2", type: "test-result", title: "Test run completed", message: "Mobile auth & transfers — Release 3.2: 2 passed, 1 failed, 1 blocked.", createdAt: daysAgo(1), read: false, link: "/test-runs" },
  { id: "n-3", type: "task-assigned", title: "New task assigned", message: "Sarah Mitchell assigned you 'Offline transaction queue'.", createdAt: daysAgo(2), read: false, link: "/tasks" },
  { id: "n-4", type: "deadline", title: "Deadline approaching", message: "'Checkout API integration' is due in 2 days.", createdAt: daysAgo(2), read: false, link: "/tasks" },
  { id: "n-5", type: "defect-status", title: "Defect resolved", message: "DEF-005 — Websocket reconnect storms marked as resolved.", createdAt: daysAgo(3), read: true, link: "/defects" },
  { id: "n-6", type: "project-update", title: "Project updated", message: "Apex Commerce Platform milestone 'Checkout flow beta' is due in 10 days.", createdAt: daysAgo(4), read: true, link: "/projects/p-1" },
  { id: "n-7", type: "test-result", title: "Test failed", message: "tc-2 'Checkout with expired card' failed in Checkout regression — Sprint 24.", createdAt: daysAgo(2), read: true, link: "/test-cases" },
];
