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

type LoginField = "email" | "password";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { toggleLang, bilingual, isEn } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<LoginField, string>>>({});
  const [formError, setFormError] = useState("");
  const [googleError, setGoogleError] = useState("");

  const handleSignedIn = (user: User) => router.replace(getPostSignInPath(user.role));

  const clearFieldError = (field: LoginField) => {
    setFieldErrors((current) => current[field] ? { ...current, [field]: undefined } : current);
    setFormError("");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    setFormError("");
    setGoogleError("");

    const emailInput = e.currentTarget.querySelector<HTMLInputElement>('[name="email"]');
    const normalizedEmail = email.trim();
    const emailError = !normalizedEmail
      ? bilingual("Nhập địa chỉ email.", "Enter your email address.")
      : emailInput?.validity.typeMismatch || emailInput?.validity.patternMismatch
        ? bilingual("Nhập email đúng định dạng, ví dụ ten@example.com.", "Enter a valid email address, such as name@example.com.")
        : undefined;
    const passwordError = password ? undefined : bilingual("Nhập mật khẩu.", "Enter your password.");

    setFieldErrors({ email: emailError, password: passwordError });
    if (emailError || passwordError) {
      const firstInvalidInput = emailError
        ? emailInput
        : e.currentTarget.querySelector<HTMLInputElement>('[name="password"]');
      requestAnimationFrame(() => firstInvalidInput?.focus());
      return;
    }

    setLoading(true);
    try {
      handleSignedIn(await login(normalizedEmail, password));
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
    <div className="min-h-screen bg-[#FBF9F5] relative flex flex-col justify-center py-6 sm:py-12 px-3 sm:px-6 lg:px-8">

      {/* Mobile-Friendly Top Bar */}
      <header className="w-full max-w-md mx-auto flex items-center justify-between pb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-[#F2B277]/40 text-xs font-semibold text-[#6A2E00] hover:bg-white shadow-2xs transition-all"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#D96C00]" />
          <span>{bilingual("Trang chủ", "Home")}</span>
        </Link>
        <button
          onClick={toggleLang}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-[#F2B277]/40 text-xs font-semibold text-[#6A2E00] hover:bg-white shadow-2xs transition-all cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-[#D96C00]" />
          <span>{isEn ? "Tiếng Việt (VI)" : "English (EN)"}</span>
        </button>
      </header>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center flex flex-col items-center animate-fade-up">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/90 border border-[#F2B277]/50 hover:border-[#D96C00]/60 text-[#6A2E00] text-xs sm:text-sm font-semibold shadow-md hover:scale-105 transition-all group"
        >
          {/* Huy hiệu tròn nền sáng bảo vệ logo đỏ SAM luôn rực rỡ, không bị chìm hay phản bóng nền */}
          <div className="w-6 h-6 rounded-full bg-[#FFF1E6] shadow-xs flex items-center justify-center p-0.5 shrink-0">
            <img src={SAM_LOGO_DATA_URL} alt="Spiritual Advance Ministry" className="w-full h-full object-contain" />
          </div>
          <span className="font-serif font-bold text-[#6A2E00] group-hover:text-[#D96C00] transition-colors">
            Spiritual Advance Ministry
          </span>
        </Link>
      </div>

      <div className="mt-6 sm:mt-8 sm:mx-auto sm:w-full sm:max-w-md animate-scale-in delay-75">
        <div className="bg-white/95 backdrop-blur-xl py-6 px-4 sm:py-8 sm:px-10 rounded-3xl border border-[#F2B277]/50 shadow-2xl space-y-5 text-[#2B1200]">

          <form onSubmit={handleSubmit} noValidate aria-busy={loading} className="space-y-4">
            <TactileInput
              id="login-email"
              name="email"
              variant="default"
              label={bilingual("Địa chỉ Email", "Email Address")}
              type="email"
              pattern=".+@.+\..+"
              autoComplete="email"
              placeholder={bilingual("ten@example.com", "name@example.com")}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError("email");
              }}
              error={fieldErrors.email}
              required
            />

            <TactileInput
              id="login-password"
              name="password"
              variant="default"
              label={bilingual("Mật khẩu", "Password")}
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearFieldError("password");
              }}
              error={fieldErrors.password}
              required
            />

            <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="rounded border-[#F2B277]/60 text-primary-600 focus:ring-primary-500 w-4 h-4 cursor-pointer"
                />
                <span>{bilingual("Ghi nhớ đăng nhập", "Remember me")}</span>
              </label>
              <a href="#" className="font-medium text-[#D96C00] hover:text-[#BA5500] hover:underline">
                {bilingual("Quên mật khẩu?", "Forgot password?")}
              </a>
            </div>

            {formError && <p role="alert" className="text-sm font-medium text-rose-800">{formError}</p>}

            <TactileButton
              type="submit"
              variant="primary"
              size="md"
              disabled={loading}
              className="w-full mt-2 rounded-xl py-2.5 text-sm font-semibold shadow-md cursor-pointer bg-[#D96C00] hover:bg-[#BA5500] text-white"
            >
              <span>
                {loading
                  ? bilingual("Đang đăng nhập...", "Signing in...")
                  : bilingual("Đăng Nhập", "Sign In")}
              </span>
            </TactileButton>
          </form>

          {/* Divider */}
          <div className="relative flex items-center py-0.5">
            <span className="flex-grow border-t border-[#F2B277]/40" />
            <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#9C3F00]/80 font-serif">
              {bilingual("Hoặc tiếp tục với", "Or continue with")}
            </span>
            <span className="flex-grow border-t border-[#F2B277]/40" />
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
