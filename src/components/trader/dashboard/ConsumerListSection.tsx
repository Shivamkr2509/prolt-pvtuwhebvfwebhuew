import { useState } from 'react';
import { List, LayoutGrid, Search, Filter, ChevronDown } from 'lucide-react';
import { EnhancedConsumerData } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ConsumerCardView } from './ConsumerCardView';
import { ConsumerTableView } from './ConsumerTableView';

interface ConsumerListSectionProps {
  consumers: EnhancedConsumerData[];
  onConsumerClick: (consumer: EnhancedConsumerData) => void;
}

type ViewMode = 'table' | 'card';
type StatusFilter = 'all' | 'online' | 'offline' | 'alarm';

export const ConsumerListSection = ({ consumers, onConsumerClick }: ConsumerListSectionProps) => {
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const filteredConsumers = consumers.filter(consumer => {
    const matchesSearch = consumer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      consumer.state.toLowerCase().includes(searchQuery.toLowerCase()) ||
      consumer.discom.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || consumer.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const statusCounts = {
    all: consumers.length,
    online: consumers.filter(c => c.status === 'online').length,
    offline: consumers.filter(c => c.status === 'offline').length,
    alarm: consumers.filter(c => c.status === 'alarm').length,
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">All Consumers</h2>
          <p className="text-sm text-muted-foreground">
            {filteredConsumers.length} of {consumers.length} consumers
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search consumers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-64"
            />
          </div>

          {/* Status Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Filter className="w-4 h-4" />
                Status: {statusFilter === 'all' ? 'All' : statusFilter}
                <ChevronDown className="w-3 h-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setStatusFilter('all')}>
                All ({statusCounts.all})
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('online')}>
                <span className="w-2 h-2 rounded-full bg-success mr-2" />
                Online ({statusCounts.online})
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('offline')}>
                <span className="w-2 h-2 rounded-full bg-muted-foreground mr-2" />
                Offline ({statusCounts.offline})
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusFilter('alarm')}>
                <span className="w-2 h-2 rounded-full bg-destructive mr-2" />
                Alarm ({statusCounts.alarm})
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* View Toggle */}
          <div className="flex items-center border border-border rounded-lg p-1">
            <Button
              variant={viewMode === 'table' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 px-2"
              onClick={() => setViewMode('table')}
            >
              <List className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'card' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 px-2"
              onClick={() => setViewMode('card')}
            >
              <LayoutGrid className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Consumer List */}
      {viewMode === 'table' ? (
        <ConsumerTableView 
          consumers={filteredConsumers} 
          onConsumerClick={onConsumerClick} 
        />
      ) : (
        <ConsumerCardView 
          consumers={filteredConsumers} 
          onConsumerClick={onConsumerClick} 
        />
      )}
    </div>
  );
};
