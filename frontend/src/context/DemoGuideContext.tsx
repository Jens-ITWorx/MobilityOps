import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { DEMO_GUIDE_STEPS } from "../data/demoGuideSteps";

const STORAGE_KEY = "mobilityops.demo-guide-progress";

interface StoredProgress {
  currentIndex: number;
  completed: string[];
}

function readProgress(): StoredProgress {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return { currentIndex: 0, completed: [] };
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    const validStepIds = new Set(DEMO_GUIDE_STEPS.map((step) => step.id));
    const currentIndex = Number.isInteger(parsed.currentIndex)
      ? Math.max(0, Math.min(parsed.currentIndex as number, DEMO_GUIDE_STEPS.length - 1))
      : 0;
    const completed = Array.isArray(parsed.completed)
      ? parsed.completed.filter(
          (stepId): stepId is string => typeof stepId === "string" && validStepIds.has(stepId),
        )
      : [];
    return { currentIndex, completed: Array.from(new Set(completed)) };
  } catch {
    return { currentIndex: 0, completed: [] };
  }
}

function writeProgress(progress: StoredProgress) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Progress is a convenience. Blocked or full storage must never break the guide.
  }
}

interface DemoGuideState {
  open: boolean;
  currentIndex: number;
  completed: Set<string>;
  totalSteps: number;
  collapsedToChip: boolean;
  setCollapsedToChip: (value: boolean) => void;
  openGuide: () => void;
  closeGuide: () => void;
  toggleGuide: () => void;
  goToStep: (index: number) => void;
  completeAndAdvance: () => void;
  restart: () => void;
}

const DemoGuideContext = createContext<DemoGuideState | undefined>(undefined);

export function DemoGuideProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [collapsedToChip, setCollapsedToChip] = useState(false);

  useEffect(() => {
    const stored = readProgress();
    setCurrentIndex(stored.currentIndex);
    setCompleted(new Set(stored.completed));
  }, []);

  const persist = useCallback((index: number, done: Set<string>) => {
    writeProgress({ currentIndex: index, completed: Array.from(done) });
  }, []);

  const goToStep = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, DEMO_GUIDE_STEPS.length - 1));
      setCurrentIndex(clamped);
      persist(clamped, completed);
    },
    [completed, persist],
  );

  const completeAndAdvance = useCallback(() => {
    setCompleted((prev) => {
      const next = new Set(prev);
      next.add(DEMO_GUIDE_STEPS[currentIndex].id);
      const nextIndex = Math.min(currentIndex + 1, DEMO_GUIDE_STEPS.length - 1);
      persist(nextIndex, next);
      setCurrentIndex(nextIndex);
      return next;
    });
  }, [currentIndex, persist]);

  const restart = useCallback(() => {
    setCurrentIndex(0);
    setCompleted(new Set());
    writeProgress({ currentIndex: 0, completed: [] });
  }, []);

  return (
    <DemoGuideContext.Provider
      value={{
        open,
        currentIndex,
        completed,
        totalSteps: DEMO_GUIDE_STEPS.length,
        collapsedToChip,
        setCollapsedToChip,
        openGuide: () => {
          setCollapsedToChip(false);
          setOpen(true);
        },
        closeGuide: () => setOpen(false),
        toggleGuide: () => {
          setCollapsedToChip(false);
          setOpen((v) => !v);
        },
        goToStep,
        completeAndAdvance,
        restart,
      }}
    >
      {children}
    </DemoGuideContext.Provider>
  );
}

export function useDemoGuide(): DemoGuideState {
  const ctx = useContext(DemoGuideContext);
  if (!ctx) throw new Error("useDemoGuide must be used within DemoGuideProvider");
  return ctx;
}
