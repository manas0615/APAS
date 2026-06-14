import React, { useState, useEffect } from 'react';
import { FormModal } from '@/components/shared/FormModal';
import { DualListSelector, DualListItem } from '@/components/shared/DualListSelector';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/adminService';
import { toast } from 'sonner';

interface ManageSubjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  faculty: any;
}

export function ManageSubjectsModal({ isOpen, onClose, faculty }: ManageSubjectsModalProps) {
  const queryClient = useQueryClient();

  // Queries
  const { data: allSubjectsData, isLoading: isLoadingAll } = useQuery({
    queryKey: ['subjects', 'all'],
    queryFn: () => adminService.getSubjects({ limit: 500 }), // Fetch all subjects
    enabled: isOpen,
  });

  const { data: assignedSubjectsData, isLoading: isLoadingAssigned } = useQuery({
    queryKey: ['faculty', faculty?.id, 'subjects'],
    queryFn: () => adminService.getFacultySubjects(faculty?.id),
    enabled: isOpen && !!faculty?.id,
  });

  const allSubjects = allSubjectsData?.data || [];
  const assignedSubjectsRaw = assignedSubjectsData?.data || [];
  
  // The API returns the subjects directly in the assigned array, or via a relationship.
  // Assuming it returns an array of SubjectResponse objects based on the backend architecture.
  const assignedSubjectIds = assignedSubjectsRaw.map((s: any) => s.subject_id);

  const availableItems: DualListItem[] = allSubjects
    .filter((s: any) => !assignedSubjectIds.includes(s.id))
    .map((s: any) => ({
      id: s.id,
      label: s.subject_name || s.name,
      description: `${s.subject_code || s.code}`,
    }));

  const assignedItems: DualListItem[] = assignedSubjectsRaw.map((s: any) => ({
    id: s.subject_id,
    label: s.subject?.subject_name || s.subject?.name || 'Unknown Subject',
    description: `${s.subject?.subject_code || s.subject?.code || ''}`,
  }));

  // Mutations
  const assignMutation = useMutation({
    mutationFn: async (items: DualListItem[]) => {
      const promises = items.map(item => adminService.assignFacultySubject(faculty.id, item.id));
      await Promise.all(promises);
    },
    onSuccess: () => {
      toast.success('Subjects assigned successfully');
      queryClient.invalidateQueries({ queryKey: ['faculty', faculty?.id, 'subjects'] });
    },
    onError: () => toast.error('Failed to assign subjects')
  });

  const removeMutation = useMutation({
    mutationFn: async (items: DualListItem[]) => {
      const promises = items.map(item => adminService.removeFacultySubject(faculty.id, item.id));
      await Promise.all(promises);
    },
    onSuccess: () => {
      toast.success('Subjects removed successfully');
      queryClient.invalidateQueries({ queryKey: ['faculty', faculty?.id, 'subjects'] });
    },
    onError: () => toast.error('Failed to remove subjects')
  });

  if (!faculty) return null;

  return (
    <FormModal isOpen={isOpen} onClose={onClose} title="Manage Subjects" description={`Assign or remove subjects for ${faculty.full_name} (${faculty.faculty_code})`}>
      <div className="py-2">
        <DualListSelector 
          availableItems={availableItems}
          selectedItems={assignedItems}
          onAssign={(items) => assignMutation.mutate(items)}
          onRemove={(items) => removeMutation.mutate(items)}
          isLoading={isLoadingAll || isLoadingAssigned || assignMutation.isPending || removeMutation.isPending}
        />
      </div>
    </FormModal>
  );
}
