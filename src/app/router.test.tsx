import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppRoutes } from "./router";

describe("AppRoutes", () => {
  it("keeps settings reachable when creation is blocked", () => {
    render(
      <MemoryRouter initialEntries={["/settings"]}>
        <AppRoutes availabilityState="blocked" onboardingCompleted onboardingResolved />
      </MemoryRouter>,
    );

    expect(screen.getByText("先修复创作环境")).toBeInTheDocument();
    expect(screen.queryByText("当前还不能开始创作")).not.toBeInTheDocument();
  });

  it("maps create route query params into remix mode", () => {
    render(
      <MemoryRouter initialEntries={["/create?mode=remix"]}>
        <AppRoutes availabilityState="ready_local" onboardingCompleted onboardingResolved />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText("源音频文件")).toBeInTheDocument();
  });

  it("renders onboarding placeholder before resolution", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <AppRoutes
          availabilityState="ready_local"
          onboardingCompleted={false}
          onboardingResolved={false}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("正在分析这台机器")).toBeInTheDocument();
  });

  it("redirects to onboarding when resolved but incomplete", () => {
    render(
      <MemoryRouter initialEntries={["/create"]}>
        <AppRoutes
          availabilityState="ready_local"
          onboardingCompleted={false}
          onboardingResolved
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("正在分析这台机器")).toBeInTheDocument();
  });

  it("shows shell when onboarding is resolved and completed", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <AppRoutes availabilityState="ready_local" onboardingCompleted onboardingResolved />
      </MemoryRouter>,
    );

    expect(screen.getByText("Local Music Remixer")).toBeInTheDocument();
  });
});
