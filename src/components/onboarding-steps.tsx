/** Where first-run setup ends: Home, with the app tour. */
export const ONBOARDING_DONE = "/home?tour=1";

/** "Step 2 of 4" header shared by the first-run setup screens. */
export const ONBOARDING_STEPS = ["Your place", "Roommates", "Chores", "Bills"] as const;

/** Dorm rooms skip the bills step. */
export const DORM_ONBOARDING_STEPS = ["Your place", "Roommates", "Chores"] as const;

export function OnboardingSteps({ current, dorm = false }: { current: number; dorm?: boolean }) {
  const steps: readonly string[] = dorm ? DORM_ONBOARDING_STEPS : ONBOARDING_STEPS;
  const total = steps.length;
  return (
    <div className="mb-6">
      <p className="text-sm text-muted">
        Step {current} of {total} · <span className="font-semibold text-ink">{steps[current - 1]}</span>
      </p>
      <div className="mt-2 grid gap-1" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }} aria-hidden>
        {steps.map((s, i) => (
          <span key={s} className={`h-1 rounded-full ${i < current ? "bg-ink" : "bg-slate-200"}`} />
        ))}
      </div>
    </div>
  );
}
