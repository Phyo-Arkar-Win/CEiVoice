import { useLocation, useParams } from "react-router-dom";
import { UserShell } from "@/components/layout/AppShell";
import CommentThread from "@/components/CommentThread";
import { DetailGrid, IssueCard, TicketFacts, TicketHeader, useCommentPoster, useTicketDetails } from "@/components/TicketDetail";
import { StatusTimeline } from "@/components/TrackResult";
import { Alert, Card } from "@/components/ui";
import { useAuth } from "../../context/AuthContext";

export default function UserTicketDetails() {
  const { routeTicketId } = useParams();
  const location = useLocation();
  const ticketId = decodeURIComponent(routeTicketId || location.state?.ticketId || "");
  const { user } = useAuth();

  const t = useTicketDetails(ticketId, location.state?.ticket || null);
  const comments = useCommentPoster({
    ticketId,
    ticket: t.ticket,
    user,
    defaultRole: "user",
    setPublicComments: t.setPublicComments,
    setInternalComments: t.setInternalComments,
    sendVisibility: false,
  });

  return (
    <UserShell wide>
      <TicketHeader ticket={t.ticket} ticketId={ticketId} backTo="/dashboard" backLabel="My tickets" loading={t.loading} />
      {t.error && <Alert className="mb-6">{t.error}</Alert>}

      {t.ticket?.status && (
        <Card className="mb-6 px-4 py-6 sm:px-8">
          <StatusTimeline status={t.ticket.status} />
        </Card>
      )}

      <DetailGrid
        main={
          <>
            <IssueCard ticket={t.ticket} loading={t.loading} />
            <CommentThread
              publicComments={t.publicComments}
              currentUser={user}
              onSubmit={(msg) => comments.post(msg, "Public")}
              submitting={comments.submitting}
              error={comments.error}
              disabled={!t.ticket}
            />
          </>
        }
        side={<TicketFacts ticket={t.ticket} followersCount={t.followersCount} loading={t.loading} />}
      />
    </UserShell>
  );
}
