import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { StaffShell } from "@/components/layout/AppShell";
import TicketTable from "@/components/TicketTable";
import { PageHeader } from "@/components/ui";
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
        title={firstName ? `${firstName}'s queue` : "My queue"}
        description={
          stats.pastDue > 0
            ? `${stats.pastDue} ticket${stats.pastDue === 1 ? " is" : "s are"} overdue. They're at the top of the list.`
            : stats.dueToday > 0
              ? `${stats.dueToday} ticket${stats.dueToday === 1 ? " is" : "s are"} due today.`
              : "Tickets assigned to you, nearest deadline first."
        }
      />

      <TicketTable
        tickets={tickets}
        loading={loading}
        onOpen={(t) => navigate(`/assignee_ticket_details/${encodeURIComponent(t._id)}`, { state: { ticketId: t._id } })}
        emptyTitle="Nothing assigned to you"
        emptyDescription="New tickets show up here when an admin assigns them to you."
      />
    </StaffShell>
  );
}
