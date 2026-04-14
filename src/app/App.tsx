import { useEffect } from "react";
import { useOnboardingStore } from "../features/onboarding/onboarding.store";
import { useRuntimeStore } from "../features/runtime/runtime.store";
import { AppProviders } from "./providers";
import { AppRoutes } from "./router";

export default function App() {
  const availabilityState = useRuntimeStore((s) => s.availabilityState);
  const refreshRuntime = useRuntimeStore((s) => s.refresh);
  const onboardingCompleted = useOnboardingStore((s) => s.completed);
  const onboardingResolved = useOnboardingStore((s) => s.resolved);
  const refreshOnboarding = useOnboardingStore((s) => s.refresh);

  useEffect(() => {
    void refreshOnboarding();
  }, [refreshOnboarding]);

  useEffect(() => {
    if (!onboardingResolved || !onboardingCompleted) {
      return;
    }
    void refreshRuntime();
  }, [onboardingResolved, onboardingCompleted, refreshRuntime]);

  return (
    <AppProviders>
      <AppRoutes
        availabilityState={availabilityState}
        onboardingCompleted={onboardingCompleted}
        onboardingResolved={onboardingResolved}
      />
    </AppProviders>
  );
}
