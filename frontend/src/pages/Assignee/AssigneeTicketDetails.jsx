import { useEffect, useMemo, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { Lock, Save } from "lucide-react";
import api from "@/api/axios";
import { StaffShell } from "@/components/layout/AppShell";
import CommentThread from "@/components/CommentThread";
import { DetailGrid, IssueCard, TicketFacts, TicketHeader, useCommentPoster, useTicketDetails } from "@/components/TicketDetail";
import { Alert, Button, Card, Label, Select, STATUS_STYLES, cx } from "@/components/ui";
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
    <Card className="p-5">
      <h2 className="text-xs font-semibold tracking-wide text-ink-400 uppercase">Update ticket</h2>

      <Label className="mt-4">Status</Label>
      {locked ? (
        <div className="flex items-center gap-2 rounded-xl bg-ink-50 px-3 py-2.5 text-sm text-ink-600 ring-1 ring-ink-200">
          <Lock className="size-4 text-ink-400" /> Closed as <b className="font-semibold">{savedStatus}</b>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {allowed.map((s) => {
            const active = status === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={cx(
                  "flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ring-1 transition",
                  active ? "bg-ink-900 text-white ring-ink-900" : "bg-white text-ink-700 ring-ink-200 hover:ring-ink-300"
                )}
              >
                <span className={cx("size-2 rounded-full", STATUS_STYLES[s]?.dot)} />
                {s}
              </button>
            );
          })}
        </div>
      )}

      <Label className="mt-5" htmlFor="reassign">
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

      <Button className="mt-5 w-full" icon={Save} onClick={handleSave} loading={saving} disabled={!t.ticket || !dirty}>
        {dirty ? "Save changes" : "No changes"}
      </Button>
    </Card>
  );

  return (
    <StaffShell role="assignee">
      <TicketHeader ticket={t.ticket} ticketId={ticketId} backTo="/assignee_dashboard" backLabel="My queue" loading={t.loading} />
      {t.error && <Alert className="mb-6">{t.error}</Alert>}
      <DetailGrid
        main={
          <>
            <IssueCard ticket={t.ticket} loading={t.loading} />
            <CommentThread
              allowInternal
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
          <>
            {actions}
            <TicketFacts ticket={t.ticket} followersCount={t.followersCount} loading={t.loading} />
          </>
        }
      />
    </StaffShell>
  );
}
