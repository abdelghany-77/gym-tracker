import { useState, useRef, useMemo } from "react";
import { ChevronDown, ChevronUp, Layers } from "lucide-react";
import ImageLightbox from "./ImageLightbox";
import TalktoFit3DPlayer from "./TalktoFit3DPlayer";
import AnatomyMuscleDiagram from "./AnatomyMuscleDiagram";
import { getExerciseMediaInfo } from "../utils/imageUtil";
import { enrichExercise } from "../data/exerciseCatalog";

const HERO_STAGE_HEIGHT =
  "h-[46svh] min-h-[330px] max-h-[480px] sm:h-[420px] lg:h-[500px]";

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

  const modeSwitcher =
    slides.length > 1 ? (
      <div
        className="inline-flex items-center gap-0.5 rounded-lg border border-edge bg-surface-2 p-0.5 shrink-0"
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
            className={`h-7 rounded-md px-2.5 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
              idx === safeIndex
                ? "bg-brand text-brand-ink"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {s.shortLabel}
          </button>
        ))}
      </div>
    ) : null;

  const collapseBtn = (
    <button
      type="button"
      onClick={() => setExpanded(false)}
      aria-expanded={true}
      aria-label="Hide visual"
      className="flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-surface-2 text-ink-muted hover:text-ink transition-colors shrink-0"
    >
      <ChevronUp size={15} aria-hidden="true" />
    </button>
  );

  return (
    <div className="relative w-full overflow-hidden border-y border-edge bg-surface-2">
      {is3DSlide ? (
        <TalktoFit3DPlayer
          talktofitId={activeSlide.talktofitId}
          exerciseName={exercise.name}
          muscles={activeSlide.muscles}
          mistakes={activeSlide.mistakes}
          primaryAnat={primaryAnat}
          secondaryAnat={secondaryAnat}
          compact
          stageClassName={HERO_STAGE_HEIGHT}
          footerSlotStart={modeSwitcher}
          footerSlotEnd={collapseBtn}
        />
      ) : (
        <div className="flex flex-col w-full">
          {/* 100% Pure, Unobstructed Anatomy / Image Stage */}
          <div
            className={`relative ${HERO_STAGE_HEIGHT} w-full flex items-center justify-center overflow-hidden select-none bg-surface-2`}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {activeSlide?.type === "diagram" && (
              <div className="flex h-full w-full items-center justify-center p-4">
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
                className="relative h-full w-full flex items-center justify-center cursor-zoom-in"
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
              </button>
            )}
          </div>

          {/* Clean External Control Dock strictly BELOW the visual */}
          <div className="flex items-center justify-between gap-2 border-t border-edge bg-surface-1 px-2.5 py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              {modeSwitcher}
              {primaryAnat.length > 0 && (
                <span className="truncate text-[11px] font-semibold text-ink-muted">
                  {primaryAnat[0]}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {collapseBtn}
            </div>
          </div>
        </div>
      )}

      {lightboxSlide && (
        <ImageLightbox
          src={lightboxSlide.src}
          alt={lightboxSlide.alt}
          isOpen={Boolean(lightboxSlide)}
          onClose={() => setLightboxSlide(null)}
          showHint={false}
        />
      )}
    </div>
  );
}
