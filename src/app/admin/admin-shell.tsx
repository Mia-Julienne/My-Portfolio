"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  History,
  Home,
  Image as ImageIcon,
  Images,
  Languages,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareText,
  Moon,
  PanelsTopLeft,
  Search,
  Settings,
  SearchCheck,
  Sun,
  UserRound,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTheme } from "@/components/theme-provider";
import { AdminCsrfContext } from "@/app/admin/admin-context";
import { NotificationCenter } from "@/app/admin/notification-center";

export { useAdminCsrfToken } from "@/app/admin/admin-context";

type NavigationItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};
type GlobalSearchResult = {
  id: string;
  kind: string;
  title: string;
  detail: string;
  href: string;
};

const navigationGroups: { label: string; items: readonly NavigationItem[] }[] = [
  {
    label: "Workspace",
    items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/projects", label: "Projects", icon: BriefcaseBusiness },
      { href: "/admin/homepage", label: "Homepage content", icon: Home },
      { href: "/admin/about", label: "About & journey", icon: UserRound },
      { href: "/admin/gallery", label: "Career Gallery", icon: Images },
      { href: "/admin/achievements", label: "Achievements", icon: Award },
      { href: "/admin/services", label: "Services", icon: Wrench },
      { href: "/admin/skills", label: "Skills", icon: PanelsTopLeft },
      { href: "/admin/media", label: "Media library", icon: ImageIcon },
    ],
  },
  {
    label: "Inbox",
    items: [
      { href: "/admin/messages", label: "Contact messages", icon: Mail },
      { href: "/admin/feedback", label: "Feedback", icon: MessageSquareText },
    ],
  },
  {
    label: "Configuration",
    items: [
      { href: "/admin/translations", label: "Translations", icon: Languages },
      { href: "/admin/seo", label: "SEO", icon: SearchCheck },
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { href: "/admin/activity", label: "Activity log", icon: History },
    ],
  },
];
const navigation = navigationGroups.flatMap((group) => group.items);

