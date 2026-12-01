"use client";

import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { apiFetch, ApiError } from "@/lib/api/client";

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: {
              access_token?: string;
              error?: string;
              error_description?: string;
            }) => void;
            error_callback?: (error: { type?: string; message?: string }) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
        };
      };
    };
  }
}

interface GoogleSignInButtonProps {
  disabled?: boolean;
  labelVi?: string;
  labelEn?: string;
  onSuccess?: () => void;
  onError?: (message: string) => void;
}

const GSI_SCRIPT_ID = "google-identity-services-script";

export function GoogleSignInButton({
  disabled = false,
  labelVi = "Tiếp tục với Google",
  labelEn = "Continue with Google",
  onSuccess,
  onError,
}: GoogleSignInButtonProps) {
  const { loginWithGoogle } = useAuth();
  const { bilingual } = useLanguage();

  const [clientId, setClientId] = useState<string | null>(
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || null,
  );
  const [scriptReady, setScriptReady] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Nạp Client ID từ backend config nếu frontend chưa khai báo biến NEXT_PUBLIC_GOOGLE_CLIENT_ID
  useEffect(() => {
    if (clientId) return;
    let active = true;

    apiFetch<{ enabled: boolean; clientId: string | null }>("/auth/google/config", {
      auth: false,
    })
      .then((cfg) => {
        if (active && cfg?.enabled && cfg.clientId) {
          setClientId(cfg.clientId);
        }
      })
      .catch(() => {
        // Bỏ qua nếu backend chưa khởi động
      });

    return () => {
      active = false;
    };
  }, [clientId]);

  // Nạp Google Identity Services script khi có clientId hoặc sẵn sàng mở popup
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.google?.accounts?.oauth2) {
      setScriptReady(true);
      return;
    }

    const existing = document.getElementById(GSI_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      const handleLoad = () => setScriptReady(true);
      existing.addEventListener("load", handleLoad);
      return () => existing.removeEventListener("load", handleLoad);
    }

    const script = document.createElement("script");
    script.id = GSI_SCRIPT_ID;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => setScriptReady(true);
    document.head.appendChild(script);
  }, []);

  const handleGoogleClick = () => {
    if (disabled || isAuthenticating) return;

    if (!clientId) {
      onError?.(
        bilingual(
          "Chưa cấu hình Google Client ID. Vui lòng thiết lập GOOGLE_CLIENT_ID và NEXT_PUBLIC_GOOGLE_CLIENT_ID trong tệp .env.",
          "Google Client ID is not configured. Please set GOOGLE_CLIENT_ID and NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env.",
        ),
      );
      return;
    }

    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      onError?.(
        bilingual(
          "Không thể tải dịch vụ xác thực Google. Vui lòng kiểm tra kết nối mạng hoặc trình chặn quảng cáo.",
          "Unable to load Google Identity Services. Please check your network or ad blocker.",
        ),
      );
      return;
    }

    setIsAuthenticating(true);
    onError?.("");

    try {
      const tokenClient = oauth2.initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        callback: async (tokenResponse) => {
          if (tokenResponse.error || !tokenResponse.access_token) {
            setIsAuthenticating(false);
            onError?.(
              tokenResponse.error_description ||
                bilingual(
                  "Đăng nhập Google bị hủy hoặc không thành công.",
                  "Google sign-in was cancelled or failed.",
                ),
            );
            return;
          }

          try {
            await loginWithGoogle({ accessToken: tokenResponse.access_token });
            onSuccess?.();
          } catch (err) {
            if (err instanceof ApiError) {
              onError?.(err.message);
            } else {
              onError?.(
                bilingual(
                  "Xác thực tài khoản Google thất bại. Vui lòng thử lại.",
                  "Google account verification failed. Please try again.",
                ),
              );
            }
          } finally {
            setIsAuthenticating(false);
          }
        },
        error_callback: () => {
          setIsAuthenticating(false);
        },
      });

      tokenClient.requestAccessToken({ prompt: "select_account" });
    } catch {
      setIsAuthenticating(false);
      onError?.(
        bilingual(
          "Không thể mở cửa sổ đăng nhập Google. Vui lòng cho phép popup và thử lại.",
          "Could not open Google sign-in popup. Please allow popups and try again.",
        ),
      );
    }
  };

  return (
    <button
      type="button"
      onClick={handleGoogleClick}
      disabled={disabled || isAuthenticating || (!scriptReady && Boolean(clientId))}
      className="w-full py-2.5 px-4 rounded-xl bg-[#FFFDF9] hover:bg-[#FFF5ED] border border-[#F2B277]/70 hover:border-[#D96C00]/70 text-[#6A2E00] text-sm font-semibold shadow-2xs transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed min-h-[46px]"
    >
      {isAuthenticating ? (
        <Loader2 className="w-4 h-4 text-[#D96C00] animate-spin shrink-0" />
      ) : (
        <svg
          className="w-[18px] h-[18px] shrink-0"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
      )}
      <span className="font-serif font-bold text-[#6A2E00]">
        {isAuthenticating
          ? bilingual("Đang xác thực Google...", "Signing in with Google...")
          : bilingual(labelVi, labelEn)}
      </span>
    </button>
  );
}
