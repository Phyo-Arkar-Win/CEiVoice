import { useLocation, useParams } from "react-router-dom";
import { StaffShell } from "@/components/layout/AppShell";
import CommentThread from "@/components/CommentThread";
import { DetailGrid, IssueCard, TicketFacts, TicketHeader, useCommentPoster, useTicketDetails } from "@/components/TicketDetail";
import { Alert } from "@/components/ui";
import { useAuth } from "../../context/AuthContext";

export default function AdminTicketDetails() {
  const { routeTicketId } = useParams();
  const location = useLocation();
  const ticketId = decodeURIComponent(routeTicketId || location.state?.ticketId || "");
  const { user } = useAuth();

  const t = useTicketDetails(ticketId, location.state?.ticket || null);
  const comments = useCommentPoster({
    ticketId,
    ticket: t.ticket,
    user,
    defaultRole: "admin",
    setPublicComments: t.setPublicComments,
    setInternalComments: t.setInternalComments,
  });

  return (
    <StaffShell role="admin" flush>
      <DetailGrid
        variant="workspace"
        header={<TicketHeader ticket={t.ticket} ticketId={ticketId} backTo="/tickets" backLabel="All tickets" loading={t.loading} />}
        main={
          <>
            {t.error && <Alert>{t.error}</Alert>}
            <IssueCard ticket={t.ticket} loading={t.loading} />
            <CommentThread
              allowInternal
              request={t.ticket}
              publicComments={t.publicComments}
              internalComments={t.internalComments}
              currentUser={user}
              onSubmit={comments.post}
              submitting={comments.submitting}
              error={comments.error}
              disabled={!t.ticket}
            />
          </>
        }
        side={<TicketFacts ticket={t.ticket} followersCount={t.followersCount} loading={t.loading} />}
      />
    </StaffShell>
  );
}
