import { Check, X } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge, labelize } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { formatDate } from "@/lib/utils";
import { useData } from "@/store/DataContext";

const statusTone = { pending: "amber", accepted: "green", rejected: "red", expired: "gray" } as const;

// Invitations waiting for you, and the ones you have sent.
export function InvitationsCard() {
  const { invitations = [], acceptInvitation, rejectInvitation, currentUserId } = useData();
  const myEmail = (useAuth().profile?.email ?? "").toLowerCase();

  const forMe = invitations.filter((i) => i.email.toLowerCase() === myEmail && i.status === "pending");
  const sent = invitations.filter((i) => i.invitedBy === currentUserId).slice(0, 8);

  if (forMe.length === 0 && sent.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Invitations</CardTitle>
        <CardDescription>
          {forMe.length > 0 ? `${forMe.length} waiting for your answer` : "Invitations you have sent"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {forMe.map((i) => (
          <div key={i.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-blue-100 bg-blue-50/40 p-3">
            <p className="min-w-0 flex-1 text-xs text-slate-700">
              <span className="font-semibold text-slate-900">{i.invitedByName}</span> invited you to join{" "}
              <span className="font-semibold text-slate-900">{i.projectName}</span>
              <span className="text-slate-400"> · expires {formatDate(i.expiresAt)}</span>
            </p>
            <Button size="sm" onClick={() => acceptInvitation?.(i.id)}>
              <Check className="h-3.5 w-3.5" /> Accept
            </Button>
            <Button size="sm" variant="outline" onClick={() => rejectInvitation?.(i.id)}>
              <X className="h-3.5 w-3.5" /> Decline
            </Button>
          </div>
        ))}

        {sent.map((i) => (
          <div key={i.id} className="flex items-center gap-3 rounded-lg border border-slate-100 p-2.5">
            <p className="min-w-0 flex-1 truncate text-xs text-slate-700">
              {i.email} <span className="text-slate-400">→ {i.projectName}</span>
            </p>
            <Badge tone={statusTone[i.status]}>{labelize(i.status)}</Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}