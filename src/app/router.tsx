import { Navigate, Route, Routes } from "react-router-dom";
import { CreatePageRoute } from "../features/create/pages/CreatePageRoute";
import { HomePageRoute } from "../features/home/pages/HomePageRoute";
import { LibraryPageRoute } from "../features/library/pages/LibraryPageRoute";
import { OnboardingRoute } from "../features/onboarding/pages/OnboardingRoute";
import { ResultsPageRoute } from "../features/results/pages/ResultsPageRoute";
import type { CreationAvailabilityState } from "../features/runtime/runtime.types";
import { SettingsPage } from "../features/settings/pages/SettingsPage";
import { AppShell } from "./shell/AppShell";

export function AppRoutes({
  availabilityState,
  onboardingCompleted,
  onboardingResolved,
}: {
  availabilityState: CreationAvailabilityState;
  onboardingCompleted: boolean;
  onboardingResolved: boolean;
}) {
  if (!onboardingResolved) {
    return (
      <Routes>
        <Route path="onboarding" element={<OnboardingRoute />} />
        <Route path="*" element={<OnboardingRoute />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route
        path="onboarding"
        element={onboardingCompleted ? <Navigate to="/" replace /> : <OnboardingRoute />}
      />
      <Route
        element={
          onboardingCompleted ? (
            <AppShell availabilityState={availabilityState} />
          ) : (
            <Navigate to="/onboarding" replace />
          )
        }
      >
        <Route index element={<HomePageRoute availabilityState={availabilityState} />} />
        <Route path="create" element={<CreatePageRoute availabilityState={availabilityState} />} />
        <Route
          path="results/:projectId/:jobId"
          element={<ResultsPageRoute availabilityState={availabilityState} />}
        />
        <Route path="library" element={<LibraryPageRoute />} />
        <Route path="settings" element={<SettingsPage availabilityState={availabilityState} />} />
      </Route>
    </Routes>
  );
}
