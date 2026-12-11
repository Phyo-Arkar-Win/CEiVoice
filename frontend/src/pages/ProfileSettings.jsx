import { useEffect, useRef, useState } from "react";
import { Camera, KeyRound, Mail, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { StaffShell, UserShell } from "@/components/layout/AppShell";
import { Alert, Avatar, Button, Card, CardHeader, Field, Input, PageHeader } from "@/components/ui";
import PasswordInput from "@/components/ui/PasswordInput";
import ThemeSwitch from "@/components/ThemeSwitch";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import api from "../api/axios";

const ROLE_LABEL = { admin: "Administrator", assignee: "Assignee", user: "Member" };
const AVATAR_PX = 256;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MIN_PASSWORD_LENGTH = 8;

const errorText = (err, fallback) => err?.response?.data?.message || fallback;

/** Centre-crops an image file to a small square JPEG data URL, so uploads stay tiny. */
function toAvatarDataUrl(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = AVATAR_PX;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff"; // transparent PNGs would otherwise turn black as JPEG
      ctx.fillRect(0, 0, AVATAR_PX, AVATAR_PX);
      ctx.drawImage(
        img,
        (img.naturalWidth - side) / 2,
        (img.naturalHeight - side) / 2,
        side,
        side,
        0,
        0,
        AVATAR_PX,
        AVATAR_PX
      );
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file couldn't be read as an image."));
    };
    img.src = url;
  });
}

function PictureCard({ user, onSaved }) {
  const toast = useToast();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(null); // "upload" | "remove" | null

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow choosing the same file again
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Not an image", "Choose a PNG, JPEG or WebP file.");
    if (file.size > MAX_UPLOAD_BYTES) return toast.error("File too large", "Choose an image under 10 MB.");

    setBusy("upload");
    try {
      const avatar = await toAvatarDataUrl(file);
      const res = await api.put("/profile/avatar", { avatar });
      onSaved(res.data.user);
      toast.success("Profile picture updated");
    } catch (err) {
      toast.error("Couldn't update picture", errorText(err, err.message));
    } finally {
      setBusy(null);
    }
  };

  const handleRemove = async () => {
    setBusy("remove");
    try {
      const res = await api.delete("/profile/avatar");
      onSaved(res.data.user);
      toast.success("Profile picture removed");
    } catch (err) {
      toast.error("Couldn't remove picture", errorText(err, "Please try again."));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <CardHeader title="Profile picture" description="Shown next to your name across CEiVoice." />
      <div className="flex flex-col items-start gap-5 px-5 pb-6 sm:flex-row sm:items-center sm:px-6">
        <Avatar name={user?.name || user?.email} src={user?.avatar} size="xl" />
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button icon={Camera} loading={busy === "upload"} disabled={!!busy} onClick={() => inputRef.current?.click()}>
              {user?.avatar ? "Change picture" : "Upload picture"}
            </Button>
            {user?.avatar && (
              <Button variant="danger" icon={Trash2} loading={busy === "remove"} disabled={!!busy} onClick={handleRemove}>
                Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-ink-500">PNG, JPEG or WebP, up to 10 MB. It's cropped to a square.</p>
          <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleFile} />
        </div>
      </div>
    </Card>
  );
}

function DetailsCard({ user, onSaved }) {
  const toast = useToast();
  const [name, setName] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => setName(user?.name || ""), [user?.name]);

  const trimmed = name.trim();
  const changed = trimmed && trimmed !== user?.name;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!changed) return;
    setSaving(true);
    try {
      const res = await api.patch("/profile", { name: trimmed });
      onSaved(res.data.user);
      toast.success("Profile updated");
    } catch (err) {
      toast.error("Couldn't save profile", errorText(err, "Please try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader title="Personal details" description="Your display name is what teammates and requesters see." />
      <form onSubmit={handleSubmit} className="space-y-4 px-5 pb-6 sm:px-6">
        <Field label="Display name" htmlFor="profile-name">
          <Input id="profile-name" icon={UserRound} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" htmlFor="profile-email" hint="Can't be changed">
            <Input id="profile-email" icon={Mail} value={user?.email || ""} disabled />
          </Field>
          <Field label="Role" htmlFor="profile-role" hint="Set by an admin">
            <Input id="profile-role" icon={ShieldCheck} value={ROLE_LABEL[user?.role] || ""} disabled />
          </Field>
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={saving} disabled={!changed}>
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}

function AppearanceCard() {
  return (
    <Card>
      <CardHeader title="Appearance" description="System follows your device's light or dark setting. Saved on this browser." />
      <div className="px-5 pb-5">
        <ThemeSwitch labels />
      </div>
    </Card>
  );
}

function PasswordCard({ hasPassword, onSaved }) {
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (next.length < MIN_PASSWORD_LENGTH) return setError(`New password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    if (next !== confirm) return setError("New passwords don't match.");

    setSaving(true);
    try {
      const res = await api.patch("/profile/password", { currentPassword: current, newPassword: next });
      onSaved(res.data.user);
      setCurrent("");
      setNext("");
      setConfirm("");
      toast.success(hasPassword ? "Password changed" : "Password set", "Other devices have been signed out.");
    } catch (err) {
      setError(errorText(err, "Couldn't change password. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title={hasPassword ? "Change password" : "Set a password"}
        description={
          hasPassword
            ? "Changing it signs you out everywhere except this browser."
            : "You sign in with Google. Set a password to also sign in with your email."
        }
      />
      <form onSubmit={handleSubmit} className="space-y-4 px-5 pb-6 sm:px-6">
        {error && <Alert>{error}</Alert>}
        {hasPassword && (
          <Field label="Current password" htmlFor="pw-current">
            <PasswordInput id="pw-current" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="New password" htmlFor="pw-new" hint={`${MIN_PASSWORD_LENGTH}+ characters`}>
            <PasswordInput id="pw-new" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />
          </Field>
          <Field label="Confirm new password" htmlFor="pw-confirm">
            <PasswordInput id="pw-confirm" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          </Field>
        </div>
        <div className="flex justify-end">
          <Button type="submit" variant="dark" icon={KeyRound} loading={saving}>
            {hasPassword ? "Change password" : "Set password"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function ProfileSettings() {
  const { user, role, updateUser } = useAuth();
  const [hasPassword, setHasPassword] = useState(true);
  const [loadError, setLoadError] = useState("");

  const handleSaved = (fresh) => {
    updateUser(fresh);
    setHasPassword(fresh.hasPassword);
  };

  // Refresh from the server so the picture and name match the database, not an old login.
  useEffect(() => {
    let mounted = true;
    api
      .get("/profile")
      .then((res) => mounted && handleSaved(res.data.user))
      .catch((err) => mounted && setLoadError(errorText(err, "Couldn't load your profile.")));
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const Shell = role === "user" ? UserShell : StaffShell;

  return (
    <Shell role={role}>
      <div className="max-w-3xl space-y-6">
        <PageHeader eyebrow="Account" title="Profile settings" description="Manage your picture, name and password." className="mb-1" />
        {loadError && <Alert>{loadError}</Alert>}
        <PictureCard user={user} onSaved={handleSaved} />
        <DetailsCard user={user} onSaved={handleSaved} />
        <AppearanceCard />
        <PasswordCard hasPassword={hasPassword} onSaved={handleSaved} />
      </div>
    </Shell>
  );
}
