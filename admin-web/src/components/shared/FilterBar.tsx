import React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface FilterOption {
  label: string;
  value: string;
}

interface FilterBarProps {
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function FilterBar({ options, value, onChange, placeholder = 'Filter...', className = '' }: FilterBarProps) {
  return (
    <div className={className}>
      <Select value={value} onValueChange={(val) => val && onChange(val)}>
        <SelectTrigger className="bg-white min-w-[180px]">
          <SelectValue placeholder={placeholder}>
            {value === 'all' ? 'All' : (options.find(opt => opt.value === value)?.label || placeholder)}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
