"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AUTH_SESSION_KEY, logout } from "../lib/auth";

const navItems = [
  { label: "Dashboard", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "Tasks", href: "/tasks" },
  { label: "People", href: "/people" },
  { label: "Library", href: "/library" },
  { label: "About", href: "/about" },
];

function BrandHeader() {
  return (
    <div className="d-flex align-items-center gap-2">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="7" height="9" rx="1" />
        <rect x="14" y="3" width="7" height="5" rx="1" />
        <rect x="14" y="12" width="7" height="9" rx="1" />
        <rect x="3" y="16" width="7" height="5" rx="1" />
      </svg>
      <span className="fw-semibold">Workspace</span>
    </div>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const storedState = window.sessionStorage.getItem(AUTH_SESSION_KEY);
    if (storedState === null && pathname !== "/login") {
      window.sessionStorage.setItem(AUTH_SESSION_KEY, "true");
      setIsLoggedIn(true);
      return;
    }

    setIsLoggedIn(storedState === "true");
  }, [pathname]);

  const isActive = (href) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    setLogoutError("");

    try {
      await logout();
      setIsLoggedIn(false);
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setLogoutError(
        error.response?.data?.message || "Could not log out. Please try again.",
      );
    } finally {
      setLoggingOut(false);
    }
  };

  return pathname !== "/login" && isLoggedIn ? (
    <>
      {/* Mobile top bar (< md) */}
      <div className="d-md-none border-bottom bg-light px-3 py-2">
        <div className="d-flex align-items-center justify-content-between">
          <Link href="/" className="text-decoration-none text-dark">
            <BrandHeader />
          </Link>

          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation"
          >
            Menu
          </button>
        </div>

        {mobileOpen && (
          <aside className="mt-2 pt-2 border-top">
            {logoutError && (
              <div className="alert alert-danger py-2 small" role="alert">
                {logoutError}
              </div>
            )}
            <nav
              aria-label="Mobile navigation"
              className="nav flex-column gap-1"
            >
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`nav-link px-2 py-1 rounded ${
                    isActive(item.href)
                      ? "active bg-primary text-white fw-semibold"
                      : "text-dark"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm mt-2"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut ? "Signing out..." : "Log out"}
            </button>
          </aside>
        )}
      </div>

      {/* Desktop sidebar (>= md) */}
      <aside
        className="d-none d-md-flex flex-column border-end bg-light p-3"
        style={{ width: "230px", minHeight: "100vh", flexShrink: 0 }}
      >
        <div className="pb-3 mb-3 border-bottom">
          <Link href="/" className="text-decoration-none text-dark">
            <BrandHeader />
          </Link>
        </div>

        <nav aria-label="Main navigation" className="nav flex-column gap-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link px-3 py-2 rounded ${
                isActive(item.href)
                  ? "active bg-primary text-white fw-semibold"
                  : "text-dark"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        {logoutError && (
          <div className="alert alert-danger py-2 small mt-3" role="alert">
            {logoutError}
          </div>
        )}
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm mt-auto"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          {loggingOut ? "Signing out..." : "Log out"}
        </button>
      </aside>
    </>
  ) : null;
}
