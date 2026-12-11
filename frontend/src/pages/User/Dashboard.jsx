import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusCircle } from "lucide-react";
import { UserShell } from "@/components/layout/AppShell";
import TicketTable from "@/components/TicketTable";
import { Button, PageHeader } from "@/components/ui";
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
    return { open };
  }, [tickets]);

  const firstName = (user?.name || "").split(" ")[0];

  return (
    <UserShell wide>
      <PageHeader
        title={firstName ? `${greeting()}, ${firstName}` : "Your requests"}
        description={
          stats.open > 0
            ? `${stats.open} of your requests ${stats.open === 1 ? "is" : "are"} still in progress.`
            : "Describe a problem in your own words and we'll route it to the right person."
        }
        actions={
          <Button icon={PlusCircle} onClick={() => navigate("/submit")}>
            New request
          </Button>
        }
      />

      <TicketTable
        mode="requester"
        tickets={tickets}
        loading={loading}
        showDeadline={false}
        showUpdated
        onOpen={(t) => navigate(`/user_ticket_detail/${t._id}`)}
        emptyTitle="No requests yet"
        emptyDescription="Your requests show up here with their status as soon as you submit them."
        emptyAction={
          <Button variant="secondary" icon={PlusCircle} onClick={() => navigate("/submit")}>
            Submit a request
          </Button>
        }
      />
    </UserShell>
  );
}
