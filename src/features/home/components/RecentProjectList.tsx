import { Link } from "react-router-dom";

type RecentProject = {
  id: string;
  title: string;
};

export function RecentProjectList({ projects }: { projects: RecentProject[] }) {
  if (projects.length === 0) {
    return <p className="mt-3 text-sm text-[var(--fg-secondary)]">还没有项目，从第一首开始。</p>;
  }

  return (
    <div className="mt-4 grid gap-4">
      {projects.map((project) => (
        <Link
          key={project.id}
          to="/library"
          aria-label={project.title}
          className="rounded-xl border border-white/10 bg-[var(--bg-panel)] p-4"
        >
          <div className="font-medium">{project.title}</div>
          <div className="mt-1 text-xs text-[var(--fg-secondary)]">最近创作记录</div>
        </Link>
      ))}
    </div>
  );
}
