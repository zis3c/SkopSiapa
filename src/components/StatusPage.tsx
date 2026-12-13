"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Home, RefreshCw } from "lucide-react";

type StatusPageProps = {
  code?: string;
  icon?: React.ReactNode;
  title: string;
  message: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryAction?: "back" | "reload";
  onRetry?: () => void;
};

export default function StatusPage({
  code,
  icon,
  title,
  message,
  primaryHref = "/",
  primaryLabel = "Home",
  secondaryAction,
  onRetry,
}: StatusPageProps) {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-bg px-4 py-8 text-ink antialiased">
      <div className="absolute top-5 left-5 z-20 sm:top-6 sm:left-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 opacity-85 transition-opacity hover:opacity-100"
        >
          <Image
            src="/stem-logo.jpeg"
            alt="SkopSiapa"
            width={22}
            height={22}
            className="h-5.5 w-5.5 rounded-full object-cover"
          />
          <span className="font-logo text-sm font-bold text-ink">SkopSiapa</span>
        </Link>
      </div>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
        <div className="absolute top-1/2 left-1/2 h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-[120px]" />
      </div>

      <div className="modal-enter relative w-full max-w-[380px]">
        <div className="overflow-hidden rounded-3xl border border-line bg-surface/90 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            {icon ? (
              <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl border border-danger/25 bg-danger-soft text-danger">
                {icon}
              </div>
            ) : code ? (
              <div
                className={`font-mono font-bold tracking-tight text-ink ${
                  code.length > 3 ? "text-3xl sm:text-4xl" : "text-5xl sm:text-6xl"
                }`}
              >
                {code}
              </div>
            ) : null}

            <h1 className="mt-3 text-base font-semibold tracking-tight text-ink sm:text-lg">
              {title}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">{message}</p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Link
              href={primaryHref}
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-accent px-4 text-xs font-semibold text-accent-ink shadow-sm transition-all duration-200 hover:opacity-90 active:scale-95 sm:flex-1"
            >
              <Home size={13} />
              <span>{primaryLabel}</span>
            </Link>

            {secondaryAction === "back" && (
              <button
                type="button"
                onClick={() => window.history.back()}
                className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-line bg-subtle/60 px-4 text-xs font-semibold text-ink transition-all duration-200 hover:bg-hover active:scale-95 sm:flex-1"
              >
                <ArrowLeft size={13} />
                <span>Go Back</span>
              </button>
            )}

            {secondaryAction === "reload" && (
              <button
                type="button"
                onClick={() => (onRetry ? onRetry() : window.location.reload())}
                className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-line bg-subtle/60 px-4 text-xs font-semibold text-ink transition-all duration-200 hover:bg-hover active:scale-95 sm:flex-1"
              >
                <RefreshCw size={13} />
                <span>Retry</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
