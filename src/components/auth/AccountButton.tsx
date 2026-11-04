import { Link } from "@tanstack/react-router";
import { LogOut, UserRound } from "lucide-react";

import { useAuth, useSignOut } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** Header sign-in affordance: "Sign in" when signed out, an account menu when signed in. */
export function AccountButton() {
  const { user, ready } = useAuth();
  const signOut = useSignOut();

  if (!ready) return <span className="hidden h-8 w-20 sm:block" aria-hidden="true" />;

  if (!user) {
    return (
      <Button variant="goldOutline" size="sm" asChild>
        <Link to="/auth" search={{ mode: "signin" }}>
          Sign in
        </Link>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="goldOutline" size="sm" aria-label="Account menu">
          <UserRound /> <span className="hidden sm:inline">Account</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{user.email}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/account">
            <UserRound /> My account
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
