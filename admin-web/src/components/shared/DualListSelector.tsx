import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, ChevronRight, ChevronLeft, ChevronsRight, ChevronsLeft } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

export interface DualListItem {
  id: string;
  label: string;
  description?: string;
}

interface DualListSelectorProps {
  availableItems: DualListItem[];
  selectedItems: DualListItem[];
  onAssign: (items: DualListItem[]) => void;
  onRemove: (items: DualListItem[]) => void;
  isLoading?: boolean;
}

export function DualListSelector({
  availableItems,
  selectedItems,
  onAssign,
  onRemove,
  isLoading
}: DualListSelectorProps) {
  const [availableSearch, setAvailableSearch] = useState('');
  const [selectedSearch, setSelectedSearch] = useState('');
  const [selectedAvailable, setSelectedAvailable] = useState<string[]>([]);
  const [selectedAssigned, setSelectedAssigned] = useState<string[]>([]);

  const filteredAvailable = availableItems.filter(item => 
    item.label.toLowerCase().includes(availableSearch.toLowerCase()) ||
    (item.description && item.description.toLowerCase().includes(availableSearch.toLowerCase()))
  );

  const filteredSelected = selectedItems.filter(item => 
    item.label.toLowerCase().includes(selectedSearch.toLowerCase()) ||
    (item.description && item.description.toLowerCase().includes(selectedSearch.toLowerCase()))
  );

  const handleAssignSelected = () => {
    const itemsToAssign = availableItems.filter(item => selectedAvailable.includes(item.id));
    onAssign(itemsToAssign);
    setSelectedAvailable([]);
  };

  const handleAssignAll = () => {
    onAssign(filteredAvailable);
    setSelectedAvailable([]);
  };

  const handleRemoveSelected = () => {
    const itemsToRemove = selectedItems.filter(item => selectedAssigned.includes(item.id));
    onRemove(itemsToRemove);
    setSelectedAssigned([]);
  };

  const handleRemoveAll = () => {
    onRemove(filteredSelected);
    setSelectedAssigned([]);
  };

  const toggleSelection = (id: string, list: 'available' | 'assigned') => {
    if (list === 'available') {
      setSelectedAvailable(prev => 
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
    } else {
      setSelectedAssigned(prev => 
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-4 h-[500px]">
      {/* Available Column */}
      <div className="flex-1 flex flex-col border rounded-md overflow-hidden bg-white">
        <div className="bg-slate-50 p-3 border-b font-semibold text-slate-700 flex justify-between items-center">
          <span>Available</span>
          <span className="text-sm bg-slate-200 px-2 py-0.5 rounded-full">{availableItems.length}</span>
        </div>
        <div className="p-2 border-b">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search available..." 
              className="pl-8" 
              value={availableSearch}
              onChange={(e) => setAvailableSearch(e.target.value)}
            />
          </div>
        </div>
        <ScrollArea className="flex-1 p-2">
          {filteredAvailable.length === 0 ? (
            <div className="text-center text-muted-foreground py-8 text-sm">No available items found</div>
          ) : (
            <div className="space-y-1">
              {filteredAvailable.map(item => (
                <div 
                  key={item.id}
                  onClick={() => toggleSelection(item.id, 'available')}
                  className={`p-2 rounded-md cursor-pointer border hover:bg-slate-50 transition-colors ${selectedAvailable.includes(item.id) ? 'bg-indigo-50 border-indigo-200 shadow-sm' : 'border-transparent'}`}
                >
                  <div className="font-medium text-sm">{item.label}</div>
                  {item.description && <div className="text-xs text-muted-foreground mt-1">{item.description}</div>}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Controls */}
      <div className="flex md:flex-col justify-center items-center gap-2 p-2">
        <Button variant="outline" size="icon" onClick={handleAssignAll} disabled={filteredAvailable.length === 0 || isLoading} title="Assign All Filtered">
          <ChevronsRight className="h-4 w-4 md:rotate-0 rotate-90" />
        </Button>
        <Button variant="outline" size="icon" onClick={handleAssignSelected} disabled={selectedAvailable.length === 0 || isLoading} title="Assign Selected">
          <ChevronRight className="h-4 w-4 md:rotate-0 rotate-90" />
        </Button>
        <Button variant="outline" size="icon" onClick={handleRemoveSelected} disabled={selectedAssigned.length === 0 || isLoading} title="Remove Selected">
          <ChevronLeft className="h-4 w-4 md:rotate-0 rotate-90" />
        </Button>
        <Button variant="outline" size="icon" onClick={handleRemoveAll} disabled={filteredSelected.length === 0 || isLoading} title="Remove All Filtered">
          <ChevronsLeft className="h-4 w-4 md:rotate-0 rotate-90" />
        </Button>
      </div>

      {/* Assigned Column */}
      <div className="flex-1 flex flex-col border rounded-md overflow-hidden bg-white">
        <div className="bg-indigo-50 p-3 border-b font-semibold text-indigo-900 flex justify-between items-center">
          <span>Assigned</span>
          <span className="text-sm bg-indigo-200 px-2 py-0.5 rounded-full">{selectedItems.length}</span>
        </div>
        <div className="p-2 border-b">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search assigned..." 
              className="pl-8" 
              value={selectedSearch}
              onChange={(e) => setSelectedSearch(e.target.value)}
            />
          </div>
        </div>
        <ScrollArea className="flex-1 p-2">
          {filteredSelected.length === 0 ? (
            <div className="text-center text-muted-foreground py-8 text-sm">No assigned items found</div>
          ) : (
            <div className="space-y-1">
              {filteredSelected.map(item => (
                <div 
                  key={item.id}
                  onClick={() => toggleSelection(item.id, 'assigned')}
                  className={`p-2 rounded-md cursor-pointer border hover:bg-slate-50 transition-colors ${selectedAssigned.includes(item.id) ? 'bg-rose-50 border-rose-200 shadow-sm' : 'border-transparent'}`}
                >
                  <div className="font-medium text-sm">{item.label}</div>
                  {item.description && <div className="text-xs text-muted-foreground mt-1">{item.description}</div>}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>
    </div>
  );
}
