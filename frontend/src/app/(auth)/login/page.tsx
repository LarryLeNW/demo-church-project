"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getPostSignInPath, useAuth, type User } from "@/lib/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { SAM_LOGO_DATA_URL } from "@/lib/sam-logo";
import { TactileInput } from "@/components/ui/tactile-input";
import { TactileButton } from "@/components/ui/tactile-button";
import { ApiError } from "@/lib/api/client";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { ArrowLeft, Globe } from "lucide-react";

type LoginField = "username" | "password";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { toggleLang, bilingual, isEn } = useLanguage();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<LoginField, string>>>({});
  const [formError, setFormError] = useState("");
  const [googleError, setGoogleError] = useState("");

  const handleSignedIn = (user: User) => {
    const nextPath = new URLSearchParams(window.location.search).get("next");
    const nextUrl = nextPath ? new URL(nextPath, window.location.origin) : null;
    const safeNextPath = nextPath?.startsWith("/") && !nextPath.startsWith("//") && nextUrl?.origin === window.location.origin
      ? `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`
      : null;
    router.replace(safeNextPath ?? getPostSignInPath(user.role));
  };

  const clearFieldError = (field: LoginField) => {
    setFieldErrors((current) => current[field] ? { ...current, [field]: undefined } : current);
    setFormError("");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    setFormError("");
    setGoogleError("");

    const usernameInput = e.currentTarget.querySelector<HTMLInputElement>('[name="username"]');
    const normalizedUsername = username.trim();
    const usernameError = !normalizedUsername
      ? bilingual("Nhập tên đăng nhập.", "Enter your username.")
      : undefined;
    if (usernameError) {
      setFieldErrors({ username: usernameError });
      requestAnimationFrame(() => usernameInput?.focus());
      return;
    }

    const passwordError = password ? undefined : bilingual("Nhập mật khẩu.", "Enter your password.");
    setFieldErrors({ username: undefined, password: passwordError });
    if (passwordError) {
      const firstInvalidInput = e.currentTarget.querySelector<HTMLInputElement>('[name="password"]');
      requestAnimationFrame(() => firstInvalidInput?.focus());
      return;
    }

    setLoading(true);
    try {
      handleSignedIn(await login(normalizedUsername, password));
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : bilingual(
        "Đăng nhập không thành công. Vui lòng thử lại.",
        "Unable to sign in. Please try again.",
      ));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] relative flex flex-col justify-center py-6 sm:py-10 px-4 sm:px-6 lg:px-8">

      {/* Mobile-Friendly Top Bar */}
      <header className="w-full max-w-md mx-auto flex items-center justify-between pb-4">
        <Link
          href="/"
          className="inline-flex min-h-12 items-center gap-2 px-3 rounded-lg border border-[#EAD9C7] bg-white/80 text-sm font-semibold text-[#6A2E00] hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96C00]"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#D96C00]" />
          <span>{bilingual("Trang chủ", "Home")}</span>
        </Link>
        <button
          onClick={toggleLang}
          type="button"
          aria-label={isEn ? "Switch language to Vietnamese" : "Chuyển ngôn ngữ sang tiếng Anh"}
          className="inline-flex min-h-12 items-center gap-2 px-3 rounded-lg border border-[#EAD9C7] bg-white/80 text-sm font-semibold text-[#6A2E00] hover:bg-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96C00]"
        >
          <Globe className="w-3.5 h-3.5 text-[#D96C00]" />
          <span>{isEn ? "VI" : "EN"}</span>
        </button>
      </header>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center flex flex-col items-center">
        <Link
          href="/"
          className="inline-flex items-center gap-3 rounded-xl px-3 py-2 text-[#6A2E00] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D96C00]"
        >
          <div className="w-10 h-10 rounded-xl bg-white ring-1 ring-[#EAD9C7] flex items-center justify-center p-1 shrink-0">
            <img src={SAM_LOGO_DATA_URL} alt="" className="w-full h-full object-contain" />
          </div>
          <span className="font-serif text-base font-bold text-[#6A2E00]">
            Spiritual Advance Ministry
          </span>
        </Link>
        <h1 className="mt-4 font-scripture text-2xl font-semibold tracking-tight text-[#2B1200]">
          {bilingual("Đăng nhập", "Sign in")}
        </h1>
      </div>

      <div className="mt-4 sm:mt-5 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white px-4 py-5 sm:px-6 sm:py-6 rounded-xl border border-[#EAD9C7] shadow-md shadow-amber-950/5 space-y-4 text-[#2B1200]">

          <form onSubmit={handleSubmit} noValidate aria-busy={loading} className="space-y-3">
            <TactileInput
              id="login-username"
              name="username"
              variant="default"
              label={bilingual("Tên đăng nhập hoặc email", "Username or email")}
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              disabled={loading}
              placeholder="nguyenvana"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                clearFieldError("username");
              }}
              error={fieldErrors.username}
              required
            />

            <TactileInput
              id="login-password"
              name="password"
              variant="default"
              label={bilingual("Mật khẩu", "Password")}
              type="password"
              autoComplete="current-password"
              disabled={loading}
              placeholder="••••••••"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                clearFieldError("password");
              }}
              error={fieldErrors.password}
              required
            />
            {formError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-900">{formError}</p>}

            <TactileButton
              type="submit"
              variant="primary"
              size="md"
              disabled={loading}
              className="w-full"
            >
              {loading ? bilingual("Đang đăng nhập…", "Signing in…") : bilingual("Đăng nhập", "Sign in")}
            </TactileButton>
          </form>

          <p className="text-center text-sm text-slate-700">
            {bilingual("Chưa có tài khoản? ", "New to SAM? ")}
            <Link href="/register" className="inline-flex min-h-12 items-center font-semibold text-[#833400] underline underline-offset-4 hover:text-[#6A2E00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96C00]">
              {bilingual("Đăng ký", "Register")}
            </Link>
          </p>

          <div className="relative flex items-center py-0.5">
            <span className="flex-grow border-t border-[#EAD9C7]" />
            <span className="px-3 text-xs text-slate-500">{bilingual("Hoặc", "Or")}</span>
            <span className="flex-grow border-t border-[#EAD9C7]" />
          </div>

          {/* Google OAuth Sign-In */}
          <GoogleSignInButton
            disabled={loading}
            onSuccess={handleSignedIn}
            onError={setGoogleError}
          />
          {googleError && <p role="alert" className="text-sm font-medium text-rose-800">{googleError}</p>}
        </div>
      </div>
    </div>
  );
}
