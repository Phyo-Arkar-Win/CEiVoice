import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, History, RefreshCcw, UserRoundCog } from "lucide-react";
import { StaffShell } from "@/components/layout/AppShell";
import { Alert, Avatar, Card, EmptyState, PageHeader, Segmented, Skeleton, StatusBadge, TicketId, formatDate } from "@/components/ui";
import api from "../../api/axios";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getId = (v) => (!v ? "" : typeof v === "object" ? String(v?._id || v?.id || "") : String(v));
const getTicketId = (log) => getId(log?.ticket) || getId(log?.ticketId);
const getTicketName = (t) =>
  !t ? "-" : typeof t === "object" ? t?.title || t?.name || t?.subject || t?.issue || t?._id || t?.id || "-" : String(t);
const getUserName = (u, fallback = "None") =>
  !u ? fallback : typeof u === "object" ? u?.name || u?.email || u?.username || u?._id || u?.id || fallback : String(u);
const getRawDate = (log) => log?.timestamp || log?.createdAt || log?.updatedAt || log?.date;
const getChangedBy = (log, fallback) => {
  const who = log?.by || log?.user || log?.changedBy || log?.createdBy;
  return who ? getUserName(who, fallback) : fallback;
};

/** Ticket logs may only carry an ID; fetch titles for those once. */
async function fetchTicketNames(logs) {
  const cache = {};
  const ids = [...new Set(logs.filter((l) => typeof l?.ticket !== "object").map(getTicketId).filter(Boolean))];
  await Promise.all(
    ids.map(async (id) => {
      try {
        const res = await api.get(`/tickets/${encodeURIComponent(id)}`);
        cache[id] = res?.data?.ticket ? getTicketName(res.data.ticket) : id;
      } catch {
        cache[id] = id;
      }
    })
  );
  return cache;
}

const formatLog = (kind, names) => (log, index) => {
  const ticketId = getTicketId(log);
  const ticketName = typeof log?.ticket === "object" && log.ticket ? getTicketName(log.ticket) : names[ticketId] || ticketId || "-";
  const base = { id: getId(log?._id) || `${kind}-${ticketId}-${index}`, kind, ticketId, ticketName, at: getRawDate(log) };
  return kind === "status"
    ? { ...base, from: log?.fromStatus || log?.oldStatus || "-", to: log?.toStatus || log?.newStatus || "-", by: getChangedBy(log, "System") }
    : { ...base, from: getUserName(log?.fromAssignee), to: getUserName(log?.toAssignee), by: getChangedBy(log, "Admin") };
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function Assignee_Historylog() {
  const [logs, setLogs] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.get("/assignee/history");
        const statusRaw = Array.isArray(res?.data?.statusHistoryLog) ? res.data.statusHistoryLog : [];
        const assigneeRaw = Array.isArray(res?.data?.assigneeHistoryLog) ? res.data.assigneeHistoryLog : [];
        let names = {};
        try {
          names = await fetchTicketNames([...statusRaw, ...assigneeRaw]);
        } catch {
          names = {}; // ticket-name failure must not break history
        }
        if (!mounted) return;
        setLogs([...statusRaw.map(formatLog("status", names)), ...assigneeRaw.map(formatLog("assignee", names))]);
      } catch (error) {
        console.error("Failed to fetch history logs:", error);
        if (mounted) setErrorMessage(error?.response?.data?.message || error?.message || "Failed to load history logs.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const counts = useMemo(
    () => ({ status: logs.filter((l) => l.kind === "status").length, assignee: logs.filter((l) => l.kind === "assignee").length }),
    [logs]
  );

  /** Newest first, grouped by calendar day. */
  const groups = useMemo(() => {
    const visible = logs
      .filter((l) => filter === "all" || l.kind === filter)
      .sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
    const map = new Map();
    visible.forEach((l) => {
      const key = l.at ? formatDate(l.at, { weekday: "long", month: "long", day: "numeric", year: "numeric" }) : "Unknown date";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(l);
    });
    return [...map.entries()];
  }, [logs, filter]);

  return (
    <StaffShell role="assignee">
      <PageHeader
        eyebrow="Activity"
        title="History log"
        description="Every status change and reassignment on tickets you've touched."
        actions={
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All", count: logs.length },
              { value: "status", label: "Status", count: counts.status },
              { value: "assignee", label: "Reassignments", count: counts.assignee },
            ]}
          />
        }
      />

      {errorMessage && <Alert className="mb-6">{errorMessage}</Alert>}

      {loading ? (
        <Card className="space-y-6 p-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex gap-4">
              <Skeleton className="size-9 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="w-1/3" />
                <Skeleton className="w-2/3" />
              </div>
            </div>
          ))}
        </Card>
      ) : groups.length === 0 ? (
        <Card>
          <EmptyState icon={History} title="No activity yet" description="Changes you make to tickets will be recorded here." />
        </Card>
      ) : (
        <div className="space-y-8">
          {groups.map(([day, items]) => (
            <section key={day}>
              <h2 className="sticky top-14 z-10 -mx-1 mb-3 bg-ink-50/90 px-1 py-1 font-sans text-xs font-semibold tracking-wide text-ink-400 uppercase backdrop-blur lg:top-0">
                {day}
              </h2>
              <Card className="divide-y divide-ink-100">
                {items.map((log) => (
                  <div key={log.id} className="flex gap-4 px-5 py-4 sm:px-6">
                    <span
                      className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full ${
                        log.kind === "status" ? "bg-sky-50 text-sky-600 ring-1 ring-sky-200" : "bg-violet-50 text-violet-600 ring-1 ring-violet-200"
                      }`}
                    >
                      {log.kind === "status" ? <RefreshCcw className="size-4" /> : <UserRoundCog className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <Link
                          to={`/assignee_ticket_details/${encodeURIComponent(log.ticketId)}`}
                          className="truncate font-medium text-ink-900 hover:text-brand-700"
                        >
                          {log.ticketName}
                        </Link>
                        <span className="text-xs text-ink-400 tabular-nums">
                          {log.at ? new Date(log.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) : ""}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
                        {log.kind === "status" ? (
                          <>
                            <StatusBadge status={log.from} className="opacity-70" />
                            <ArrowRight className="size-3.5 text-ink-400" />
                            <StatusBadge status={log.to} />
                          </>
                        ) : (
                          <>
                            <span className="inline-flex items-center gap-1.5 text-ink-500 line-through decoration-ink-300">
                              {log.from}
                            </span>
                            <ArrowRight className="size-3.5 text-ink-400" />
                            <span className="inline-flex items-center gap-1.5 font-medium text-ink-900">
                              <Avatar name={log.to} size="sm" className="size-5 text-[9px]" />
                              {log.to}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="mt-2 flex items-center gap-2 text-xs text-ink-400">
                        <TicketId id={log.ticketId} copyable={false} />
                        <span>·</span>
                        <span>by {log.by}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </Card>
            </section>
          ))}
        </div>
      )}
    </StaffShell>
  );
}
