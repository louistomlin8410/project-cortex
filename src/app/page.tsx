import Link from "next/link";

/**
 * Static-export friendly redirect to /brain. A relative meta refresh works
 * under any basePath (e.g. GitHub Pages' /project-cortex/) without JavaScript.
 */
export default function Home() {
  return (
    <>
      <meta httpEquiv="refresh" content="0; url=brain/" />
      <div className="flex h-full items-center justify-center text-sm text-ink-muted">
        <Link href="/brain" className="hover:text-accent">
          Opening your brain…
        </Link>
      </div>
    </>
  );
}
