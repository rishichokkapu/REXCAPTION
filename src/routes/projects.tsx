import { createFileRoute, Link } from "@tanstack/react-router";
import { AudioLines, Bookmark, FileText, Plus, Search, Video } from "lucide-react";
import { useMemo, useState } from "react";

import { NotConnectedNotice, SampleBadge } from "@/components/common/NotConnectedNotice";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getLanguage } from "@/lib/languages";
import { SAMPLE_PROJECTS, type ProjectStatus } from "@/lib/sample-data";
import { formatDuration } from "@/lib/subtitles";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/projects")({
  head: () => ({
    meta: [
      { title: "My Projects — Auto Caption Writer AI" },
      { name: "description", content: "Your caption project history and saved projects." },
      { property: "og:title", content: "My Projects — Auto Caption Writer AI" },
      { property: "og:description", content: "Project history and saved caption projects." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProjectsPage,
});

const TYPE_ICON = { video: Video, audio: AudioLines, text: FileText } as const;

const STATUS_STYLE: Record<ProjectStatus, string> = {
  draft: "border-border text-muted-foreground",
  captioned: "border-gold/30 text-gold",
  translated: "border-gold/50 bg-gold/10 text-gold",
  exported: "border-success/40 bg-success/10 text-success",
};

function ProjectsPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "saved">("all");

  const projects = useMemo(
    () =>
      SAMPLE_PROJECTS.filter((p) => (filter === "saved" ? p.saved : true)).filter((p) =>
        p.title.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [query, filter],
  );

  return (
    <>
      <PageHeader
        eyebrow="My Projects"
        title={
          <>
            Your caption <em className="text-gold-gradient">library.</em>
          </>
        }
        description="Pick up where you left off."
        actions={
          <Button variant="gold" asChild>
            <Link to="/studio">
              <Plus /> New project
            </Link>
          </Button>
        }
      />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
        <NotConnectedNotice>
          Sign-in and saving aren't set up yet. These are sample projects to show how your history will look.
        </NotConnectedNotice>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={filter} onValueChange={(v) => setFilter(v as "all" | "saved")}>
            <TabsList className="bg-surface p-1">
              <TabsTrigger value="all" className="px-4 data-[state=active]:bg-accent data-[state=active]:text-gold">
                History
              </TabsTrigger>
              <TabsTrigger value="saved" className="px-4 data-[state=active]:bg-accent data-[state=active]:text-gold">
                Saved
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative sm:w-72">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects"
              className="h-10 bg-surface pl-9"
              aria-label="Search projects"
            />
          </div>
        </div>

        {projects.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-12 text-center text-muted-foreground">
            No projects match your search.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => {
              const Icon = TYPE_ICON[p.type];
              return (
                <article
                  key={p.id}
                  className="group flex flex-col gap-4 rounded-2xl border border-border bg-panel p-5 shadow-panel transition-colors hover:border-gold/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid size-10 place-items-center rounded-xl border border-gold/30 bg-gold/10">
                      <Icon className="size-4 text-gold" />
                    </span>
                    <div className="flex items-center gap-2">
                      {p.saved && <Bookmark className="size-4 fill-gold text-gold" aria-label="Saved" />}
                      <span className={cn("rounded-full border px-2.5 py-0.5 text-[11px] capitalize", STATUS_STYLE[p.status])}>
                        {p.status}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-semibold text-foreground">{p.title}</h3>
                    <p className="text-xs text-muted-foreground">
                      {getLanguage(p.language)?.name}
                      {p.durationMs > 0 && ` · ${formatDuration(p.durationMs)}`} · Updated{" "}
                      {new Date(p.updated).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </p>
                  </div>
                  <div className="mt-auto flex flex-wrap gap-1.5">
                    {p.targets.length === 0 ? (
                      <span className="text-xs text-muted-foreground">No translations</span>
                    ) : (
                      p.targets.map((t) => (
                        <span key={t} className="rounded-md border border-border px-2 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">
                          {t}
                        </span>
                      ))
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <div className="flex justify-center pt-2">
          <SampleBadge label="Sample projects" />
        </div>
      </div>
    </>
  );
}
