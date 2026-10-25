import * as RadioGroup from "@radix-ui/react-radio-group";
import { AudioLines, Type, Video } from "lucide-react";
import type { InputKind } from "@/lib/caption-settings";
import { cn } from "@/lib/utils";

const OPTIONS: { id: InputKind; label: string; hint: string; icon: typeof Type }[] = [
  { id: "text", label: "Text", hint: "Paste a script", icon: Type },
  { id: "audio", label: "Audio", hint: "Podcast, voice note", icon: AudioLines },
  { id: "video", label: "Video", hint: "Reel, vlog, lecture", icon: Video },
];

export function InputSourcePicker({ value, onChange }: { value: InputKind; onChange: (v: InputKind) => void }) {
  return (
    <RadioGroup.Root
      value={value}
      onValueChange={(v) => onChange(v as InputKind)}
      aria-label="Input type"
      className="grid grid-cols-3 gap-2"
    >
      {OPTIONS.map((o) => (
        <RadioGroup.Item
          key={o.id}
          value={o.id}
          className={cn(
            "flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === o.id
              ? "border-gold/70 bg-gold/10 text-gold"
              : "border-border bg-surface text-muted-foreground hover:border-gold/40 hover:text-foreground",
          )}
        >
          <o.icon className="size-5" aria-hidden="true" />
          <span className="text-sm font-medium">{o.label}</span>
          <span className="hidden text-[11px] text-muted-foreground sm:block">{o.hint}</span>
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
