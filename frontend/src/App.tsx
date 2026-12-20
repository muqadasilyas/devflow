import { DataProvider } from "@/store/DataContext";
import { AppLayout } from "@/components/layout/AppLayout";
import AuthPage from "@/views/AuthPage";
import { useAuth } from "@/hooks/useAuth";
import { Zap, Loader2 } from "lucide-react";

export default function App() {
  const { ready, signedIn } = useAuth();

  if (!ready) {
    return (
      <div className="bg-page-gradient flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <span className="bg-brand-gradient flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-xl shadow-teal-500/40">
            <Zap className="h-6 w-6" />
          </span>
          <Loader2 className="h-4 w-4 animate-spin text-teal-400" />
        </div>
      </div>
    );
  }

  if (!signedIn) return <AuthPage />;

  return (
    <DataProvider>
      <AppLayout />
    </DataProvider>
  );
}
