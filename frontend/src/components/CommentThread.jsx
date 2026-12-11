import { useEffect, useRef, useState } from "react";
import { Globe2, Lock, MessageSquare, SendHorizontal } from "lucide-react";
import { Avatar, Button, Card, Segmented, cx, relativeTime, formatDateTime } from "@/components/ui";

const getSender = (comment) => {
  const u = comment?.user;
  if (u && typeof u === "object") return u.name || u.email || "Unknown user";
  if (typeof u === "string") return u;
  return comment?.email || comment?.senderEmail || comment?.name || "Unknown user";
};

const getRole = (comment) => comment?.user?.role || comment?.role || comment?.senderRole || "";

const ROLE_CHIP = {
  admin: "bg-ink-900 text-white",
  assignee: "bg-brand-100 text-brand-800",
  user: "bg-ink-100 text-ink-600",
};

/**
 * Conversation panel shared by the user, admin and assignee ticket pages.
 * `internalComments` + `allowInternal` turn on the Public / Internal tabs and composer toggle.
 */
export default function CommentThread({
  publicComments = [],
  internalComments = [],
  allowInternal = false,
  currentUser,
  onSubmit,
  submitting = false,
  error = "",
  disabled = false,
}) {
  const [tab, setTab] = useState("Public");
  const [visibility, setVisibility] = useState(allowInternal ? "Internal" : "Public");
  const [text, setText] = useState("");
  const listRef = useRef(null);

  const comments = tab === "Public" ? publicComments : internalComments;

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [comments.length, tab]);

  const isMine = (sender) => {
    const s = String(sender).toLowerCase();
    return s === String(currentUser?.email || "").toLowerCase() || s === String(currentUser?.name || "").toLowerCase();
  };

  const submit = async () => {
    const message = text.trim();
    if (!message || submitting) return;
    const ok = await onSubmit(message, visibility);
    if (ok !== false) {
      setText("");
      if (allowInternal) setTab(visibility);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      submit();
    }
  };

  const internalMode = allowInternal && visibility === "Internal";

  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2">
          <MessageSquare className="size-[18px] text-ink-400" />
          <h2 className="text-[17px] font-semibold">Conversation</h2>
        </div>
        {allowInternal ? (
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: "Public", label: "Public", count: publicComments.length },
              { value: "Internal", label: "Internal", count: internalComments.length },
            ]}
          />
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-500">
            <Globe2 className="size-3.5" /> Visible to you and the support team
          </span>
        )}
      </div>

      <div ref={listRef} className="scrollbar-thin h-[360px] space-y-5 overflow-y-auto bg-ink-50/50 px-5 py-5 sm:px-6">
        {comments.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-white text-ink-400 ring-1 ring-ink-200">
              {tab === "Internal" ? <Lock className="size-5" /> : <MessageSquare className="size-5" />}
            </div>
            <p className="text-sm font-medium text-ink-700">No {tab.toLowerCase()} messages yet</p>
            <p className="mt-0.5 text-xs text-ink-500">
              {tab === "Internal" ? "Notes here are only visible to staff." : "Start the conversation below."}
            </p>
          </div>
        ) : (
          comments.map((comment, index) => {
            const sender = getSender(comment);
            const role = String(getRole(comment)).toLowerCase();
            const mine = isMine(sender);
            const when = comment?.createdAt || comment?.timestamp;
            return (
              <div key={comment?._id || comment?.id || index} className={cx("flex gap-3", mine && "flex-row-reverse")}>
                <Avatar name={sender} size="sm" className="mt-5" />
                <div className={cx("flex max-w-[78%] flex-col", mine ? "items-end" : "items-start")}>
                  <div className={cx("mb-1 flex items-center gap-2 text-xs", mine && "flex-row-reverse")}>
                    <span className="font-medium text-ink-800">{mine ? "You" : sender}</span>
                    {role && role !== "unknown" && (
                      <span className={cx("rounded px-1.5 py-px text-[10px] font-semibold tracking-wide uppercase", ROLE_CHIP[role] || ROLE_CHIP.user)}>
                        {role}
                      </span>
                    )}
                    {when && (
                      <span className="text-ink-400" title={formatDateTime(when)}>
                        {relativeTime(when)}
                      </span>
                    )}
                  </div>
                  <div
                    className={cx(
                      "rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap break-words",
                      mine
                        ? tab === "Internal"
                          ? "rounded-tr-md bg-amber-100 text-amber-950"
                          : "rounded-tr-md bg-ink-900 text-white"
                        : tab === "Internal"
                          ? "rounded-tl-md bg-amber-50 text-ink-900 ring-1 ring-amber-200"
                          : "rounded-tl-md bg-white text-ink-900 ring-1 ring-ink-200"
                    )}
                  >
                    {comment?.comment || comment?.message}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className={cx("border-t p-4 transition-colors sm:px-6", internalMode ? "border-amber-200 bg-amber-50/60" : "border-ink-100 bg-white")}>
        {error && <p className="mb-2 text-sm text-rose-600">{error}</p>}
        <div
          className={cx(
            "rounded-2xl bg-white ring-1 transition-shadow focus-within:ring-2",
            internalMode ? "ring-amber-300 focus-within:ring-amber-500" : "ring-ink-200 focus-within:ring-brand-500"
          )}
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            disabled={disabled}
            placeholder={internalMode ? "Write an internal note — staff only…" : "Write a reply…"}
            className="block w-full resize-none rounded-2xl bg-transparent px-4 pt-3 text-[15px] placeholder:text-ink-400 focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2 px-2 pb-2">
            {allowInternal ? (
              <div className="inline-flex rounded-lg bg-ink-100 p-0.5 text-xs font-medium">
                {[
                  { v: "Internal", icon: Lock },
                  { v: "Public", icon: Globe2 },
                ].map(({ v, icon: Icon }) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVisibility(v)}
                    className={cx(
                      "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition",
                      visibility === v ? (v === "Internal" ? "bg-amber-200 text-amber-900" : "bg-white text-ink-900 shadow-card") : "text-ink-500"
                    )}
                  >
                    <Icon className="size-3" /> {v}
                  </button>
                ))}
              </div>
            ) : (
              <span className="pl-2 text-xs text-ink-400">Ctrl + Enter to send</span>
            )}
            <Button size="sm" variant={internalMode ? "dark" : "primary"} onClick={submit} loading={submitting} disabled={disabled || !text.trim()}>
              {!submitting && <SendHorizontal className="size-3.5" />}
              Send
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
