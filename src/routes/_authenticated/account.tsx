import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, AudioLines, BadgeCheck, Crown, Loader2, LogOut, ShieldAlert, Video } from "lucide-react";

import { useSignOut } from "@/components/auth/AuthProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { Panel } from "@/components/common/Panel";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAccountUsage } from "@/hooks/use-account-usage";
import { signInMethodLabel, usageOutcome, type UsageOutcome } from "@/lib/account";
import { formatBytes } from "@/lib/caption-settings";
import { languageName } from "@/lib/transcription";
import { formatDuration } from "@/lib/subtitles";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({
    meta: [
      { title: "My Account — REXCAPTION" },
      { name: "description", content: "Your REXCAPTION account details, free videos left and usage history." },
      { property: "og:title", content: "My Account — REXCAPTION" },
      { property: "og:description", content: "Account details, free videos left and usage history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

const OUTCOME: Record<UsageOutcome, { label: string; className: string }> = {
  counted: { label: "Used 1 free video", className: "border-gold/40 bg-gold/10 text-gold" },
  free: { label: "Done · not counted", className: "border-success/40 bg-success/10 text-success" },
  "not-counted": { label: "Failed · not counted", className: "border-border text-muted-foreground" },
  "in-progress": { label: "In progress", className: "border-gold/30 text-gold" },
};

function AccountPage() {
  const { user } = Route.useRouteContext();
  const signOut = useSignOut();
  const usage = useAccountUsage(user.id);
  const verified = Boolean(user.email_confirmed_at);

  return (
    <div>
      <PageHeader
        eyebrow="My account"
        title="Your account"
        description="Your details, free videos left and everything you've transcribed."
        actions={
          <Button variant="subtle" onClick={() => void signOut()}>
            <LogOut /> Sign out
          </Button>
        }
      />

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-3">
        <Panel title="Account details" className="lg:col-span-1">
          <dl className="space-y-4 text-sm">
            <Detail label="Email">
              <span className="break-all">{user.email}</span>
            </Detail>
            <Detail label="Status">
              {verified ? (
                <span className="inline-flex items-center gap-1.5 text-success">
                  <BadgeCheck className="size-4" /> Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-destructive">
                  <ShieldAlert className="size-4" /> Not verified
                </span>
              )}
            </Detail>
            <Detail label="Sign-in method">{signInMethodLabel(user)}</Detail>
            <Detail label="Account created">{dateFormat.format(new Date(user.created_at))}</Detail>
            {user.last_sign_in_at && <Detail label="Last sign-in">{dateTimeFormat.format(new Date(user.last_sign_in_at))}</Detail>}
          </dl>
        </Panel>

        <Panel title="Free videos" description="Each successful Video Captions run uses one. Failed runs and Audio Transcription are free." className="lg:col-span-2">
          {usage.isPending ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Loading your usage…
            </p>
          ) : usage.isError ? (
            <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle className="size-4" /> We couldn't load your usage. Please refresh the page.
            </p>
          ) : usage.data.allowance.unlimited ? (
            <div className="flex items-center gap-3">
              <Crown className="size-6 text-gold" />
              <div>
                <p className="font-display text-3xl text-gold">Unlimited</p>
                <p className="text-sm text-muted-foreground">
                  Owner account · {usage.data.allowance.used} video{usage.data.allowance.used === 1 ? "" : "s"} captioned so far
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <p>
                  <span className="font-display text-5xl text-gold">{usage.data.allowance.remaining}</span>
                  <span className="ml-2 text-muted-foreground">of {usage.data.allowance.limit} videos left</span>
                </p>
                <p className="text-sm text-muted-foreground">{usage.data.allowance.used} used</p>
              </div>
              <Progress
                value={(usage.data.allowance.remaining / usage.data.allowance.limit) * 100}
                aria-label="Free videos left"
                className="bg-surface-raised [&>div]:bg-gold-gradient"
              />
              {usage.data.allowance.remaining === 0 && (
                <p role="status" className="text-sm text-muted-foreground">
                  You've used all your free videos. Audio Transcription is still available.
                </p>
              )}
              <Button variant="gold" asChild>
                <Link to="/studio">Open Caption Studio</Link>
              </Button>
            </div>
          )}
        </Panel>

        <Panel title="Usage history" description="Your most recent 100 transcriptions." className="lg:col-span-3">
          {usage.isPending ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : usage.isError ? (
            <p className="text-sm text-destructive">Couldn't load your history.</p>
          ) : usage.data.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nothing yet. Your Video Captions and Audio Transcription runs will appear here.
            </p>
          ) : (
            <ul className="divide-y divide-border/70" aria-label="Usage history">
              {usage.data.history.map((row) => {
                const outcome = OUTCOME[usageOutcome(row)];
                const Icon = row.source === "video" ? Video : AudioLines;
                return (
                  <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm">
                    <Icon className="size-4 shrink-0 text-gold" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-foreground">{row.file_name || "Untitled upload"}</p>
                      <p className="text-xs text-muted-foreground">
                        {row.source === "video" ? "Video Captions" : "Audio Transcription"} ·{" "}
                        {dateTimeFormat.format(new Date(row.created_at))}
                        {row.audio_seconds > 0 && ` · ${formatDuration(row.audio_seconds * 1000)}`}
                        {row.file_bytes > 0 && ` · ${formatBytes(row.file_bytes)}`}
                        {row.language && row.language !== "auto" && ` · ${languageName(row.language)}`}
                      </p>
                    </div>
                    <span className={cn("rounded-full border px-2.5 py-0.5 text-xs", outcome.className)}>{outcome.label}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="text-foreground">{children}</dd>
    </div>
  );
}
