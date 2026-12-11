import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, Sparkles } from "lucide-react";
import api from "@/api/axios";
import { Avatar, Deadline, Skeleton, StatusBadge, TicketId, cx, formatDateTime } from "@/components/ui";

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

/** Breadcrumb bar and title. `compact` is the staff workspace version. */
export function TicketHeader({ ticket, ticketId, backTo, backLabel = "Back", loading }) {
  return (
    <div>
      <nav className="flex items-center gap-1.5 text-[13px] text-ink-500" aria-label="Breadcrumb">
        <Link to={backTo} className="inline-flex items-center gap-1 rounded hover:text-ink-900">
          <ChevronLeft className="size-4" />
          {backLabel}
        </Link>
        <span className="text-ink-300">/</span>
        <TicketId id={ticket?._id || ticketId} />
      </nav>
      {loading && !ticket ? (
        <Skeleton className="mt-3 h-8 w-2/3" />
      ) : (
        <>
          <h1 className="mt-2 text-[26px] leading-[1.15] text-ink-900 sm:text-[30px]">{ticket?.title || "Untitled ticket"}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-500">
            {ticket?.status && <StatusBadge status={ticket.status} />}
            {ticket?.createdAt && <span>Opened {formatDateTime(ticket.createdAt)}</span>}
            {ticket?.category && <span>{ticket.category}</span>}
          </div>
        </>
      )}
    </div>
  );
}

/** AI summary and suggested resolution steps, kept apart from what the requester wrote. */
export function IssueCard({ ticket, loading }) {
  const steps = Array.isArray(ticket?.resolution_path) ? ticket.resolution_path.filter(Boolean) : [];
  const hasSummary = ticket?.summary && ticket.summary !== ticket.issue;
  if (loading && !ticket) {
    return (
      <div className="space-y-2">
        <Skeleton />
        <Skeleton className="w-5/6" />
      </div>
    );
  }
  if (!hasSummary && steps.length === 0) return null;
  return (
    <section className="rounded-lg bg-violet-50/60 px-4 py-3.5 ring-1 ring-violet-100 ring-inset">
      <h2 className="flex items-center gap-1.5 text-[13px] font-semibold text-violet-900">
        <Sparkles className="size-3.5" /> AI summary
      </h2>
      {hasSummary && <p className="mt-1.5 text-[14px] leading-relaxed text-ink-700">{ticket.summary}</p>}
      {steps.length > 0 && (
        <>
          <h3 className="mt-3 text-[13px] font-semibold text-violet-900">Suggested steps</h3>
          <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[14px] text-ink-700 marker:text-violet-400">
            {steps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

const label = (v, fallback = "—") => (!v ? fallback : typeof v === "object" ? v.name || v.email || fallback : String(v));

/** One labelled section of the properties rail. */
export function RailSection({ title, children, className }) {
  return (
    <section className={cx("border-b border-ink-200 px-5 py-4 last:border-b-0", className)}>
      {title && <h2 className="mb-2.5 text-[13px] font-semibold text-ink-900">{title}</h2>}
      {children}
    </section>
  );
}

function Property({ name, pending, children }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] items-start gap-2 py-1.5">
      <dt className="text-[13px] text-ink-500">{name}</dt>
      <dd className="min-w-0 text-[13px] text-ink-900">{pending ? <Skeleton className="w-24" /> : children}</dd>
    </div>
  );
}

/** Ticket properties. `children` (e.g. the assignee's status controls) render above them. */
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
    <>
      {children}
      <RailSection title="Properties">
        <dl>
          <Property pending={pending} name="Status">
            {ticket?.status ? <StatusBadge status={ticket.status} /> : "—"}
          </Property>
          <Property pending={pending} name="Category">
            {ticket?.category || "—"}
          </Property>
          <Property pending={pending} name="Deadline">
            <Deadline value={ticket?.deadline} muted={ticket?.status === "Solved" || ticket?.status === "Failed"} />
          </Property>
          <Property pending={pending} name="Followers">
            {followersCount} {followersCount === 1 ? "person" : "people"}
          </Property>
        </dl>
      </RailSection>
      <RailSection title="People">
        <dl>
          <Property pending={pending} name="Requester">
            <span className="inline-flex min-w-0 items-center gap-2">
              <Avatar name={creator} src={ticket?.creator?.avatar} size="sm" className="size-5 text-[9px]" />
              <span className="truncate">{creator}</span>
            </span>
          </Property>
          <Property pending={pending} name="Assignees">
            {assignees.length === 0 ? (
              <span className="text-ink-400">Unassigned</span>
            ) : (
              <div className="flex flex-col gap-1.5">
                {assignees.map((a, i) => (
                  <span key={a._id || i} className="inline-flex min-w-0 items-center gap-2">
                    <Avatar name={label(a)} src={a.avatar} size="sm" className="size-5 text-[9px]" />
                    <span className="truncate">{label(a)}</span>
                    {a.suggested && <span className="text-[12px] text-violet-700">suggested</span>}
                  </span>
                ))}
              </div>
            )}
          </Property>
        </dl>
      </RailSection>
    </>
  );
}

/**
 * Ticket layout. Staff (`workspace`): a full-height split, conversation left and a
 * properties rail right. Requesters (`page`): the same parts in a calmer single page.
 */
export function DetailGrid({ header, main, side, variant = "page", className }) {
  if (variant === "workspace") {
    return (
      <div className={cx("grid min-h-screen lg:grid-cols-[minmax(0,1fr)_20rem]", className)}>
        <div className="min-w-0">
          {header && <div className="border-b border-ink-200 px-4 pt-5 pb-4 sm:px-8">{header}</div>}
          <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-8">{main}</div>
        </div>
        <aside className="border-t border-ink-200 bg-ink-50/70 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-t-0 lg:border-l">
          {side}
        </aside>
      </div>
    );
  }
  return (
    <div className={className}>
      {header && <div className="mb-6">{header}</div>}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-6">{main}</div>
        <aside className="overflow-hidden rounded-lg border border-ink-200 bg-surface lg:sticky lg:top-20">{side}</aside>
      </div>
    </div>
  );
}
