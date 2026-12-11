import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, Copy, Mail, ArrowRight, LayoutDashboard } from "lucide-react";
import { UserShell } from "@/components/layout/AppShell";
import { Button, Card } from "@/components/ui";
import { useAuth } from "../../context/AuthContext";

export default function SuccessPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const email = user?.email || "";
  const location = useLocation();
  const trackingId = location.state?.trackingId;
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard?.writeText(String(trackingId || ""));
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <UserShell>
      <Card className="relative mx-auto max-w-xl overflow-hidden px-6 py-12 text-center sm:px-12">
        <div className="absolute inset-x-0 -top-24 mx-auto size-64 rounded-full bg-emerald-300/30 blur-3xl" />
        <div className="relative">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_10px_30px_-10px_rgb(16_185_129/0.8)] ring-8 ring-emerald-100">
            <Check className="size-8" strokeWidth={3} />
          </div>
          <h1 className="mt-6 text-3xl font-bold">Request received</h1>
          <p className="mt-2 text-ink-500">Thanks for reaching out. Our team will review it shortly.</p>

          {trackingId && (
            <div className="mt-8 rounded-2xl bg-ink-50 p-4 text-left ring-1 ring-ink-200">
              <p className="text-xs font-medium tracking-wide text-ink-400 uppercase">Tracking ID</p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <code className="truncate font-mono text-[15px] text-ink-900">{trackingId}</code>
                <Button variant="secondary" size="sm" onClick={copy}>
                  {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
            </div>
          )}

          {email && (
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-ink-500">
              <Mail className="size-4" /> Confirmation sent to <span className="font-medium text-ink-800">{email}</span>
            </p>
          )}

          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Button size="lg" onClick={() => navigate(trackingId ? `/user_ticket_detail/${trackingId}` : "/track")}>
              View ticket <ArrowRight className="size-4" />
            </Button>
            <Button size="lg" variant="secondary" icon={LayoutDashboard} onClick={() => navigate("/dashboard")}>
              My tickets
            </Button>
          </div>
        </div>
      </Card>
    </UserShell>
  );
}
