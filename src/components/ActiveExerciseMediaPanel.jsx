import { useState, useRef, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ZoomIn,
  Layers,
  PlayCircle,
} from "lucide-react";
import ImageLightbox from "./ImageLightbox";
import ExerciseVideoPlayer from "./ExerciseVideoPlayer";
import AnatomyMuscleDiagram from "./AnatomyMuscleDiagram";
import { getExerciseMediaInfo } from "../utils/imageUtil";
import { enrichExercise, getMuscleArLabel } from "../data/exerciseCatalog";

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
    if (media.has3DAnimation && media.motionVideoUrl) {
      list.push({
        id: "motion",
        type: "video",
        label: "3D Motion",
        labelAr: "حركة ثلاثية الأبعاد",
        src: media.motionVideoUrl,
        poster: media.motionPosterUrl,
      });
    }

    // Always include a Targeted Anatomy slide (verified plate or live interactive SVG)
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
        type: "image",
        label: "Targeted Anatomy",
        labelAr: "التشريح والعضلة",
        src: staticAnatomySrc,
        alt: `${exercise?.name || "Exercise"} anatomical target muscles`,
      });
    } else {
      list.push({
        id: "anatomy",
        type: "diagram",
        label: "Targeted Anatomy",
        labelAr: "التشريح والعضلة",
      });
    }

    if (media.fallbackImageUrl && !failedSrcs[media.fallbackImageUrl]) {
      list.push({
        id: "form",
        type: "image",
        label: "Start / Peak Form",
        labelAr: "وضعية البداية والنهاية",
        src: media.fallbackImageUrl,
        alt: `${exercise?.name || "Exercise"} start and peak form reference`,
      });
    }
    return list;
  }, [
    media.has3DAnimation,
    media.motionVideoUrl,
    media.motionPosterUrl,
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
          {/* Media Slider Pane (3D Motion / Targeted Anatomy / Start & Peak Form) */}
          <div className="flex flex-col rounded-lg border border-edge bg-surface-1 overflow-hidden min-w-0">
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-edge bg-surface-1 text-[11px]">
              <span className="font-semibold text-ink truncate inline-flex items-center gap-1.5">
                {activeSlide?.type === "video" && (
                  <PlayCircle size={12} className="text-brand shrink-0" aria-hidden="true" />
                )}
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
              className="relative h-44 sm:h-48 lg:h-52 w-full bg-base flex items-center justify-center overflow-hidden select-none"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {activeSlide?.type === "video" && (
                <ExerciseVideoPlayer
                  src={activeSlide.src}
                  poster={activeSlide.poster}
                  exerciseName={exercise.name}
                  compact
                />
              )}

              {activeSlide?.type === "diagram" && (
                <div className="flex h-full w-full items-center justify-center p-2 bg-surface-2/40">
                  <AnatomyMuscleDiagram
                    primaryMuscles={primaryAnat}
                    secondaryMuscles={secondaryAnat}
                    size="sm"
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
                  <span className="absolute bottom-1.5 end-1.5 flex h-7 w-7 items-center justify-center rounded-md bg-surface-1/85 text-ink border border-edge">
                    <ZoomIn size={12} aria-hidden="true" />
                  </span>
                </button>
              )}

              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous image slide"
                    className="absolute start-1.5 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-chip border border-edge-strong bg-surface-1/90 text-ink hover:bg-surface-2 transition-colors backdrop-blur-sm"
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next image slide"
                    className="absolute end-1.5 top-1/2 -translate-y-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-chip border border-edge-strong bg-surface-1/90 text-ink hover:bg-surface-2 transition-colors backdrop-blur-sm"
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </>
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
                  {primaryAnat.length > 0
                    ? primaryAnat
                        .map((m) => `${m}${getMuscleArLabel(m) ? ` (${getMuscleArLabel(m)})` : ""}`)
                        .slice(0, 2)
                        .join(" · ")
                    : exercise.primaryTarget || exercise.muscle}
                </span>
              </span>
              {secondaryAnat.length > 0 && (
                <span className="hidden sm:inline-flex items-center gap-1 text-ink-muted truncate">
                  <span
                    className="h-2 w-2 shrink-0 rounded-chip bg-warning"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {secondaryAnat.slice(0, 2).join(", ")}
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
            {media.has3DAnimation
              ? "Show 3D Motion & Anatomy"
              : "Show Anatomy & Form Visuals"}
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
