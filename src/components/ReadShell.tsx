"use client";

import { useEffect, useRef, useState } from "react";
import { BibleReader } from "@/components/BibleReader";
import { apiGetChapter } from "@/lib/browser-api";
import {
  READ_NAV_EVENT,
  isReadShell,
  shellNavigate,
  stripBase,
} from "@/lib/read-nav";
import { withBase } from "@/lib/site";
import type { BibleVerse, BibleVersion } from "@/lib/types";

type BookMeta = { book: string; slug: string; chapters: number };

type Loaded = {
  version: string;
  slug: string;
  book: string;
  chapter: number;
  verses: BibleVerse[];
};

type Props = {
  versions: BibleVersion[];
  books: BookMeta[];
};

type Resolved =
  | { kind: "chapter"; version: string; slug: string; chapter: number }
  | { kind: "redirect"; href: string }
  | { kind: "missing" };

function resolve(
  pathname: string,
  search: string,
  versions: BibleVersion[],
  books: BookMeta[],
): Resolved {
  const path = stripBase(pathname).replace(/\/+$/, "");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  const fallbackVersion = versions[0]?.id ?? "kjv";
  const fallbackBook =
    books.find((b) => b.slug === "john")?.slug ?? books[0]?.slug ?? "john";

  if (parts[0] !== "read") return { kind: "missing" };

  // /read → a sensible starting chapter
  if (parts.length === 1) {
    return { kind: "redirect", href: `/read/${fallbackVersion}/${fallbackBook}/1` };
  }

  // /read/:slug/:chapter → /read/kjv/:slug/:chapter (matches the server redirect)
  if (parts.length === 3 && books.some((b) => b.slug === parts[1])) {
    return {
      kind: "redirect",
      href: `/read/${fallbackVersion}/${parts[1]}/${parts[2]}${search}`,
    };
  }

  if (parts.length !== 4) return { kind: "missing" };
  const [, version, slug, chapterRaw] = parts;
  const chapter = Number.parseInt(chapterRaw, 10);
  const meta = books.find((b) => b.slug === slug);
  if (
    !versions.some((v) => v.id === version) ||
    !meta ||
    !Number.isFinite(chapter) ||
    chapter < 1 ||
    chapter > meta.chapters
  ) {
    return { kind: "missing" };
  }
  return { kind: "chapter", version, slug, chapter };
}

/**
 * The one page that serves every /read/:version/:slug/:chapter URL in the
 * single-page reader build. See src/lib/read-nav.ts.
 */
export function ReadShell({ versions, books }: Props) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [missing, setMissing] = useState(false);
  const currentKey = useRef<string | null>(null);

  useEffect(() => {
    // Outside the single-page build, /read only bounces to a real chapter page.
    if (!isReadShell()) {
      const target = resolve("/read", "", versions, books);
      if (target.kind === "redirect") window.location.replace(withBase(target.href));
      return;
    }

    let controller: AbortController | null = null;

    function sync() {
      const target = resolve(
        window.location.pathname,
        window.location.search,
        versions,
        books,
      );
      if (target.kind === "redirect") {
        shellNavigate(target.href, true);
        return;
      }
      if (target.kind === "missing") {
        controller?.abort();
        currentKey.current = null;
        setMissing(true);
        return;
      }

      const key = `${target.version}/${target.slug}/${target.chapter}`;
      // Only the ?verse= (or plan) query changed: BibleReader reads it itself.
      if (key === currentKey.current) return;
      currentKey.current = key;

      controller?.abort();
      const own = new AbortController();
      controller = own;
      apiGetChapter(target.version, target.slug, target.chapter, own.signal)
        .then((ch) => {
          if (own.signal.aborted) return;
          setMissing(false);
          setLoaded({
            version: target.version,
            slug: ch.slug,
            book: ch.book,
            chapter: ch.chapter,
            verses: ch.verses,
          });
          if (!new URLSearchParams(window.location.search).has("verse")) {
            window.scrollTo(0, 0);
          }
        })
        .catch(() => {
          if (own.signal.aborted) return;
          currentKey.current = null;
          setMissing(true);
        });
    }

    // Keep in-app links to other chapters inside the shell.
    function onClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      const path = stripBase(url.pathname);
      if (!path.startsWith("/read/")) return;
      event.preventDefault();
      event.stopPropagation();
      shellNavigate(`${path}${url.search}${url.hash}`);
    }

    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener(READ_NAV_EVENT, sync);
    document.addEventListener("click", onClick, true);
    return () => {
      controller?.abort();
      window.removeEventListener("popstate", sync);
      window.removeEventListener(READ_NAV_EVENT, sync);
      document.removeEventListener("click", onClick, true);
    };
  }, [versions, books]);

  if (missing) {
    return (
      <main className="reader-shell">
        <p style={{ padding: "4rem 1.5rem", textAlign: "center" }}>
          That chapter could not be found.{" "}
          <a href={withBase("/")}>Back to Living Word</a>
        </p>
      </main>
    );
  }

  if (!loaded) return <main className="reader-shell" aria-busy="true" />;

  const meta = books.find((b) => b.slug === loaded.slug);
  return (
    <BibleReader
      key={`${loaded.version}/${loaded.slug}/${loaded.chapter}`}
      version={loaded.version}
      versions={versions}
      book={loaded.book}
      slug={loaded.slug}
      chapter={loaded.chapter}
      verses={loaded.verses}
      chapterCount={meta?.chapters ?? loaded.chapter}
      books={books}
      copyrightNotice={null}
    />
  );
}
