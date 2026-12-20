import { useState } from "react";
import { CircleCheck as CheckCircle2, Circle as XCircle, CirclePause as PauseCircle } from "lucide-react";
import { useData } from "@/store/DataContext";
import { Modal } from "@/components/ui/primitives";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Input";
import { Badge, labelize, testStatusTone } from "@/components/ui/Badge";
import type { TestCase } from "@/types";

export function ExecuteTestModal({
  open,
  onClose,
  testCase,
}: {
  open: boolean;
  onClose: () => void;
  testCase: TestCase;
}) {
  const { executeTestCase } = useData();
  const [status, setStatus] = useState<"passed" | "failed" | "blocked">("passed");
  const [actualResult, setActualResult] = useState(testCase.actualResult);
  const [notes, setNotes] = useState("");

  const options = [
    { value: "passed" as const, label: "Passed", icon: <CheckCircle2 className="h-4 w-4" />, active: "border-emerald-500 bg-emerald-50 text-emerald-700" },
    { value: "failed" as const, label: "Failed", icon: <XCircle className="h-4 w-4" />, active: "border-red-500 bg-red-50 text-red-700" },
    { value: "blocked" as const, label: "Blocked", icon: <PauseCircle className="h-4 w-4" />, active: "border-amber-500 bg-amber-50 text-amber-700" },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Execute ${testCase.id}`}
      description={testCase.title}
      width="max-w-xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            variant={status === "failed" ? "danger" : "primary"}
            onClick={() => {
              executeTestCase(testCase.id, status, actualResult, notes);
              onClose();
            }}
          >
            Record {labelize(status)}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Steps</p>
          <ol className="mt-1.5 space-y-1">
            {testCase.steps.map((s, i) => (
              <li key={i} className="flex gap-2 text-xs text-slate-700">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white text-[9px] font-semibold text-slate-600 border border-slate-200">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Expected</p>
          <p className="mt-0.5 text-xs text-slate-700">{testCase.expectedResult}</p>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-600">Result</p>
          <div className="grid grid-cols-3 gap-2">
            {options.map((o) => (
              <button
                key={o.value}
                onClick={() => setStatus(o.value)}
                className={`flex items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                  status === o.value ? o.active : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {o.icon} {o.label}
              </button>
            ))}
          </div>
        </div>

        <Field label="Actual result">
          <Textarea rows={2} value={actualResult} onChange={(e) => setActualResult(e.target.value)} placeholder="What actually happened?" />
        </Field>
        <Field label="Execution notes" hint="Optional — context for the team">
          <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Environment, evidence, follow-up..." />
        </Field>

        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          Current status: <Badge tone={testStatusTone[testCase.status]}>{labelize(testCase.status)}</Badge>
        </div>
        <Input type="hidden" />
      </div>
    </Modal>
  );
}
