"use client";

import React from "react";
import { AuthProvider } from "@/lib/auth-context";
import { LanguageProvider } from "@/lib/i18n/language-context";
import { PopupProvider } from "@/components/ui/popup-provider";
import { ScrollToTop } from "@/components/ui/scroll-to-top";
import { TrafficTracker } from "@/components/traffic-tracker";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <AuthProvider>
        <PopupProvider>
          {children}
          <ScrollToTop />
          <TrafficTracker />
        </PopupProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
