import { useState, useCallback } from "react";
import {
  Download,
  Upload,
  Trash2,
  RefreshCw,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import useWorkoutStore from "../../store/workoutStore";
import { ConfirmDialog } from "../Modal";
import { exportBackupFile, importUserData } from "../../store/helpers";
import { Card } from "../ui";

export default function DataManagement() {
  const clearHistory = useWorkoutStore((s) => s.clearHistory);
  const resetToDefaults = useWorkoutStore((s) => s.resetToDefaults);
  const rehydrateFromStorage = useWorkoutStore((s) => s.rehydrateFromStorage);

  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const [importStatus, setImportStatus] = useState(null);

  const handleExport = async () => {
    try {
      const res = await exportBackupFile();
      if (res?.status === "cancelled") {
        setImportStatus(null);
        return;
      }
      setImportStatus({
        type: "success",
        title: "Backup Exported",
        message:
          res?.status === "shared"
            ? "Backup shared and saved safely."
            : "Backup downloaded successfully!",
      });
      setTimeout(() => setImportStatus(null), 4000);
    } catch (err) {
      setImportStatus({
        type: "error",
        title: "Export Failed",
        message: err.message || "Failed to generate backup export.",
      });
    }
  };

  const handleImport = useCallback(
    (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setImportStatus(null);

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const text = event.target.result;
          const result = importUserData(text, rehydrateFromStorage);
          if (result.success) {
            const count = result.count || {};
            setImportStatus({
              type: "success",
              message: `Restored: ${count.history ?? 0} workouts, ${count.prs ?? 0} PRs, ${count.exercises ?? 0} exercises.`,
            });
          } else {
            setImportStatus({
              type: "error",
              message:
                result.message ||
                "Import failed. Please check the backup file.",
            });
          }
        } catch (err) {
          setImportStatus({
            type: "error",
            message: err.message || "Failed to process backup file.",
          });
        }
      };
      reader.onerror = () => {
        setImportStatus({
          type: "error",
          message: "Could not read the uploaded file.",
        });
      };
      reader.readAsText(file);
      e.target.value = "";
    },
    [rehydrateFromStorage],
  );

  return (
    <Card className="p-4 space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-ink">Data &amp; Backup</h2>
        <span className="text-[11px] text-ink-subtle">JSON local storage</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleExport}
          className="min-h-12 flex items-center gap-2 px-3 py-2 rounded-input bg-surface-2 border border-edge hover:border-edge-strong transition-colors active:scale-[0.98] text-start"
        >
          <Download size={15} className="text-info shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink truncate">
              Export Data
            </p>
            <p className="text-[10px] text-ink-muted truncate">Save JSON</p>
          </div>
        </button>

        <label className="min-h-12 flex items-center gap-2 px-3 py-2 rounded-input bg-surface-2 border border-edge hover:border-edge-strong transition-colors cursor-pointer active:scale-[0.98] text-start">
          <Upload size={15} className="text-brand shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink truncate">
              Import Data
            </p>
            <p className="text-[10px] text-ink-muted truncate">Restore JSON</p>
          </div>
          <input
            type="file"
            accept=".json"
            onChange={handleImport}
            className="hidden"
          />
        </label>

        <button
          type="button"
          onClick={() => setShowConfirmReset(true)}
          className="min-h-12 flex items-center gap-2 px-3 py-2 rounded-input bg-warning/10 border border-warning/30 hover:bg-warning/15 transition-colors active:scale-[0.98] text-start"
        >
          <RefreshCw
            size={15}
            className="text-warning shrink-0"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-warning leading-tight">
              Reset to Defaults
            </p>
            <p className="text-[10px] text-ink-muted truncate mt-0.5">
              Restore plans
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setShowConfirmClear(true)}
          className="min-h-12 flex items-center gap-2 px-3 py-2 rounded-input bg-danger/10 border border-danger/30 hover:bg-danger/15 transition-colors active:scale-[0.98] text-start"
        >
          <Trash2 size={15} className="text-danger shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-danger leading-tight">
              Clear Workout History
            </p>
            <p className="text-[10px] text-ink-muted truncate mt-0.5">Delete logs</p>
          </div>
        </button>
      </div>

      {importStatus && (
        <div
          role={importStatus.type === "error" ? "alert" : "status"}
          className={`p-2.5 rounded-input border text-xs flex items-start gap-2 ${
            importStatus.type === "success"
              ? "bg-brand/10 border-brand/30 text-brand"
              : "bg-danger/10 border-danger/30 text-danger"
          }`}
        >
          {importStatus.type === "success" ? (
            <CheckCircle size={14} className="shrink-0 mt-0.5" />
          ) : (
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
          )}
          <div className="min-w-0">
            <p className="font-bold">
              {importStatus.title ||
                (importStatus.type === "success" ? "Success" : "Import Failed")}
            </p>
            <p className="text-ink-muted mt-0.5">{importStatus.message}</p>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={showConfirmClear}
        onClose={() => setShowConfirmClear(false)}
        onConfirm={() => {
          clearHistory();
          setShowConfirmClear(false);
        }}
        title="Clear Workout History?"
        description="This will permanently delete your workout history and personal records. Your profile, measurements, and other saved data will be kept."
        confirmText="Delete History"
        cancelText="Cancel"
        variant="danger"
      />
      <ConfirmDialog
        isOpen={showConfirmReset}
        onClose={() => setShowConfirmReset(false)}
        onConfirm={() => {
          resetToDefaults();
          setShowConfirmReset(false);
        }}
        title="Reset to Defaults?"
        description="This will restore all exercises and programs to the original defaults."
        confirmText="Reset"
        cancelText="Cancel"
        variant="warning"
      />
    </Card>
  );
}
