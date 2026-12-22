import { useState } from "react";
import { Zap, ShieldCheck, Code2, FolderKanban, Loader2, ArrowRight, Check, X, Minus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import type { AppRole } from "@/hooks/useAuth";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { checkEmail, checkName, checkPassword } from "@/lib/validation";
const ROLE_OPTIONS: { value: AppRole; label: string; description: string; icon: React.ReactNode }[] = [
  { value: "qa_engineer", label: "QA Engineer", description: "Cases, runs, defects", icon: <ShieldCheck className="h-4 w-4" /> },
  { value: "developer", label: "Developer", description: "Tasks, fixes, builds", icon: <Code2 className="h-4 w-4" /> },
  { value: "project_manager", label: "Project Manager", description: "Plans, team, releases", icon: <FolderKanban className="h-4 w-4" /> },
];

const LOG: { status: "pass" | "fail" | "skip"; name: string; ms: string }[] = [
  { status: "pass", name: "auth › signs in with valid credentials", ms: "184ms" },
  { status: "pass", name: "cart › applies percentage coupon", ms: "96ms" },
  { status: "fail", name: "checkout › rounds total to 2 decimals", ms: "312ms" },
  { status: "pass", name: "checkout › retries declined card once", ms: "441ms" },
  { status: "skip", name: "export › generates PDF invoice", ms: "—" },
  { status: "pass", name: "search › debounces input by 200ms", ms: "58ms" },
];

const inputClass =
  "h-12 w-full rounded-xl border border-slate-200 bg-midnight/40 px-4 text-sm text-slate-900 transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-signal-500 focus:bg-midnight/60 focus:outline-none focus:ring-4 focus:ring-signal-500/20";

function StatusMark({ status }: { status: "pass" | "fail" | "skip" }) {
  if (status === "pass")
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-signal-500/15 text-signal-400 ring-1 ring-signal-500/40">
        <Check className="h-3.5 w-3.5" strokeWidth={3} />
        <span className="sr-only">passed</span>
      </span>
    );
  if (status === "fail")
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-pink-500/15 text-pink-400 ring-1 ring-pink-500/50">
        <X className="h-3.5 w-3.5" strokeWidth={3} />
        <span className="sr-only">failed</span>
      </span>
    );
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-slate-400 ring-1 ring-slate-300">
      <Minus className="h-3.5 w-3.5" strokeWidth={3} />
      <span className="sr-only">skipped</span>
    </span>
  );
}

function LightSources() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="animate-drift absolute -left-40 -top-40 h-[42rem] w-[42rem] rounded-full bg-signal-500/25 blur-[140px]" />
      <div
        className="animate-drift absolute -bottom-48 -right-32 h-[40rem] w-[40rem] rounded-full bg-pink-500/25 blur-[140px]"
        style={{ animationDelay: "-7s" }}
      />
    </div>
  );
}