function getCurrentPage(pathname: string) {
  return (
    navigation.find((item) =>
      item.href === "/admin"
        ? pathname === item.href
        : pathname === item.href || pathname.startsWith(`${item.href}/`),
    ) ?? navigation[0]
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [csrfToken, setCsrfToken] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<GlobalSearchResult[]>([]);
  const [searchSourceErrors, setSearchSourceErrors] = useState<string[]>([]);
  const [searchError, setSearchError] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileNavigationRef = useRef<HTMLElement>(null);
  const currentPage = getCurrentPage(pathname);
  const matchingPages = navigation.filter((item) =>
    item.label.toLowerCase().includes(search.trim().toLowerCase()),
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setCollapsed(window.localStorage.getItem("mia-admin-sidebar-collapsed-v1") === "true");
      } catch {
        setCollapsed(false);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const query = search.trim();
    if (query.length < 2) {
      const timer = window.setTimeout(() => {
        setSearchResults([]);
        setSearchSourceErrors([]);
        setSearchError("");
        setSearchLoading(false);
      }, 0);
      return () => window.clearTimeout(timer);
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      setSearchError("");
      try {
        const response = await fetch(`/api/admin/search?q=${encodeURIComponent(query)}`, {
          credentials: "same-origin",
          signal: controller.signal,
        });
        const data = (await response.json()) as {
          results?: GlobalSearchResult[];
          sourceErrors?: string[];
          error?: string;
        };
        if (!response.ok) throw new Error(data.error ?? "Search could not be completed.");
        setSearchResults(data.results ?? []);
        setSearchSourceErrors(data.sourceErrors ?? []);
      } catch (cause) {
        if (controller.signal.aborted) return;
        setSearchError(cause instanceof Error ? cause.message : "Search could not be completed.");
        setSearchResults([]);
        setSearchSourceErrors([]);
      } finally {
        if (!controller.signal.aborted) setSearchLoading(false);
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  useEffect(() => {
    if (!mobileOpen) return;
    const aside = mobileNavigationRef.current;
    const menuButton = mobileMenuButtonRef.current;
    const focusTimer = window.setTimeout(() => {
      aside?.querySelector<HTMLElement>("a[href], button:not(:disabled)")?.focus();
    }, 0);
    function trapFocus(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setMobileOpen(false);
        return;
      }
      if (event.key !== "Tab" || !aside) return;
      const focusable = aside.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)");
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", trapFocus);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", trapFocus);
      menuButton?.focus();
    };
  }, [mobileOpen]);

  useEffect(() => {
    let active = true;
    void fetch("/api/admin/auth", { credentials: "same-origin" })
      .then(async (response) => {
        const data = (await response.json()) as {
          authenticated?: boolean;
          csrfToken?: string;
        };
        if (!active) return;
        if (!response.ok || data.authenticated !== true) {
          router.replace("/admin/login");
          return;
        }
        setCsrfToken(data.csrfToken ?? "");
      })
      .catch(() => {
        if (active) setLogoutError("Admin session could not be verified.");
      });
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        window.requestAnimationFrame(() => searchRef.current?.focus());
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const logout = useCallback(async () => {
    setLogoutError("");
    try {
      const response = await fetch("/api/admin/auth", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "x-admin-csrf": csrfToken },
      });
      if (!response.ok && response.status !== 401) {
        throw new Error("logout_failed");
      }
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setLogoutError("Sign out could not be completed. Please try again.");
    }
  }, [csrfToken, router]);

  const toggleSidebar = useCallback(() => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem("mia-admin-sidebar-collapsed-v1", String(next));
    } catch {
      setLogoutError("Sidebar preference could not be saved in this browser.");
    }
  }, [collapsed]);

  const pageContext = useMemo(() => csrfToken, [csrfToken]);

  return (
    <AdminCsrfContext.Provider value={pageContext}>
      <div
        className={`admin-shell${collapsed ? " admin-shell--collapsed" : ""}${mobileOpen ? " admin-shell--mobile-open" : ""}`}
      >
        <aside
          className="admin-sidebar"
          aria-label="Admin navigation"
          role={mobileOpen ? "dialog" : "complementary"}
          aria-modal={mobileOpen ? "true" : undefined}
          ref={mobileNavigationRef}
        >
          <div className="admin-sidebar__brand">
            <Link href="/admin" className="admin-brand" aria-label="Mia's Services CMS overview">
              <Image
                className="admin-brand__logo"
                src="/brand/mias-services-tech-logo.png"
                alt=""
                width={48}
                height={48}
                priority
              />
              <span className="admin-brand__copy">
                <strong>Mia&apos;s Services</strong>
                <small>Content studio</small>
              </span>
            </Link>
            <button
              className="admin-icon-button admin-sidebar__mobile-close"
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <nav className="admin-nav" aria-label="Dashboard">
            {navigationGroups.map((group) => (
              <section className="admin-nav__group" key={group.label}>
                <p className="admin-nav__label">{group.label}</p>
                {group.items.map(({ href, label, icon: Icon }) => {
                  const active =
                    href === "/admin"
                      ? pathname === href
                      : pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <Link
                      className={`admin-nav__link${active ? " is-active" : ""}`}
                      href={href}
                      key={href}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? label : undefined}
                      onClick={() => setMobileOpen(false)}
                    >
                      <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                      <span>{label}</span>
                    </Link>
                  );
                })}
              </section>
            ))}
          </nav>

          <div className="admin-sidebar__bottom">
            <Link className="admin-nav__link admin-nav__public" href="/" title={collapsed ? "View website" : undefined}>
              <PanelsTopLeft size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>View website</span>
            </Link>
            <div className="admin-profile">
              <span className="admin-profile__avatar"><CircleUserRound size={19} aria-hidden="true" /></span>
              <span className="admin-profile__text"><strong>Administrator</strong><small>Private workspace</small></span>
            </div>
          </div>
        </aside>

        {mobileOpen ? (
          <button
            className="admin-mobile-backdrop"
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          />
        ) : null}

        <div className="admin-workspace">
          <header className="admin-topbar">
            <div className="admin-topbar__leading">
              <button
                className="admin-icon-button admin-mobile-menu"
                type="button"
                ref={mobileMenuButtonRef}
                aria-label="Open navigation"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(true)}
              >
                <Menu size={19} aria-hidden="true" />
              </button>
              <button
                className="admin-icon-button admin-collapse-button"
                type="button"
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-expanded={!collapsed}
                onClick={toggleSidebar}
              >
                {collapsed ? <ChevronRight size={18} aria-hidden="true" /> : <ChevronLeft size={18} aria-hidden="true" />}
              </button>
              <div className="admin-breadcrumbs" aria-label="Breadcrumb">
                <span>Workspace</span><span aria-hidden="true">/</span><strong>{currentPage.label}</strong>
              </div>
            </div>
            <div className="admin-topbar__actions">
              <div className={`admin-global-search${searchOpen ? " is-open" : ""}`}>
                <Search size={16} aria-hidden="true" />
                <input
                  ref={searchRef}
                  aria-label="Search dashboard content"
                  aria-controls="admin-search-results"
                  placeholder="Search content"
                  value={search}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setSearchOpen(true);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setSearchOpen(false);
                      searchRef.current?.blur();
                    }
                  }}
                />
                <kbd aria-hidden="true">Ctrl K</kbd>
                {searchOpen ? (
                  <div className="admin-search-results" id="admin-search-results">
                    {search.trim().length < 2 ? (
                      <p className="admin-search-results__empty">Enter at least two characters to search content.</p>
                    ) : null}
                    {searchLoading ? <p className="admin-search-results__empty" role="status">Searching…</p> : null}
                    {searchError ? <p className="admin-search-results__empty" role="alert">{searchError}</p> : null}
                    {searchSourceErrors.length ? <p className="admin-search-results__warning" role="status">Unavailable: {searchSourceErrors.join(", ")}</p> : null}
                    {searchResults.length ? (
                      <>
                        <p className="admin-search-results__label">Content results</p>
                        {searchResults.map((result) => (
                          <Link
                            href={result.href}
                            key={`${result.kind}:${result.id}`}
                            onClick={() => {
                              setSearch("");
                              setSearchOpen(false);
                              searchRef.current?.blur();
                            }}
                          >
                            <span className="admin-search-result__kind">{result.kind}</span>
                            <span className="admin-search-result__copy"><strong>{result.title}</strong><small>{result.detail}</small></span>
                          </Link>
                        ))}
                      </>
                    ) : null}
                    {matchingPages.length ? (
                      <>
                        <p className="admin-search-results__label">Dashboard sections</p>
                        {matchingPages.map(({ href, label, icon: Icon }) => (
                      <Link
                        href={href}
                        key={href}
                        onClick={() => {
                          setSearch("");
                          setSearchOpen(false);
                          searchRef.current?.blur();
                        }}
                      >
                        <Icon size={16} aria-hidden="true" />
                        <span>{label}</span>
                      </Link>
                        ))}
                      </>
                    ) : null}
                    {!searchLoading && !searchError && search.trim().length >= 2 && !searchResults.length && !matchingPages.length && !searchSourceErrors.length ? (
                      <p className="admin-search-results__empty">No matching content or sections.</p>
                    ) : null}
                  </div>
                ) : null}
              </div>
              <NotificationCenter />
              <button
                className="admin-icon-button"
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
                title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              >
                {theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
              </button>
              <button className="admin-logout" type="button" onClick={() => void logout()}>
                <LogOut size={16} aria-hidden="true" /><span>Sign out</span>
              </button>
            </div>
          </header>
          {logoutError ? <p className="admin-toast admin-toast--error" role="alert">{logoutError}</p> : null}
          <div
            className={`admin-content${pathname === "/admin/feedback" ? " admin-content--feedback" : ""}`}
            id="admin-main"
          >
            {children}
          </div>
        </div>
      </div>
    </AdminCsrfContext.Provider>
  );
}
