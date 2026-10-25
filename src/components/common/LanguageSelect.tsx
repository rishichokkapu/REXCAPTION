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
import { GLOBAL_LANGUAGES, INDIAN_LANGUAGES, type Language } from "@/lib/languages";

interface LanguageSelectProps {
  value: string;
  onChange: (code: string) => void;
  allowAuto?: boolean;
  id?: string;
}

const PRIORITY = INDIAN_LANGUAGES.filter((l) => l.priority);
const MORE_INDIAN = INDIAN_LANGUAGES.filter((l) => !l.priority);

function Items({ list }: { list: Language[] }) {
  return (
    <>
      {list.map((l) => (
        <SelectItem key={l.code} value={l.code}>
          {l.name} <span className="text-muted-foreground">· {l.native}</span>
        </SelectItem>
      ))}
    </>
  );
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
            <SelectItem value="auto">Auto Detect Language</SelectItem>
            <SelectSeparator />
          </>
        )}
        <SelectGroup>
          <SelectLabel className="text-gold">Indian languages</SelectLabel>
          <Items list={PRIORITY} />
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel className="text-gold">More Indian languages</SelectLabel>
          <Items list={MORE_INDIAN} />
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel className="text-gold">International languages</SelectLabel>
          <Items list={GLOBAL_LANGUAGES} />
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
