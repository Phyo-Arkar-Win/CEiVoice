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
      <DetailGrid
        header={<TicketHeader ticket={t.ticket} ticketId={ticketId} backTo="/dashboard" backLabel="My requests" loading={t.loading} />}
        main={
          <>
            {t.error && <Alert>{t.error}</Alert>}
            {t.ticket?.status && (
              <Card className="px-5 py-4">
                <StatusTimeline status={t.ticket.status} />
              </Card>
            )}
            <IssueCard ticket={t.ticket} loading={t.loading} />
            <Card className="px-5 py-5">
              <CommentThread
                request={t.ticket}
                publicComments={t.publicComments}
                currentUser={user}
                onSubmit={(msg) => comments.post(msg, "Public")}
                submitting={comments.submitting}
                error={comments.error}
                disabled={!t.ticket}
              />
            </Card>
          </>
        }
        side={<TicketFacts ticket={t.ticket} followersCount={t.followersCount} loading={t.loading} />}
      />
    </UserShell>
  );
}
