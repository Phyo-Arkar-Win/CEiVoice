import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, AlarmClock, CalendarCheck2, CircleAlert } from "lucide-react";
import { StaffShell } from "@/components/layout/AppShell";
import TicketTable from "@/components/TicketTable";
import { PageHeader, StatCard } from "@/components/ui";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";

export default function Assignee_Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ active: 0, nearDeadline: 0, dueToday: 0, pastDue: 0 });

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const { data } = await api.get("/assignee/dashboard");
        setStats({
          active: data.stats.activeTickets,
          nearDeadline: data.stats.nearDeadlineTickets,
          dueToday: data.stats.dueTodayTickets,
          pastDue: data.stats.overdueTickets,
        });
        setTickets(data.tickets || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const firstName = (user?.name || "").split(" ")[0];

  return (
    <StaffShell role="assignee">
      <PageHeader
        eyebrow="My queue"
        title={firstName ? `Welcome back, ${firstName}` : "Your queue"}
        description={
          stats.pastDue > 0
            ? `You have ${stats.pastDue} overdue ticket${stats.pastDue === 1 ? "" : "s"} — start there.`
            : "Here's what's assigned to you right now."
        }
      />

      <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        <StatCard label="Active" value={stats.active} icon={Activity} tone="brand" loading={loading} />
        <StatCard label="Near deadline" value={stats.nearDeadline} icon={AlarmClock} tone="amber" loading={loading} />
        <StatCard label="Due today" value={stats.dueToday} icon={CalendarCheck2} tone="sky" loading={loading} />
        <StatCard
          label="Past due"
          value={stats.pastDue}
          icon={CircleAlert}
          tone="rose"
          loading={loading}
          className={stats.pastDue > 0 ? "ring-rose-200" : ""}
        />
      </div>

      <TicketTable
        title="Assigned to you"
        tickets={tickets}
        loading={loading}
        onOpen={(t) => navigate(`/assignee_ticket_details/${encodeURIComponent(t._id)}`, { state: { ticketId: t._id } })}
        emptyTitle="Inbox zero 🎉"
        emptyDescription="Nothing is assigned to you right now."
      />
    </StaffShell>
  );
}
