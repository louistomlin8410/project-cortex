import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { PasscodeGate } from "@/components/layout/PasscodeGate";
import { THEME_COLOR, THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Cortex",
    template: "%s · Cortex",
  },
  description: "A local-first personal memory system.",
};

export const viewport: Viewport = {
  // Follows the device setting on load; ThemeToggle updates it when switched by hand.
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: THEME_COLOR.dark },
    { media: "(prefers-color-scheme: light)", color: THEME_COLOR.light },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // data-theme is set by THEME_SCRIPT before paint, so the DOM may differ from this default.
    <html lang="en-GB" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <PasscodeGate>
          <AppShell>{children}</AppShell>
        </PasscodeGate>
      </body>
    </html>
  );
}
