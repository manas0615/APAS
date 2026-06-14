"use client";

import React, { useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/adminService';
import { toast } from 'sonner';

const editClassSchema = z.object({
  department_id: z.string().uuid('Invalid department'),
  semester: z.number().min(1).max(10),
  division: z.string().min(1, 'Division is required').max(50),
  academic_year: z.string().min(2, 'Academic Year is required').max(20),
});

type EditClassFormData = z.infer<typeof editClassSchema>;

interface EditClassModalProps {
  isOpen: boolean;
  onClose: () => void;
  classData: any;
  departments: any[];
}

export function EditClassModal({ isOpen, onClose, classData, departments }: EditClassModalProps) {
  const queryClient = useQueryClient();
  
  const { register, handleSubmit, control, formState: { errors }, reset } = useForm<EditClassFormData>({
    resolver: zodResolver(editClassSchema),
    defaultValues: {
      department_id: classData.department_id,
      semester: classData.semester,
      division: classData.division,
      academic_year: classData.academic_year,
    }
  });

  useEffect(() => {
    if (classData) {
      reset({
        department_id: classData.department_id,
        semester: classData.semester,
        division: classData.division,
        academic_year: classData.academic_year,
      });
    }
  }, [classData, reset]);

  const updateMutation = useMutation({
    mutationFn: (data: EditClassFormData) => adminService.updateClass(classData.id, data),
    onSuccess: () => {
      toast.success('Class updated successfully');
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to update class');
    }
  });

  const onSubmit = (data: EditClassFormData) => {
    updateMutation.mutate(data);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Class</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Department</label>
            <Controller
              name="department_id"
              control={control}
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select department">
                      {field.value ? departments.find((d: any) => d.id === field.value)?.name : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.department_id && <p className="text-sm text-red-500">{errors.department_id.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Semester</label>
            <Input 
              type="number"
              {...register('semester', { valueAsNumber: true })} 
              placeholder="e.g., 1" 
            />
            {errors.semester && <p className="text-sm text-red-500">{errors.semester.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Division</label>
            <Input {...register('division')} placeholder="e.g., A or Morning Batch" />
            {errors.division && <p className="text-sm text-red-500">{errors.division.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Academic Year</label>
            <Input {...register('academic_year')} placeholder="e.g., 2025-2026 or FY" />
            {errors.academic_year && <p className="text-sm text-red-500">{errors.academic_year.message}</p>}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? 'Updating...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
