"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SAM_LOGO_DATA_URL } from "@/lib/sam-logo";
import { useLanguage } from "@/lib/i18n/language-context";
import { useAuth } from "@/lib/auth-context";
import { LanguageSwitcher } from "@/components/language-switcher";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import {
  Menu,
  X,
  BookOpen,
  DollarSign,
  Info,
  PhoneCall,
  Home,
  GraduationCap,
  LogIn,
  LogOut,
  LayoutDashboard,
} from "lucide-react";

// Biến module lưu tọa độ active link của trang trước để tạo hiệu ứng trượt khi chuyển trang
let globalNavIndicator: { left: number; width: number; pathname: string } | null = null;

export function PublicHeader() {
  const { isEn, bilingual } = useLanguage();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [headerAuthError, setHeaderAuthError] = useState<string | null>(null);
  const pathname = usePathname();

  // Desktop Nav sliding underline (đường kẻ active trượt mượt mà khi chuyển page)
  const navContainerRef = useRef<HTMLElement>(null);
  const navLinkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [navIndicator, setNavIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
    sliding: boolean;
  }>(() => {
    if (globalNavIndicator && globalNavIndicator.pathname !== pathname) {
      return {
        left: globalNavIndicator.left,
        width: globalNavIndicator.width,
        ready: true,
        sliding: false,
      };
    }
    return { left: 0, width: 0, ready: false, sliding: false };
  });

  useEffect(() => {
    const updateNavIndicator = () => {
      const targetEl = navLinkRefs.current[pathname];
      const containerEl = navContainerRef.current;
      if (!targetEl || !containerEl) {
        setNavIndicator((prev) => ({ ...prev, ready: false }));
        return;
      }

      const containerRect = containerEl.getBoundingClientRect();
      const elRect = targetEl.getBoundingClientRect();
      const newLeft = elRect.left - containerRect.left;
      const newWidth = elRect.width;

      const isNavigating = globalNavIndicator && globalNavIndicator.pathname !== pathname;

      if (isNavigating) {
        // Đã vẽ ở vị trí trang cũ -> frame tiếp theo trượt mượt sang trang mới
        const timer = setTimeout(() => {
          setNavIndicator({
            left: newLeft,
            width: newWidth,
            ready: true,
            sliding: true,
          });
          globalNavIndicator = { left: newLeft, width: newWidth, pathname };
        }, 20);
        return () => clearTimeout(timer);
      } else {
        // Tải trang lần đầu: hiển thị trực tiếp tại trang hiện tại, không trượt từ 0
        setNavIndicator({
          left: newLeft,
          width: newWidth,
          ready: true,
          sliding: false,
        });
        globalNavIndicator = { left: newLeft, width: newWidth, pathname };
      }
    };

    updateNavIndicator();

    window.addEventListener("resize", updateNavIndicator);
    return () => window.removeEventListener("resize", updateNavIndicator);
  }, [pathname, isEn]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Đã bỏ màn hình Thông Báo (/announcements) theo yêu cầu người dùng
  const navItems = [
    { href: "/", labelVi: "Trang Chủ", labelEn: "Home", icon: Home },
    { href: "/about", labelVi: "Giới Thiệu", labelEn: "About", icon: Info },
    { href: "/courses", labelVi: "Khóa Học", labelEn: "Courses", icon: GraduationCap },
    { href: "/library", labelVi: "Thư Viện", labelEn: "Library", icon: BookOpen },
    { href: "/give", labelVi: "Dâng Hiến", labelEn: "Give", icon: DollarSign },
    { href: "/contact", labelVi: "Liên Hệ", labelEn: "Contact", icon: PhoneCall },
  ];

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-white/95 backdrop-blur-2xl border-b border-[#F2B277]/40 shadow-sm"
          : "bg-[#FFF9F3]/90 backdrop-blur-xl border-b border-[#F2B277]/30 shadow-2xs"
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 xl:px-8 h-16 sm:h-18 flex items-center justify-between gap-2 sm:gap-4 xl:gap-6">
        {/* Left: Logo & Brand */}
        <Link href="/" className="flex items-center gap-2 group shrink min-w-0">
          <img
            src={SAM_LOGO_DATA_URL}
            alt="Spiritual Advance Ministry"
            className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0 group-hover:scale-105 transition-transform"
          />
          <span className="font-serif font-bold text-[#6A2E00] text-[12.5px] xs:text-sm sm:text-[15px] xl:text-base tracking-tight leading-none whitespace-nowrap">
            Spiritual Advance Ministry
          </span>
        </Link>

        {/* Center: Desktop Nav Links (Chữ to rõ ràng hơn, độ đậm chuẩn phong cách Thánh Khiết) */}
        <nav
          ref={navContainerRef}
          className="hidden lg:flex items-center gap-3.5 xl:gap-7 shrink min-w-0 relative py-1"
        >
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                ref={(el) => {
                  navLinkRefs.current[item.href] = el;
                }}
                href={item.href}
                className={`py-2 text-[14px] xl:text-[15px] tracking-normal whitespace-nowrap font-serif transition-colors duration-200 relative ${
                  isActive
                    ? "text-[#D96C00] font-bold opacity-100"
                    : "text-[#6A2E00]/80 font-semibold opacity-90 hover:opacity-100 hover:text-[#D96C00]"
                }`}
              >
                <span>{isEn ? item.labelEn : item.labelVi}</span>
              </Link>
            );
          })}

          {/* Đường kẻ trượt active mượt mà khi chuyển page (không trượt khi hover) */}
          <span
            aria-hidden="true"
            className={`absolute bottom-0 h-0.5 bg-[#D96C00] rounded-full pointer-events-none shadow-[0_1px_4px_rgba(217,108,0,0.35)] ${
              navIndicator.sliding
                ? "transition-all duration-350 ease-[cubic-bezier(0.25,1,0.5,1)]"
                : "transition-none"
            } ${navIndicator.ready ? "opacity-100" : "opacity-0"}`}
            style={{
              left: `${navIndicator.left}px`,
              width: `${navIndicator.width}px`,
            }}
          />
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 xl:gap-3 shrink-0">
          {/* Language Selector Dropdown with Country Flags (h-9) */}
          <LanguageSwitcher size="sm" variant="glass" />

          {/* Desktop Auth Actions */}
          {user ? (
            <div className="hidden lg:inline-flex items-center gap-1.5">
              <Link
                href="/dashboard"
                title={user.fullName}
                className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#D96C00] hover:bg-[#BA5500] text-white text-xs font-serif font-semibold tracking-wide transition-all cursor-pointer shadow-xs whitespace-nowrap"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover border border-white/60 shrink-0"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-white/20 text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                    {(user.fullName || user.email).charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-[110px] truncate hidden xl:inline">{user.fullName}</span>
                <LayoutDashboard className="w-3.5 h-3.5 text-white xl:hidden shrink-0" />
                <span className="xl:hidden">{bilingual("Quản Trị", "Dashboard")}</span>
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                title={bilingual("Đăng xuất", "Sign out")}
                aria-label={bilingual("Đăng xuất", "Sign out")}
                className="p-2 rounded-full bg-white/90 hover:bg-[#FFF1E6] border border-[#F2B277]/60 text-[#9C3F00] hover:text-[#6A2E00] transition-colors cursor-pointer shadow-2xs"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="hidden lg:inline-flex items-center gap-1.5 xl:gap-2">
              <GoogleSignInButton
                compact
                labelVi="Google"
                labelEn="Google"
                onError={(msg) => setHeaderAuthError(msg || null)}
                className="inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-full bg-white hover:bg-[#FFF5ED] border border-[#F2B277]/70 hover:border-[#D96C00]/70 text-[#6A2E00] text-xs font-serif font-semibold tracking-wide transition-all cursor-pointer shadow-2xs whitespace-nowrap disabled:opacity-55 disabled:cursor-not-allowed"
              />
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-3 xl:px-3.5 py-1.5 rounded-full bg-[#D96C00] hover:bg-[#BA5500] text-white text-xs font-serif font-semibold tracking-wide transition-all cursor-pointer shadow-xs whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-white shrink-0" />
                <span>{bilingual("Đăng Nhập", "Login")}</span>
              </Link>
            </div>
          )}

          {/* Mobile Hamburger Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 text-[#6A2E00] hover:text-[#D96C00] transition-colors cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6 text-[#6A2E00]" />
            ) : (
              <Menu className="w-6 h-6 text-[#6A2E00]" />
            )}
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* MOBILE LEFT SLIDE-IN DRAWER & BACKDROP OVERLAY                 */}
      {/* ============================================================== */}
      {mounted &&
        createPortal(
          <>
            {/* 1. Backdrop Overlay (Bấm ra ngoài thì đóng) */}
            <div
              data-testid="drawer-backdrop"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
              className={`fixed inset-0 bg-black/75 backdrop-blur-xs z-[9998] lg:hidden transition-opacity duration-300 ${
                mobileMenuOpen
                  ? "opacity-100 pointer-events-auto"
                  : "opacity-0 pointer-events-none"
              }`}
            />

            {/* 2. Left Slide-In Drawer Panel (Chuyển động mượt mà trượt từ bên trái sang) */}
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Mobile Navigation"
              className={`fixed inset-y-0 left-0 z-[9999] w-[290px] xs:w-[320px] max-w-[85vw] h-full h-[100dvh] bg-[#FFF9F3]/98 backdrop-blur-2xl border-r border-[#F2B277]/40 shadow-2xl flex flex-col justify-between p-5 text-[#2B1200] lg:hidden transition-transform duration-300 ease-out will-change-transform ${
                mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
              }`}
            >
              <div className="space-y-6">
                {/* Drawer Header: Brand + Close button */}
                <div className="flex items-center justify-between pb-4 border-b border-[#F2B277]/25">
                  <Link
                    href="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5"
                  >
                    <img
                      src={SAM_LOGO_DATA_URL}
                      alt="Spiritual Advance Ministry"
                      className="w-7 h-7 object-contain shrink-0"
                    />
                    <span className="font-serif font-bold text-[#6A2E00] text-sm tracking-tight leading-tight">
                      SAM Ministry
                    </span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close menu"
                    className="w-9 h-9 rounded-full bg-[#FFF1E6] hover:bg-[#FCE2CE] border border-[#F2B277]/40 flex items-center justify-center text-[#6A2E00] transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Navigation Links */}
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#9C3F00] font-serif block pl-1">
                    {bilingual("Điều Hướng Mục Vụ", "Ministry Navigation")}
                  </span>
                  <div className="divide-y divide-[#F2B277]/20 pt-1">
                    {navItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`flex items-center gap-3.5 py-3 px-3 rounded-xl text-[15px] font-serif transition-all duration-200 ${
                            isActive
                              ? "text-[#D96C00] font-bold bg-[#D96C00]/15 border border-[#D96C00]/40 shadow-xs"
                              : "text-[#6A2E00]/80 font-semibold hover:text-[#D96C00] hover:bg-[#FFF1E6] border border-transparent"
                          }`}
                        >
                          <Icon className={`w-5 h-5 shrink-0 ${isActive ? "text-[#D96C00]" : "text-[#9C3F00]/70"}`} />
                          <span className="truncate">{isEn ? item.labelEn : item.labelVi}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Drawer Footer: Login Button & Tagline */}
              <div className="pt-4 border-t border-[#F2B277]/25 space-y-2.5">
                {user ? (
                  <>
                    <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#FFF1E6]/80 border border-[#F2B277]/40">
                      {user.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.fullName}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover border border-[#D96C00]/40 shrink-0"
                        />
                      ) : (
                        <span className="w-8 h-8 rounded-full bg-[#D96C00] text-white flex items-center justify-center text-xs font-bold shrink-0">
                          {(user.fullName || user.email).charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#6A2E00] truncate font-serif">{user.fullName}</p>
                        <p className="text-[11px] text-[#9C3F00]/80 truncate">{user.email}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href="/dashboard"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#D96C00] hover:bg-[#BA5500] text-white font-serif font-bold text-xs shadow-sm transition-all min-h-[44px]"
                      >
                        <LayoutDashboard className="w-4 h-4 text-white shrink-0" />
                        <span>{bilingual("Quản Trị", "Dashboard")}</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          void logout();
                        }}
                        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white border border-[#F2B277]/60 text-[#6A2E00] hover:bg-[#FFF1E6] font-serif font-bold text-xs shadow-2xs transition-all cursor-pointer min-h-[44px]"
                      >
                        <LogOut className="w-4 h-4 text-[#9C3F00] shrink-0" />
                        <span>{bilingual("Đăng Xuất", "Sign Out")}</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <GoogleSignInButton
                      labelVi="Tiếp tục với Google"
                      labelEn="Continue with Google"
                      onSuccess={() => setMobileMenuOpen(false)}
                      onError={(msg) => {
                        setHeaderAuthError(msg || null);
                        if (msg) setMobileMenuOpen(false);
                      }}
                    />
                    <Link
                      href="/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#D96C00] hover:bg-[#BA5500] text-white font-serif font-bold text-sm shadow-md transition-all cursor-pointer min-h-[46px]"
                    >
                      <LogIn className="w-4 h-4 text-white shrink-0" />
                      <span>{bilingual("Đăng Nhập Thành Viên", "Member Login")}</span>
                    </Link>
                  </>
                )}

                <p className="text-[11px] text-[#6A2E00]/60 text-center font-serif">
                  Dallas, Texas • Spiritual Advance Ministry
                </p>
              </div>
            </div>
          </>,
          document.body
        )}

      {/* Toast thông báo lỗi nếu đăng nhập Google từ Header gặp sự cố */}
      {headerAuthError && (
        <div className="fixed top-20 right-4 z-[60] max-w-sm rounded-2xl bg-white/95 backdrop-blur-xl border border-rose-300 shadow-xl px-4 py-3 flex items-start gap-2.5 text-xs text-rose-800 animate-fade-in">
          <span className="flex-1 font-medium leading-relaxed">{headerAuthError}</span>
          <button
            type="button"
            onClick={() => setHeaderAuthError(null)}
            aria-label="Close"
            className="text-rose-500 hover:text-rose-800 p-0.5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </header>
  );
}
