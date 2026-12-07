"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { apiFetch } from "@/lib/api/client";
import { useAuth } from "@/lib/auth-context";
import { PUBLIC_TRAFFIC_PAGES } from "@/lib/api/traffic";

const SESSION_KEY = "sam.traffic-session";
const SESSION_GAP_MS = 30 * 60 * 1_000;
const ACTIVITY_INTERVAL_MS = 15_000;
const IDLE_AFTER_MS = 60_000;
const INPUT_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

interface TrafficSession {
  id: string;
  lastViewAt: number;
}

function isWebsitePreview() {
  return window.parent !== window && new URLSearchParams(window.location.search).has("websitePreview");
}

function readSession(): TrafficSession | null {
  try {
    const data: Partial<TrafficSession> | null = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null");
    if (typeof data?.id === "string" && typeof data.lastViewAt === "number") {
      return { id: data.id, lastViewAt: data.lastViewAt };
    }
  } catch {
    // Recording can continue in memory when session storage is unavailable.
  }
  return null;
}

export function TrafficTracker() {
  const pathname = usePathname();
  const { user } = useAuth();
  const userId = user?.id;
  const session = useRef<TrafficSession | null>(null);
  const view = useRef<{ pathname: string; sent: boolean } | null>(null);

  useEffect(() => {
    if (!pathname || isWebsitePreview()) return;
    if (view.current?.pathname !== pathname) view.current = { pathname, sent: false };
    const current = view.current;
    if (!Object.hasOwn(PUBLIC_TRAFFIC_PAGES, pathname)) return;

    const recordView = () => {
      if (current.sent || document.visibilityState !== "visible" || !crypto.randomUUID) return;
      current.sent = true;
      const now = Date.now();
      const previous = session.current ?? readSession();
      const sessionId = previous && now - previous.lastViewAt < SESSION_GAP_MS
        ? previous.id
        : crypto.randomUUID();

      session.current = { id: sessionId, lastViewAt: now };
      try {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(session.current));
      } catch {
        // In-memory fallback for this page load.
      }
      void apiFetch("/analytics/traffic/page-view", {
        method: "POST",
        auth: false,
        body: { id: crypto.randomUUID(), sessionId, path: pathname },
      }).catch(() => {});
    };

    recordView();
    document.addEventListener("visibilitychange", recordView);
    return () => document.removeEventListener("visibilitychange", recordView);
  }, [pathname]);

  useEffect(() => {
    if (!userId || isWebsitePreview()) return;

    const controller = new AbortController();
    let lastInputAt = -Infinity;
    let nextReportAt = Infinity;
    const foreground = () => document.visibilityState === "visible" && document.hasFocus();

    const markInput = () => {
      if (!foreground()) return;
      const now = performance.now();
      if (now - lastInputAt >= IDLE_AFTER_MS) nextReportAt = now + ACTIVITY_INTERVAL_MS;
      lastInputAt = now;
    };

    const pause = () => {
      lastInputAt = -Infinity;
      nextReportAt = Infinity;
    };

    const report = () => {
      const now = performance.now();
      if (!foreground() || now - lastInputAt >= IDLE_AFTER_MS || now < nextReportAt) return;
      nextReportAt = now + ACTIVITY_INTERVAL_MS;
      void apiFetch("/analytics/traffic/activity", {
        method: "POST",
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]),
      }).catch(() => {});
    };

    for (const event of INPUT_EVENTS) window.addEventListener(event, markInput, { passive: true });
    window.addEventListener("blur", pause);
    window.addEventListener("pagehide", pause);
    document.addEventListener("visibilitychange", pause);
    const timer = window.setInterval(report, 5_000);

    return () => {
      controller.abort();
      window.clearInterval(timer);
      for (const event of INPUT_EVENTS) window.removeEventListener(event, markInput);
      window.removeEventListener("blur", pause);
      window.removeEventListener("pagehide", pause);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [userId]);

  return null;
}
