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
  const pngBlob =
    blob.type === "image/png" ? blob : new Blob([blob], { type: "image/png" });
  return new File([pngBlob], `suburb-sense-${opts.slug}-${opts.card}-${opts.format}.png`, {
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
  | { ok: true; mode: "files" | "url" | "download" }
  | { ok: false; reason: "aborted" | "unsupported" | "error"; message?: string };

/** Trigger a download so the image lands in Photos / Files when the share sheet can't take files. */
export function triggerImageDownload(file: File): void {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name.endsWith(".png") ? file.name : `${file.name}.png`;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Prefer sharing the PNG via the OS sheet (files when supported).
 * Falls back to URL share when `allowUrlFallback` is true, otherwise unsupported.
 */
export async function shareSuburbImage(opts: {
  file: File;
  title: string;
  text: string;
  pagePath: string;
  /** Default true: share image file only (no url/text) so more apps appear in the sheet. */
  imageOnly?: boolean;
  /** Default true. When false, never fall back to a URL-only share. */
  allowUrlFallback?: boolean;
}): Promise<NativeShareResult> {
  const url = absoluteUrl(opts.pagePath);
  const files = [opts.file];
  const imageOnly = opts.imageOnly !== false;
  const allowUrlFallback = opts.allowUrlFallback !== false;
  const hasShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  if (canShareFiles(files)) {
    try {
      if (imageOnly) {
        await navigator.share({ files, title: "" });
      } else {
        await navigator.share({
          files,
          title: opts.title,
          text: opts.text,
          url,
        });
      }
      return { ok: true, mode: "files" };
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        return { ok: false, reason: "aborted" };
      }
    }
  }

  if (!allowUrlFallback) {
    return { ok: false, reason: "unsupported" };
  }

  if (hasShare) {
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

/** Copy a page URL to the clipboard. */
export async function copyPageLink(pagePath: string): Promise<boolean> {
  const url = absoluteUrl(pagePath);
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const input = document.createElement("textarea");
    input.value = url;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.select();
    const ok = document.execCommand("copy");
    input.remove();
    return ok;
  } catch {
    return false;
  }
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
  if (!canShareFiles(opts.files)) {
    return { ok: false, reason: "unsupported" };
  }
  try {
    await navigator.share({
      files: opts.files,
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
