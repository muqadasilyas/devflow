import { useState } from "react";
import { Save, Building2, User, BellRing } from "lucide-react";
import { useData } from "@/store/DataContext";
import { PageHeader } from "@/components/ui/primitives";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea, Select } from "@/components/ui/Input";
import type { NotificationSettings } from "@/types";
import { useAuth } from "@/hooks/useAuth";
import { profileApi, toNotificationSettings } from "@/lib/profileApi";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import { auth as firebaseAuth } from "@/lib/firebase";
const TIMEZONES = [
  "UTC−08:00 — Los Angeles",
  "UTC−05:00 — New York",
  "UTC+00:00 — London",
  "UTC+01:00 — Berlin",
  "UTC+05:30 — Mumbai",
  "UTC+09:00 — Tokyo",
];

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-md border border-slate-200 p-3 hover:bg-slate-50">
      <span>
        <span className="block text-xs font-medium text-slate-900">{label}</span>
        <span className="block text-[11px] text-slate-500">{description}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={(e) => {
          e.preventDefault();
          onChange(!checked);
        }}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition ${checked ? "bg-blue-600" : "bg-slate-300"}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? "left-[18px]" : "left-0.5"}`}
        />
      </button>
    </label>
  );
}
function PasswordCard() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [status, setStatus] = useState("");

  const change = async () => {
    const user = firebaseAuth.currentUser;
    if (!user?.email) return;
    if (next.length < 8 || !/[a-z]/i.test(next) || !/\d/.test(next)) {
      return setStatus("New password needs 8+ characters, with a letter and a number.");
    }
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
      await updatePassword(user, next);
      setCurrent("");
      setNext("");
      setStatus("Password changed.");
    } catch {
      setStatus("Could not change it. Check your current password.");
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>Change password</CardTitle>
        <Button size="sm" onClick={change}>Update</Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <Field label="Current password">
          <Input type="password" maxLength={128} value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field label="New password">
          <Input type="password" maxLength={64} value={next} onChange={(e) => setNext(e.target.value)} />
        </Field>
        {status && <p role="status" className="text-xs text-slate-700">{status}</p>}
      </CardContent>
    </Card>
  );
}
export default function SettingsPage() {
  const { settings, updateSettings, reloadWorkspace } = useData();  
  const auth = useAuth();
    const isManager = auth.role === "project_manager";
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const [workspace, setWorkspace] = useState(settings.workspace);
  // Name, title and notification choices belong to the signed-in account and are saved on the server.
  const [profile, setProfile] = useState({
    name: auth.profile?.full_name ?? "",
    title: auth.profile?.title ?? "",
    email: auth.profile?.email ?? "",
  });
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationSettings>(
    toNotificationSettings(auth.profile?.notificationPreferences),
  );

  const flashSaved = () => {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  const saveWorkspace = () => {
    updateSettings({ workspace });
    flashSaved();
  };
  // Saves to the backend, then refreshes the name shown in the top bar and the team list.
  const saveToServer = async (action: () => Promise<unknown>) => {
    setError("");
    try {
      await action();
      await auth.refreshProfile();
      await reloadWorkspace?.();
      flashSaved();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const saveProfile = () => saveToServer(() => profileApi.save(profile.name, profile.title));
 
  const saveNotifications = () => saveToServer(() => profileApi.saveNotifications(notificationPrefs));

  const notificationRows: { key: keyof NotificationSettings; label: string; description: string }[] = [
    { key: "taskAssignments", label: "Task assignments", description: "When someone assigns a task to you or you assign one" },
    { key: "projectUpdates", label: "Project updates", description: "Milestone changes and status updates on your projects" },
    { key: "deadlines", label: "Deadline reminders", description: "Warnings when tasks and milestones are due soon" },
    { key: "testResults", label: "Test results", description: "Outcomes of executed test cases and runs" },
    { key: "defectUpdates", label: "Defect updates", description: "New defects and status changes on reported ones" },
    
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        description={isManager ? "Workspace, profile and notification preferences" : "Profile and notification preferences"}
        actions={
          error ? (
            <span className="text-xs font-medium text-red-600">{error}</span>
          ) : saved ? (
            <span className="text-xs font-medium text-emerald-600">Saved</span>
          ) : undefined }      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {isManager && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2"><Building2 className="h-4 w-4 text-slate-400" /> Workspace</CardTitle>
              <CardDescription>Details shown across the workspace</CardDescription>
            </div>
            <Button size="sm" onClick={saveWorkspace}><Save className="h-3.5 w-3.5" /> Save</Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Workspace name">
                <Input value={workspace.name} maxLength={50} onChange={(e) => setWorkspace({ ...workspace, name: e.target.value })} />
              </Field>
              <Field label="Domain">
                <Input value={workspace.domain} maxLength={100} onChange={(e) => setWorkspace({ ...workspace, domain: e.target.value })} />
              </Field>
            </div>
            <Field label="Description">
              <Textarea rows={2} value={workspace.description} maxLength={200} onChange={(e) => setWorkspace({ ...workspace, description: e.target.value })} />
            </Field>
            
          </CardContent>
        </Card>
                )}
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2"><User className="h-4 w-4 text-slate-400" /> Your profile</CardTitle>
              <CardDescription>How you appear to teammates</CardDescription>
            </div>
            <Button size="sm" onClick={saveProfile}><Save className="h-3.5 w-3.5" /> Save</Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <Input value={profile.name} maxLength={50} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
              </Field>
              <Field label="Job title">
                <Input value={profile.title} maxLength={50} onChange={(e) => setProfile({ ...profile, title: e.target.value })} />
              </Field>
            </div>
            <Field label="Email" hint="Your sign-in email. It cannot be changed here.">
              <Input type="email" value={profile.email} disabled />
            </Field>
          </CardContent>
        </Card>

        
                <PasswordCard />
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2"><BellRing className="h-4 w-4 text-slate-400" /> Notifications</CardTitle>
              <CardDescription>Choose what reaches you, and how</CardDescription>
            </div>
            <Button size="sm" onClick={saveNotifications}><Save className="h-3.5 w-3.5" /> Save</Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {notificationRows.map((row) => (
              <Toggle
                key={row.key}
                checked={notificationPrefs[row.key]}
                onChange={(v) => setNotificationPrefs({ ...notificationPrefs, [row.key]: v })}
                label={row.label}
                description={row.description}
              />
            ))}
          </CardContent>
        </Card>
      </div>


    </div>
  );
}
