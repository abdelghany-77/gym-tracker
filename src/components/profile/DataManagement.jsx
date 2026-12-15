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
    <Card className="p-5 space-y-3">
      <h2 className="text-sm font-bold text-text">Data Management</h2>

      <button
        type="button"
        onClick={handleExport}
        className="w-full min-h-14 flex items-center gap-3 p-3.5 rounded-xl bg-surface-2 border border-border hover:border-border-strong transition-colors active:scale-[0.99]"
      >
        <Download size={17} className="text-info shrink-0" aria-hidden="true" />
        <div className="text-start">
          <p className="text-sm font-semibold text-text">Export Data</p>
          <p className="text-xs text-text-muted">
            Download your workout history and profile as JSON
          </p>
        </div>
      </button>

      <label className="w-full min-h-14 flex items-center gap-3 p-3.5 rounded-xl bg-surface-2 border border-border hover:border-border-strong transition-colors cursor-pointer active:scale-[0.99]">
        <Upload size={17} className="text-brand shrink-0" aria-hidden="true" />
        <div className="text-start">
          <p className="text-sm font-semibold text-text">Import Data</p>
          <p className="text-xs text-text-muted">
            Restore from a previous JSON backup file
          </p>
        </div>
        <input
          type="file"
          accept=".json"
          onChange={handleImport}
          className="hidden"
        />
      </label>

      {importStatus && (
        <div
          role={importStatus.type === "error" ? "alert" : "status"}
          className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
            importStatus.type === "success"
              ? "bg-brand/10 border-brand/30 text-brand"
              : "bg-danger/10 border-danger/30 text-danger"
          }`}
        >
          {importStatus.type === "success" ? (
            <CheckCircle size={15} className="shrink-0 mt-0.5" />
          ) : (
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
          )}
          <div>
            <p className="font-bold">
              {importStatus.title ||
                (importStatus.type === "success" ? "Success" : "Import Failed")}
            </p>
            <p className="text-text-muted mt-0.5">{importStatus.message}</p>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setShowConfirmReset(true)}
        className="w-full min-h-14 flex items-center gap-3 p-3.5 rounded-xl bg-warning/10 border border-warning/30 hover:bg-warning/15 transition-colors active:scale-[0.99]"
      >
        <RefreshCw
          size={17}
          className="text-warning shrink-0"
          aria-hidden="true"
        />
        <div className="text-start">
          <p className="text-sm font-semibold text-warning">
            Reset to Defaults
          </p>
          <p className="text-xs text-text-muted">
            Restore original exercises &amp; programs
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => setShowConfirmClear(true)}
        className="w-full min-h-14 flex items-center gap-3 p-3.5 rounded-xl bg-danger/10 border border-danger/30 hover:bg-danger/15 transition-colors active:scale-[0.99]"
      >
        <Trash2 size={17} className="text-danger shrink-0" aria-hidden="true" />
        <div className="text-start">
          <p className="text-sm font-semibold text-danger">
            Clear Workout History
          </p>
          <p className="text-xs text-text-muted">This cannot be undone</p>
        </div>
      </button>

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
