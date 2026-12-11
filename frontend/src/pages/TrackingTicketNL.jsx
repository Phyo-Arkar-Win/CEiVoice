import { useState } from "react";
import { Hash, Mail, Search, SearchX } from "lucide-react";
import api from "../api/axios";
import { PublicHeader } from "@/components/layout/AppShell";
import { Button, Card, EmptyState, Field, Input } from "@/components/ui";
import TrackResult from "@/components/TrackResult";

export default function TrackTicket() {
  const [trackingId, setTrackingId] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle");
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState("");

  const onSearch = async (e) => {
    e.preventDefault();
    setError("");
    setTicket(null);

    if (!trackingId.trim() || !email.trim()) {
      setStatus("error");
      setError("Please enter both Tracking ID and Email.");
      return;
    }

    try {
      setStatus("loading");
      const res = await api.post("/tickets/track/submit", { ticketId: trackingId.trim(), email: email.trim() });
      setTicket(res.data);
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setError(err?.response?.data?.message || "Ticket not found. Please check your Tracking ID and Email.");
    }
  };

  return (
    <div className="min-h-screen bg-ink-50">
      <PublicHeader />
      <div className="bg-grain">
        <div className="mx-auto max-w-3xl animate-fade-up px-4 pt-14 pb-20 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-semibold tracking-[0.16em] text-brand-600 uppercase">Ticket status</p>
            <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Where's my request?</h1>
            <p className="mx-auto mt-3 max-w-md text-ink-500">
              Enter the tracking ID from your confirmation email and the address you submitted with.
            </p>
          </div>

          <Card className="mt-10 p-5 sm:p-6">
            <form onSubmit={onSearch} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <Field label="Tracking ID" htmlFor="tid">
                <Input id="tid" icon={Hash} value={trackingId} onChange={(e) => setTrackingId(e.target.value)} placeholder="e.g. 65f1c0…" className="font-mono text-sm" />
              </Field>
              <Field label="Email" htmlFor="temail">
                <Input id="temail" icon={Mail} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </Field>
              <Button type="submit" size="lg" icon={Search} loading={status === "loading"} className="h-11">
                Track
              </Button>
            </form>
          </Card>

          <div className="mt-6">
            {status === "success" && ticket && <TrackResult ticket={ticket} id={trackingId} showPriority />}
            {status === "error" && (
              <Card>
                <EmptyState icon={SearchX} title="We couldn't find that ticket" description={error} />
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
