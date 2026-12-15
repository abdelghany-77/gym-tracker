import { useState, useRef, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ZoomIn,
  Layers,
  ImageOff,
} from "lucide-react";
import ImageLightbox from "./ImageLightbox";
import { getExerciseMediaInfo } from "../utils/imageUtil";

export default function ActiveExerciseMediaPanel({
  exercise,
  defaultExpanded = true,
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [slideIndex, setSlideIndex] = useState(0);
  const [prevExerciseId, setPrevExerciseId] = useState(exercise?.id);
  const [lightboxSlide, setLightboxSlide] = useState(null);
  const [failedSrcs, setFailedSrcs] = useState({});
  const touchStartX = useRef(null);

  if (exercise?.id !== prevExerciseId) {
    setPrevExerciseId(exercise?.id);
    setSlideIndex(0);
    setLightboxSlide(null);
  }

  const media = useMemo(() => getExerciseMediaInfo(exercise), [exercise]);

  const slides = useMemo(() => {
    const list = [];
    if (media.anatomyUrl && !failedSrcs[media.anatomyUrl]) {
      list.push({
        id: "anatomy",
        label: "Targeted Anatomy",
        labelAr: "التشريح والعضلة",
        src: media.anatomyUrl,
        alt: `${exercise?.name || "Exercise"} anatomical target muscles`,
      });
    } else if (media.supplementalUrl && !failedSrcs[media.supplementalUrl]) {
      list.push({
        id: "anatomy",
        label: "Targeted Anatomy",
        labelAr: "التشريح والعضلة",
        src: media.supplementalUrl,
        alt: `${exercise?.name || "Exercise"} anatomical target muscles`,
      });
    }
    if (media.fallbackImageUrl && !failedSrcs[media.fallbackImageUrl]) {
      list.push({
        id: "form",
        label: "Start / Peak Form",
        labelAr: "وضعية البداية والنهاية",
        src: media.fallbackImageUrl,
        alt: `${exercise?.name || "Exercise"} start and peak form reference`,
      });
    }
    return list;
  }, [
    media.anatomyUrl,
    media.supplementalUrl,
    media.fallbackImageUrl,
    failedSrcs,
    exercise?.name,
  ]);

  if (!exercise) return null;

  const safeIndex = slides.length > 0 ? slideIndex % slides.length : 0;
  const activeSlide = slides[safeIndex] || null;

  const goPrev = () => {
    if (slides.length < 2) return;
    setSlideIndex((i) => (i - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    if (slides.length < 2) return;
    setSlideIndex((i) => (i + 1) % slides.length);
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      touchStartX.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 36) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  return (
    <div className="rounded-input border border-edge bg-base/60 overflow-hidden">
      {expanded ? (
        <div className="p-2 space-y-1.5">
          {/* Single-pane Anatomy & Form Image Slider */}
          <div className="flex flex-col rounded-lg border border-edge bg-surface-1 overflow-hidden min-w-0">
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-edge bg-surface-1 text-[11px]">
              <span className="font-semibold text-ink truncate">
                {activeSlide
                  ? `${safeIndex + 1}/${slides.length} · ${activeSlide.label}`
                  : "Visual Reference"}
              </span>
              {slides.length > 1 && (
                <div className="flex items-center gap-1 shrink-0">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      aria-label={`Show ${s.label} slide`}
                      aria-pressed={idx === safeIndex}
                      className={`h-1.5 rounded-chip transition-all ${
                        idx === safeIndex
                          ? "w-4 bg-brand"
                          : "w-1.5 bg-edge-strong hover:bg-ink-muted"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div
              className="relative h-36 sm:h-44 lg:h-48 w-full bg-base flex items-center justify-center overflow-hidden select-none"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {activeSlide ? (
                <>
                  <button
                    type="button"
                    onClick={() => setLightboxSlide(activeSlide)}
                    aria-label={`Zoom ${activeSlide.label}`}
                    className="group relative h-full w-full flex items-center justify-center"
                  >
                    <img
                      src={activeSlide.src}
                      alt={activeSlide.alt}
                      className="h-full w-full object-contain"
                      loading="eager"
                      decoding="async"
                      onError={() =>
                        setFailedSrcs((prev) => ({
                          ...prev,
                          [activeSlide.src]: true,
                        }))
                      }
                    />
                    <span className="absolute bottom-1.5 end-1.5 flex h-7 w-7 items-center justify-center rounded-md bg-surface-1/85 text-ink border border-edge">
                      <ZoomIn size={12} aria-hidden="true" />
                    </span>
                  </button>

                  {slides.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={goPrev}
                        aria-label="Previous image slide"
                        className="absolute start-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-chip border border-edge-strong bg-surface-1/90 text-ink hover:bg-surface-2 transition-colors"
                      >
                        <ChevronLeft size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={goNext}
                        aria-label="Next image slide"
                        className="absolute end-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-chip border border-edge-strong bg-surface-1/90 text-ink hover:bg-surface-2 transition-colors"
                      >
                        <ChevronRight size={16} aria-hidden="true" />
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center gap-1 p-2 text-center text-ink-subtle">
                  <ImageOff size={18} aria-hidden="true" />
                  <span className="text-[11px]">No image</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 px-1 pt-0.5 text-[11px]">
            <div className="flex items-center gap-2 min-w-0 truncate">
              <span className="inline-flex items-center gap-1 text-ink truncate font-medium">
                <span
                  className="h-2 w-2 shrink-0 rounded-chip bg-highlight"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {exercise.primaryTarget || exercise.muscle}
                </span>
              </span>
              {exercise.secondaryMuscles?.length > 0 && (
                <span className="hidden sm:inline-flex items-center gap-1 text-ink-muted truncate">
                  <span
                    className="h-2 w-2 shrink-0 rounded-chip bg-warning"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {exercise.secondaryMuscles.slice(0, 2).join(", ")}
                  </span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-expanded={true}
              className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-ink-muted hover:text-ink shrink-0 py-0.5 px-1.5 rounded hover:bg-surface-2 transition-colors"
            >
              Hide <ChevronUp size={12} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-expanded={false}
          className="w-full min-h-11 flex items-center justify-between gap-2 px-3 py-2 bg-surface-1 hover:bg-surface-2 transition-colors text-xs"
        >
          <span className="flex items-center gap-2 text-ink font-semibold truncate">
            <Layers size={14} className="text-brand shrink-0" aria-hidden="true" />
            Show Anatomy &amp; Form Visuals
          </span>
          <ChevronDown
            size={15}
            className="text-ink-muted shrink-0"
            aria-hidden="true"
          />
        </button>
      )}

      {lightboxSlide && (
        <ImageLightbox
          src={lightboxSlide.src}
          alt={lightboxSlide.alt}
          isOpen={Boolean(lightboxSlide)}
          onClose={() => setLightboxSlide(null)}
        />
      )}
    </div>
  );
}
