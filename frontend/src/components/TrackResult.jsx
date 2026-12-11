import { Check, X } from "lucide-react";
import { Card, DetailItem, StatusBadge, TicketId, cx, formatDateTime, relativeTime } from "@/components/ui";

const STAGES = [
  { key: "Draft", label: "Received", hint: "We've got your request" },
  { key: "New", label: "Triaged", hint: "Reviewed and assigned" },
  { key: "Solving", label: "In progress", hint: "Someone is working on it" },
  { key: "Solved", label: "Resolved", hint: "All done" },
];

/** Horizontal progress stepper for a ticket's lifecycle. */
export function StatusTimeline({ status }) {
  const failed = status === "Failed";
  const current = failed ? 2 : Math.max(0, STAGES.findIndex((s) => s.key === status));

  return (
    <ol className="grid grid-cols-4 gap-2">
      {STAGES.map((stage, i) => {
        const isFailedStep = failed && i === 3;
        const done = !failed ? i < current || status === "Solved" : i <= current;
        const active = !failed && i === current && status !== "Solved";
        return (
          <li key={stage.key} className="relative">
            {i > 0 && (
              <span
                className={cx("absolute top-[15px] right-1/2 -z-0 h-0.5 w-full", done || active || isFailedStep ? "bg-brand-500" : "bg-ink-200")}
              />
            )}
            <div className="relative z-10 flex flex-col items-center text-center">
              <span
                className={cx(
                  "flex size-8 items-center justify-center rounded-full text-xs font-semibold ring-4 ring-white transition",
                  isFailedStep
                    ? "bg-rose-500 text-white"
                    : done
                      ? "bg-brand-500 text-white"
                      : active
                        ? "bg-white text-brand-600 ring-brand-100 outline-2 outline-brand-500"
                        : "bg-ink-100 text-ink-400"
                )}
              >
                {isFailedStep ? <X className="size-4" /> : done ? <Check className="size-4" /> : i + 1}
              </span>
              <span className={cx("mt-2 text-[13px] font-medium", done || active ? "text-ink-900" : "text-ink-400", isFailedStep && "text-rose-600")}>
                {isFailedStep ? "Closed" : stage.label}
              </span>
              <span className="mt-0.5 hidden text-[11px] text-ink-400 sm:block">{isFailedStep ? "Couldn't be resolved" : stage.hint}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default function TrackResult({ ticket, id, showPriority }) {
  return (
    <Card className="animate-fade-up overflow-hidden">
      <div className="border-b border-ink-100 px-6 py-5">
        <div className="flex flex-wrap items-center gap-3">
          <TicketId id={id || ticket._id} />
          <StatusBadge status={ticket.status} />
        </div>
        <h2 className="mt-2 text-xl font-semibold">{ticket.title || "Your request"}</h2>
        {ticket.updatedAt && (
          <p className="mt-1 text-sm text-ink-500" title={formatDateTime(ticket.updatedAt)}>
            Last updated {relativeTime(ticket.updatedAt)}
          </p>
        )}
      </div>
      <div className="bg-ink-50/60 px-4 py-7 sm:px-8">
        <StatusTimeline status={ticket.status} />
      </div>
      <dl className="grid gap-6 border-t border-ink-100 px-6 py-6 sm:grid-cols-3">
        <DetailItem label="Category">{ticket.category || "Not categorised yet"}</DetailItem>
        {showPriority && <DetailItem label="Priority">{ticket.priority || "—"}</DetailItem>}
        <DetailItem label="Last updated">{formatDateTime(ticket.updatedAt) || "—"}</DetailItem>
        <DetailItem label="Your message" className="sm:col-span-3">
          <p className="leading-relaxed whitespace-pre-wrap text-ink-700">{ticket.issue || "—"}</p>
        </DetailItem>
      </dl>
    </Card>
  );
}
