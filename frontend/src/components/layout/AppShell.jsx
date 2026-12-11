import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Inbox, Ticket, Users, History, LogOut, Menu, X, PlusCircle, Search, Settings, ListTodo, BarChart3 } from "lucide-react";
import ceiLogo from "@/assets/cei.png";
import { useAuth } from "@/context/AuthContext";
import { Avatar, cx } from "@/components/ui";
import ThemeSwitch from "@/components/ThemeSwitch";

const NAV = {
  admin: [
    { to: "/admin_dashboard", label: "Overview", icon: BarChart3 },
    { to: "/drafts", label: "Draft inbox", icon: Inbox, also: "/drafts/" },
    { to: "/tickets", label: "All tickets", icon: Ticket, also: "/admin_ticket_details" },
    { to: "/staff", label: "Staff", icon: Users },
  ],
  assignee: [
    { to: "/assignee_dashboard", label: "My queue", icon: ListTodo, also: "/assignee_ticket_details" },
    { to: "/assignee_historylog", label: "History", icon: History },
  ],
  user: [
    { to: "/dashboard", label: "My requests", icon: Inbox, also: "/user_ticket_detail" },
    { to: "/submit", label: "New request", icon: PlusCircle },
    { to: "/track", label: "Track", icon: Search },
  ],
};

const ROLE_LABEL = { admin: "Administrator", assignee: "Assignee", user: "Member" };

// Staff have no use for the public landing page, so their logo goes to their own dashboard.
const LOGO_HOME = { admin: "/admin_dashboard", assignee: "/assignee_dashboard" };

export function Logo({ dark = false, className }) {
  const { role } = useAuth();
  return (
    <Link to={LOGO_HOME[role] || "/"} className={cx("flex items-center gap-2", className)}>
      {/* The logo's lettering is black, so in dark mode it sits on a small light tile. */}
      <img src={ceiLogo} alt="" className="size-8 rounded-md object-contain dark:bg-[#f3f4f6] dark:p-0.5" />
      <span className={cx("font-display text-[19px] font-semibold tracking-tight", dark ? "text-white" : "text-ink-900")}>
        CEiVoice
      </span>
    </Link>
  );
}

function useLogout() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  return () => {
    logout();
    navigate("/login");
  };
}

/* ─── Staff shell: light rail beside a white work area (admin + assignee) ─── */

/** A nav item stays selected on its detail pages too (e.g. "All tickets" while a ticket is open). */
const useIsCurrent = () => {
  const { pathname } = useLocation();
  return (item, isActive) => isActive || (item.also && pathname.startsWith(item.also));
};

