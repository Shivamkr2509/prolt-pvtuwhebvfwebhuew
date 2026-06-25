import * as React from "react";
import { useState } from "react";
import { format, addMonths, subMonths } from "date-fns";
import { ChevronLeft, ChevronRight, CalendarIcon, Clock } from "lucide-react";
import { DateRange, DayPicker } from "react-day-picker";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface DateTimeRangePickerProps {
  dateRange: DateRange | undefined;
  onApply: (range: DateRange | undefined, startTime: string, endTime: string) => void;
  className?: string;
}

const hours = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, "0"));
const minutes = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, "0"));
const periods = ["AM", "PM"];

export function DateTimeRangePicker({ dateRange, onApply, className }: DateTimeRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [internalRange, setInternalRange] = useState<DateRange | undefined>(dateRange);
  const [leftMonth, setLeftMonth] = useState(dateRange?.from || new Date());
  const [rightMonth, setRightMonth] = useState(addMonths(dateRange?.from || new Date(), 1));
  
  // Time state for start
  const [startHour, setStartHour] = useState("12");
  const [startMinute, setStartMinute] = useState("00");
  const [startPeriod, setStartPeriod] = useState("AM");
  
  // Time state for end
  const [endHour, setEndHour] = useState("11");
  const [endMinute, setEndMinute] = useState("59");
  const [endPeriod, setEndPeriod] = useState("PM");

  const handleLeftMonthChange = (direction: "prev" | "next") => {
    const newMonth = direction === "prev" ? subMonths(leftMonth, 1) : addMonths(leftMonth, 1);
    setLeftMonth(newMonth);
    setRightMonth(addMonths(newMonth, 1));
  };

  const handleRightMonthChange = (direction: "prev" | "next") => {
    const newMonth = direction === "prev" ? subMonths(rightMonth, 1) : addMonths(rightMonth, 1);
    setRightMonth(newMonth);
    setLeftMonth(subMonths(newMonth, 1));
  };

  const handleApply = () => {
    const startTime = `${startHour}:${startMinute} ${startPeriod}`;
    const endTime = `${endHour}:${endMinute} ${endPeriod}`;
    onApply(internalRange, startTime, endTime);
    setOpen(false);
  };

  const handleCancel = () => {
    setInternalRange(dateRange);
    setOpen(false);
  };

  const formatSelectedRange = () => {
    if (!internalRange?.from) return "Select date range";
    const startTime = `${startHour}:${startMinute} ${startPeriod}`;
    const endTime = `${endHour}:${endMinute} ${endPeriod}`;
    
    if (internalRange.to) {
      return `${format(internalRange.from, "dd MMM yyyy")} ${startTime} - ${format(internalRange.to, "dd MMM yyyy")} ${endTime}`;
    }
    return `${format(internalRange.from, "dd MMM yyyy")} ${startTime}`;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn("gap-2 min-w-[200px] justify-start", className)}
        >
          <CalendarIcon className="w-4 h-4" />
          <span className="text-xs truncate">
            {dateRange?.from ? (
              dateRange.to ? (
                `${format(dateRange.from, "dd-MM-yy")} - ${format(dateRange.to, "dd-MM-yy")}`
              ) : (
                format(dateRange.from, "dd-MM-yyyy")
              )
            ) : (
              "Select Date Range"
            )}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="p-4">
          {/* Dual Calendar */}
          <div className="flex gap-4">
            {/* Left Calendar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => handleLeftMonthChange("prev")}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm font-medium">
                  {format(leftMonth, "MMMM yyyy")}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => handleLeftMonthChange("next")}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              <DayPicker
                mode="range"
                selected={internalRange}
                onSelect={setInternalRange}
                month={leftMonth}
                onMonthChange={setLeftMonth}
                showOutsideDays={false}
                className="p-0 pointer-events-auto"
                classNames={{
                  months: "flex flex-col",
                  month: "space-y-2",
                  caption: "hidden",
                  nav: "hidden",
                  table: "w-full border-collapse",
                  head_row: "flex",
                  head_cell: "text-muted-foreground rounded-md w-8 font-normal text-[0.7rem]",
                  row: "flex w-full mt-1",
                  cell: "h-8 w-8 text-center text-sm p-0 relative",
                  day: cn(
                    "h-8 w-8 p-0 font-normal text-xs aria-selected:opacity-100 hover:bg-accent rounded-md"
                  ),
                  day_range_end: "day-range-end",
                  day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                  day_today: "bg-accent text-accent-foreground",
                  day_outside: "text-muted-foreground opacity-50",
                  day_disabled: "text-muted-foreground opacity-50",
                  day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
                  day_hidden: "invisible",
                }}
              />
            </div>

            {/* Divider */}
            <div className="w-px bg-border" />

            {/* Right Calendar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => handleRightMonthChange("prev")}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm font-medium">
                  {format(rightMonth, "MMMM yyyy")}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => handleRightMonthChange("next")}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
              <DayPicker
                mode="range"
                selected={internalRange}
                onSelect={setInternalRange}
                month={rightMonth}
                onMonthChange={setRightMonth}
                showOutsideDays={false}
                className="p-0 pointer-events-auto"
                classNames={{
                  months: "flex flex-col",
                  month: "space-y-2",
                  caption: "hidden",
                  nav: "hidden",
                  table: "w-full border-collapse",
                  head_row: "flex",
                  head_cell: "text-muted-foreground rounded-md w-8 font-normal text-[0.7rem]",
                  row: "flex w-full mt-1",
                  cell: "h-8 w-8 text-center text-sm p-0 relative",
                  day: cn(
                    "h-8 w-8 p-0 font-normal text-xs aria-selected:opacity-100 hover:bg-accent rounded-md"
                  ),
                  day_range_end: "day-range-end",
                  day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                  day_today: "bg-accent text-accent-foreground",
                  day_outside: "text-muted-foreground opacity-50",
                  day_disabled: "text-muted-foreground opacity-50",
                  day_range_middle: "aria-selected:bg-accent aria-selected:text-accent-foreground",
                  day_hidden: "invisible",
                }}
              />
            </div>
          </div>

          {/* Time Selection */}
          <div className="mt-4 pt-4 border-t space-y-3">
            {/* Start Date Time */}
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground w-20">Start Date:</Label>
              <div className="flex-1 flex items-center gap-1">
                <span className="text-xs font-medium min-w-[80px]">
                  {internalRange?.from ? format(internalRange.from, "dd MMM yyyy") : "--"}
                </span>
                <Clock className="w-3 h-3 text-muted-foreground ml-2" />
                <Select value={startHour} onValueChange={setStartHour}>
                  <SelectTrigger className="h-7 w-14 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px]">
                    {hours.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-xs">:</span>
                <Select value={startMinute} onValueChange={setStartMinute}>
                  <SelectTrigger className="h-7 w-14 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px]">
                    {minutes.map((m) => (
                      <SelectItem key={m} value={m} className="text-xs">
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={startPeriod} onValueChange={setStartPeriod}>
                  <SelectTrigger className="h-7 w-14 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {periods.map((p) => (
                      <SelectItem key={p} value={p} className="text-xs">
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* End Date Time */}
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground w-20">End Date:</Label>
              <div className="flex-1 flex items-center gap-1">
                <span className="text-xs font-medium min-w-[80px]">
                  {internalRange?.to ? format(internalRange.to, "dd MMM yyyy") : "--"}
                </span>
                <Clock className="w-3 h-3 text-muted-foreground ml-2" />
                <Select value={endHour} onValueChange={setEndHour}>
                  <SelectTrigger className="h-7 w-14 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px]">
                    {hours.map((h) => (
                      <SelectItem key={h} value={h} className="text-xs">
                        {h}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-xs">:</span>
                <Select value={endMinute} onValueChange={setEndMinute}>
                  <SelectTrigger className="h-7 w-14 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px]">
                    {minutes.map((m) => (
                      <SelectItem key={m} value={m} className="text-xs">
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={endPeriod} onValueChange={setEndPeriod}>
                  <SelectTrigger className="h-7 w-14 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {periods.map((p) => (
                      <SelectItem key={p} value={p} className="text-xs">
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Selected Range Preview */}
          <div className="mt-3 pt-3 border-t">
            <p className="text-xs text-muted-foreground">
              Selected: <span className="font-medium text-foreground">{formatSelectedRange()}</span>
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 mt-4 pt-3 border-t">
            <Button variant="outline" size="sm" onClick={handleCancel}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleApply}>
              Apply
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default DateTimeRangePicker;
