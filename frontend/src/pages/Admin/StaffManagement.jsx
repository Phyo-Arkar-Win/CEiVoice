import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Search, UserPlus, Users, X } from "lucide-react";
import { StaffShell } from "@/components/layout/AppShell";
import { Avatar, Button, Card, CardHeader, EmptyState, Field, Input, PageHeader, Select, Tag, cx } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import api from "../../api/axios";

export default function StaffManagement() {
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [assignees, setAssignees] = useState([]);
  const [options, setOptions] = useState([]);
  const [selected, setSelected] = useState([]);
  const [showInput, setShowInput] = useState(false);
  const [newScope, setNewScope] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [originalEmail, setOriginalEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");

  const fetchAssignees = async () => {
    try {
      const res = await api.get("/admin/assignees");
      setAssignees(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchScopes = async () => {
    try {
      const res = await api.get("/scopes");
      setOptions(res.data.map((s) => s.name));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchAssignees();
    fetchScopes();
  }, []);

  const handleSelect = (e) => {
    const value = e.target.value;
    e.target.value = "";
    if (value === "NEW_SCOPE") return setShowInput(true);
    if (value && !selected.includes(value)) setSelected([...selected, value]);
  };

  const removeSelected = (value) => setSelected((prev) => prev.filter((v) => v !== value));

  const handleEditAssignee = (user) => {
    setName(user.name || "");
    setEmail(user.email || "");
    setSelected(Array.isArray(user.scopes) ? user.scopes : []);
    setOriginalEmail(user.email || "");
    setIsEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setName("");
    setEmail("");
    setSelected([]);
    setOriginalEmail("");
    setIsEditing(false);
  };

  const addScope = async () => {
    if (!newScope.trim()) return;
    try {
      const res = await api.post("/scopes", { name: newScope.trim() });
      setOptions([...options, res.data.data.name]);
      setSelected([...selected, res.data.data.name]);
      setNewScope("");
      setShowInput(false);
      toast.success("Scope created", res.data.data.name);
    } catch (err) {
      console.error(err);
      toast.error("Couldn't create scope", err.response?.data?.message);
    }
  };

  const assignUser = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/admin/assignees", { name, email, scopes: selected, originalEmail: originalEmail || email });
      toast.success(isEditing ? "Assignee updated" : "Assignee added", name);
      fetchAssignees();
      cancelEdit();
    } catch (err) {
      console.error(err);
      toast.error("Couldn't save assignee", err.response?.data?.message || "Please check the details and try again.");
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return assignees;
    return assignees.filter((u) => [u.name, u.email, ...(u.scopes || [])].some((v) => String(v || "").toLowerCase().includes(q)));
  }, [assignees, query]);

  const available = options.filter((o) => !selected.includes(o));

  return (
    <StaffShell role="admin">
      <PageHeader eyebrow="Admin console" title="Staff" description="Who handles tickets, and which scopes they cover. AI routing uses these scopes." />

      <div className="grid items-start gap-6 lg:grid-cols-[380px_1fr]">
        {/* Form */}
        <Card className={cx("lg:sticky lg:top-6", isEditing && "ring-2 ring-brand-400")}>
          <CardHeader
            title={isEditing ? "Edit assignee" : "Add assignee"}
            description={isEditing ? `Editing ${originalEmail}` : "Promote an existing user or invite by email."}
            action={
              isEditing && (
                <Button variant="ghost" size="icon" onClick={cancelEdit} aria-label="Cancel editing">
                  <X className="size-4" />
                </Button>
              )
            }
          />
          <form onSubmit={assignUser} className="space-y-4 px-5 pb-5 sm:px-6 sm:pb-6">
            <Field label="Full name" htmlFor="sname">
              <Input id="sname" value={name} onChange={(e) => setName(e.target.value)} required />
            </Field>
            <Field label="Email" htmlFor="semail">
              <Input id="semail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </Field>
            <Field label="Scopes" hint={`${selected.length} selected`}>
              <Select onChange={handleSelect} defaultValue="">
                <option value="" disabled>
                  Add a scope…
                </option>
                {available.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
                <option value="NEW_SCOPE">+ Create new scope</option>
              </Select>
              {selected.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {selected.map((item) => (
                    <Tag key={item} onRemove={() => removeSelected(item)} className="bg-brand-50 py-1 text-brand-800 ring-1 ring-brand-200">
                      {item}
                    </Tag>
                  ))}
                </div>
              )}
              {showInput && (
                <div className="mt-3 flex gap-2">
                  <Input
                    autoFocus
                    value={newScope}
                    onChange={(e) => setNewScope(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addScope())}
                    placeholder="e.g. Network"
                    className="h-10 text-sm"
                  />
                  <Button type="button" variant="dark" onClick={addScope} icon={Plus}>
                    Add
                  </Button>
                </div>
              )}
            </Field>
            <div className="flex gap-2 pt-2">
              <Button type="submit" className="flex-1" icon={isEditing ? Pencil : UserPlus} loading={saving}>
                {isEditing ? "Update assignee" : "Add assignee"}
              </Button>
              {isEditing && (
                <Button type="button" variant="secondary" onClick={cancelEdit}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Card>

        {/* List */}
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-ink-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="text-[17px] font-semibold">Team</h2>
              <p className="text-sm text-ink-500">
                {assignees.length} assignee{assignees.length === 1 ? "" : "s"}
              </p>
            </div>
            <div className="sm:w-60">
              <Input icon={Search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search staff or scope…" className="h-10 text-sm" />
            </div>
          </div>
          {filtered.length === 0 ? (
            <EmptyState icon={Users} title={assignees.length ? "No matches" : "No assignees yet"} description={assignees.length ? "Try another search." : "Add your first assignee with the form."} />
          ) : (
            <ul className="divide-y divide-ink-100">
              {filtered.map((user) => {
                const editing = isEditing && originalEmail === user.email;
                return (
                  <li key={user._id} className={cx("group flex items-center gap-4 px-5 py-4 transition-colors sm:px-6", editing ? "bg-brand-50/60" : "hover:bg-ink-50/60")}>
                    <Avatar name={user.name || user.email} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink-900">{user.name}</p>
                      <p className="truncate text-sm text-ink-500">{user.email || "—"}</p>
                    </div>
                    <div className="hidden max-w-[45%] flex-wrap justify-end gap-1.5 sm:flex">
                      {(user.scopes || []).length ? user.scopes.map((s) => <Tag key={s}>{s}</Tag>) : <span className="text-xs text-ink-400">No scopes</span>}
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => handleEditAssignee(user)} aria-label={`Edit ${user.name}`}>
                      <Pencil className="size-4" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </StaffShell>
  );
}
