import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusCircle, Inbox, Loader, CheckCircle2, ArrowRight } from "lucide-react";
import { UserShell } from "@/components/layout/AppShell";
import TicketTable from "@/components/TicketTable";
import { Button, StatCard } from "@/components/ui";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const res = await api.get("/user/tickets");
        setTickets(res.data.tickets || []); // backend returns { tickets: [...] }
      } catch (error) {
        console.error("Error fetching tickets:", error);
        setTickets([]);
      } finally {
        setLoading(false);
      }
    };
    fetchTickets();
  }, []);

  const stats = useMemo(() => {
    const open = tickets.filter((t) => ["Draft", "New", "Solving"].includes(t.status)).length;
    const solved = tickets.filter((t) => t.status === "Solved").length;
    return { total: tickets.length, open, solved };
  }, [tickets]);

  const firstName = (user?.name || "").split(" ")[0];

  return (
    <UserShell wide>
      {/* Hero */}
      <div className="relative mb-8 overflow-hidden rounded-3xl bg-ink-950 px-6 py-8 sm:px-10 sm:py-10">
        <div className="absolute -top-20 -right-10 size-72 rounded-full bg-brand-500/35 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm text-ink-400">{greeting()}{firstName ? `, ${firstName}` : ""} 👋</p>
            <h1 className="mt-1 text-3xl font-bold text-white sm:text-4xl">How can we help today?</h1>
            <p className="mt-2 max-w-md text-ink-400">Describe a problem or request in plain words. We'll handle the routing.</p>
          </div>
          <Button size="lg" icon={PlusCircle} onClick={() => navigate("/submit")}>
            New request
          </Button>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-3 gap-3 sm:gap-5">
        <StatCard label="All requests" value={stats.total} icon={Inbox} loading={loading} />
        <StatCard label="In progress" value={stats.open} icon={Loader} tone="amber" loading={loading} />
        <StatCard label="Resolved" value={stats.solved} icon={CheckCircle2} tone="emerald" loading={loading} />
      </div>

      <TicketTable
        title="Your tickets"
        description="Everything you've submitted, newest activity first."
        tickets={tickets}
        loading={loading}
        showDeadline={false}
        showUpdated
        onOpen={(t) => navigate(`/user_ticket_detail/${t._id}`)}
        emptyTitle="No requests yet"
        emptyDescription="When you submit a request it'll show up here with live status."
        emptyAction={
          <Button variant="secondary" onClick={() => navigate("/submit")}>
            Submit your first request <ArrowRight className="size-4" />
          </Button>
        }
      />
    </UserShell>
  );
}
