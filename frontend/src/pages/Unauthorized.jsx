import { Link } from "react-router-dom";
import { ArrowLeft, ShieldAlert, Compass } from "lucide-react";
import { PublicHeader } from "@/components/layout/AppShell";
import { useAuth } from "@/context/AuthContext";

function ErrorPage({ code, icon: Icon, title, description }) {
  const { role } = useAuth();
  const home = role === "admin" ? "/admin_dashboard" : role === "assignee" ? "/assignee_dashboard" : role ? "/dashboard" : "/";
  return (
    <div className="min-h-screen bg-ink-50">
      <PublicHeader />
      <div className="bg-grain flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
        <div className="max-w-md animate-fade-up text-center">
          <div className="mx-auto mb-6 flex size-14 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-card ring-1 ring-ink-200">
            <Icon className="size-6" />
          </div>
          <p className="font-mono text-sm text-ink-400">Error {code}</p>
          <h1 className="mt-2 text-4xl font-bold">{title}</h1>
          <p className="mt-3 text-ink-500">{description}</p>
          <Link
            to={home}
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-xl bg-ink-900 px-5 text-sm font-medium text-white hover:bg-ink-800"
          >
            <ArrowLeft className="size-4" /> Back to safety
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function Unauthorized() {
  return (
    <ErrorPage
      code="403"
      icon={ShieldAlert}
      title="You don't have access"
      description="This area is reserved for a different role. If you think that's a mistake, ask an administrator."
    />
  );
}

export function NotFound() {
  return <ErrorPage code="404" icon={Compass} title="Page not found" description="The page you're looking for has moved or never existed." />;
}
