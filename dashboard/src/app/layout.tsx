import type { Metadata } from "next";

import { ToastProvider } from "@/components/feedback/toast-provider";
import { MotionProvider } from "@/components/motion/motion-provider";

import "./globals.css";

export const metadata: Metadata = {
  title: "A-Triage",
  description: "Acoustic triage research platform"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas text-fg antialiased">
        <MotionProvider>
          <ToastProvider>{children}</ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}