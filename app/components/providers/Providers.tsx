"use client";

import { ThemeProvider } from "next-themes";

import { AppProvider } from "@/app/context/AppContext";
import { AuthProvider } from "@/app/context/AuthContext";
import { MeetingProvider } from "@/app/context/MeetingContext";
import { RealtimeProvider } from "@/app/context/RealtimeContext";
import { ActiveMeetingProvider } from "@/app/context/ActiveMeetingContext";
import { ToastProvider } from "@/app/components/ui/Toast";
import { ThemeSync } from "@/app/components/providers/ThemeSync";
import { LanguageSync } from "@/app/components/providers/LanguageSync";
import { NavigationTracker } from "@/app/components/providers/NavigationTracker";
import { AuthGate } from "@/app/components/providers/AuthGate";
import FloatingDirectChat from "@/app/components/chat/FloatingDirectChat";
import PersistentMeetingRoom from "@/app/components/meetingRoom/PersistentMeetingRoom";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      <AuthProvider>
        <ActiveMeetingProvider>
        <ThemeSync />
        <LanguageSync />
        <NavigationTracker />
        <AuthGate>
        <AppProvider>
          <MeetingProvider>
        <ToastProvider>
          <RealtimeProvider>
            {children}
            <FloatingDirectChat />
            <PersistentMeetingRoom />
          </RealtimeProvider>
        </ToastProvider>
          </MeetingProvider>
        </AppProvider>
        </AuthGate>
        </ActiveMeetingProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
