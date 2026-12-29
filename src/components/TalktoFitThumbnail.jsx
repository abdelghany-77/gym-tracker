import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  canRender3DThumbnails,
  getCachedThumbnailUrlSync,
  requestTalktoFitThumbnail,
} from "../lib/talktofit/thumbnailRenderer";

const SEX_STORAGE_KEY = "gym_3d_model_sex";
const SEX_SYNC_EVENT = "gym-3d-sex-sync";

function readSavedSex() {
  try {
    return localStorage.getItem(SEX_STORAGE_KEY) === "female"
      ? "female"
      : "male";
  } catch {
    return "male";
  }
}

/**
 * Renders an authentic, studio-lit 3D WebGL snapshot of a TalktoFit exercise
 * (athlete + bench/machine/barbell + highlighted muscles).
 * Lazily renders when scrolled near the viewport and caches permanently in Cache Storage.
 */
export default function TalktoFitThumbnail({
  talktofitId,
  exerciseName = "Exercise",
  muscles = [],
  compact = false,
  className = "",
  fallback = null,
}) {
  const containerRef = useRef(null);
  const [sex, setSex] = useState(readSavedSex);
  const [isVisible, setIsVisible] = useState(false);

  const syncUrl = getCachedThumbnailUrlSync(talktofitId, sex);
  const [thumbState, setThumbState] = useState(() =>
    syncUrl
      ? { key: `${talktofitId}:${sex}`, url: syncUrl, failed: false }
      : { key: "", url: null, failed: false },
  );

  const opacityKey = useMemo(
    () => muscles.map((m) => Number(m?.share ?? 1)).join(","),
    [muscles],
  );
  const opacityValues = useMemo(
    () => (opacityKey ? opacityKey.split(",").map(Number) : []),
    [opacityKey],
  );

  useEffect(() => {
    const onSync = (e) => {
      if (e.detail === "male" || e.detail === "female") {
        setSex(e.detail);
      }
    };
    window.addEventListener(SEX_SYNC_EVENT, onSync);
    return () => window.removeEventListener(SEX_SYNC_EVENT, onSync);
  }, []);

  const canUseCacheOrWebGL =
    typeof caches !== "undefined" || canRender3DThumbnails();

  useEffect(() => {
    const el = containerRef.current;
    if (!el || isVisible || !canUseCacheOrWebGL) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      queueMicrotask(() => setIsVisible(true));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "240px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isVisible, canUseCacheOrWebGL]);

  const currentKey = `${talktofitId}:${sex}`;
  const resolvedUrl =
    syncUrl || (thumbState.key === currentKey ? thumbState.url : null);
  const hasFailed =
    !canUseCacheOrWebGL ||
    (thumbState.key === currentKey && thumbState.failed);

  useEffect(() => {
    if (!talktofitId || !isVisible || syncUrl || !canUseCacheOrWebGL) {
      return undefined;
    }

    let active = true;
    const req = requestTalktoFitThumbnail(talktofitId, sex, opacityValues);
    req.promise.then((url) => {
      if (!active) return;
      setThumbState({
        key: `${talktofitId}:${sex}`,
        url: url || null,
        failed: !url,
      });
    });

    return () => {
      active = false;
      req.cancel();
    };
  }, [talktofitId, sex, opacityValues, isVisible, syncUrl, canUseCacheOrWebGL]);

  if (hasFailed && fallback) {
    return fallback;
  }

  return (
    <div
      ref={containerRef}
      data-testid="talktofit-3d-thumb"
      data-talktofit-id={talktofitId}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_42%,rgba(249,115,22,0.06)_0%,rgba(14,18,28,0.96)_64%,#090b10_100%)] ${className}`}
    >
      {resolvedUrl ? (
        <img
          src={resolvedUrl}
          alt={`${exerciseName} 3D exercise preview`}
          className="h-full w-full object-contain animate-fadeIn"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-1.5 text-white/40">
          <Loader2
            size={compact ? 14 : 18}
            className="animate-spin text-brand/70"
            aria-hidden="true"
          />
          {!compact && (
            <span className="text-[10px] font-semibold tracking-wide text-white/45">
              3D
            </span>
          )}
        </div>
      )}
    </div>
  );
}
