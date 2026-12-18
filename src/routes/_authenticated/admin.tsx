import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Fragment, useEffect, useState } from "react";
import {
  LogOut,
  Menu,
  X,
  ShieldAlert,
  IdCard,
  ChevronDown,
  Home,
  ChevronRight,
} from "lucide-react";
import { AnimatePresence, LazyMotion, domAnimation, m, MotionConfig } from "motion/react";
import { DRAWER_MOTION, PAGE_FADE } from "@/components/admin/kit/overlay-motion";
import { NavIndicator } from "@/components/admin/kit/NavIndicator";
import { supabase } from "@/integrations/supabase/client";
import {
  ADMIN_SECTIONS,
  OVERVIEW_ICON,
  accessLabel,
  groupHasBadge,
  navGroupsFor,
  type AdminNavGroup,
} from "@/lib/admin-nav";
import {
  allowedSections,
  onlyPersonalSections,
  withPersonalSections,
} from "@/lib/admin-permissions";
import { NO_PERMISSIONS, parseMyPermissions } from "@/lib/permission-catalog";
import { useAvatarUrls } from "@/lib/avatars";
import { AdminHeaderProvider } from "@/components/admin/AdminHeaderProvider";
import { MemberAvatar } from "@/components/admin/kit/MemberAvatar";
import { useAdminHeader } from "@/components/admin/admin-header-context";
import { PendingTasksReminder } from "@/components/portal/PendingTasksDialog";
import { useAdminNavBadges, type AdminNavBadges } from "@/components/admin/useAdminNavBadges";
import { Button } from "@/components/ui/button";
import { clearPendingTasksSeen } from "@/lib/pending-tasks-reminder";

/** Renders the admin top header breadcrumb, including any extra crumbs from child pages. */
function HeaderBreadcrumb({ current, title }: { current: string; title: string }) {
  const crumbs = useAdminHeader()?.crumbs ?? [];
  const hasCrumbs = crumbs.length > 0;

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex min-w-0 items-center gap-2 rounded-xl border border-border/70 bg-card px-2.5 py-1.5 shadow-2xs backdrop-blur-sm sm:gap-2.5 sm:px-3 sm:py-2"
    >
      <Link
        to="/admin"
        aria-label="Về trang tổng quan"
        title="Trang tổng quan"
        className="grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground shadow-2xs transition-colors hover:border-border hover:bg-background hover:text-foreground"
      >
        <Home className="h-3.5 w-3.5" />
      </Link>
      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40" />

      {hasCrumbs ? (
        <>
          <Link
            to="/admin/$section"
            params={{ section: current }}
            className="shrink-0 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground hover:underline sm:text-sm"
          >
            {title}
          </Link>
          {crumbs.map((crumb, idx) => {
            const isLast = idx === crumbs.length - 1;
            return (
              <Fragment key={idx}>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40" />
                {isLast ? (
                  <span
                    aria-current="page"
                    title={crumb}
                    className="max-w-[40vw] truncate text-xs font-semibold tracking-tight text-foreground sm:max-w-xs sm:text-sm"
                  >
                    {crumb}
                  </span>
                ) : (
                  <span
                    title={crumb}
                    className="max-w-[30vw] truncate text-xs font-medium text-muted-foreground sm:max-w-xs sm:text-sm"
                  >
                    {crumb}
                  </span>
                )}
              </Fragment>
            );
          })}
        </>
      ) : (
        <span className="truncate text-xs font-semibold tracking-tight text-foreground sm:text-sm">
          {title}
        </span>
      )}
    </nav>
  );
}

/** Optional page slot right beside the breadcrumb (e.g. the task streak flame badge). */
function HeaderTitleExtra() {
  const extra = useAdminHeader()?.titleExtra;
  if (!extra) return null;
  return <>{extra}</>;
}

