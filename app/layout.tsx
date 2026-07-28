import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Onboarding Skeleton",
  description: "Lean, AI-friendly hello-world skeleton — runnable locally, deployable to Vercel.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif",
          background: "#0b0d12",
          color: "#e6e8ee",
        }}
      >
        {children}
      </body>
    </html>
  );
}
