import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type ViewMode = 'day' | 'month' | 'year';

interface DatePickerPopoverProps {
  selectedDate: Date;
  onDateChange: (date: Date) => void;
  viewMode: ViewMode;
  disabled?: boolean;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

export function DatePickerPopover({ 
  selectedDate, 
  onDateChange, 
  viewMode,
  disabled = false 
}: DatePickerPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [displayYear, setDisplayYear] = useState(selectedDate.getFullYear());
  const [displayMonth, setDisplayMonth] = useState(selectedDate.getMonth());
  const [decadeStart, setDecadeStart] = useState(Math.floor(selectedDate.getFullYear() / 10) * 10);
  
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();
  const currentDay = today.getDate();

  const getDisplayLabel = () => {
    if (viewMode === 'day') {
      return selectedDate.toLocaleDateString('en-IN', { 
        day: '2-digit',
        month: '2-digit', 
        year: 'numeric' 
      });
    }
    if (viewMode === 'month') {
      return selectedDate.toLocaleDateString('en-IN', { month: '2-digit', year: 'numeric' });
    }
    return selectedDate.getFullYear().toString();
  };

  const handleDateSelect = (day: number) => {
    const newDate = new Date(displayYear, displayMonth, day);
    if (newDate <= today) {
      onDateChange(newDate);
      setIsOpen(false);
    }
  };

  const handleMonthSelect = (monthIndex: number) => {
    const newDate = new Date(displayYear, monthIndex, 1);
    if (displayYear < currentYear || (displayYear === currentYear && monthIndex <= currentMonth)) {
      onDateChange(newDate);
      setIsOpen(false);
    }
  };

  const handleYearSelect = (year: number) => {
    if (year <= currentYear) {
      const newDate = new Date(year, selectedDate.getMonth(), 1);
      onDateChange(newDate);
      setIsOpen(false);
    }
  };

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const renderDayPicker = () => {
    const daysInMonth = getDaysInMonth(displayYear, displayMonth);
    const firstDay = getFirstDayOfMonth(displayYear, displayMonth);
    const days = [];
    
    // Previous month days
    const prevMonthDays = getDaysInMonth(displayYear, displayMonth - 1);
    for (let i = firstDay - 1; i >= 0; i--) {
      days.push(
        <div key={`prev-${i}`} className="w-9 h-9 flex items-center justify-center text-muted-foreground/40">
          {prevMonthDays - i}
        </div>
      );
    }
    
    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const isSelected = day === selectedDate.getDate() && 
                        displayMonth === selectedDate.getMonth() && 
                        displayYear === selectedDate.getFullYear();
      const isToday = day === currentDay && displayMonth === currentMonth && displayYear === currentYear;
      const isFuture = displayYear > currentYear || 
                      (displayYear === currentYear && displayMonth > currentMonth) ||
                      (displayYear === currentYear && displayMonth === currentMonth && day > currentDay);
      
      days.push(
        <button
          key={day}
          onClick={() => !isFuture && handleDateSelect(day)}
          disabled={isFuture}
          className={cn(
            "w-9 h-9 rounded-full flex items-center justify-center text-sm transition-colors",
            isSelected && "bg-primary text-primary-foreground",
            isToday && !isSelected && "border border-primary text-primary",
            !isSelected && !isToday && !isFuture && "hover:bg-muted",
            isFuture && "text-muted-foreground/40 cursor-not-allowed"
          )}
        >
          {day}
        </button>
      );
    }
    
    // Next month days
    const remainingSlots = 42 - days.length;
    for (let i = 1; i <= remainingSlots; i++) {
      days.push(
        <div key={`next-${i}`} className="w-9 h-9 flex items-center justify-center text-muted-foreground/40">
          {i}
        </div>
      );
    }
    
    return (
      <div className="p-3">
        <div className="flex items-center justify-between mb-3">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => {
            if (displayMonth === 0) {
              setDisplayMonth(11);
              setDisplayYear(displayYear - 1);
            } else {
              setDisplayMonth(displayMonth - 1);
            }
          }}>
            <ChevronLeft className="w-4 h-4" />
            <ChevronLeft className="w-4 h-4 -ml-2" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDisplayYear(displayYear - 1)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="font-medium text-sm">
            {displayYear} {MONTHS[displayMonth]}
          </span>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-7 w-7" 
            onClick={() => setDisplayYear(displayYear + 1)}
            disabled={displayYear >= currentYear}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-7 w-7" 
            onClick={() => {
              if (displayMonth === 11) {
                setDisplayMonth(0);
                setDisplayYear(displayYear + 1);
              } else {
                setDisplayMonth(displayMonth + 1);
              }
            }}
            disabled={displayYear === currentYear && displayMonth >= currentMonth}
          >
            <ChevronRight className="w-4 h-4" />
            <ChevronRight className="w-4 h-4 -ml-2" />
          </Button>
        </div>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
            <div key={day} className="w-9 h-8 flex items-center justify-center text-xs text-muted-foreground font-medium">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days}
        </div>
      </div>
    );
  };

  const renderMonthPicker = () => {
    return (
      <div className="p-3">
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDisplayYear(displayYear - 1)}>
            <ChevronLeft className="w-4 h-4" />
            <ChevronLeft className="w-4 h-4 -ml-2" />
          </Button>
          <span className="font-medium">{displayYear}</span>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-7 w-7" 
            onClick={() => setDisplayYear(displayYear + 1)}
            disabled={displayYear >= currentYear}
          >
            <ChevronRight className="w-4 h-4" />
            <ChevronRight className="w-4 h-4 -ml-2" />
          </Button>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {MONTHS.map((month, index) => {
            const isSelected = index === selectedDate.getMonth() && displayYear === selectedDate.getFullYear();
            const isFuture = displayYear > currentYear || (displayYear === currentYear && index > currentMonth);
            
            return (
              <button
                key={month}
                onClick={() => !isFuture && handleMonthSelect(index)}
                disabled={isFuture}
                className={cn(
                  "py-2 px-3 rounded-lg text-sm transition-colors",
                  isSelected && "bg-primary text-primary-foreground",
                  !isSelected && !isFuture && "hover:bg-muted",
                  isFuture && "text-muted-foreground/40 cursor-not-allowed"
                )}
              >
                {month}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderYearPicker = () => {
    const years = Array.from({ length: 10 }, (_, i) => decadeStart + i);
    
    return (
      <div className="p-3">
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDecadeStart(decadeStart - 10)}>
            <ChevronLeft className="w-4 h-4" />
            <ChevronLeft className="w-4 h-4 -ml-2" />
          </Button>
          <span className="font-medium">{decadeStart} - {decadeStart + 9}</span>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-7 w-7" 
            onClick={() => setDecadeStart(decadeStart + 10)}
            disabled={decadeStart + 10 > currentYear}
          >
            <ChevronRight className="w-4 h-4" />
            <ChevronRight className="w-4 h-4 -ml-2" />
          </Button>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {years.map((year) => {
            const isSelected = year === selectedDate.getFullYear();
            const isFuture = year > currentYear;
            
            return (
              <button
                key={year}
                onClick={() => !isFuture && handleYearSelect(year)}
                disabled={isFuture}
                className={cn(
                  "py-2 px-3 rounded-lg text-sm transition-colors",
                  isSelected && "bg-primary text-primary-foreground",
                  !isSelected && !isFuture && "hover:bg-muted",
                  isFuture && "text-muted-foreground/40 cursor-not-allowed"
                )}
              >
                {year}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          className="text-sm font-medium min-w-[140px] justify-center"
          disabled={disabled}
        >
          {getDisplayLabel()}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="center">
        {viewMode === 'day' && renderDayPicker()}
        {viewMode === 'month' && renderMonthPicker()}
        {viewMode === 'year' && renderYearPicker()}
      </PopoverContent>
    </Popover>
  );
}
