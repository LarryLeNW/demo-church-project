import { apiFetch } from "./api/client";

export const GSI_SCRIPT_ID = "google-identity-services-script";
export const GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client";
export const ONETAP_SUPPRESSED_KEY = "sam_onetap_suppressed";

export interface GoogleCredentialResponse {
  credential?: string;
  select_by?: string;
}

export interface GooglePromptMomentNotification {
  isDisplayMoment?: () => boolean;
  isDisplayed?: () => boolean;
  isNotDisplayed?: () => boolean;
  getNotDisplayedReason?: () => string;
  isSkippedMoment?: () => boolean;
  getSkippedReason?: () => string;
  isDismissedMoment?: () => boolean;
  getDismissedReason?: () => string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
            use_fedcm_for_prompt?: boolean;
            itp_support?: boolean;
          }) => void;
          prompt: (momentListener?: (notification: GooglePromptMomentNotification) => void) => void;
          cancel: () => void;
          disableAutoSelect: () => void;
        };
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

let scriptPromise: Promise<boolean> | null = null;
let cachedClientId: string | null | undefined;
let configPromise: Promise<string | null> | null = null;

/**
 * Tải script Google Identity Services một lần duy nhất trên toàn ứng dụng.
 */
export function loadGoogleGisScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.google?.accounts) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.getElementById(GSI_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      if (window.google?.accounts) {
        resolve(true);
        return;
      }
      existing.addEventListener("load", () => resolve(Boolean(window.google?.accounts)), { once: true });
      existing.addEventListener("error", () => {
        scriptPromise = null;
        resolve(false);
      }, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.id = GSI_SCRIPT_ID;
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean(window.google?.accounts));
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

/**
 * Lấy Google Client ID từ env frontend hoặc fallback sang endpoint backend `/auth/google/config`.
 */
export async function resolveGoogleClientId(): Promise<string | null> {
  const envClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  if (envClientId) return envClientId;

  if (cachedClientId !== undefined) return cachedClientId;
  if (configPromise) return configPromise;

  configPromise = apiFetch<{ enabled: boolean; clientId: string | null }>("/auth/google/config", {
    auth: false,
  })
    .then((cfg) => {
      cachedClientId = cfg?.enabled && cfg.clientId ? cfg.clientId : null;
      return cachedClientId;
    })
    .catch(() => null)
    .finally(() => {
      configPromise = null;
    });

  return configPromise;
}

/**
 * Mở popup chọn tài khoản Google (OAuth2 Token Client) dùng chung cho cả Header và trang Login/Register.
 */
export function openGoogleAccountPopup(options: {
  clientId: string;
  onToken: (accessToken: string) => Promise<void> | void;
  onError?: (errorMessage?: string) => void;
  onCancel?: () => void;
}) {
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    options.onError?.();
    return;
  }

  const tokenClient = oauth2.initTokenClient({
    client_id: options.clientId,
    scope: "openid email profile",
    callback: async (tokenResponse) => {
      if (tokenResponse.error || !tokenResponse.access_token) {
        options.onError?.(tokenResponse.error_description);
        return;
      }
      await options.onToken(tokenResponse.access_token);
    },
    error_callback: () => {
      options.onCancel?.();
    },
  });

  tokenClient.requestAccessToken({ prompt: "select_account" });
}
