import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { RecentProjectList } from "./RecentProjectList";

describe("RecentProjectList", () => {
  it("shows an empty state when there are no projects", () => {
    render(
      <MemoryRouter>
        <RecentProjectList projects={[]} />
      </MemoryRouter>,
    );

    expect(screen.getByText("还没有项目，从第一首开始。")).toBeInTheDocument();
  });

  it("renders linked project rows when recent projects exist", () => {
    render(
      <MemoryRouter>
        <RecentProjectList
          projects={[
            { id: "project-1", title: "深夜城市改编" },
            { id: "project-2", title: "木吉他午后草稿" },
          ]}
        />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: "深夜城市改编" })).toHaveAttribute("href", "/library");
    expect(screen.getByRole("link", { name: "木吉他午后草稿" })).toBeInTheDocument();
  });
});
