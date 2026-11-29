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
  // Ensure MIME is image/png even if the response omits/mislabels it (helps Instagram).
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
  | { ok: true; mode: "files" | "url" | "download-open-app" }
  | { ok: false; reason: "aborted" | "unsupported" | "error"; message?: string };

export type ShareSuburbImageDebug = {
  hasShare: boolean;
  canShareFilesOnly: boolean;
  canShareFilesWithMeta: boolean;
  fileType: string;
  fileSize: number;
  pathTried: string[];
  lastError?: string;
  openedAppScheme?: string | null;
  clipboardWrote?: boolean;
};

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
 * Best-effort open of the Instagram app from mobile Safari.
 * Cannot preload an arbitrary website image into Stories (that needs native pasteboard + FB App ID).
 */
export function openInstagramApp(): string {
  // story-camera is the closest public web-reachable compose entry; no image payload from web.
  const scheme = "instagram://story-camera";
  window.location.href = scheme;
  return scheme;
}

async function tryClipboardImage(file: File): Promise<boolean> {
  try {
    if (!navigator.clipboard || typeof ClipboardItem === "undefined") return false;
    const type = file.type || "image/png";
    await navigator.clipboard.write([new ClipboardItem({ [type]: file })]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Prefer sharing the PNG via the OS sheet.
 * Instagram shows up more reliably when sharing the image file alone (no url/text).
 *
 * When `allowUrlFallback` is false (Instagram button), never fall back to a URL share —
 * that feels identical to the generic Share button. Use download + open Instagram instead.
 */
export async function shareSuburbImage(opts: {
  file: File;
  title: string;
  text: string;
  pagePath: string;
  /** Default true: share image file only for Instagram targets. */
  imageOnly?: boolean;
  /**
   * Default true for legacy callers. Instagram button must pass false so a failed
   * file share does not become the same URL sheet as Share.
   */
  allowUrlFallback?: boolean;
  /** When file share is unavailable and URL fallback is off, download + open IG app. */
  openInstagramOnFallback?: boolean;
  onDebug?: (info: ShareSuburbImageDebug) => void;
}): Promise<NativeShareResult> {
  const url = absoluteUrl(opts.pagePath);
  const files = [opts.file];
  const imageOnly = opts.imageOnly !== false;
  const allowUrlFallback = opts.allowUrlFallback !== false;
  const openIgOnFallback = opts.openInstagramOnFallback === true;
  const hasShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const canShareFilesOnly = canShareFiles(files);
  let canShareFilesWithMeta = false;
  try {
    canShareFilesWithMeta =
      hasShare &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files, title: opts.title, text: opts.text, url });
  } catch {
    canShareFilesWithMeta = false;
  }

  const debug: ShareSuburbImageDebug = {
    hasShare,
    canShareFilesOnly,
    canShareFilesWithMeta,
    fileType: opts.file.type || "unknown",
    fileSize: opts.file.size,
    pathTried: [],
  };

  const emit = () => opts.onDebug?.(debug);

  if (canShareFilesOnly) {
    try {
      if (imageOnly) {
        // Empty title helps Instagram offer Stories (not only Reels) on some iOS versions.
        debug.pathTried.push("files-only");
        await navigator.share({ files, title: "" });
      } else {
        debug.pathTried.push("files+meta");
        await navigator.share({
          files,
          title: opts.title,
          text: opts.text,
          url,
        });
      }
      emit();
      return { ok: true, mode: "files" };
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        emit();
        return { ok: false, reason: "aborted" };
      }
      debug.lastError = e instanceof Error ? e.message : String(e);
    }
  }

  // Instagram must not collapse into the same URL sheet as Share.
  if (!allowUrlFallback) {
    debug.pathTried.push("no-url-fallback");
    if (openIgOnFallback) {
      debug.pathTried.push("download-open-app");
      debug.clipboardWrote = await tryClipboardImage(opts.file);
      triggerImageDownload(opts.file);
      debug.openedAppScheme = openInstagramApp();
      emit();
      return { ok: true, mode: "download-open-app" };
    }
    emit();
    return { ok: false, reason: "unsupported" };
  }

  if (hasShare) {
    try {
      debug.pathTried.push("url-only");
      await navigator.share({
        title: opts.title,
        text: `${opts.text}\n${url}`,
        url,
      });
      emit();
      return { ok: true, mode: "url" };
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        emit();
        return { ok: false, reason: "aborted" };
      }
      debug.lastError = e instanceof Error ? e.message : String(e);
      emit();
      return {
        ok: false,
        reason: "error",
        message: e instanceof Error ? e.message : "Share failed",
      };
    }
  }

  emit();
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
  if (!canShareFiles(opts.files)) {
    return { ok: false, reason: "unsupported" };
  }
  try {
    // Stories pack: files only so Instagram/Photos appear in the sheet.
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
