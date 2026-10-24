import { Captions, FolderOpen, Home, Languages, Download, Palette } from "lucide-react";

export const NAV_ITEMS = [
  { to: "/", label: "Home", icon: Home },
  { to: "/studio", label: "Caption Studio", icon: Captions },
  { to: "/translate", label: "Translate", icon: Languages },
  { to: "/editor", label: "Editor", icon: Palette },
  { to: "/export", label: "Export", icon: Download },
  { to: "/projects", label: "My Projects", icon: FolderOpen },
] as const;