function Sidebar({ role, onNavigate }) {
  const { user } = useAuth();
  const isCurrent = useIsCurrent();
  const handleLogout = useLogout();
  const items = NAV[role] || [];

  return (
    <div className="flex h-full flex-col border-r border-ink-200 bg-ink-50">
      <div className="flex h-14 items-center px-4">
        <Logo />
      </div>

      <nav className="mt-2 flex-1 space-y-px px-2" aria-label={role === "admin" ? "Admin" : "Workspace"}>
        {items.map((item) => {
          const { to, label, icon: Icon } = item;
          return (
            <NavLink
              key={to}
              to={to}
              end
              onClick={onNavigate}
              className={({ isActive }) =>
                cx(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[14px] transition-colors",
                  isCurrent(item, isActive)
                    ? "bg-surface font-medium text-ink-900 ring-1 ring-ink-200"
                    : "text-ink-600 hover:bg-ink-100 hover:text-ink-900"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cx("size-4", isCurrent(item, isActive) ? "text-brand-500" : "text-ink-400")} />
                  {label}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="flex items-center justify-between px-4 pb-3 text-[13px] text-ink-500">
        Theme
        <ThemeSwitch />
      </div>

      <div className="flex items-center gap-1 border-t border-ink-200 p-2">
        <Link
          to="/profile"
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-1.5 transition hover:bg-ink-100"
          title="Profile settings"
        >
          <Avatar name={user?.name || user?.email} src={user?.avatar} size="sm" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13px] font-medium text-ink-900">{user?.name || "Signed in"}</p>
            <p className="truncate text-[12px] text-ink-500">{ROLE_LABEL[role]}</p>
          </div>
        </Link>
        <Link
          to="/profile"
          onClick={onNavigate}
          className="rounded-md p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-800"
          aria-label="Profile settings"
          title="Profile settings"
        >
          <Settings className="size-4" />
        </Link>
        <button
          onClick={handleLogout}
          className="rounded-md p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-800"
          aria-label="Log out"
          title="Log out"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </div>
  );
}

/**
 * `flush` drops the page padding so a page can lay out its own full-height panes
 * (the ticket workspace does this).
 */
export function StaffShell({ role, children, flush = false }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <div className="min-h-screen bg-surface">
      {/* Desktop rail */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-56 lg:block">
        <Sidebar role={role} />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink-200 bg-surface px-4 lg:hidden">
        <Logo />
        <button onClick={() => setOpen(true)} className="rounded-md p-2 text-ink-700 hover:bg-ink-100" aria-label="Open menu">
          <Menu className="size-5" />
        </button>
      </header>

      {/* Mobile drawer */}
      <div className={cx("fixed inset-0 z-50 lg:hidden", open ? "" : "pointer-events-none")}>
        <div
          onClick={() => setOpen(false)}
          className={cx("absolute inset-0 bg-ink-900/40 transition-opacity", open ? "opacity-100" : "opacity-0")}
        />
        <div className={cx("absolute inset-y-0 left-0 w-64 transition-transform duration-200", open ? "translate-x-0" : "-translate-x-full")}>
          <Sidebar role={role} onNavigate={() => setOpen(false)} />
          {/* Only while open: it hangs off the drawer's edge, so it would peek out when the drawer is hidden. */}
          {open && (
            <button
              onClick={() => setOpen(false)}
              className="absolute top-3 -right-11 rounded-md bg-surface p-1.5 text-ink-700 shadow-lift"
              aria-label="Close menu"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      <main className="lg:pl-56">
        {flush ? children : <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>}
      </main>
    </div>
  );
}

/* ─── User shell: quiet top bar ───────────────────────────────────────────── */

export function UserShell({ children, wide = false }) {
  const { user } = useAuth();
  const handleLogout = useLogout();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  const isCurrent = useIsCurrent();
  const linkCls = (item) => ({ isActive }) =>
    cx(
      "inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[14px] transition-colors",
      isCurrent(item, isActive) ? "bg-ink-100 font-medium text-ink-900" : "text-ink-600 hover:bg-ink-100 hover:text-ink-900"
    );

  return (
    <div className="min-h-screen bg-ink-50">
      <header className="sticky top-0 z-30 border-b border-ink-200 bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Logo />
            <nav className="hidden items-center gap-0.5 md:flex">
              {NAV.user.map((item) => (
                <NavLink key={item.to} to={item.to} className={linkCls(item)}>
                  <item.icon className="size-4 text-ink-400" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="hidden items-center gap-1 md:flex">
            <Link to="/profile" className="flex items-center gap-2.5 rounded-md py-1 pr-1 pl-2.5 transition hover:bg-ink-100" title="Profile settings">
              <span className="text-[13px] font-medium text-ink-800">{user?.name || "User"}</span>
              <Avatar name={user?.name || user?.email} src={user?.avatar} size="sm" />
            </Link>
            <ThemeSwitch variant="button" />
            <button
              onClick={handleLogout}
              className="rounded-md p-2 text-ink-400 hover:bg-ink-100 hover:text-ink-800"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut className="size-4" />
            </button>
          </div>

          <button onClick={() => setOpen((v) => !v)} className="rounded-md p-2 text-ink-700 hover:bg-ink-100 md:hidden" aria-label="Menu">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>

        {open && (
          <div className="border-t border-ink-200 bg-surface px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-0.5">
              {NAV.user.map((item) => (
                <NavLink key={item.to} to={item.to} className={linkCls(item)}>
                  <item.icon className="size-4 text-ink-400" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-3 flex items-center justify-between border-t border-ink-100 pt-3 text-[14px] text-ink-600">
              Theme
              <ThemeSwitch labels />
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-ink-100 pt-3">
              <Link to="/profile" className="flex items-center gap-2.5">
                <Avatar name={user?.name || user?.email} src={user?.avatar} size="sm" />
                <span className="text-[14px] font-medium">{user?.name || "User"}</span>
                <Settings className="size-4 text-ink-400" />
              </Link>
              <button onClick={handleLogout} className="inline-flex items-center gap-2 text-[14px] text-ink-600 hover:text-ink-900">
                <LogOut className="size-4" /> Log out
              </button>
            </div>
          </div>
        )}
      </header>

      <main className={cx("mx-auto px-4 py-8 sm:px-6 lg:py-10", wide ? "max-w-6xl" : "max-w-3xl")}>{children}</main>
    </div>
  );
}

/* ─── Public shell ────────────────────────────────────────────────────────── */

export function PublicHeader() {
  const { pathname } = useLocation();
  const { role } = useAuth();
  const home = role === "admin" ? "/admin_dashboard" : role === "assignee" ? "/assignee_dashboard" : "/dashboard";

  return (
    <header className="sticky top-0 z-30 border-b border-ink-200 bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1">
          <ThemeSwitch variant="button" />
          {pathname !== "/trackticket" && (
            <Link to="/trackticket" className="hidden rounded-md px-3 py-1.5 text-[14px] text-ink-600 hover:bg-ink-100 hover:text-ink-900 sm:inline-flex">
              Track a ticket
            </Link>
          )}
          {role ? (
            <Link to={home} className="inline-flex h-8 items-center rounded-md bg-ink-900 px-3 text-[14px] font-medium text-ink-50 hover:bg-ink-800">
              Open dashboard
            </Link>
          ) : (
            <>
              {pathname !== "/login" && (
                <Link to="/login" className="rounded-md px-3 py-1.5 text-[14px] text-ink-700 hover:bg-ink-100">
                  Log in
                </Link>
              )}
              {pathname !== "/signup" && (
                <Link to="/signup" className="inline-flex h-8 items-center rounded-md bg-ink-900 px-3 text-[14px] font-medium text-ink-50 hover:bg-ink-800">
                  Sign up
                </Link>
              )}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
