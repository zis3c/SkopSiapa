"use client";

import StatusPage from "@/components/StatusPage";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <StatusPage
      code="500"
      title="Application error"
      message="SkopSiapa encountered an unexpected error while loading this view. Retry, or return to the home page."
      primaryLabel="Home"
      secondaryAction="reload"
      onRetry={reset}
    />
  );
}
