"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import {
  loadGoogleGisScript,
  ONETAP_SUPPRESSED_KEY,
  resolveGoogleClientId,
} from "@/lib/google-gis";

/**
 * Tự động kiểm tra trạng thái chưa đăng nhập và hiển thị Google One Tap popup
 * góc trên bên phải để người dùng chọn tài khoản Google đăng nhập nhanh ngay tại trang hiện tại.
 */
export function GoogleOneTap() {
  const { user, isLoading, loginWithGoogle } = useAuth();
  const pathname = usePathname();

  const loginRef = useRef(loginWithGoogle);
  loginRef.current = loginWithGoogle;

  const initializedClientIdRef = useRef<string | null>(null);
  const promptedInVisitRef = useRef(false);

  useEffect(() => {
    if (isLoading || user) {
      if (user) {
        try {
          window.google?.accounts?.id?.cancel();
        } catch {
          // Ignore cancel errors if GIS isn't initialized yet
        }
      }
      return;
    }

    // Không cần tự bật One Tap nếu đang ở màn hình auth chuyên dụng hoặc dashboard
    if (
      pathname.startsWith("/login") ||
      pathname.startsWith("/register") ||
      pathname.startsWith("/dashboard")
    ) {
      return;
    }

    // Tôn trọng thao tác tắt popup trong phiên hiện tại
    try {
      if (window.sessionStorage.getItem(ONETAP_SUPPRESSED_KEY) === "1") {
        return;
      }
    } catch {
      // Ignore storage restriction
    }

    if (promptedInVisitRef.current) return;

    let cancelled = false;

    const triggerOneTap = async () => {
      const [clientId, scriptLoaded] = await Promise.all([
        resolveGoogleClientId(),
        loadGoogleGisScript(),
      ]);

      if (cancelled || !clientId || !scriptLoaded) return;
      const gsiId = window.google?.accounts?.id;
      if (!gsiId) return;

      if (initializedClientIdRef.current !== clientId) {
        gsiId.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response.credential) return;
            try {
              await loginRef.current({ idToken: response.credential });
            } catch {
              // Silent failure inside One Tap; user can retry via Header/Login button
            }
          },
          // false = luôn hiện danh sách cho người dùng chọn tài khoản Google nào muốn đăng nhập
          auto_select: false,
          cancel_on_tap_outside: false,
          use_fedcm_for_prompt: true,
          itp_support: true,
        });
        initializedClientIdRef.current = clientId;
      }

      promptedInVisitRef.current = true;

      gsiId.prompt((notification) => {
        if (notification.isDismissedMoment?.() || notification.isSkippedMoment?.()) {
          const reason =
            notification.getDismissedReason?.() || notification.getSkippedReason?.();
          if (reason === "user_cancel" || reason === "tap_outside") {
            try {
              window.sessionStorage.setItem(ONETAP_SUPPRESSED_KEY, "1");
            } catch {
              // Ignore
            }
          }
        }
      });
    };

    const timer = window.setTimeout(() => {
      void triggerOneTap();
    }, 600);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isLoading, user, pathname]);

  return null;
}
