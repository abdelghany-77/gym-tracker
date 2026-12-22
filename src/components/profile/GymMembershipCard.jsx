import { useRef, useState } from "react";
import {
  CreditCard,
  Upload,
  Trash2,
  Maximize2,
  RefreshCw,
} from "lucide-react";
import { Card } from "../ui";
import ImageLightbox from "../ImageLightbox";

const STORAGE_KEY = "gym_membership_pass_v1";
const MAX_DIMENSION = 1200;

function readSavedPass() {
  try {
    return localStorage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) {
        reject(new Error("Empty image data."));
        return;
      }

      if (
        file.size < 250 * 1024 ||
        typeof Image === "undefined" ||
        typeof document === "undefined"
      ) {
        resolve(dataUrl);
        return;
      }

      let settled = false;
      const finish = (url) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(url);
      };
      const timer = setTimeout(() => finish(dataUrl), 2500);

      const img = new Image();
      img.onload = () => {
        try {
          const { naturalWidth: w, naturalHeight: h } = img;
          if (!w || !h) {
            finish(dataUrl);
            return;
          }
          const scale = Math.min(1, MAX_DIMENSION / Math.max(w, h));
          const targetW = Math.max(1, Math.round(w * scale));
          const targetH = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext?.("2d");
          if (!ctx) {
            finish(dataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const compressed = canvas.toDataURL("image/jpeg", 0.85);
          finish(compressed.length < dataUrl.length ? compressed : dataUrl);
        } catch {
          finish(dataUrl);
        }
      };
      img.onerror = () => finish(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export default function GymMembershipCard({ className = "" }) {
  const [passImage, setPassImage] = useState(readSavedPass);
  const [error, setError] = useState("");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }

    setError("");
    try {
      const dataUrl = await compressImageFile(file);
      localStorage.setItem(STORAGE_KEY, dataUrl);
      setPassImage(dataUrl);
    } catch {
      setError("Image is too large to save on this device.");
    }
  };

  const handleRemove = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setPassImage("");
    setError("");
    setLightboxOpen(false);
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <Card padding="sm" className={`p-3.5 space-y-2.5 ${className}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Upload gym membership image"
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <CreditCard
            size={14}
            className="text-brand shrink-0"
            aria-hidden="true"
          />
          <h3 className="text-xs font-bold text-ink truncate">
            Gym Membership
          </h3>
          <span
            lang="ar"
            dir="rtl"
            className="text-[11px] font-medium text-ink-subtle shrink-0"
          >
            اشتراك الجيم
          </span>
        </div>

        {passImage && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={triggerUpload}
              aria-label="Replace gym membership photo"
              title="Replace photo"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-edge bg-surface-2 text-ink-muted hover:text-ink transition-colors"
            >
              <RefreshCw size={12} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleRemove}
              aria-label="Remove gym membership photo"
              title="Remove photo"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-edge bg-surface-2 text-ink-muted hover:text-danger transition-colors"
            >
              <Trash2 size={12} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {passImage ? (
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Open gym membership card full screen"
          className="group relative block w-full h-32 rounded-input border border-edge-strong bg-base overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <img
            src={passImage}
            alt="Gym membership card"
            className="w-full h-full object-contain"
          />
          <span className="absolute bottom-2 end-2 inline-flex items-center gap-1 rounded-chip bg-black/75 border border-white/15 px-2 py-0.5 text-[10px] font-semibold text-white">
            <Maximize2 size={10} aria-hidden="true" />
            Zoom
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={triggerUpload}
          className="w-full h-28 rounded-input border border-dashed border-edge-strong bg-surface-2/60 hover:border-brand/60 hover:bg-surface-2 active:scale-[0.99] transition-all flex flex-col items-center justify-center gap-1.5 px-3 text-center"
        >
          <span className="w-8 h-8 rounded-lg bg-brand/12 border border-brand/25 text-brand flex items-center justify-center">
            <Upload size={15} aria-hidden="true" />
          </span>
          <span className="text-xs font-bold text-ink">
            Upload Gym Pass / Card
          </span>
          <span lang="ar" dir="rtl" className="text-[11px] text-ink-muted">
            ارفع صورة اشتراك الجيم
          </span>
        </button>
      )}

      {error && (
        <p role="alert" className="text-[11px] font-medium text-danger">
          {error}
        </p>
      )}

      <ImageLightbox
        src={passImage}
        alt="Gym membership card"
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </Card>
  );
}