/** Renders the current page's header actions as capsules that mirror the breadcrumb capsule. */
function HeaderActions() {
  const header = useAdminHeader();
  if (!header?.headerActions) return null;
  return (
    <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 [&_button]:inline-flex [&_button]:items-center [&_button]:gap-2 [&_button]:rounded-xl [&_button]:border [&_button]:border-primary/25 [&_button]:bg-primary [&_button]:px-3 [&_button]:py-1.5 [&_button]:text-xs [&_button]:font-semibold [&_button]:tracking-tight [&_button]:text-primary-foreground [&_button]:shadow-2xs [&_button]:transition-all [&_button]:hover:opacity-90 [&_button]:sm:gap-2.5 [&_button]:sm:px-3.5 [&_button]:sm:py-2 [&_button]:sm:text-sm [&_svg]:h-3.5 [&_svg]:w-3.5 max-sm:[&_:is(button,a)]:size-9 max-sm:[&_:is(button,a)]:shrink-0 max-sm:[&_:is(button,a)]:justify-center max-sm:[&_:is(button,a)]:gap-0! max-sm:[&_:is(button,a)]:px-0! max-sm:[&_:is(button,a)]:py-0! max-sm:[&_:is(button,a)]:text-[0px]! max-sm:[&_:is(button,a)]:leading-none max-sm:[&_svg]:size-4 max-sm:[&_:is(button,a)>svg:not(:first-child)]:hidden">
      {header.headerActions}
    </div>
  );
}

export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Quản trị | The Mandarin League" },
      { name: "description", content: "Khu vực quản trị nội bộ của The Mandarin League." },
      { property: "og:title", content: "Quản trị – TML" },
      { property: "og:description", content: "Khu vực quản trị nội bộ TML." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayout,
});

export function useAdminAccess() {
  return useQuery({
    queryKey: ["admin-access"],
    queryFn: async () => {
      const [{ data }, { data: permsData, error: permsError }] = await Promise.all([
        supabase.rpc("my_account"),
        supabase.rpc("my_permissions"),
      ]);
      if (permsError) throw permsError;
      const me = data as unknown as {
        email: string;
        roles: string[];
        account: {
          account_status: string;
          must_change_password: boolean;
        } | null;
        member: {
          id?: string;
          department: string;
          full_name: string;
          position: string | null;
          avatar_path?: string | null;
        } | null;
      };
      const blocked = !!me.account && me.account.account_status !== "active";
      const roles = blocked ? [] : me.roles.filter((r) => r === "admin");
      const department = blocked ? null : (me.member?.department ?? null);
      const perms = blocked ? NO_PERMISSIONS : parseMyPermissions(permsData);
      const base = allowedSections(perms);
      const allowed = me.account && !blocked ? withPersonalSections(base) : base;
      return {
        email: me.email ?? "",
        memberId: blocked ? null : (me.member?.id ?? null),
        name: blocked ? "" : (me.member?.full_name ?? ""),
        avatarPath: blocked ? null : (me.member?.avatar_path ?? null),
        roles,
        department,
        position: blocked ? null : (me.member?.position ?? null),
        allowed,
        perms,
        hasAccount: !!me.account,
        mustChange: !!me.account?.must_change_password,
      };
    },
  });
}

const NAV_ITEM =
  "group relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-muted-foreground transition-all duration-150 hover:bg-accent/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";
const NAV_ACTIVE = "font-semibold text-foreground hover:bg-transparent! [&_svg]:text-primary";

/** Groups the user collapsed stay collapsed across reloads; the active group always opens. */
const COLLAPSE_KEY = "tml_admin_collapsed_groups";

function readCollapsedGroups(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(COLLAPSE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, boolean> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === "boolean") out[key] = value;
    }
    return out;
  } catch {
    return {};
  }
}

