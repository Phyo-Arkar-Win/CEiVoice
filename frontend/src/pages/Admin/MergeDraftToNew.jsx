import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { GitMerge, Mail, Sparkles, Unlink } from "lucide-react";
import { StaffShell } from "@/components/layout/AppShell";
import { Avatar, Button, Card, CardHeader, EmptyState, Field, Input, PageHeader, Select, Textarea, TicketId } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import api from "../../api/axios";

export default function MergeDraftToNew() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const mergedTicket = location.state?.mergedTicket || null;
  const selectedTickets = location.state?.tickets || [];

  const [mergedUsers, setMergedUsers] = useState(() =>
    selectedTickets.map((t) => ({ id: t._id, email: t.email || "", description: t.title || "" }))
  );
  const [assignees, setAssignees] = useState([]);
  const [assignee, setAssignee] = useState(""); // assignee _id
  const [title, setTitle] = useState(mergedTicket?.title || "");
  const [category, setCategory] = useState(mergedTicket?.category || "");
  const [summary, setSummary] = useState(mergedTicket?.summary || "");
  const [deadline, setDeadline] = useState("");
  const [resolution, setResolution] = useState(
    Array.isArray(mergedTicket?.resolution_path) ? mergedTicket.resolution_path.join("\n") : mergedTicket?.resolution_path || ""
  );
  const [unlinking, setUnlinking] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Fetch assignees, then preselect the AI suggestion if there is one
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/admin/assignees");
        const list = res.data.data || res.data;
        setAssignees(list);
        const suggested = location.state?.suggestedAssignee || mergedTicket?.suggested_assignee;
        const match = suggested && list.find((a) => a.name === (suggested.name || suggested));
        if (match) setAssignee(match._id);
      } catch (err) {
        console.error("Error fetching assignees:", err);
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const unmergeUser = async (ticketId) => {
    setUnlinking(ticketId);
    try {
      await api.post("/tickets/merge/unlink", { mergedTicket, ticketToUnlinkId: ticketId });
      setMergedUsers((prev) => prev.filter((u) => u.id !== ticketId));
    } catch (error) {
      console.error("Unmerge error:", error);
      toast.error("Couldn't unlink request", error.response?.data?.message);
    } finally {
      setUnlinking(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/tickets/merge", {
        mergedTicket: {
          title,
          category,
          deadline,
          assignees: assignee ? [assignee] : [],
          summary,
          resolutionPath: resolution.split("\n").filter((s) => s.trim()),
          mergedTickets: mergedUsers.map((u) => ({ _id: u.id })),
        },
      });
      toast.success("Merged ticket created", `${mergedUsers.length} requests combined into “${title}”.`);
      navigate("/tickets");
    } catch (error) {
      console.error("Submit error:", error);
      toast.error("Couldn't create merged ticket", error.response?.data?.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!mergedTicket && selectedTickets.length === 0) {
    return (
      <StaffShell role="admin">
        <Card>
          <EmptyState
            icon={GitMerge}
            title="Nothing to merge"
            description="Select two or more drafts in the Draft inbox to start a merge."
            action={<Button onClick={() => navigate("/drafts")}>Go to drafts</Button>}
          />
        </Card>
      </StaffShell>
    );
  }

  return (
    <StaffShell role="admin">
      <PageHeader
        eyebrow="Draft inbox · Merge"
        title="Merge into one ticket"
        description="The assistant has combined the selected requests. Polish the result, then create the ticket."
      />

      <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader
            title="Merged ticket"
            action={
              <span className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200">
                <Sparkles className="size-3" /> AI drafted
              </span>
            }
          />
          <div className="grid gap-4 px-5 pb-6 sm:px-6 md:grid-cols-2">
            <Field label="Title" className="md:col-span-2">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
            </Field>
            <Field label="Summary" className="md:col-span-2">
              <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} />
            </Field>
            <Field label="Resolution path" hint="one step per line" className="md:col-span-2">
              <Textarea value={resolution} onChange={(e) => setResolution(e.target.value)} className="min-h-32 font-mono text-sm" />
            </Field>
            <Field label="Category">
              <Input value={category} onChange={(e) => setCategory(e.target.value)} />
            </Field>
            <Field label="Deadline">
              <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </Field>
            <Field label="Assignee" className="md:col-span-2">
              <Select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                <option value="">Select assignee</option>
                {assignees.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </Card>

        <div className="space-y-4 lg:sticky lg:top-6">
          <Card className="overflow-hidden">
            <CardHeader title="Combined requests" description={`${mergedUsers.length} requester${mergedUsers.length === 1 ? "" : "s"} will follow this ticket`} />
            <ul className="divide-y divide-ink-100 border-t border-ink-100">
              {mergedUsers.map((u) => (
                <li key={u.id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar name={u.email} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{u.description || "—"}</p>
                    <p className="flex items-center gap-1.5 truncate text-xs text-ink-500">
                      <Mail className="size-3" /> {u.email || "—"} · <TicketId id={u.id} copyable={false} />
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => unmergeUser(u.id)}
                    loading={unlinking === u.id}
                    disabled={mergedUsers.length <= 1}
                    aria-label="Remove from merge"
                    title="Remove from merge"
                  >
                    {unlinking !== u.id && <Unlink className="size-4" />}
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => navigate("/drafts")}>
              Cancel
            </Button>
            <Button type="submit" className="flex-[2]" icon={GitMerge} loading={submitting}>
              Create ticket
            </Button>
          </div>
        </div>
      </form>
    </StaffShell>
  );
}
