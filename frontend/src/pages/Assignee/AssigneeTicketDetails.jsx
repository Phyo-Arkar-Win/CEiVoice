import { useEffect, useMemo, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { Lock, Save } from "lucide-react";
import api from "@/api/axios";
import { StaffShell } from "@/components/layout/AppShell";
import CommentThread from "@/components/CommentThread";
import { DetailGrid, IssueCard, RailSection, TicketFacts, TicketHeader, useCommentPoster, useTicketDetails } from "@/components/TicketDetail";
import { Alert, Button, Label, Select, StatusDot, cx } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "../../context/AuthContext";

/** Which statuses an assignee may move to from the last saved status. */
const TRANSITIONS = {
  New: ["New", "Solving", "Solved", "Failed"],
  Solving: ["Solving", "Solved", "Failed"],
};

const idOf = (a) => (a && typeof a === "object" ? a._id || a.id || "" : String(a || ""));

export default function Assignee_Ticket_Details() {
  const { routeTicketId } = useParams();
  const location = useLocation();
  const ticketId = decodeURIComponent(routeTicketId || location.state?.ticketId || "");
  const { user } = useAuth();
  const toast = useToast();

  const t = useTicketDetails(ticketId, location.state?.ticket || null);
  const comments = useCommentPoster({
    ticketId,
    ticket: t.ticket,
    user,
    defaultRole: "assignee",
    setPublicComments: t.setPublicComments,
    setInternalComments: t.setInternalComments,
  });

  const [status, setStatus] = useState("");
  const [savedStatus, setSavedStatus] = useState("");
  const [selectedAssignee, setSelectedAssignee] = useState("");
  const [saving, setSaving] = useState(false);

  // Sync form state once the ticket has loaded
  useEffect(() => {
    if (!t.ticket?._id || t.loading) return;
    const current = t.ticket.status || "New";
    setStatus(current);
    setSavedStatus(current);
    const list = Array.isArray(t.ticket.assignees) ? t.ticket.assignees : [];
    setSelectedAssignee(list.length ? idOf(list[list.length - 1]) : "");
  }, [t.ticket?._id, t.loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const assigneeOptions = useMemo(
    () =>
      (Array.isArray(t.allAssignees) ? t.allAssignees : [])
        .map((a) => ({ _id: idOf(a), label: a?.name || a?.email || "Unknown" }))
        .filter((a) => a._id),
    [t.allAssignees]
  );

  const locked = savedStatus === "Solved" || savedStatus === "Failed";
  const allowed = TRANSITIONS[savedStatus] || [savedStatus].filter(Boolean);
  const originalAssignee = (() => {
    const list = Array.isArray(t.ticket?.assignees) ? t.ticket.assignees : [];
    return list.length ? idOf(list[list.length - 1]) : "";
  })();
  const dirty = status !== savedStatus || selectedAssignee !== originalAssignee;

  const handleSave = async () => {
    if (saving || !t.ticket) return;
    setSaving(true);
    try {
      await api.post("/assignee/update-ticket", {
        ticketId: t.ticket._id,
        status,
        reassignedAssigneeId: selectedAssignee,
      });
      setSavedStatus(status);
      t.setTicket((prev) => ({
        ...prev,
        status,
        assignees: selectedAssignee
          ? [t.allAssignees.find((a) => String(idOf(a)) === String(selectedAssignee)) || selectedAssignee]
          : prev.assignees,
      }));
      toast.success("Ticket updated", `Status is now ${status}.`);
    } catch (error) {
      console.error("Save error:", error.response?.data || error.message);
      toast.error("Couldn't save ticket", error.response?.data?.message || "Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const actions = (
    <RailSection title="Update ticket">
      <Label>Status</Label>
      {locked ? (
        <div className="flex items-center gap-2 rounded-md bg-surface px-3 py-2 text-[13px] text-ink-600 ring-1 ring-ink-200">
          <Lock className="size-3.5 text-ink-400" /> Closed as <b className="font-semibold">{savedStatus}</b>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Status">
          {allowed.map((s) => {
            const active = status === s;
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setStatus(s)}
                className={cx(
                  "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] font-medium ring-1 transition",
                  active ? "bg-surface text-ink-900 ring-2 ring-brand-500" : "bg-surface text-ink-600 ring-ink-200 hover:ring-ink-300"
                )}
              >
                <StatusDot status={s} />
                {s}
              </button>
            );
          })}
        </div>
      )}

      <Label className="mt-4" htmlFor="reassign">
        Assignee
      </Label>
      <Select id="reassign" value={selectedAssignee} onChange={(e) => setSelectedAssignee(e.target.value)}>
        <option value="">Select assignee</option>
        {assigneeOptions.map((a) => (
          <option key={a._id} value={a._id}>
            {a.label}
          </option>
        ))}
      </Select>

      <Button className="mt-4 w-full" icon={Save} onClick={handleSave} loading={saving} disabled={!t.ticket || !dirty}>
        {dirty ? "Save changes" : "No changes to save"}
      </Button>
    </RailSection>
  );

  return (
    <StaffShell role="assignee" flush>
      <DetailGrid
        variant="workspace"
        header={<TicketHeader ticket={t.ticket} ticketId={ticketId} backTo="/assignee_dashboard" backLabel="My queue" loading={t.loading} />}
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
        side={
          <TicketFacts ticket={t.ticket} followersCount={t.followersCount} loading={t.loading}>
            {actions}
          </TicketFacts>
        }
      />
    </StaffShell>
  );
}
