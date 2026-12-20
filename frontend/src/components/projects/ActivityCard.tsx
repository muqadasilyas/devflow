import { useEffect, useState } from "react";
import { Bug, FlaskConical, Folder, ListTodo, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { fetchActivities, type ActivityEntry } from "@/lib/activitiesApi";
import { useData } from "@/store/DataContext";

const icons = {
  task: ListTodo,
  test: FlaskConical,
  defect: Bug,
  project: Folder,
  team: Users,
};

function timeAgo(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days < 8 ? `${days} d ago` : new Date(iso).toLocaleDateString();
}

// Project history: who did what, newest first. It refreshes when project data changes.
export function ActivityCard({ projectId }: { projectId: string }) {
  const { projects, tasks, testCases, testRuns, defects } = useData();
  const [entries, setEntries] = useState<ActivityEntry[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetchActivities(projectId)
      .then((list) => {
        if (!cancelled) setEntries(list);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [projectId, projects, tasks, testCases, testRuns, defects]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Project activity</CardTitle>
        <CardDescription>Latest events on this project</CardDescription>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {entries.map((a) => {
          const Icon = icons[a.kind] ?? Folder;
          return (
            <div key={a.id} className="flex items-start gap-3 rounded-lg border border-slate-100 p-2.5">
              <span className="mt-0.5 rounded-md bg-slate-100 p-1.5 text-slate-500">
                <Icon className="h-3 w-3" />
              </span>
              <p className="min-w-0 flex-1 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">{a.actorName}</span> {a.detail}{" "}
                <span className="font-medium text-slate-900">{a.context}</span>
              </p>
              <span className="shrink-0 text-[10px] text-slate-400">{timeAgo(a.createdAt)}</span>
            </div>
          );
        })}
        {entries.length === 0 && <p className="py-4 text-center text-xs text-slate-400">No activity yet</p>}
      </CardContent>
    </Card>
  );
}