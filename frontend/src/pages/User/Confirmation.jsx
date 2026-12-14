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
      <Card className="mx-auto max-w-xl px-6 py-10 sm:px-10">
        <div>
          <div className="flex size-10 items-center justify-center rounded-full bg-emerald-600 text-white">
            <Check className="size-5" strokeWidth={3} />
          </div>
          <h1 className="mt-5 text-[30px] leading-tight">Request received</h1>
          <p className="mt-1.5 text-ink-600">An admin will check the AI-drafted ticket and assign it. You'll get an email when it moves.</p>

          {trackingId && (
            <div className="mt-7 rounded-md bg-ink-50 p-3.5 ring-1 ring-ink-200">
              <p className="text-[13px] text-ink-500">Tracking ID</p>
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
            <p className="mt-4 flex items-center gap-2 text-[13px] text-ink-500">
              <Mail className="size-4" /> Confirmation sent to <span className="font-medium text-ink-800">{email}</span>
            </p>
          )}

          <div className="mt-8 flex flex-col gap-2 sm:flex-row">
            <Button onClick={() => navigate(trackingId ? `/user_ticket_detail/${trackingId}` : "/track")}>
              View ticket <ArrowRight className="size-4" />
            </Button>
            <Button variant="secondary" icon={LayoutDashboard} onClick={() => navigate("/dashboard")}>
              My requests
            </Button>
          </div>
        </div>
      </Card>
    </UserShell>
  );
}
