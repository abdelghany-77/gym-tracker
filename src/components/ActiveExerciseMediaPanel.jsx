import { useState, useRef, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ZoomIn,
  Layers,
} from "lucide-react";
import ImageLightbox from "./ImageLightbox";
import TalktoFit3DPlayer from "./TalktoFit3DPlayer";
import AnatomyMuscleDiagram from "./AnatomyMuscleDiagram";
import { getExerciseMediaInfo } from "../utils/imageUtil";
import { enrichExercise } from "../data/exerciseCatalog";

export default function ActiveExerciseMediaPanel({
  exercise: rawExercise,
  defaultExpanded = true,
}) {
  const exercise = useMemo(() => enrichExercise(rawExercise), [rawExercise]);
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
    if (media.has3DAnimation && media.talktofitId) {
      list.push({
        id: "motion",
        shortLabel: "3D",
        type: "3d",
        label: "3D Motion",
        talktofitId: media.talktofitId,
        muscles: media.talktofitMuscles,
        mistakes: media.talktofitMistakes,
      });
    }

    const staticAnatomySrc =
      (media.anatomyUrl && !failedSrcs[media.anatomyUrl]
        ? media.anatomyUrl
        : null) ||
      (media.supplementalUrl && !failedSrcs[media.supplementalUrl]
        ? media.supplementalUrl
        : null);

    if (staticAnatomySrc) {
      list.push({
        id: "anatomy",
        shortLabel: "Anatomy",
        type: "image",
        label: "Targeted Anatomy",
        src: staticAnatomySrc,
        alt: `${exercise?.name || "Exercise"} anatomical target muscles`,
      });
    } else {
      list.push({
        id: "anatomy",
        shortLabel: "Anatomy",
        type: "diagram",
        label: "Targeted Anatomy",
      });
    }

    if (media.fallbackImageUrl && !failedSrcs[media.fallbackImageUrl]) {
      list.push({
        id: "form",
        shortLabel: "Form",
        type: "image",
        label: "Start / Peak Form",
        src: media.fallbackImageUrl,
        alt: `${exercise?.name || "Exercise"} start and peak form reference`,
      });
    }
    return list;
  }, [
    media.has3DAnimation,
    media.talktofitId,
    media.talktofitMuscles,
    media.talktofitMistakes,
    media.anatomyUrl,
    media.supplementalUrl,
    media.fallbackImageUrl,
    failedSrcs,
    exercise?.name,
  ]);

  if (!exercise) return null;

  const safeIndex = slides.length > 0 ? slideIndex % slides.length : 0;
  const activeSlide = slides[safeIndex] || null;
  const primaryAnat = exercise.anatomicalPrimary || [];
  const secondaryAnat = exercise.anatomicalSecondary || [];
  const is3DSlide = activeSlide?.type === "3d";

  const goPrev = () => {
    if (slides.length < 2) return;
    setSlideIndex((i) => (i - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    if (slides.length < 2) return;
    setSlideIndex((i) => (i + 1) % slides.length);
  };

  const handleTouchStart = (e) => {
    // Allow 1-finger touch drag to orbit the 3D camera smoothly instead of flipping slides
    if (is3DSlide) return;
    if (e.touches.length === 1) {
      touchStartX.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = (e) => {
    if (is3DSlide || touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 36) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        aria-expanded={false}
        className="w-full h-9 flex items-center justify-between gap-2 px-3 bg-surface-2/60 border-y border-edge hover:bg-surface-2 transition-colors text-xs"
      >
        <span className="flex items-center gap-1.5 text-ink font-semibold">
          <Layers size={13} className="text-brand" aria-hidden="true" />
          {media.has3DAnimation ? "Show 3D Model" : "Show Anatomy"}
        </span>
        <ChevronDown size={14} className="text-ink-muted" aria-hidden="true" />
      </button>
    );
  }

  return (
    <div className="relative w-full overflow-hidden border-y border-edge bg-surface-2">
      {/* Full-bleed Hero Media Stage */}
      <div
        className="relative h-64 sm:h-72 lg:h-80 w-full flex items-center justify-center overflow-hidden select-none bg-surface-2"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {is3DSlide && (
          <TalktoFit3DPlayer
            talktofitId={activeSlide.talktofitId}
            exerciseName={exercise.name}
            muscles={activeSlide.muscles}
            mistakes={activeSlide.mistakes}
            primaryAnat={primaryAnat}
            secondaryAnat={secondaryAnat}
            compact
          />
        )}

        {activeSlide?.type === "diagram" && (
          <div className="flex h-full w-full items-center justify-center p-3">
            <AnatomyMuscleDiagram
              primaryMuscles={primaryAnat}
              secondaryMuscles={secondaryAnat}
              size="md"
              showLegend={false}
              interactive={false}
            />
          </div>
        )}

        {activeSlide?.type === "image" && (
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
            <span className="absolute bottom-2 end-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-white">
              <ZoomIn size={13} aria-hidden="true" />
            </span>
          </button>
        )}

        {/* Top-start floating minimal slide pills (solid bg over WebGL — no backdrop-blur) */}
        {slides.length > 1 && (
          <div
            className="absolute top-2 start-2 z-10 inline-flex items-center gap-0.5 rounded-full bg-black/80 p-0.5"
            role="group"
            aria-label="Visual mode"
          >
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlideIndex(idx)}
                aria-label={`Show ${s.label} slide`}
                aria-pressed={idx === safeIndex}
                className={`h-6 rounded-full px-2.5 text-[10px] font-bold transition-colors ${
                  idx === safeIndex
                    ? "bg-brand text-brand-ink"
                    : "text-white/80 hover:text-white"
                }`}
              >
                {s.shortLabel}
              </button>
            ))}
          </div>
        )}

        {/* Top-end tiny collapse button */}
        <button
          type="button"
          onClick={() => setExpanded(false)}
          aria-expanded={true}
          aria-label="Hide visual"
          className="absolute top-2 end-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-white/90 hover:bg-black transition-colors"
        >
          <ChevronUp size={15} aria-hidden="true" />
        </button>

        {/* Subtle side chevrons */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous image slide"
              className="absolute start-1.5 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white/90 hover:bg-black/80 transition-colors"
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next image slide"
              className="absolute end-1.5 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white/90 hover:bg-black/80 transition-colors"
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </>
        )}

        {/* Bottom-start minimal primary muscle dot pill */}
        {primaryAnat.length > 0 && (
          <span className="pointer-events-none absolute bottom-2 start-2 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/80 px-2.5 py-0.5 text-[10px] font-semibold text-white">
            <span
              className="h-1.5 w-1.5 rounded-full bg-highlight"
              aria-hidden="true"
            />
            {primaryAnat[0]}
          </span>
        )}
      </div>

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
