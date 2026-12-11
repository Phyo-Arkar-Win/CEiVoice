import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CalendarClock, FolderOpen, UserRound, Users, Eye } from "lucide-react";
import api from "@/api/axios";
import { Avatar, Card, Deadline, Skeleton, StatusBadge, TicketId, cx, formatDateTime } from "@/components/ui";

const byDate = (a, b) => new Date(a.createdAt || a.timestamp) - new Date(b.createdAt || b.timestamp);

const idOf = (value) => (value && typeof value === "object" ? value._id || value.id || "" : String(value || ""));

/**
 * Loads a ticket plus its comments. Merges API-level comment lists with any
 * comments embedded on the ticket, and resolves bare assignee IDs to user objects
 * when the backend returns the assignee directory.
 */
export function useTicketDetails(ticketId, initialTicket = null) {
  const [ticket, setTicket] = useState(initialTicket);
  const [publicComments, setPublicComments] = useState([]);
  const [internalComments, setInternalComments] = useState([]);
  const [followersCount, setFollowersCount] = useState(0);
  const [allAssignees, setAllAssignees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      if (!ticketId) {
        setError("Missing ticket id.");
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError("");
        const { data } = await api.get(`/tickets/${ticketId}`);
        const ticketData = data?.ticket;
        if (!ticketData) {
          setError("Ticket details request returned no ticket.");
          return;
        }

        const directory = Array.isArray(data.assignees) ? data.assignees : [];
        setAllAssignees(directory);

        const assignees = (Array.isArray(ticketData.assignees) ? ticketData.assignees : []).map((a) => {
          if (typeof a === "object" && (a?.name || a?.email)) return a;
          return directory.find((u) => String(u?._id) === String(idOf(a))) || a;
        });
        setTicket({ ...ticketData, assignees });

        const embedded = Array.isArray(ticketData.comments) ? ticketData.comments : [];
        const isType = (t) => (c) => c.type === t || c.visibility === t;
        setPublicComments([...(data.publicComments || []), ...embedded.filter(isType("Public"))].sort(byDate));
        setInternalComments([...(data.internalComments || []), ...embedded.filter(isType("Internal"))].sort(byDate));

        // Follower count comes from a raw .lean() query to avoid populate issues
        setFollowersCount(data.followersCount ?? 0);
      } catch (err) {
        console.error("Error fetching ticket and comments:", err);
        setError(err?.response?.data?.message || err?.response?.data?.error || "Failed to load ticket details.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [ticketId]);

  return {
    ticket,
    setTicket,
    publicComments,
    setPublicComments,
    internalComments,
    setInternalComments,
    followersCount,
    allAssignees,
    loading,
    error,
  };
}

/** Posts a comment and appends it optimistically. Returns true on success. */
export function useCommentPoster({ ticketId, ticket, user, defaultRole, setPublicComments, setInternalComments, sendVisibility = true }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const post = async (message, visibility = "Public") => {
    setSubmitting(true);
    setError("");
    try {
      const body = { ticketId: ticket?._id || ticketId, commentText: message };
      if (sendVisibility) body.visibility = visibility;
      const response = await api.post(`/tickets/${ticketId}/comments`, body);
      const newComment = {
        createdAt: new Date().toISOString(),
        ...response.data?.comment,
        user: { email: user?.email, name: response.data?.name || user?.name },
        role: response.data?.role || user?.role || defaultRole,
        visibility,
      };
      (visibility === "Internal" ? setInternalComments : setPublicComments)((prev) => [...prev, newComment]);
      return true;
    } catch (err) {
      console.error("Error submitting comment:", err);
      setError(err?.response?.data?.message || err?.response?.data?.error || "Failed to submit comment.");
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  return { post, submitting, error };
}

/* ─── Presentational pieces ───────────────────────────────────────────────── */

export function TicketHeader({ ticket, ticketId, backTo, backLabel = "Back", loading }) {
  return (
    <div className="mb-6">
      <Link to={backTo} className="group mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900">
        <ArrowLeft className="size-4 transition group-hover:-translate-x-0.5" />
        {backLabel}
      </Link>
      {loading && !ticket ? (
        <div className="space-y-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-9 w-2/3" />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <TicketId id={ticket?._id || ticketId} />
            {ticket?.status && <StatusBadge status={ticket.status} />}
            {ticket?.createdAt && <span className="text-xs text-ink-400">Opened {formatDateTime(ticket.createdAt)}</span>}
          </div>
          <h1 className="mt-2 text-2xl leading-tight font-bold sm:text-[30px]">{ticket?.title || "Untitled ticket"}</h1>
        </>
      )}
    </div>
  );
}

export function IssueCard({ ticket, loading }) {
  const steps = Array.isArray(ticket?.resolution_path) ? ticket.resolution_path.filter(Boolean) : [];
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-xs font-semibold tracking-wide text-ink-400 uppercase">Original request</h2>
      {loading && !ticket ? (
        <div className="mt-3 space-y-2">
          <Skeleton />
          <Skeleton className="w-5/6" />
          <Skeleton className="w-2/3" />
        </div>
      ) : (
        <p className="mt-2 text-[15px] leading-relaxed whitespace-pre-wrap text-ink-800">{ticket?.issue || "—"}</p>
      )}
      {ticket?.summary && ticket.summary !== ticket.issue && (
        <div className="mt-5 border-t border-ink-100 pt-5">
          <h3 className="text-xs font-semibold tracking-wide text-ink-400 uppercase">Summary</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-700">{ticket.summary}</p>
        </div>
      )}
      {steps.length > 0 && (
        <div className="mt-5 border-t border-ink-100 pt-5">
          <h3 className="text-xs font-semibold tracking-wide text-ink-400 uppercase">Resolution path</h3>
          <ol className="mt-3 space-y-2">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3 text-sm text-ink-700">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-ink-100 font-mono text-[11px] text-ink-600">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </div>
      )}
    </Card>
  );
}

const label = (v, fallback = "—") => (!v ? fallback : typeof v === "object" ? v.name || v.email || fallback : String(v));

function FactRow({ icon: Icon, name, pending, children }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-ink-400" />
      <span className="w-24 shrink-0 text-sm text-ink-500">{name}</span>
      <div className="min-w-0 flex-1 text-sm text-ink-900">{pending ? <Skeleton className="w-24" /> : children}</div>
    </div>
  );
}

export function TicketFacts({ ticket, followersCount, loading, children }) {
  const creator = label(ticket?.creator, ticket?.email ? ticket.email.split("@")[0] : "—");
  const assignees =
    Array.isArray(ticket?.assignees) && ticket.assignees.length > 0 && typeof ticket.assignees[0] === "object"
      ? ticket.assignees
      : ticket?.suggested_assignee
        ? [{ name: ticket.suggested_assignee, suggested: true }]
        : [];

  const pending = loading && !ticket;

  return (
    <Card className="p-5">
      <h2 className="mb-1 text-xs font-semibold tracking-wide text-ink-400 uppercase">Details</h2>
      <div className="divide-y divide-ink-100">
        <FactRow pending={pending} icon={FolderOpen} name="Category">
          {ticket?.category ? <span className="rounded-md bg-ink-100 px-2 py-0.5 text-xs font-medium">{ticket.category}</span> : "—"}
        </FactRow>
        <FactRow pending={pending} icon={CalendarClock} name="Deadline">
          <Deadline value={ticket?.deadline} muted={ticket?.status === "Solved" || ticket?.status === "Failed"} />
        </FactRow>
        <FactRow pending={pending} icon={UserRound} name="Creator">
          <span className="inline-flex items-center gap-2">
            <Avatar name={creator} size="sm" />
            <span className="truncate">{creator}</span>
          </span>
        </FactRow>
        <FactRow pending={pending} icon={Users} name="Assignees">
          {assignees.length === 0 ? (
            <span className="text-ink-400">Unassigned</span>
          ) : (
            <div className="flex flex-col gap-2">
              {assignees.map((a, i) => (
                <span key={a._id || i} className="inline-flex items-center gap-2">
                  <Avatar name={label(a)} size="sm" />
                  <span className="truncate">{label(a)}</span>
                  {a.suggested && <span className="rounded bg-brand-50 px-1.5 text-[10px] font-semibold text-brand-700 uppercase">Suggested</span>}
                </span>
              ))}
            </div>
          )}
        </FactRow>
        <FactRow pending={pending} icon={Eye} name="Followers">
          {followersCount} {followersCount === 1 ? "person" : "people"}
        </FactRow>
      </div>
      {children}
    </Card>
  );
}

export function DetailGrid({ main, side, className }) {
  return (
    <div className={cx("grid items-start gap-6 lg:grid-cols-[1fr_340px]", className)}>
      <div className="min-w-0 space-y-6">{main}</div>
      <div className="space-y-6 lg:sticky lg:top-6">{side}</div>
    </div>
  );
}
