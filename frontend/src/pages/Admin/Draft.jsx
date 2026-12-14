import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, GitMerge, Inbox, Mail, Send, Sparkles, X, CheckSquare } from "lucide-react";
import { StaffShell } from "@/components/layout/AppShell";
import { Button, Card, EmptyState, Field, Input, PageHeader, Select, Skeleton, Textarea, TicketId, cx, relativeTime } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import api from "@/api/axios";

const toDateInput = (v) => (v ? String(v).slice(0, 10) : "");
const pathToText = (p) => (Array.isArray(p) ? p.join("\n") : p || "");

function Checkbox({ checked, onChange, label }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      aria-label={label}
      className="size-[18px] shrink-0 cursor-pointer rounded accent-brand-500"
    />
  );
}

/* ─── AI recommendation group ─────────────────────────────────────────────── */

function RecommendationGroup({ rec, drafts, onToggle, onSelectAll }) {
  const [open, setOpen] = useState(false);
  const { ticket, relatedTickets = [], mergedTicket } = rec;
  const group = [ticket, ...relatedTickets];
  const ids = group.map((t) => String(t._id));
  const allChecked = ids.every((id) => drafts.find((d) => String(d._id) === id)?.checked);

  return (
    <div className="rounded-lg border border-ink-200 bg-surface">
      <div className="flex items-start gap-3 p-3.5">
        <div className="min-w-0 flex-1 space-y-2">
          {group.map((t, i) => {
            const draft = drafts.find((d) => String(d._id) === String(t._id));
            const score = Math.round((t.similarityScore || 0) * 100);
            return (
              <div key={t._id} className="flex items-center gap-3">
                <Checkbox checked={draft?.checked || false} onChange={() => onToggle(t._id)} label={`Select ${t.title || "ticket"}`} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink-900">{t.title || "Untitled ticket"}</span>
                {i > 0 ? (
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-ink-100 sm:block">
                      <span className="block h-full rounded-full bg-violet-500" style={{ width: `${score}%` }} />
                    </span>
                    <span className="w-14 text-right text-[12px] font-medium text-violet-700 tabular-nums">{score}% match</span>
                  </span>
                ) : (
                  <span className="shrink-0 text-[12px] text-ink-500">Original</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-ink-100 px-4 py-2.5">
        <button onClick={() => setOpen((v) => !v)} className="inline-flex items-center gap-1 text-xs font-medium text-ink-500 hover:text-ink-900">
          <ChevronDown className={cx("size-3.5 transition", open && "rotate-180")} />
          {open ? "Hide" : "Preview"} suggested merge
        </button>
        <Button size="sm" variant={allChecked ? "secondary" : "dark"} icon={CheckSquare} onClick={() => onSelectAll(ids, !allChecked)}>
          {allChecked ? "Deselect group" : "Select group"}
        </Button>
      </div>
      {open && mergedTicket && (
        <div className="border-t border-dashed border-violet-200 bg-violet-50/50 px-4 py-4 text-sm">
          <p className="font-semibold text-ink-900">{mergedTicket.title || "Untitled recommendation"}</p>
          {mergedTicket.summary && <p className="mt-1.5 text-ink-600">{mergedTicket.summary}</p>}
          {Array.isArray(mergedTicket.resolution_path) && mergedTicket.resolution_path.length > 0 && (
            <ol className="mt-3 space-y-1">
              {mergedTicket.resolution_path.map((step, i) => (
                <li key={i} className="flex gap-2 text-ink-700">
                  <span className="font-mono text-xs text-brand-600">{i + 1}.</span>
                  {step}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Page ────────────────────────────────────────────────────────────────── */

export default function Draft() {
  const navigate = useNavigate();
  const toast = useToast();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assignees, setAssignees] = useState([]);
  const [scopes, setScopes] = useState([]);
  const [merging, setMerging] = useState(false);
  const [publishingId, setPublishingId] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(true);
  const [recommendationsError, setRecommendationsError] = useState(false);

  const fetchAssignees = async () => {
    try {
      const res = await api.get("/admin/assignees");
      setAssignees(res.data.data || res.data);
    } catch (err) {
      console.error("Error fetching assignees:", err);
    }
  };

  const fetchScopes = async () => {
    try {
      const res = await api.get("/scopes");
      setScopes(res.data.data || res.data);
    } catch (err) {
      console.error("Error fetching scopes:", err);
    }
  };

  const fetchDraftTickets = async () => {
    try {
      const res = await api.get("/tickets/drafts");
      setTickets((prev) =>
        res.data.map((ticket) => {
          const old = prev.find((p) => p._id === ticket._id);
          return {
            ...ticket,
            deadline: toDateInput(ticket.deadline),
            resolution_path: pathToText(ticket.resolution_path),
            checked: old?.checked || false,
            expanded: old?.expanded || false,
            assignee: ticket.assignees?.[0]?.name || ticket.suggested_assignee || "",
          };
        })
      );
    } catch (err) {
      console.error("Error fetching drafts:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendations = async () => {
    try {
      const res = await api.get("/tickets/drafts/mergeRecommendations");
      setRecommendations(res.data.recommendations || []);
    } catch (err) {
      console.error("Error fetching AI recommendations:", err);
      setRecommendationsError(true);
    } finally {
      setRecommendationsLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignees();
    fetchScopes();
    fetchDraftTickets();
    fetchRecommendations();
  }, []);

  const patch = (id, fields) => setTickets((list) => list.map((t) => (t._id === id ? { ...t, ...fields } : t)));
  const toggleTicketSelection = (id) => setTickets((list) => list.map((t) => (t._id === id ? { ...t, checked: !t.checked } : t)));
  const setGroupSelection = (ids, checked) => setTickets((list) => list.map((t) => (ids.includes(String(t._id)) ? { ...t, checked } : t)));
  const clearSelection = () => setTickets((list) => list.map((t) => ({ ...t, checked: false })));

  /** Publishes the draft as a New ticket (PATCH /tickets/:id → createNewTicket). */
  const publishTicket = async (ticket) => {
    setPublishingId(ticket._id);
    try {
      const updates = {
        title: ticket.title,
        issue: ticket.issue,
        summary: ticket.summary,
        category: ticket.category,
        resolution_path: String(ticket.resolution_path || "")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        deadline: ticket.deadline || undefined,
        assignee: ticket.assignee || undefined,
      };
      Object.keys(updates).forEach((k) => updates[k] === undefined && delete updates[k]);
      await api.patch(`/tickets/${ticket._id}`, updates);
      toast.success("Ticket published", `"${ticket.title}" is now live${ticket.assignee ? ` and assigned to ${ticket.assignee}` : ""}.`);
      fetchDraftTickets();
    } catch (err) {
      console.error("Publish error:", err);
      toast.error("Couldn't publish draft", err.response?.data?.message || "Please try again.");
    } finally {
      setPublishingId(null);
    }
  };

  const selectedTickets = tickets.filter((t) => t.checked);

  const startMerge = async () => {
    if (selectedTickets.length < 2) {
      toast.info("Select at least 2 drafts to merge");
      return;
    }
    try {
      setMerging(true);
      const res = await api.post("/tickets/merge/selection", { tickets: selectedTickets });
      navigate("/drafts/merge", {
        state: { mergedTicket: res.data.mergedTicket, suggestedAssignee: res.data.suggestedAssignee, tickets: selectedTickets },
      });
    } catch (err) {
      console.error("Merge selection error:", err);
      toast.error("Couldn't prepare merge", err.response?.data?.message);
    } finally {
      setMerging(false);
    }
  };

  return (
    <StaffShell role="admin">
      <PageHeader
        eyebrow="Admin console"
        title="Draft inbox"
        description="New requests arrive here as AI-drafted tickets. Review, adjust and publish — or merge duplicates."
      />

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_380px]">
        {/* Draft list */}
        <div className="order-2 space-y-3 xl:order-1">
          <div className="flex items-center justify-between px-1">
            <p className="text-sm text-ink-500">
              <span className="font-semibold text-ink-900">{tickets.length}</span> draft{tickets.length === 1 ? "" : "s"} waiting
            </p>
          </div>

          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="flex items-center gap-4 p-4">
                <Skeleton className="size-5" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-8 w-20" />
              </Card>
            ))
          ) : tickets.length === 0 ? (
            <Card>
              <EmptyState icon={Inbox} title="Inbox zero" description="No drafts waiting for review. New requests will appear here." />
            </Card>
          ) : (
            tickets.map((ticket) => (
              <Card key={ticket._id} className={cx("overflow-hidden transition", ticket.checked && "ring-2 ring-brand-400", ticket.expanded && "shadow-lift")}>
                <div className="flex items-start gap-3 p-4 sm:items-center">
                  <span className="pt-0.5 sm:pt-0">
                    <Checkbox checked={ticket.checked} onChange={() => toggleTicketSelection(ticket._id)} label={`Select ${ticket.title || "ticket"}`} />
                  </span>
                  <button onClick={() => patch(ticket._id, { expanded: !ticket.expanded })} className="min-w-0 flex-1 text-left">
                    <p className="line-clamp-1 font-medium text-ink-900 hover:text-brand-700">{ticket.title || "Untitled ticket"}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
                      <TicketId id={ticket._id} copyable={false} />
                      {ticket.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="size-3" />
                          {ticket.email}
                        </span>
                      )}
                      {ticket.category && <span className="rounded bg-ink-100 px-1.5 py-px font-medium text-ink-600">{ticket.category}</span>}
                      {ticket.createdAt && <span>{relativeTime(ticket.createdAt)}</span>}
                    </div>
                  </button>
                  <Button variant="ghost" size="icon" onClick={() => patch(ticket._id, { expanded: !ticket.expanded })} aria-label="Toggle editor">
                    <ChevronDown className={cx("size-4 transition", ticket.expanded && "rotate-180")} />
                  </Button>
                </div>

                {ticket.expanded && (
                  <div className="border-t border-ink-100 bg-ink-50/50 p-4 sm:p-5">
                    <div className="grid gap-4 md:grid-cols-2">
                      <Field label="Title" className="md:col-span-2">
                        <Input value={ticket.title || ""} onChange={(e) => patch(ticket._id, { title: e.target.value })} />
                      </Field>
                      <Field label="Original issue" className="md:col-span-2">
                        <Textarea value={ticket.issue || ""} onChange={(e) => patch(ticket._id, { issue: e.target.value })} className="min-h-24" />
                      </Field>
                      <Field label="Summary">
                        <Textarea value={ticket.summary || ""} onChange={(e) => patch(ticket._id, { summary: e.target.value })} />
                      </Field>
                      <Field label="Resolution path" hint="one step per line">
                        <Textarea value={ticket.resolution_path || ""} onChange={(e) => patch(ticket._id, { resolution_path: e.target.value })} />
                      </Field>
                      <Field label="Category">
                        <Select value={ticket.category || ""} onChange={(e) => patch(ticket._id, { category: e.target.value })}>
                          <option value="">Select category</option>
                          {scopes.map((s) => (
                            <option key={s._id || s.name} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Requester email">
                        <Input type="email" value={ticket.email || ""} onChange={(e) => patch(ticket._id, { email: e.target.value })} />
                      </Field>
                      <Field label="Deadline">
                        <Input type="date" value={ticket.deadline || ""} onChange={(e) => patch(ticket._id, { deadline: e.target.value })} />
                      </Field>
                      <Field label="Assignee" hint={ticket.suggested_assignee ? `AI suggests ${ticket.suggested_assignee}` : undefined}>
                        <Select value={ticket.assignee || ""} onChange={(e) => patch(ticket._id, { assignee: e.target.value })}>
                          <option value="">Select assignee</option>
                          {assignees.map((p) => (
                            <option key={p._id} value={p.name}>
                              {p.name}
                            </option>
                          ))}
                        </Select>
                      </Field>
                    </div>
                    <div className="mt-5 flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                      <p className="text-xs text-ink-500">Publishing moves this to “New” and emails the requester.</p>
                      <div className="flex gap-2">
                        <Button variant="secondary" onClick={() => patch(ticket._id, { expanded: false })}>
                          Close
                        </Button>
                        <Button icon={Send} loading={publishingId === ticket._id} onClick={() => publishTicket(ticket)}>
                          Publish ticket
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            ))
          )}
        </div>

        {/* AI recommendations */}
        <aside className="order-1 xl:sticky xl:top-6 xl:order-2">
          <div className="rounded-lg border border-violet-200">
            <div className="rounded-lg bg-violet-50/50 p-4">
              <div className="flex items-start gap-2">
                <Sparkles className="mt-0.5 size-4 text-violet-600" />
                <div>
                  <p className="text-[15px] font-semibold">AI merge suggestions</p>
                  <p className="text-[13px] text-ink-500">Drafts that look like the same issue</p>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {recommendationsLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-20 rounded-lg" />
                    <Skeleton className="h-20 rounded-lg" />
                  </div>
                ) : recommendationsError ? (
                  <p className="rounded-md bg-surface px-3 py-2.5 text-[13px] text-ink-500 ring-1 ring-ink-200">Suggestions couldn't load. Refresh the page to try again.</p>
                ) : recommendations.length === 0 ? (
                  <p className="rounded-md bg-surface px-3 py-2.5 text-[13px] text-ink-500 ring-1 ring-ink-200">No drafts look like duplicates right now.</p>
                ) : (
                  recommendations.map((rec) => (
                    <RecommendationGroup key={rec.ticket._id} rec={rec} drafts={tickets} onToggle={toggleTicketSelection} onSelectAll={setGroupSelection} />
                  ))
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Floating selection bar */}
      <div
        className={cx(
          "fixed inset-x-0 bottom-0 z-40 flex justify-center p-4 transition-all duration-200 lg:pl-56",
          selectedTickets.length ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"
        )}
      >
        <div className="flex w-full max-w-xl items-center gap-3 rounded-lg bg-ink-900 p-2 pl-3 text-ink-50 shadow-lift">
          <span className="flex size-7 items-center justify-center rounded-md bg-brand-500 text-[13px] font-semibold tabular-nums">{selectedTickets.length}</span>
          <span className="flex-1 text-sm">
            draft{selectedTickets.length === 1 ? "" : "s"} selected
            {selectedTickets.length === 1 && <span className="text-ink-400">. Select one more to merge.</span>}
          </span>
          <button onClick={clearSelection} className="rounded-lg p-2 text-ink-400 hover:bg-ink-50/10 hover:text-ink-50" aria-label="Clear selection">
            <X className="size-4" />
          </button>
          <Button icon={GitMerge} loading={merging} disabled={selectedTickets.length < 2} onClick={startMerge}>
            Merge into ticket
          </Button>
        </div>
      </div>
    </StaffShell>
  );
}
