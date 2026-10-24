import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GLOBAL_LANGUAGES, INDIAN_LANGUAGES } from "@/lib/languages";

interface LanguageSelectProps {
  value: string;
  onChange: (code: string) => void;
  allowAuto?: boolean;
  id?: string;
}

export function LanguageSelect({ value, onChange, allowAuto, id }: LanguageSelectProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="h-10 bg-surface">
        <SelectValue placeholder="Choose language" />
      </SelectTrigger>
      <SelectContent className="max-h-80">
        {allowAuto && (
          <>
            <SelectItem value="auto">Auto-detect</SelectItem>
            <SelectSeparator />
          </>
        )}
        <SelectGroup>
          <SelectLabel className="text-gold">Indian languages</SelectLabel>
          {INDIAN_LANGUAGES.map((l) => (
            <SelectItem key={l.code} value={l.code}>
              {l.name} <span className="text-muted-foreground">· {l.native}</span>
            </SelectItem>
          ))}
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel className="text-gold">Global languages</SelectLabel>
          {GLOBAL_LANGUAGES.map((l) => (
            <SelectItem key={l.code} value={l.code}>
              {l.name} <span className="text-muted-foreground">· {l.native}</span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
