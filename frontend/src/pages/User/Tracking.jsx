import { useState } from "react";
import { Hash, Search, SearchX } from "lucide-react";
import api from "@/api/axios";
import { UserShell } from "@/components/layout/AppShell";
import { Button, Card, EmptyState, PageHeader, Input } from "@/components/ui";
import TrackResult from "@/components/TrackResult";
import { useAuth } from "../../context/AuthContext";

export default function TrackTicket() {
  const { user } = useAuth();
  const [trackingId, setTrackingId] = useState("");
  const [status, setStatus] = useState("idle");
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState("");
  const email = user?.email || "";

  const onSearch = async (e) => {
    e.preventDefault();
    setError("");
    setTicket(null);

    if (!trackingId.trim()) {
      setStatus("error");
      setError("Please enter a tracking ID.");
      return;
    }

    try {
      setStatus("loading");
      const res = await api.post(`/tickets/${trackingId.trim()}/tracking`, { email });
      setTicket(res.data);
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setError(err?.response?.data?.message || "Ticket not found. Please check your Tracking ID.");
    }
  };

  return (
    <UserShell>
      <PageHeader eyebrow="Track" title="Look up a ticket" description={`Paste a tracking ID to check its progress. We'll match it against ${email || "your account"}.`} />

      <Card className="p-2">
        <form onSubmit={onSearch} className="flex flex-col gap-2 sm:flex-row">
          <div className="flex-1">
            <Input icon={Hash} value={trackingId} onChange={(e) => setTrackingId(e.target.value)} placeholder="Tracking ID" className="font-mono text-sm ring-0 hover:ring-0" autoFocus />
          </div>
          <Button type="submit" size="lg" icon={Search} loading={status === "loading"} className="h-11">
            Track
          </Button>
        </form>
      </Card>

      <div className="mt-6">
        {status === "success" && ticket && <TrackResult ticket={ticket} id={trackingId} />}
        {status === "error" && (
          <Card>
            <EmptyState icon={SearchX} title="No ticket found" description={error} />
          </Card>
        )}
        {status === "idle" && (
          <p className="text-center text-sm text-ink-400">Tip: you can also open any ticket directly from My tickets.</p>
        )}
      </div>
    </UserShell>
  );
}
