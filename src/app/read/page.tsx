import { Suspense } from "react";
import { ReadShell } from "@/components/ReadShell";
import { getCatalog, getVersions } from "@/lib/content";

/**
 * /read — in the single-page reader build this is the one page that serves
 * every chapter URL (the host rewrites /read/* here). Elsewhere it forwards
 * to a starting chapter.
 */
export default function ReadIndexPage() {
  const catalog = getCatalog();
  return (
    <Suspense fallback={<main className="reader-shell" aria-busy="true" />}>
      <ReadShell
        versions={getVersions()}
        books={catalog.books.map((b) => ({
          book: b.book,
          slug: b.slug,
          chapters: b.chapters,
        }))}
      />
    </Suspense>
  );
}
