import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Inbox } from "lucide-react";
import { StaffShell } from "@/components/layout/AppShell";
import TicketTable from "@/components/TicketTable";
import { Button, PageHeader } from "@/components/ui";
import api from "../../api/axios";

export default function Tickets() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const res = await api.get("/admin/tickets");
        setTickets(res.data.tickets || res.data || []); // handle both { tickets: [...] } and [...] formats
      } catch (error) {
        console.error("Error loading tickets:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTickets();
  }, []);

  return (
    <StaffShell role="admin">
      <PageHeader
        eyebrow="Admin console"
        title="All tickets"
        description="Every published ticket across all categories and assignees."
        actions={
          <Button variant="secondary" icon={Inbox} onClick={() => navigate("/drafts")}>
            Review drafts
          </Button>
        }
      />
      <TicketTable
        tickets={tickets}
        loading={loading}
        onOpen={(t) => navigate(`/admin_ticket_details/${encodeURIComponent(t._id)}`, { state: { ticketId: t._id, ticket: t } })}
        emptyTitle="No tickets yet"
        emptyDescription="Publish a draft and it'll show up here."
      />
    </StaffShell>
  );
}
