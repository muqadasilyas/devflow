import { useState } from "react";
import { Routes, Route, useLocation, Link } from "react-router-dom";
import { Logo, ModeSwitch, SubNav, MobileMenu } from "./Navigation";
import { Topbar } from "./Topbar";
import { Menu, X, ChevronRight } from "lucide-react";

import DashboardPage from "@/views/DashboardPage";
import ProjectsPage from "@/views/ProjectsPage";
import ProjectDetailPage from "@/views/ProjectDetailPage";
import TasksPage from "@/views/TasksPage";
import TeamPage from "@/views/TeamPage";
import QAOverviewPage from "@/views/QAOverviewPage";
import TestCasesPage from "@/views/TestCasesPage";
import TestRunsPage from "@/views/TestRunsPage";
import TestRunDetailPage from "@/views/TestRunDetailPage";
import DefectsPage from "@/views/DefectsPage";
import ReportsPage from "@/views/ReportsPage";
import NotificationsPage from "@/views/NotificationsPage";
import SettingsPage from "@/views/SettingsPage";

const pageMeta: Record<string, { title: string; crumb?: { label: string; to: string } }> = {
  "/": { title: "Overview" },
  "/projects": { title: "Projects" },
  "/tasks": { title: "My Tasks" },
  "/team": { title: "Team" },
  "/qa": { title: "Quality Assurance" },
  "/test-cases": { title: "Test Cases" },
  "/test-runs": { title: "Test Runs" },
  "/defects": { title: "Defects" },
  "/reports": { title: "Reports" },
  "/notifications": { title: "Notifications" },
  "/settings": { title: "Settings" },
};

function Breadcrumbs({ pathname }: { pathname: string }) {
  const meta = pageMeta[pathname];
  const isProjectDetail = pathname.startsWith("/projects/");
  const isTestRunDetail = pathname.startsWith("/test-runs/");
  if (!meta && !isProjectDetail && !isTestRunDetail) return null;

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 font-mono text-[11px] text-slate-400">
      <Link to="/" className="hover:text-signal-400">
        ~/Devflow
      </Link>
      {isProjectDetail && (
        <>
          <ChevronRight className="h-3 w-3 text-slate-300" />
          <Link to="/projects" className="hover:text-signal-600">Projects</Link>
          <ChevronRight className="h-3 w-3 text-slate-300" />
          <span className="font-medium text-slate-700">Project details</span>
        </>
      )}
      {isTestRunDetail && (
        <>
          <ChevronRight className="h-3 w-3 text-slate-300" />
          <Link to="/test-runs" className="hover:text-signal-600">Test Runs</Link>
          <ChevronRight className="h-3 w-3 text-slate-300" />
          <span className="font-medium text-slate-700">Run details</span>
        </>
      )}
      {!isProjectDetail && !isTestRunDetail && meta && pathname !== "/" && (
        <>
          <ChevronRight className="h-3 w-3 text-slate-300" />
          <span className="font-medium text-slate-700">{meta.title}</span>
        </>
      )}
    </nav>
  );
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const meta = pageMeta[location.pathname];
  const title =
    meta?.title ??
    (location.pathname.startsWith("/projects/") ? "Project details" : "Test run details");

  return (
    <div className="bg-page-gradient min-h-screen">
      <MobileMenu open={mobileOpen} onClose={() => setMobileOpen(false)} />

      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
        <div className="glass mx-auto max-w-7xl rounded-3xl px-3 sm:px-5">
          <div className="flex h-16 items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-full p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Logo />
            <div className="mx-auto">
              <ModeSwitch />
            </div>
            <Topbar onNavigate={() => setMobileOpen(false)} />
          </div>
          <div className="hidden items-end justify-between border-t border-slate-100 lg:flex">
            <SubNav />
            <div className="pb-3">
              <Breadcrumbs pathname={location.pathname} />
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl">
        <main className="px-3 pb-12 pt-6 sm:px-5 lg:pt-8" aria-label={title}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:id" element={<ProjectDetailPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/team" element={<TeamPage />} />
            <Route path="/qa" element={<QAOverviewPage />} />
            <Route path="/test-cases" element={<TestCasesPage />} />
            <Route path="/test-runs" element={<TestRunsPage />} />
            <Route path="/test-runs/:id" element={<TestRunDetailPage />} />
            <Route path="/defects" element={<DefectsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={
              <div className="flex flex-col items-center justify-center gap-2 py-24 text-center">
                <X className="h-8 w-8 text-slate-300" />
                <p className="text-sm font-semibold text-slate-900">Page not found</p>
                <Link to="/" className="text-sm text-blue-600 hover:underline">Back to overview</Link>
              </div>
            } />
          </Routes>
        </main>
      </div>
    </div>
  );
}
