"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, KeyRound, LoaderCircle, ShieldCheck } from "lucide-react";
import { TactileButton } from "@/components/ui/tactile-button";
import { TactileInput } from "@/components/ui/tactile-input";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";

type PasswordField = "currentPassword" | "newPassword" | "confirmPassword";

export default function ChangePasswordPage() {
  const { bilingual } = useLanguage();
  const { user, changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<PasswordField, string>>>({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const nextErrors: Partial<Record<PasswordField, string>> = {};
    if (!currentPassword) nextErrors.currentPassword = bilingual("Nhập mật khẩu hiện tại.", "Enter your current password.");
    if (newPassword.length < 6) nextErrors.newPassword = bilingual("Mật khẩu mới cần ít nhất 6 ký tự.", "New password must be at least 6 characters.");
    else if (newPassword === currentPassword) nextErrors.newPassword = bilingual("Mật khẩu mới cần khác mật khẩu hiện tại.", "Choose a password different from your current one.");
    if (!confirmPassword || confirmPassword !== newPassword) nextErrors.confirmPassword = bilingual("Mật khẩu xác nhận chưa khớp.", "The passwords do not match.");

    setFieldErrors(nextErrors);
    setError("");
    setSuccess(false);
    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = Object.keys(nextErrors)[0] as PasswordField;
      requestAnimationFrame(() => document.getElementById(`change-${firstInvalid}`)?.focus());
      return;
    }

    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess(true);
    } catch (caught) {
      setError(caught instanceof ApiError
        ? caught.message
        : bilingual("Không thể đổi mật khẩu. Vui lòng thử lại.", "Unable to change your password. Please try again."));
    } finally {
      setSaving(false);
    }
  }

  const usesExternalSignIn = user?.authProvider === "google" || user?.authProvider === "email";

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 pt-5 pb-16 sm:px-8 sm:pt-8">
      <section aria-labelledby="change-password-title" className="rounded-2xl border border-[#dfd5c9] bg-white p-5 shadow-sm shadow-amber-950/5 sm:p-7">
        <div className="flex items-start gap-3 border-b border-[#eee5da] pb-5">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800"><KeyRound aria-hidden="true" className="size-5" /></span>
          <div>
            <h1 id="change-password-title" className="font-scripture text-2xl font-bold text-primary-950">{bilingual("Đổi mật khẩu", "Change password")}</h1>
            <p className="mt-1 text-sm leading-relaxed text-slate-700">{bilingual("Dùng mật khẩu hiện tại để đặt mật khẩu mới cho tài khoản.", "Confirm your current password, then choose a new one.")}</p>
          </div>
        </div>

        {usesExternalSignIn ? (
          <div className="mt-5 rounded-xl border border-amber-200 bg-[#FCFBF8] p-4">
            <p className="flex items-start gap-2 text-sm leading-relaxed text-slate-800"><ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-800" />{bilingual("Tài khoản này đăng nhập qua nhà cung cấp bên ngoài và chưa có mật khẩu riêng để đổi.", "This account signs in through an external provider and has no local password to change.")}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate aria-busy={saving} className="mt-5 space-y-4">
            <TactileInput
              id="change-currentPassword"
              name="currentPassword"
              label={bilingual("Mật khẩu hiện tại", "Current password")}
              type="password"
              autoComplete="current-password"
              disabled={saving}
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value);
                setFieldErrors((current) => ({ ...current, currentPassword: undefined }));
                setError("");
                setSuccess(false);
              }}
              error={fieldErrors.currentPassword}
              required
            />
            <TactileInput
              id="change-newPassword"
              name="newPassword"
              label={bilingual("Mật khẩu mới", "New password")}
              type="password"
              autoComplete="new-password"
              minLength={6}
              hint={bilingual("Ít nhất 6 ký tự", "At least 6 characters")}
              disabled={saving}
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                setFieldErrors((current) => ({ ...current, newPassword: undefined, confirmPassword: undefined }));
                setError("");
                setSuccess(false);
              }}
              error={fieldErrors.newPassword}
              required
            />
            <TactileInput
              id="change-confirmPassword"
              name="confirmPassword"
              label={bilingual("Nhập lại mật khẩu mới", "Confirm new password")}
              type="password"
              autoComplete="new-password"
              disabled={saving}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setFieldErrors((current) => ({ ...current, confirmPassword: undefined }));
                setError("");
                setSuccess(false);
              }}
              error={fieldErrors.confirmPassword}
              required
            />
            {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-relaxed text-rose-900">{error}</p>}
            {success && <p role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-relaxed text-emerald-950"><CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{bilingual("Mật khẩu đã được cập nhật. Bạn vẫn đang đăng nhập.", "Your password has been updated. You are still signed in.")}</p>}
            <TactileButton type="submit" variant="primary" disabled={saving} className="w-full sm:w-auto">
              {saving && <LoaderCircle aria-hidden="true" className="mr-2 size-4 animate-spin" />}
              {saving ? bilingual("Đang lưu…", "Saving…") : bilingual("Cập nhật mật khẩu", "Update password")}
            </TactileButton>
          </form>
        )}
      </section>
    </main>
  );
}
