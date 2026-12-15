import { useState } from "react";
import {
  Dumbbell,
  Flame,
  Trophy,
  Plus,
  Trash2,
  Sun,
  Moon,
  Monitor,
  Info,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import useWorkoutStore from "../store/workoutStore";
import { useDirection } from "../utils/uiPreferences";
import {
  Button,
  IconButton,
  Card,
  StatTile,
  ListRow,
  Chip,
  SegmentedControl,
  Tabs,
  Badge,
  Tooltip,
  Input,
  NumberStepper,
  BottomSheet,
  Toast,
  Skeleton,
  EmptyState,
  ProgressBar,
  ProgressRing,
  PageHeader,
} from "../components/ui";

const SWATCHES = [
  { name: "Base", cls: "bg-base border-border" },
  { name: "Surface 1", cls: "bg-surface-1 border-border" },
  { name: "Surface 2", cls: "bg-surface-2 border-border" },
  { name: "Surface 3", cls: "bg-surface-3 border-border-strong" },
  { name: "Brand", cls: "bg-brand-fill border-transparent" },
  { name: "Highlight", cls: "bg-highlight border-transparent" },
  { name: "Warning", cls: "bg-warning border-transparent" },
  { name: "Danger", cls: "bg-danger border-transparent" },
  { name: "Info", cls: "bg-info border-transparent" },
];

export default function DesignSystem() {
  const theme = useWorkoutStore((s) => s.theme);
  const setTheme = useWorkoutStore((s) => s.setTheme);
  const [dir, setDir] = useDirection();
  const [range, setRange] = useState("3M");
  const [tab, setTab] = useState("overview");
  const [weight, setWeight] = useState("82.5");
  const [reps, setReps] = useState("8");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);
  const [chipActive, setChipActive] = useState("Chest");

  return (
    <div className="px-4 sm:px-5 pb-24 lg:pb-10 space-y-6">
      <PageHeader
        title="Design System"
        subtitle="Token-driven primitives · Dark & Light · RTL-ready"
        actions={
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setDir(dir === "rtl" ? "ltr" : "rtl")}
          >
            {dir.toUpperCase()}
          </Button>
        }
      />

      {/* Theme Switcher */}
      <Card className="space-y-3">
        <p className="type-label text-ink-muted">Theme Mode</p>
        <SegmentedControl
          ariaLabel="Theme preference"
          value={theme}
          onChange={setTheme}
          options={[
            { value: "dark", label: "Dark", icon: <Moon size={14} /> },
            { value: "light", label: "Light", icon: <Sun size={14} /> },
            { value: "system", label: "System", icon: <Monitor size={14} /> },
          ]}
        />
      </Card>

      {/* Color Swatches */}
      <section className="space-y-3">
        <h2 className="type-section text-ink">Color Tokens</h2>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
          {SWATCHES.map((s) => (
            <div
              key={s.name}
              className="rounded-[12px] border border-border bg-surface-1 p-2 space-y-2"
            >
              <div className={`h-10 rounded-[8px] border ${s.cls}`} />
              <p className="type-caption text-ink font-semibold truncate">
                {s.name}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Typography Scale */}
      <section className="space-y-3">
        <h2 className="type-section text-ink">Typography (Inter)</h2>
        <Card className="space-y-2.5">
          <p className="type-hero-num text-ink">42:18</p>
          <p className="type-display text-ink">Display 32 / 800</p>
          <p className="type-title text-ink">Title 22 / 800</p>
          <p className="type-section text-ink">Section 16 / 700</p>
          <p className="type-body text-ink">Body 14 / 500 — Calm, athletic training log prose.</p>
          <p className="type-label text-ink-muted">Label 12 / 600 Uppercase</p>
          <p className="type-caption text-ink-subtle">Caption 12 / 400 — Secondary context and timestamps</p>
        </Card>
      </section>

      {/* Buttons & IconButtons */}
      <section className="space-y-3">
        <h2 className="type-section text-ink">Buttons &amp; States</h2>
        <Card className="space-y-3">
          <div className="flex flex-wrap gap-2.5">
            <Button variant="primary" leftIcon={<Dumbbell size={16} />}>
              Start workout
            </Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger" leftIcon={<Trash2 size={16} />}>
              Discard
            </Button>
            <Button variant="primary" loading>
              Saving
            </Button>
            <Button variant="secondary" disabled>
              Disabled
            </Button>
          </div>
          <div className="flex items-center gap-2.5 pt-1">
            <IconButton aria-label="Add exercise" variant="brand">
              <Plus size={18} />
            </IconButton>
            <IconButton aria-label="Info" variant="default">
              <Info size={18} />
            </IconButton>
            <IconButton aria-label="Delete" variant="danger">
              <Trash2 size={18} />
            </IconButton>
            <Tooltip content="Focus or hover for tooltip">
              <Button size="sm" variant="ghost">
                Tooltip trigger
              </Button>
            </Tooltip>
          </div>
        </Card>
      </section>

      {/* Chips, Badges, Segmented & Tabs */}
      <section className="space-y-3">
        <h2 className="type-section text-ink">Chips, Badges &amp; Navigation</h2>
        <Card className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {["Chest", "Back", "Legs", "Shoulders"].map((m) => (
              <Chip
                key={m}
                active={chipActive === m}
                onClick={() => setChipActive(m)}
              >
                {m}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="pr" icon={<Trophy size={12} />}>
              NEW PR
            </Badge>
            <Badge variant="active">Active</Badge>
            <Badge variant="brand">On Track</Badge>
            <Badge variant="warning">Recovering</Badge>
            <Badge variant="danger">Overdue</Badge>
            <Badge variant="info">Info</Badge>
            <Badge variant="neutral">Neutral</Badge>
          </div>
          <SegmentedControl
            ariaLabel="Date range"
            value={range}
            onChange={setRange}
            options={[
              { value: "1M", label: "1M" },
              { value: "3M", label: "3M" },
              { value: "6M", label: "6M" },
              { value: "1Y", label: "1Y" },
            ]}
          />
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { id: "overview", label: "Overview" },
              { id: "progress", label: "Progress" },
              { id: "settings", label: "Settings" },
            ]}
          />
        </Card>
      </section>

      {/* Stat Tiles & Progress */}
      <section className="space-y-3">
        <h2 className="type-section text-ink">Stats &amp; Progress</h2>
        <div className="grid grid-cols-3 gap-2.5">
          <StatTile label="Workouts" value="18" delta="+12%" deltaPositive={true} />
          <StatTile label="Volume" value="42.6k" subtext="kg lifted" />
          <StatTile
            label="PRs"
            value="6"
            icon={<Flame size={14} className="text-highlight-text" />}
            highlight
          />
        </div>
        <Card className="flex items-center gap-5">
          <ProgressRing
            value={74}
            max={100}
            centerLabel="74%"
            centerSublabel="Goal"
            ariaLabel="Monthly goal progress"
          />
          <div className="flex-1 space-y-3 min-w-0">
            <ProgressBar label="Weekly Target" value={3} max={4} showPercent />
            <ProgressBar
              label="PR Threshold"
              value={88}
              max={100}
              tone="highlight"
              showPercent
            />
          </div>
        </Card>
      </section>

      {/* Inputs & Number Steppers */}
      <section className="space-y-3">
        <h2 className="type-section text-ink">Inputs &amp; Number Stepper</h2>
        <Card className="space-y-4">
          <Input
            label="Session Name"
            placeholder="e.g. Upper Hypertrophy"
            hint="Used in your training log history"
          />
          <Input
            label="Invalid Field"
            defaultValue="-10"
            error="Weight must be a positive number."
          />
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="type-label text-ink-muted block">Load (kg)</span>
              <NumberStepper
                value={weight}
                onChange={setWeight}
                step={2.5}
                ariaLabel="Load in kg"
              />
            </div>
            <div className="space-y-1.5">
              <span className="type-label text-ink-muted block">Reps</span>
              <NumberStepper
                value={reps}
                onChange={setReps}
                step={1}
                inputMode="numeric"
                ariaLabel="Repetitions"
              />
            </div>
          </div>
        </Card>
      </section>

      {/* ListRow, Sheet, Toast, Skeleton, EmptyState */}
      <section className="space-y-3">
        <h2 className="type-section text-ink">Rows, Overlays &amp; States</h2>
        <ListRow
          leading={
            <div className="h-10 w-10 rounded-[12px] bg-brand-soft text-brand-text flex items-center justify-center">
              <Dumbbell size={18} />
            </div>
          }
          title="Push Day — Upper Chest Focus"
          subtitle="7 exercises · ~45 min"
          trailing={<Badge variant="active">Today</Badge>}
          showChevron
          onClick={() => setSheetOpen(true)}
        />
        <div className="flex gap-2.5">
          <Button variant="secondary" onClick={() => setSheetOpen(true)}>
            Open BottomSheet
          </Button>
          <Button variant="secondary" onClick={() => setToastOpen((v) => !v)}>
            Toggle Toast
          </Button>
        </div>
        {toastOpen && (
          <Toast
            tone="brand"
            icon={<CheckCircle2 size={18} className="text-brand-text" />}
            message="Set logged — 82.5 kg × 8 recorded."
            onDismiss={() => setToastOpen(false)}
          />
        )}
        <Card className="space-y-2.5">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-10 w-full" />
        </Card>
        <EmptyState
          icon={<Sparkles size={22} />}
          title="No custom programs yet"
          description="Build a split tailored to your equipment and weekly schedule."
          action={<Button leftIcon={<Plus size={16} />}>Create program</Button>}
        />
      </section>

      <BottomSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Finish Workout?"
        subtitle="Push Day · 18 / 21 sets logged"
        footer={
          <div className="flex gap-3">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => setSheetOpen(false)}
            >
              Keep training
            </Button>
            <Button
              variant="primary"
              fullWidth
              onClick={() => setSheetOpen(false)}
            >
              Save session
            </Button>
          </div>
        }
      >
        <p className="type-body text-ink-muted">
          Completed sets will be saved to your history and checked for new
          personal records.
        </p>
      </BottomSheet>
    </div>
  );
}
