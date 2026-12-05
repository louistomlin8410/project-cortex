import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { PasscodeGate } from "@/components/layout/PasscodeGate";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Cortex",
    template: "%s · Cortex",
  },
  description: "A local-first personal memory system.",
};

export const viewport: Viewport = {
  themeColor: "#06080b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className="dark">
      <body>
        <PasscodeGate>
          <AppShell>{children}</AppShell>
        </PasscodeGate>
      </body>
    </html>
  );
}
