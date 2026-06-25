import * as React from "react";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MonthYearCalendarProps {
  selected?: Date;
  onSelect: (date: Date | undefined) => void;
  disabled?: (date: Date) => boolean;
  fromYear?: number;
  toYear?: number;
  className?: string;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const FULL_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

type ViewMode = "calendar" | "months" | "years";

export function MonthYearCalendar({
  selected,
  onSelect,
  disabled,
  fromYear = 2015,
  toYear = new Date().getFullYear(),
  className,
}: MonthYearCalendarProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("calendar");
  const [viewDate, setViewDate] = useState<Date>(selected || new Date());

  const currentMonth = viewDate.getMonth();
  const currentYear = viewDate.getFullYear();

  // Get days in current month
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const handlePrevMonth = () => {
    setViewDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const handlePrevYear = () => {
    setViewDate(new Date(currentYear - 1, currentMonth, 1));
  };

  const handleNextYear = () => {
    setViewDate(new Date(currentYear + 1, currentMonth, 1));
  };

  const handleMonthSelect = (monthIndex: number) => {
    setViewDate(new Date(currentYear, monthIndex, 1));
    setViewMode("calendar");
  };

  const handleYearSelect = (year: number) => {
    setViewDate(new Date(year, currentMonth, 1));
    setViewMode("months");
  };

  const handleDaySelect = (day: number) => {
    const newDate = new Date(currentYear, currentMonth, day);
    if (disabled && disabled(newDate)) return;
    onSelect(newDate);
  };

  const isDateDisabled = (day: number) => {
    if (!disabled) return false;
    return disabled(new Date(currentYear, currentMonth, day));
  };

  const isSelectedDate = (day: number) => {
    if (!selected) return false;
    return (
      selected.getDate() === day &&
      selected.getMonth() === currentMonth &&
      selected.getFullYear() === currentYear
    );
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      today.getDate() === day &&
      today.getMonth() === currentMonth &&
      today.getFullYear() === currentYear
    );
  };

  // Generate year range for year picker (show 12 years at a time)
  const getYearRange = () => {
    const startYear = Math.floor(currentYear / 12) * 12;
    const years: number[] = [];
    for (let i = startYear; i < startYear + 12; i++) {
      if (i >= fromYear && i <= toYear) {
        years.push(i);
      }
    }
    return years;
  };

  const canGoPrevYearRange = () => {
    const startYear = Math.floor(currentYear / 12) * 12;
    return startYear > fromYear;
  };

  const canGoNextYearRange = () => {
    const startYear = Math.floor(currentYear / 12) * 12;
    return startYear + 12 <= toYear;
  };

  const handlePrevYearRange = () => {
    const startYear = Math.floor(currentYear / 12) * 12;
    setViewDate(new Date(startYear - 12, currentMonth, 1));
  };

  const handleNextYearRange = () => {
    const startYear = Math.floor(currentYear / 12) * 12;
    setViewDate(new Date(startYear + 12, currentMonth, 1));
  };

  // Render Years View
  if (viewMode === "years") {
    const years = getYearRange();
    const startYear = Math.floor(currentYear / 12) * 12;
    const endYear = Math.min(startYear + 11, toYear);

    return (
      <div className={cn("p-3", className)}>
        {/* Header */}
        <div className="flex justify-center items-center relative mb-4">
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7 absolute left-0"
            onClick={handlePrevYearRange}
            disabled={!canGoPrevYearRange()}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium">
            {startYear} - {endYear}
          </span>
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7 absolute right-0"
            onClick={handleNextYearRange}
            disabled={!canGoNextYearRange()}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Years Grid */}
        <div className="grid grid-cols-4 gap-2">
          {years.map((year) => (
            <Button
              key={year}
              variant={year === currentYear ? "default" : "ghost"}
              size="sm"
              className={cn(
                "h-9",
                year === new Date().getFullYear() && year !== currentYear && "bg-accent"
              )}
              onClick={() => handleYearSelect(year)}
            >
              {year}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  // Render Months View
  if (viewMode === "months") {
    return (
      <div className={cn("p-3", className)}>
        {/* Header - Click to go to years */}
        <div className="flex justify-center items-center relative mb-4">
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7 absolute left-0"
            onClick={handlePrevYear}
            disabled={currentYear <= fromYear}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            className="text-sm font-medium hover:bg-accent"
            onClick={() => setViewMode("years")}
          >
            {currentYear}
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-7 w-7 absolute right-0"
            onClick={handleNextYear}
            disabled={currentYear >= toYear}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Months Grid */}
        <div className="grid grid-cols-4 gap-2">
          {MONTHS.map((month, index) => {
            const isCurrentMonth = index === currentMonth;
            const isTodayMonth = index === new Date().getMonth() && currentYear === new Date().getFullYear();
            const isDisabledMonth = disabled ? disabled(new Date(currentYear, index + 1, 0)) : false;

            return (
              <Button
                key={month}
                variant={isCurrentMonth ? "default" : "ghost"}
                size="sm"
                className={cn(
                  "h-9",
                  isTodayMonth && !isCurrentMonth && "bg-accent"
                )}
                disabled={isDisabledMonth}
                onClick={() => handleMonthSelect(index)}
              >
                {month}
              </Button>
            );
          })}
        </div>
      </div>
    );
  }

  // Render Calendar View
  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDayOfMonth = getFirstDayOfMonth(currentYear, currentMonth);
  const days: (number | null)[] = [];

  // Add empty cells for days before the first day of the month
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(null);
  }

  // Add days of the month
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  const weekDays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  return (
    <div className={cn("p-3", className)}>
      {/* Header - Clickable Month Year */}
      <div className="flex justify-center items-center relative mb-4">
        <Button
          variant="outline"
          size="icon"
          className="h-7 w-7 absolute left-0"
          onClick={handlePrevMonth}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          className="text-sm font-medium hover:bg-accent px-2"
          onClick={() => setViewMode("months")}
        >
          {FULL_MONTHS[currentMonth]} {currentYear}
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-7 w-7 absolute right-0"
          onClick={handleNextMonth}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Week days header */}
      <div className="grid grid-cols-7 mb-1">
        {weekDays.map((day) => (
          <div
            key={day}
            className="h-9 w-9 flex items-center justify-center text-muted-foreground text-xs font-normal"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7">
        {days.map((day, index) => (
          <div key={index} className="h-9 w-9 flex items-center justify-center">
            {day !== null && (
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  "h-9 w-9 p-0 font-normal",
                  isSelectedDate(day) && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
                  isToday(day) && !isSelectedDate(day) && "bg-accent text-accent-foreground",
                  isDateDisabled(day) && "text-muted-foreground opacity-50 cursor-not-allowed"
                )}
                disabled={isDateDisabled(day)}
                onClick={() => handleDaySelect(day)}
              >
                {day}
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
