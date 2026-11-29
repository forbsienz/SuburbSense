import { absoluteUrl } from "@/lib/site";
import type { ShareCard, ShareFormat } from "@/lib/share/types";

export async function dataUrlToFile(dataUrl: string, filename: string): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: "image/png" });
}

/** Server-rendered share PNG (reliable on Safari; avoids html-to-image offscreen failures). */
export async function fetchShareCardPng(opts: {
  slug: string;
  card: ShareCard;
  format: ShareFormat;
}): Promise<File> {
  const path = `/area/${opts.slug}/share/${opts.card}/${opts.format}`;
  const res = await fetch(path, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Share image HTTP ${res.status}`);
  }
  const blob = await res.blob();
  return new File([blob], `suburb-sense-${opts.slug}-${opts.card}-${opts.format}.png`, {
    type: "image/png",
  });
}

export function canShareFiles(files: File[]): boolean {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") return false;
  if (typeof navigator.canShare !== "function") return false;
  try {
    return navigator.canShare({ files });
  } catch {
    return false;
  }
}

export type NativeShareResult =
  | { ok: true; mode: "files" | "url" }
  | { ok: false; reason: "aborted" | "unsupported" | "error"; message?: string };

/** Prefer sharing the PNG via the OS sheet (Instagram / Facebook appear there on phones). */
export async function shareSuburbImage(opts: {
  file: File;
  title: string;
  text: string;
  pagePath: string;
}): Promise<NativeShareResult> {
  const url = absoluteUrl(opts.pagePath);
  const files = [opts.file];

  if (canShareFiles(files)) {
    try {
      await navigator.share({
        files,
        title: opts.title,
        text: opts.text,
        url,
      });
      return { ok: true, mode: "files" };
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        return { ok: false, reason: "aborted" };
      }
      // fall through to URL share / unsupported
    }
  }

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: opts.title,
        text: `${opts.text}\n${url}`,
        url,
      });
      return { ok: true, mode: "url" };
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        return { ok: false, reason: "aborted" };
      }
      return {
        ok: false,
        reason: "error",
        message: e instanceof Error ? e.message : "Share failed",
      };
    }
  }

  return { ok: false, reason: "unsupported" };
}

export function openFacebookLinkShare(pagePath: string): void {
  const url = encodeURIComponent(absoluteUrl(pagePath));
  window.open(
    `https://www.facebook.com/sharer/sharer.php?u=${url}`,
    "_blank",
    "noopener,noreferrer,width=600,height=640",
  );
}

/** Share a page URL via the OS sheet (district/region pages without export frames). */
export async function sharePageUrl(opts: {
  title: string;
  text: string;
  pagePath: string;
}): Promise<NativeShareResult> {
  const url = absoluteUrl(opts.pagePath);
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    return { ok: false, reason: "unsupported" };
  }
  try {
    await navigator.share({
      title: opts.title,
      text: `${opts.text}\n${url}`,
      url,
    });
    return { ok: true, mode: "url" };
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") {
      return { ok: false, reason: "aborted" };
    }
    return {
      ok: false,
      reason: "error",
      message: e instanceof Error ? e.message : "Share failed",
    };
  }
}

export async function shareFilesPack(opts: {
  files: File[];
  title: string;
  text: string;
  pagePath: string;
}): Promise<NativeShareResult> {
  const url = absoluteUrl(opts.pagePath);
  if (!canShareFiles(opts.files)) {
    return { ok: false, reason: "unsupported" };
  }
  try {
    await navigator.share({
      files: opts.files,
      title: opts.title,
      text: opts.text,
      url,
    });
    return { ok: true, mode: "files" };
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") {
      return { ok: false, reason: "aborted" };
    }
    return {
      ok: false,
      reason: "error",
      message: e instanceof Error ? e.message : "Share failed",
    };
  }
}
