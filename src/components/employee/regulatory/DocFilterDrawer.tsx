import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  REG_CATEGORIES, REG_STATUSES, FY_OPTIONS, type RegCategory, type RegStatus,
} from "@/lib/regulatoryDocs";

export interface FilterState {
  categories: RegCategory[];
  fys: string[];
  statuses: RegStatus[];
  subject: string;
  releaseFrom?: string;
  releaseTo?: string;
  implFrom?: string;
  implTo?: string;
  endFrom?: string;
  endTo?: string;
}

export const emptyFilters: FilterState = {
  categories: [],
  fys: [],
  statuses: [],
  subject: "",
};

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  value: FilterState;
  onChange: (next: FilterState) => void;
}

const currentFY = () => {
  const d = new Date();
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `FY ${String(y).slice(2)}-${String(y + 1).slice(2)}`;
};

const prevFY = () => {
  const d = new Date();
  const y = (d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1) - 1;
  return `FY ${String(y).slice(2)}-${String(y + 1).slice(2)}`;
};

const lastNDays = (n: number) => {
  const to = new Date();
  const from = new Date(Date.now() - n * 86400000);
  return { from: from.toISOString(), to: to.toISOString() };
};

export const DocFilterDrawer = ({ open, onOpenChange, value, onChange }: Props) => {
  const toggle = <T extends string>(arr: T[], item: T): T[] =>
    arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];

  const apply = (next: FilterState) => onChange(next);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md overflow-hidden flex flex-col">
        <SheetHeader>
          <SheetTitle>Advanced Filters</SheetTitle>
          <SheetDescription>Narrow the repository by category, FY, status, and dates.</SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 -mx-6 px-6 mt-3">
          <div className="space-y-6 py-2">
            <div>
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Quick Presets</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                <Button size="sm" variant="outline" onClick={() => apply({ ...value, fys: [currentFY()] })}>Current FY</Button>
                <Button size="sm" variant="outline" onClick={() => apply({ ...value, fys: [prevFY()] })}>Previous FY</Button>
                <Button size="sm" variant="outline" onClick={() => {
                  const r = lastNDays(30);
                  apply({ ...value, releaseFrom: r.from, releaseTo: r.to });
                }}>Last 30 Days</Button>
                <Button size="sm" variant="outline" onClick={() => {
                  const r = lastNDays(90);
                  apply({ ...value, releaseFrom: r.from, releaseTo: r.to });
                }}>Last 90 Days</Button>
              </div>
            </div>

            <Section title="Category">
              <div className="grid grid-cols-2 gap-2">
                {REG_CATEGORIES.map((c) => (
                  <label key={c} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={value.categories.includes(c)}
                      onCheckedChange={() => apply({ ...value, categories: toggle(value.categories, c) })}
                    />
                    <span>{c}</span>
                  </label>
                ))}
              </div>
            </Section>

            <Section title="Financial Year">
              <div className="flex flex-wrap gap-2">
                {FY_OPTIONS.map((f) => (
                  <label key={f} className="flex items-center gap-1.5 text-sm">
                    <Checkbox
                      checked={value.fys.includes(f)}
                      onCheckedChange={() => apply({ ...value, fys: toggle(value.fys, f) })}
                    />
                    <span>{f}</span>
                  </label>
                ))}
              </div>
            </Section>

            <Section title="Status">
              <div className="flex flex-wrap gap-3">
                {REG_STATUSES.map((s) => (
                  <label key={s} className="flex items-center gap-1.5 text-sm">
                    <Checkbox
                      checked={value.statuses.includes(s)}
                      onCheckedChange={() => apply({ ...value, statuses: toggle(value.statuses, s) })}
                    />
                    <span>{s}</span>
                  </label>
                ))}
              </div>
            </Section>

            <Section title="Subject contains">
              <Input
                value={value.subject}
                onChange={(e) => apply({ ...value, subject: e.target.value })}
                placeholder="e.g. tariff, banking, surcharge"
              />
            </Section>

            <DateRange
              label="Release Date"
              from={value.releaseFrom} to={value.releaseTo}
              onChange={(from, to) => apply({ ...value, releaseFrom: from, releaseTo: to })}
            />
            <DateRange
              label="Implementation Date"
              from={value.implFrom} to={value.implTo}
              onChange={(from, to) => apply({ ...value, implFrom: from, implTo: to })}
            />
            <DateRange
              label="End Date"
              from={value.endFrom} to={value.endTo}
              onChange={(from, to) => apply({ ...value, endFrom: from, endTo: to })}
            />
          </div>
        </ScrollArea>

        <SheetFooter className="mt-4 flex-row justify-between gap-2">
          <Button variant="ghost" onClick={() => onChange(emptyFilters)}>Reset all</Button>
          <Button onClick={() => onOpenChange(false)}>Done</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div>
    <Label className="text-xs uppercase tracking-wide text-muted-foreground">{title}</Label>
    <div className="mt-2">{children}</div>
  </div>
);

const DateRange = ({
  label, from, to, onChange,
}: {
  label: string;
  from?: string; to?: string;
  onChange: (from?: string, to?: string) => void;
}) => {
  const v = (iso?: string) => (iso ? new Date(iso).toISOString().slice(0, 10) : "");
  return (
    <Section title={label}>
      <div className="grid grid-cols-2 gap-2">
        <Input type="date" value={v(from)} onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : undefined, to)} />
        <Input type="date" value={v(to)} onChange={(e) => onChange(from, e.target.value ? new Date(e.target.value).toISOString() : undefined)} />
      </div>
    </Section>
  );
};
