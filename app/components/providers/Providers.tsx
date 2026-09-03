"use client";

import { ThemeProvider } from "next-themes";

import { AppProvider } from "@/app/context/AppContext";
import { AuthProvider } from "@/app/context/AuthContext";
import { MeetingProvider } from "@/app/context/MeetingContext";
import { RealtimeProvider } from "@/app/context/RealtimeContext";
import { ToastProvider } from "@/app/components/ui/Toast";
import { ThemeSync } from "@/app/components/providers/ThemeSync";
import { NavigationTracker } from "@/app/components/providers/NavigationTracker";
import { AuthGate } from "@/app/components/providers/AuthGate";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      <AuthProvider>
        <ThemeSync />
        <NavigationTracker />
        <AuthGate>
        <AppProvider>
          <MeetingProvider>
        <ToastProvider>
          <RealtimeProvider>{children}</RealtimeProvider>
        </ToastProvider>
          </MeetingProvider>
        </AppProvider>
        </AuthGate>
      </AuthProvider>
    </ThemeProvider>
  );
}
