import { Link } from "@tanstack/react-router";
import { LockKeyhole } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Shown in Caption Studio tools instead of running them for visitors who aren't signed in. */
export function SignInRequired({ action }: { action: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-gold/25 bg-gold/5 px-4 py-3 text-sm">
      <LockKeyhole className="mt-0.5 size-4 shrink-0 text-gold" />
      <div className="flex-1 space-y-2">
        <p className="text-muted-foreground">
          Please sign in to {action}. New verified accounts get 15 free video captions.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="gold" size="sm" asChild>
            <Link to="/auth" search={{ mode: "signin", redirect: "/studio" }}>
              Sign in
            </Link>
          </Button>
          <Button variant="goldOutline" size="sm" asChild>
            <Link to="/auth" search={{ mode: "signup", redirect: "/studio" }}>
              Create account
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
