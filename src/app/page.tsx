"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Redirect to /brain. Done client-side (not a meta refresh) so it doesn't
 * reload the page and ask for the passcode a second time. The router applies
 * the basePath, so this works under GitHub Pages' /project-cortex/ too.
 */
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/brain/");
  }, [router]);

  return (
    <div className="flex h-full items-center justify-center text-sm text-ink-muted">
      <Link href="/brain/" className="hover:text-accent">
        Opening your brain…
      </Link>
    </div>
  );
}
