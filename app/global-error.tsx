"use client";

import { useEffect } from "react";

/**
 * Last-resort error boundary. It replaces the root layout when that layout
 * itself throws, so it renders its own <html>/<body> with inline styles
 * (the global stylesheet may not have loaded).
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[pixelmart] global error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F6F4EE",
          color: "#151515",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: 520,
            width: "100%",
            background: "#FFFFFF",
            border: "1px solid #151515",
            borderRadius: 16,
            boxShadow: "5px 5px 0 0 #151515",
            padding: "36px 28px",
            textAlign: "center",
          }}
        >
          <div style={{ display: "inline-flex", gap: 4, marginBottom: 18 }} aria-hidden="true">
            <span style={{ width: 12, height: 12, background: "#2B2AD6" }} />
            <span style={{ width: 12, height: 12, background: "#D9F24B", border: "1px solid #151515" }} />
            <span style={{ width: 12, height: 12, background: "#151515" }} />
          </div>
          <p
            style={{
              margin: 0,
              fontFamily: "ui-monospace, Consolas, monospace",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "#C4320A",
            }}
          >
            PixelMart is temporarily unavailable
          </p>
          <h1 style={{ margin: "10px 0 0", fontSize: 28, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
            The app couldn&apos;t start this page.
          </h1>
          <p style={{ margin: "12px auto 0", maxWidth: 400, fontSize: 15, lineHeight: 1.6, color: "#5B5953" }}>
            A critical error interrupted the application shell. Reload the page to try again — your account and
            purchases are unaffected.
          </p>
          <div style={{ marginTop: 24, display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                cursor: "pointer",
                border: "1px solid #151515",
                borderRadius: 10,
                background: "#2B2AD6",
                color: "#FFFFFF",
                fontWeight: 600,
                fontSize: 15,
                padding: "11px 22px",
                boxShadow: "3px 3px 0 0 #151515",
              }}
            >
              Try again
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                border: "1px solid #151515",
                borderRadius: 10,
                background: "#FFFFFF",
                color: "#151515",
                fontWeight: 600,
                fontSize: 15,
                padding: "11px 22px",
                textDecoration: "none",
                boxShadow: "3px 3px 0 0 #151515",
              }}
            >
              Back to home
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