function RunPreview() {
  return (
    <div className="glass max-w-lg rounded-3xl p-5" aria-label="Sample test run output">
      <div className="flex items-center justify-between font-mono text-xs">
        <span className="text-slate-500">regression · checkout</span>
        <span className="flex items-center gap-1.5 rounded-full bg-signal-500/10 px-2 py-0.5 text-signal-400 ring-1 ring-signal-500/30">
          <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-signal-400" />
          live
        </span>
      </div>
      <ul className="mt-4 flex flex-col gap-2.5 font-mono text-[13px]">
        {LOG.map((line, i) => (
          <li key={line.name} className="log-line flex items-center gap-3" style={{ animationDelay: `${300 + i * 140}ms` }}>
            <StatusMark status={line.status} />
            <span className={`flex-1 truncate ${line.status === "fail" ? "text-pink-300" : line.status === "skip" ? "text-slate-400" : "text-slate-700"}`}>
              {line.name}
            </span>
            <span className="text-slate-400">{line.ms}</span>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden>
        <span className="h-full w-[68%] bg-signal-500" />
        <span className="h-full w-[16%] bg-pink-500" />
      </div>
      <div className="mt-3 flex items-center gap-4 font-mono text-xs">
        <span className="text-signal-400">4 passed</span>
        <span className="text-pink-400">1 failed</span>
        <span className="text-slate-400">1 skipped</span>
        <span className="ml-auto text-slate-400">1.29s</span>
      </div>
    </div>
  );
}

export default function AuthPage() {
  const { signIn, signUp, resetPassword } = useAuth();
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<AppRole>("qa_engineer");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const invalid =
      checkEmail(email, mode === "signup") ||
      (mode === "signup" ? checkName(fullName) || checkPassword(password) : "");
    if (invalid) return setError(invalid);
    setBusy(true);
        setNotice("");
    if (mode === "reset") {
      const resetError = await resetPassword(email.trim());
      setBusy(false);
      if (resetError) setError(resetError);
      else setNotice("If that email has an account, a reset link has been sent. Check spam too.");
      return;
    }
    const err = mode === "signin" ? await signIn(email.trim(), password) : await signUp(email.trim(), password, fullName.trim(), role);
    setBusy(false);
    if (err) setError(err);
  };

  const switchMode = (m: "signin" | "signup" | "reset") => {
    setMode(m);
    setError(null);
    setNotice("");
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-midnight text-slate-900">
      <LightSources />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-8 sm:px-10">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-signal-500 text-ink-950 shadow-[0_0_30px_-4px_rgba(34,211,238,0.8)]">
              <Zap className="h-5 w-5" strokeWidth={2.5} />
            </span>
            <span className="text-xl font-bold tracking-tight">Devflow</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-xs text-slate-500 backdrop-blur sm:inline">
              v2.4 · release candidate
            </span>
            <ThemeToggle />
          </div>
        </header>

        <div className="flex flex-1 flex-col items-center justify-center gap-14 py-12 lg:flex-row lg:justify-between">
          <section className="hidden max-w-xl flex-col gap-10 lg:flex">
            <h1 className="text-balance text-6xl font-extrabold leading-[0.95] tracking-tighter xl:text-7xl">
              Every build, <span className="text-glow">tested</span> before it ships.
            </h1>
            <p className="max-w-md text-pretty text-base leading-relaxed text-slate-500">
              Plans, tasks, test runs and defects in one workspace — so QA, devs and PMs read the same signal.
            </p>
            <RunPreview />
          </section>

          <main className="glass w-full max-w-md animate-fade-up rounded-3xl p-7 sm:p-9">
            <div className="flex rounded-full border border-slate-200 bg-midnight/40 p-1" role="tablist" aria-label="Authentication mode">
              {(["signin", "signup"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={`h-9 flex-1 rounded-full text-sm font-semibold transition-all ${
                    mode === m ? "bg-slate-100 text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]" : "text-slate-400 hover:text-slate-700"
                  }`}
                >
                  {m === "signin" ? "Sign in" : "Create account"}
                </button>
              ))}
            </div>

            <h2 className="mt-8 text-balance text-3xl font-extrabold tracking-tighter">
              {mode === "signin" ? (
                <>
                  Good to see you <span className="text-glow">again</span>.
                </>
              ) : (
                <>
                  Set up your <span className="text-glow">workspace</span>.
                </>
              )}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              {mode === "signin" ? "Pick up right where your last run left off." : "Choose a role — your workspace shapes itself around it."}
            </p>

            <form onSubmit={submit} className="mt-7 flex flex-col gap-4">
              {mode === "signup" && (
                <label className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-slate-700">Full name</span>
                  <input maxLength={20} value={fullName} onChange={(e) => setFullName(e.target.value)} required placeholder="Alex Kim" autoComplete="name" className={inputClass} />
                </label>
              )}
              <label className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-slate-700">Work email</span>
                <input maxLength={50} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@company.com" autoComplete="email" className={inputClass} />
              </label>
              {mode !== "reset" && (
              <label className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-slate-700">Password</span>
                <input
                maxLength={64}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Your password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  className={inputClass}
                />
              </label>
                            )}
              {mode === "signin" && (
                <button type="button" onClick={() => switchMode("reset")} className="self-end text-xs font-semibold text-pink-400 hover:underline">
                  Forgot password?
                </button>
              )}
              {notice && <p role="status" className="text-xs text-slate-700">{notice}</p>}

              {mode === "signup" && (
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-xs font-semibold text-slate-700">I work as a</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {ROLE_OPTIONS.map((r) => {
                      const active = role === r.value;
                      return (
                        <button
                          type="button"
                          key={r.value}
                          aria-pressed={active}
                          onClick={() => setRole(r.value)}
                          className={`flex flex-col items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                            active ? "glow-pink border-pink-500 bg-pink-500/10" : "border-slate-200 bg-slate-50 hover:border-slate-300"
                          }`}
                        >
                          <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${active ? "bg-pink-500 text-slate-950" : "bg-slate-100 text-slate-600"}`}>
                            {r.icon}
                          </span>
                          <span>
                            <span className="block text-xs font-semibold leading-tight text-slate-900">{r.label}</span>
                            <span className="mt-0.5 block text-[11px] leading-tight text-slate-500">{r.description}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              {error && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">{error}</p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="group mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-signal-500 text-sm font-bold text-ink-950 shadow-[0_0_40px_-8px_rgba(34,211,238,0.85)] transition-all hover:shadow-[0_0_50px_-6px_rgba(255,61,154,0.8)] hover:brightness-110 disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                            {mode === "reset" ? "Send reset link" : mode === "signin" ? "Sign in" : "Create account"}
                {!busy && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-slate-500">
              {mode === "signin" ? "New to Devflow? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}
                className="font-semibold text-pink-400 underline-offset-4 hover:underline"
              >
                {mode === "signin" ? "Create an account" : "Sign in"}
              </button>
            </p>
          </main>
        </div>

        <p className="text-center font-mono text-xs text-slate-400 lg:text-left">built for QA engineers · developers · project managers</p>
      </div>
    </div>
  );
}
