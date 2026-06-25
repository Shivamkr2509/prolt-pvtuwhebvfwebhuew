import React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ChevronDown, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TimeDuration, DateRange, TIME_DURATION_OPTIONS, getDateRangeForDuration } from '@/lib/dateRangeUtils';

interface TimeDurationSelectorProps {
  value: TimeDuration;
  onChange: (duration: TimeDuration, dateRange: DateRange) => void;
  className?: string;
}

// Quick access buttons shown in the button group
const QUICK_OPTIONS: TimeDuration[] = ['today', 'last7days', 'last30days', 'ytd'];

// Options shown in the dropdown
const DROPDOWN_OPTIONS: TimeDuration[] = ['yesterday', 'thisMonth', 'lastMonth', 'last12months'];

export function TimeDurationSelector({ value, onChange, className }: TimeDurationSelectorProps) {
  const handleSelect = (duration: TimeDuration) => {
    const dateRange = getDateRangeForDuration(duration);
    onChange(duration, dateRange);
  };

  const isQuickOption = QUICK_OPTIONS.includes(value);
  const selectedOption = TIME_DURATION_OPTIONS.find(opt => opt.value === value);

  return (
    <div className={cn('flex items-center', className)}>
      {/* Desktop: Button group + Dropdown */}
      <div className="hidden md:flex items-center rounded-lg border border-border bg-background/50 backdrop-blur-sm">
        {QUICK_OPTIONS.map((duration, index) => {
          const option = TIME_DURATION_OPTIONS.find(opt => opt.value === duration)!;
          const isSelected = value === duration;
          
          return (
            <Button
              key={duration}
              variant="ghost"
              size="sm"
              onClick={() => handleSelect(duration)}
              className={cn(
                'h-8 px-3 rounded-none text-xs font-medium transition-all',
                index === 0 && 'rounded-l-lg',
                isSelected 
                  ? 'bg-primary/10 text-primary border-primary' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted',
                index < QUICK_OPTIONS.length - 1 && 'border-r border-border'
              )}
            >
              {option.shortLabel}
            </Button>
          );
        })}
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'h-8 px-2 rounded-l-none rounded-r-lg text-xs font-medium gap-1',
                !isQuickOption 
                  ? 'bg-primary/10 text-primary' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              )}
            >
              {!isQuickOption && selectedOption?.shortLabel}
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-popover border-border z-50">
            {DROPDOWN_OPTIONS.map((duration) => {
              const option = TIME_DURATION_OPTIONS.find(opt => opt.value === duration)!;
              const isSelected = value === duration;
              
              return (
                <DropdownMenuItem
                  key={duration}
                  onClick={() => handleSelect(duration)}
                  className={cn(
                    'text-sm cursor-pointer',
                    isSelected && 'bg-primary/10 text-primary'
                  )}
                >
                  {option.label}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Mobile: Full dropdown */}
      <div className="md:hidden">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-3 text-xs font-medium gap-2 bg-background/50 border-border"
            >
              <Calendar className="h-3 w-3" />
              {selectedOption?.shortLabel}
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-popover border-border z-50">
            {TIME_DURATION_OPTIONS.map((option) => {
              const isSelected = value === option.value;
              
              return (
                <DropdownMenuItem
                  key={option.value}
                  onClick={() => handleSelect(option.value)}
                  className={cn(
                    'text-sm cursor-pointer',
                    isSelected && 'bg-primary/10 text-primary'
                  )}
                >
                  {option.label}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
