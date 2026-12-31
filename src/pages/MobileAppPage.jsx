import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  QrCode,
  Smartphone,
  ExternalLink,
  Copy,
  Check,
  Sun,
  Moon,
} from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import toast from "react-hot-toast";

const APK_BUILD_URL =
  "https://expo.dev/accounts/dummy_dummy_by_raj/projects/notemaster-mobile/builds/81c31ef8-ba7a-4a55-9fad-ddf993693c1d";

export default function MobileAppPage() {
  const [copied, setCopied] = useState(false);
  const { isDark, toggleTheme } = useTheme();

  const handleCopyLink = () => {
    navigator.clipboard.writeText(APK_BUILD_URL);
    setCopied(true);
    toast.success("Download link copied!");
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--bg-base)", color: "var(--text-primary)" }}
    >
      <header
        className="sticky top-0 backdrop-blur-md transition-colors"
        style={{
          zIndex: "var(--z-topbar)",
          background: "var(--topbar-bg)",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-[52px] flex items-center justify-between gap-3">
          <Link to="/app" className="btn-ghost inline-flex items-center gap-1.5 text-xs">
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </Link>

          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="NoteMaster" className="w-6 h-6 rounded object-cover" />
            <span className="font-bold text-sm hidden sm:inline" style={{ color: "var(--text-primary)" }}>
              NoteMaster Mobile
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 rounded-md hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: "var(--text-secondary)" }}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <a
              href={APK_BUILD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary text-xs inline-flex items-center gap-1.5 px-3 py-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download APK</span>
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="badge badge-primary mb-4 px-2.5 py-1 text-xs">
            Android Release · v1.0.0
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
            NoteMaster in Your Pocket
          </h1>
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Access all your notes, spaces, and interview Q&As on Android with cloud sync.
          </p>
        </div>

        <div className="card p-6 sm:p-9 mb-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-5 flex flex-col items-center text-center">
              <div
                className="p-3.5 rounded-lg"
                style={{
                  background: "#FFFFFF",
                  border: "1px solid var(--border-default)",
                }}
              >
                <img
                  src="/notemaster-qr.png"
                  alt="Scan QR code to download NoteMaster Android APK"
                  className="w-48 h-48 sm:w-52 sm:h-52 object-contain"
                />
              </div>
              <div
                className="flex items-center gap-1.5 mt-3 text-xs font-semibold"
                style={{ color: "var(--accent)" }}
              >
                <QrCode className="w-4 h-4" />
                <span>Scan with your phone camera</span>
              </div>
            </div>

            <div className="md:col-span-7 flex flex-col justify-center">
              <div className="flex items-center gap-2 mb-2.5">
                <span className="badge badge-success">Ready to Install</span>
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Android APK · Build #2
                </span>
              </div>

              <h2 className="text-2xl font-bold tracking-tight mb-2.5">
                NoteMaster Android APK
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed mb-6" style={{ color: "var(--text-secondary)" }}>
                Built for smooth reading on mobile — responsive markdown tables, multi-level folder browsing, syntax code copying, and Android back navigation.
              </p>

              <div className="flex flex-col sm:flex-row gap-2.5 mb-6">
                <a
                  href={APK_BUILD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary inline-flex items-center justify-center gap-2 py-2.5 px-5 text-sm font-semibold"
                >
                  <Download className="w-4 h-4" />
                  <span>Download APK</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="btn-secondary inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-medium"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" style={{ color: "var(--success)" }} />
                      <span style={{ color: "var(--success)" }}>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" style={{ color: "var(--text-muted)" }} />
                      <span>Copy link</span>
                    </>
                  )}
                </button>
              </div>

              <div
                className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4"
                style={{ borderTop: "1px solid var(--border-subtle)" }}
              >
                {[
                  { label: "Version", value: "1.0.0 (Build 2)" },
                  { label: "OS", value: "Android 8.0+" },
                  { label: "Size", value: "~64 MB" },
                  { label: "License", value: "Free", highlight: true },
                ].map((stat) => (
                  <div key={stat.label}>
                    <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                      {stat.label}
                    </div>
                    <div
                      className="text-xs font-bold mt-0.5 tabular-nums"
                      style={{ color: stat.highlight ? "var(--success)" : "var(--text-primary)" }}
                    >
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div
          className="rounded-lg p-6 sm:p-8"
          style={{
            background: "var(--bg-sunken)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <div className="flex items-center gap-2 mb-5">
            <Smartphone className="w-4 h-4" style={{ color: "var(--accent)" }} />
            <h3 className="text-base font-bold">How to Install on Android</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                n: "1",
                title: "Download the APK",
                desc: "Scan the QR code with your phone or tap Download APK to save the file.",
              },
              {
                n: "2",
                title: "Allow Unknown Sources",
                desc: 'If prompted, open Settings and enable "Allow from this source".',
              },
              {
                n: "3",
                title: "Install & Sign In",
                desc: "Tap Install, open NoteMaster, and sign in with your existing account.",
              },
            ].map((step) => (
              <div key={step.n} className="flex gap-3">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0"
                  style={{
                    background: "var(--accent)",
                    color: "var(--btn-primary-text)",
                  }}
                >
                  {step.n}
                </div>
                <div>
                  <h4 className="text-sm font-semibold mb-1" style={{ color: "var(--text-primary)" }}>
                    {step.title}
                  </h4>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