function SidebarPanel({
  email,
  name,
  avatarPath,
  roleLabel,
  groups,
  badges,
  currentSlug,
  collapsed,
  onToggleGroup,
  onNavigate,
  onSignOut,
  onClose,
}: {
  email: string;
  name: string;
  avatarPath?: string | null | undefined;
  roleLabel: string;
  groups: AdminNavGroup[];
  badges: AdminNavBadges;
  currentSlug: string;
  collapsed: Record<string, boolean>;
  onToggleGroup: (title: string) => void;
  onNavigate: () => void;
  onSignOut: () => void;
  onClose?: () => void;
}) {
  const { data: avatarMap } = useAvatarUrls([avatarPath]);
  return (
    <div className="flex h-full min-h-0 flex-col bg-card">
      <div className="relative flex h-[73px] shrink-0 items-center gap-3 border-b border-border/60 px-4">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gold/40 bg-gradient-to-b from-card to-background p-1 shadow-[0_4px_14px_-4px_rgba(217,160,44,0.25)]">
          <img src="/logo.svg" alt="" className="h-8 w-8 rounded-full object-cover" />
        </span>
        <div className="min-w-0">
          <p className="font-han truncate text-[13px] font-semibold leading-tight tracking-tight text-foreground">
            The Mandarin League
          </p>
          <span className="mt-1 inline-block rounded-md border border-gold/30 bg-gold/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest text-[color:var(--metal-gold-lo)] shadow-2xs dark:text-gold">
            Admin Portal
          </span>
        </div>
        {onClose && (
          <Button
            type="button"
            variant="ghost"
            size="admin-icon"
            aria-label="Đóng menu"
            onClick={onClose}
            className="ml-auto h-9 w-9 text-muted-foreground hover:bg-accent/70 [&_svg]:size-5"
          >
            <X aria-hidden />
          </Button>
        )}
      </div>

      <nav
        aria-label="Điều hướng quản trị"
        className="custom-scrollbar min-h-0 flex-1 overflow-y-auto pl-3 pr-2 pb-4"
      >
        <div className="relative">
          <NavIndicator />
          <div className="px-1 pt-2">
            <Link
              to="/admin"
              activeOptions={{ exact: true }}
              className={NAV_ITEM}
              activeProps={{ className: NAV_ACTIVE, "aria-current": "page" }}
              onClick={onNavigate}
            >
              <OVERVIEW_ICON className="h-4 w-4 shrink-0" strokeWidth={1.75} /> Tổng quan
            </Link>
          </div>
          {groups.map((g) => {
            const key = g.title ?? "group";
            const active = !!currentSlug && g.sections.some((s) => s.slug === currentSlug);
            const isCollapsed = !active && !!collapsed[key];
            const panelId = `nav-group-${g.sections[0]?.slug ?? key}`;
            const groupBadge = groupHasBadge(g, badges);
            return (
              <div key={key}>
                {g.title && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => onToggleGroup(key)}
                    aria-expanded={!isCollapsed}
                    aria-controls={panelId}
                    className="h-auto w-full justify-between gap-2 rounded-lg px-3 pt-5 pb-1.5 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70 hover:bg-transparent hover:text-foreground [&_svg]:size-3.5"
                  >
                    <span>{g.title}</span>
                    <span className="flex items-center gap-1.5">
                      {isCollapsed && groupBadge && (
                        <>
                          <span className="sr-only">Có việc chờ xử lý</span>
                          <span
                            aria-hidden
                            className="h-1.5 w-1.5 rounded-full bg-destructive ring-2 ring-destructive/15"
                          />
                        </>
                      )}
                      <ChevronDown
                        aria-hidden="true"
                        className={`shrink-0 transition-transform duration-200 ${isCollapsed ? "-rotate-90 text-muted-foreground/60" : "rotate-0 text-muted-foreground"}`}
                      />
                    </span>
                  </Button>
                )}
                <div
                  id={panelId}
                  className={`grid transition-[grid-template-rows] duration-200 ${isCollapsed ? "grid-rows-[0fr]" : "grid-rows-[1fr]"}`}
                >
                  <div className="overflow-hidden">
                    {/* p-1 keeps the rounded-xl border and shadow clear of the clipping edge. */}
                    <div className="space-y-0.5 p-1" inert={isCollapsed || undefined}>
                      {g.sections.map((s) => {
                        const waiting = badges[s.slug as keyof AdminNavBadges] ?? 0;
                        return (
                          <Link
                            key={s.slug}
                            to="/admin/$section"
                            params={{ section: s.slug }}
                            className={NAV_ITEM}
                            activeProps={{ className: NAV_ACTIVE, "aria-current": "page" }}
                            onClick={onNavigate}
                          >
                            <s.icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                            <span className="truncate">{s.label}</span>
                            {waiting > 0 && (
                              <span className="ml-auto flex shrink-0 items-center">
                                <span className="sr-only">{`${waiting} việc chờ xử lý`}</span>
                                <span
                                  aria-hidden
                                  className="h-2 w-2 rounded-full bg-destructive ring-2 ring-destructive/15"
                                />
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </nav>

      <div className="shrink-0 p-3">
        <div className="flex items-center gap-2.5 rounded-2xl border border-border/70 bg-card p-2.5 shadow-[0_4px_16px_-4px_rgba(0,0,0,0.05)] transition-all hover:border-border hover:shadow-md">
          <MemberAvatar
            src={avatarPath ? avatarMap?.get(avatarPath) : null}
            name={name || email}
            className="h-9 w-9 text-[11px]"
            fallbackClassName="h-9 w-9 text-[11px] bg-gradient-to-br from-primary/15 to-primary/5 ring-1 ring-primary/25 shadow-2xs"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">{name || email}</p>
            <p className="truncate text-[10px] text-muted-foreground">
              {name ? email : "Chưa có email"}
            </p>
            <span className="mt-1 inline-block rounded-md border border-primary/20 bg-primary/5 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-primary-deep dark:text-gold">
              {roleLabel}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Link
              to="/member/dashboard"
              onClick={onNavigate}
              className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Thẻ thành viên"
              title="Thẻ thành viên"
            >
              <IdCard className="h-4 w-4" />
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="admin-icon"
              onClick={onSignOut}
              aria-label="Đăng xuất"
              title="Đăng xuất"
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut aria-hidden />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminLayout() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const access = useAdminAccess();
  const [open, setOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] =
    useState<Record<string, boolean>>(readCollapsedGroups);
  const toggleGroup = (title: string) =>
    setCollapsedGroups((prev) => {
      const next = { ...prev, [title]: !prev[title] };
      try {
        window.localStorage.setItem(COLLAPSE_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable: keep the in-memory state */
      }
      return next;
    });
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const routeId = useRouterState({ select: (s) => s.matches[s.matches.length - 1]?.routeId });

  const signOut = async () => {
    clearPendingTasksSeen(access.data?.memberId);
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  };

  const allowed = access.data?.allowed ?? [];
  const hasAny = allowed === "all" || allowed.length > 0;
  const navBadges = useAdminNavBadges({
    allowed: access.data?.allowed,
    perms: access.data?.perms,
    memberId: access.data?.memberId ?? null,
  });

  useEffect(() => {
    const d = access.data;
    if (!d) return;
    if (d.mustChange) navigate({ to: "/change-password", replace: true });
    else if (d.hasAccount && !hasAny) navigate({ to: "/member/dashboard", replace: true });
    else if (onlyPersonalSections(d.allowed) && pathname === "/admin")
      navigate({ to: "/admin/tasks", replace: true });
  }, [access.data, hasAny, navigate, pathname]);

  // Close the drawer on navigation; Escape closes it; body scroll stays locked while open.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (access.isLoading)
    return <p className="p-16 text-center text-muted-foreground">Đang kiểm tra quyền truy cập…</p>;

  const roleLabel = accessLabel(!!access.data?.perms.isAdmin, access.data?.position);
  const groups = navGroupsFor(allowed);
  const current = pathname.replace(/^\/admin\/?/, "").split("/")[0] ?? "";
  const blockedHere = !!current && allowed !== "all" && !allowed.includes(current);
  const title = ADMIN_SECTIONS.find((s) => s.slug === current)?.label ?? "Tổng quan";

  if (!hasAny) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-destructive" />
        <h1 className="mt-4 text-xl font-bold">Tài khoản chưa được cấp quyền</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Vui lòng liên hệ Ban Công nghệ & Hệ thống để được phân quyền.
        </p>
        <Button type="button" size="admin-lg" onClick={signOut} className="mt-6 rounded-full px-6">
          Đăng xuất
        </Button>
      </div>
    );
  }

  const email = access.data?.email ?? "";
  const name = access.data?.name ?? "";
  const avatarPath = access.data?.avatarPath ?? null;

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <AdminHeaderProvider>
          {/* Ambient canvas behind the floating islands; mobile stays edge-to-edge. */}
          <div className="fixed inset-0 z-50 admin-shell text-foreground">
            <div className="flex h-full min-h-0 overflow-hidden bg-muted/30 p-0 dark:bg-zinc-950 lg:gap-3 lg:p-3">
              <aside className="hidden w-[272px] shrink-0 flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xs transition-shadow hover:shadow-sm lg:flex">
                <SidebarPanel
                  email={email}
                  name={name}
                  avatarPath={avatarPath}
                  roleLabel={roleLabel}
                  groups={groups}
                  badges={navBadges}
                  currentSlug={current}
                  collapsed={collapsedGroups}
                  onToggleGroup={toggleGroup}
                  onNavigate={() => setOpen(false)}
                  onSignOut={signOut}
                />
              </aside>

              <AnimatePresence>
                {open && (
                  <div className="fixed inset-0 z-50 lg:hidden">
                    <m.div
                      aria-hidden
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, transition: DRAWER_MOTION.exit }}
                      transition={DRAWER_MOTION.enter}
                      className="absolute inset-0 bg-foreground/40 backdrop-blur-sm"
                      onClick={() => setOpen(false)}
                    />
                    <m.aside
                      role="dialog"
                      aria-modal="true"
                      aria-label="Điều hướng quản trị"
                      initial={{ x: "-100%" }}
                      animate={{ x: 0 }}
                      exit={{ x: "-100%", transition: DRAWER_MOTION.exit }}
                      transition={DRAWER_MOTION.enter}
                      className="absolute inset-y-0 left-0 w-[288px] shadow-2xl"
                    >
                      <SidebarPanel
                        email={email}
                        name={name}
                        avatarPath={avatarPath}
                        roleLabel={roleLabel}
                        groups={groups}
                        badges={navBadges}
                        currentSlug={current}
                        collapsed={collapsedGroups}
                        onToggleGroup={toggleGroup}
                        onNavigate={() => setOpen(false)}
                        onSignOut={signOut}
                        onClose={() => setOpen(false)}
                      />
                    </m.aside>
                  </div>
                )}
              </AnimatePresence>

              <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                <main className="custom-scrollbar flex-1 overflow-y-auto overflow-x-hidden">
                  {/* Header: inside <main> so it shares the exact scrollable width with the page content. */}
                  <header className="w-full px-0 pt-1 pb-1 sm:pt-2 sm:pb-1.5">
                    <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
                      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                        <Button
                          type="button"
                          variant="ghost"
                          size="admin-icon"
                          aria-label="Mở menu"
                          onClick={() => setOpen(true)}
                          className="h-9 w-9 shrink-0 rounded-xl border border-border/60 bg-muted/40 text-muted-foreground shadow-2xs hover:bg-accent hover:text-foreground lg:hidden [&_svg]:size-5"
                        >
                          <Menu aria-hidden />
                        </Button>

                        {/* Breadcrumb capsule: [ home > current section (> nested crumbs) ] */}
                        <HeaderBreadcrumb current={current} title={title} />
                        <HeaderTitleExtra />
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <HeaderActions />
                      </div>
                    </div>
                  </header>

                  <m.div
                    key={routeId}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={PAGE_FADE}
                  >
                    {blockedHere ? (
                      <div className="mx-auto max-w-md px-4 py-20 text-center">
                        <ShieldAlert className="mx-auto h-10 w-10 text-destructive" />
                        <h1 className="mt-4 text-xl font-bold">
                          Bạn chưa được cấp quyền cho mục này
                        </h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                          Chỉ các mục hiển thị ở thanh bên trái thuộc phạm vi quyền của bạn.
                        </p>
                      </div>
                    ) : (
                      <Outlet />
                    )}
                  </m.div>
                </main>
              </div>
            </div>
          </div>
          <PendingTasksReminder
            memberId={access.data?.memberId ?? null}
            onTasksPage={current === "tasks"}
            visitKey={pathname}
          />
        </AdminHeaderProvider>
      </MotionConfig>
    </LazyMotion>
  );
}
