"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getPostSignInPath, useAuth, type User } from "@/lib/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { SAM_LOGO_DATA_URL } from "@/lib/sam-logo";
import { TactileInput } from "@/components/ui/tactile-input";
import { TactileButton } from "@/components/ui/tactile-button";
import { ApiError } from "@/lib/api/client";
import { ArrowLeft, ArrowRight, Globe } from "lucide-react";

type RegisterField = "username" | "password";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const { toggleLang, bilingual, isEn } = useLanguage();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<RegisterField, string>>>({});
  const [formError, setFormError] = useState("");

  const handleSignedIn = (user: User) => router.replace(getPostSignInPath(user.role));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    const normalizedUsername = username.trim();
    const nextErrors: Partial<Record<RegisterField, string>> = {};
    if (normalizedUsername.length < 3 || normalizedUsername.length > 50 || !/^[a-zA-Z0-9._-]+$/.test(normalizedUsername)) {
      nextErrors.username = bilingual(
        "Tên đăng nhập cần từ 3–50 ký tự: chữ, số, dấu chấm, gạch ngang hoặc gạch dưới.",
        "Use 3–50 characters: letters, numbers, dots, hyphens, or underscores.",
      );
    }
    if (password.length < 6) {
      nextErrors.password = bilingual("Mật khẩu cần ít nhất 6 ký tự.", "Password must be at least 6 characters.");
    }
    setFieldErrors(nextErrors);
    setFormError("");
    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = Object.keys(nextErrors)[0] as RegisterField;
      requestAnimationFrame(() => document.getElementById(`register-${firstInvalid}`)?.focus());
      return;
    }

    setLoading(true);
    try {
      handleSignedIn(await register({ username: normalizedUsername, password }));
    } catch (error) {
      setFormError(error instanceof ApiError
        ? error.message
        : bilingual("Không thể tạo tài khoản. Vui lòng thử lại.", "Unable to create the account. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center bg-[#FBF9F5] px-4 py-5 text-[#2B1200] sm:px-6 sm:py-8 lg:px-8">
      <header className="mx-auto flex w-full max-w-md items-center justify-between pb-3">
        <Link href="/" className="inline-flex min-h-12 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-[#6A2E00] transition-colors hover:text-[#9C3F00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96C00]">
          <ArrowLeft aria-hidden="true" className="size-4 text-[#D96C00]" />
          <span>{bilingual("Trang chủ", "Home")}</span>
        </Link>
        <button onClick={toggleLang} type="button" aria-label={isEn ? "Switch language to Vietnamese" : "Chuyển ngôn ngữ sang tiếng Anh"} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#EAD9C7] bg-white/80 px-3 text-sm font-semibold text-[#6A2E00] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96C00]">
          <Globe aria-hidden="true" className="size-3.5 text-[#D96C00]" />
          <span>{isEn ? "VI" : "EN"}</span>
        </button>
      </header>

      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-2 text-center">
        <Link href="/" className="inline-flex items-center gap-3 rounded-xl px-3 py-2 text-[#6A2E00] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D96C00]">
          <span className="grid size-9 place-items-center rounded-lg bg-white p-1 ring-1 ring-[#EAD9C7]"><img src={SAM_LOGO_DATA_URL} alt="" className="size-full object-contain" /></span>
          <span className="font-serif text-base font-bold">Spiritual Advance Ministry</span>
        </Link>
        <h1 className="mt-2 font-scripture text-2xl font-semibold tracking-tight text-[#2B1200]">{bilingual("Tạo tài khoản", "Create account")}</h1>
        <p className="max-w-sm text-sm leading-5 text-slate-700">{bilingual("Đăng ký bằng tên đăng nhập và mật khẩu.", "Register with a username and password.")}</p>
      </div>

      <div className="mx-auto mt-4 w-full max-w-md sm:mt-5">
        <div className="space-y-4 rounded-xl border border-[#EAD9C7] bg-white px-4 py-5 text-[#2B1200] shadow-md shadow-amber-950/5 sm:px-6 sm:py-6">
          <form onSubmit={handleSubmit} noValidate aria-busy={loading} className="space-y-3">
            <TactileInput
              id="register-username"
              name="username"
              variant="default"
              label={bilingual("Tên đăng nhập", "Username")}
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              disabled={loading}
              placeholder="nguyenvana"
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                setFieldErrors((current) => ({ ...current, username: undefined }));
                setFormError("");
              }}
              error={fieldErrors.username}
              required
            />
            <TactileInput
              id="register-password"
              name="password"
              variant="default"
              label={bilingual("Mật khẩu", "Password")}
              type="password"
              autoComplete="new-password"
              minLength={6}
              disabled={loading}
              placeholder="••••••••"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setFieldErrors((current) => ({ ...current, password: undefined }));
                setFormError("");
              }}
              error={fieldErrors.password}
              required
            />
            {formError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-900">{formError}</p>}
            <TactileButton type="submit" variant="primary" size="md" disabled={loading} className="w-full">
              {loading ? bilingual("Đang tạo tài khoản…", "Creating account…") : bilingual("Đăng ký", "Register")}
            </TactileButton>
          </form>

          <p className="pt-1 text-center text-sm text-slate-700">
            <span>{bilingual("Đã có tài khoản? ", "Already have an account? ")}</span>
            <Link href="/login" className="inline-flex min-h-12 items-center gap-1 font-semibold text-[#9C3F00] underline underline-offset-4 hover:text-[#6A2E00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96C00]">
              <span>{bilingual("Đăng nhập", "Sign in")}</span>
              <ArrowRight aria-hidden="true" className="size-3" />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
