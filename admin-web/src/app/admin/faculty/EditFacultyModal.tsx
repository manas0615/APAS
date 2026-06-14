import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormModal } from '@/components/shared/FormModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adminService } from '@/services/adminService';
import { toast } from 'sonner';

const editFacultySchema = z.object({
  full_name: z.string().min(1, 'Full name is required').optional().or(z.literal('')),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  department_id: z.string().uuid('Invalid department').optional().or(z.literal('')),
});

type EditFacultyFormData = z.infer<typeof editFacultySchema>;

interface EditFacultyModalProps {
  isOpen: boolean;
  onClose: () => void;
  departments: any[];
  faculty: any;
}

export function EditFacultyModal({ isOpen, onClose, departments, faculty }: EditFacultyModalProps) {
  const queryClient = useQueryClient();
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, setValue, watch } = useForm<EditFacultyFormData>({
    resolver: zodResolver(editFacultySchema),
  });

  useEffect(() => {
    if (faculty) {
      reset({
        full_name: faculty.full_name || '',
        email: faculty.email || '',
        department_id: faculty.department_id || '',
      });
      setValue('department_id', faculty.department_id || '');
    }
  }, [faculty, reset, setValue]);

  const mutation = useMutation({
    mutationFn: (data: any) => adminService.updateFaculty(faculty.id, data),
    onSuccess: () => {
      toast.success('Faculty updated successfully');
      queryClient.invalidateQueries({ queryKey: ['faculty'] });
      onClose();
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : (Array.isArray(detail) ? detail[0]?.msg : 'Failed to update faculty'));
    }
  });

  const onSubmit = (data: EditFacultyFormData) => {
    const payload = {
      full_name: data.full_name || null,
      email: data.email || null,
      department_id: data.department_id || null,
    };
    mutation.mutate(payload);
  };

  if (!faculty) return null;

  return (
    <FormModal isOpen={isOpen} onClose={onClose} title="Edit Faculty">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Faculty Code (Read Only)</Label>
            <Input value={faculty.faculty_code} disabled />
          </div>
          <div className="space-y-2">
            <Label htmlFor="full_name">Full Name</Label>
            <Input id="full_name" {...register('full_name')} />
            {errors.full_name && <span className="text-sm text-red-500">{errors.full_name.message}</span>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register('email')} />
            {errors.email && <span className="text-sm text-red-500">{errors.email.message}</span>}
          </div>
          <div className="space-y-2">
            <Label>Department</Label>
            <Select value={watch('department_id')} onValueChange={(val: string | null) => val && setValue('department_id', val)}>
              <SelectTrigger>
                <SelectValue placeholder="Select department">
                  {watch('department_id') ? departments.find((d: any) => d.id === watch('department_id'))?.name : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {departments.map((d: any) => (
                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.department_id && <span className="text-sm text-red-500">{errors.department_id.message}</span>}
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button type="button" variant="outline" className="mr-2" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Updating...' : 'Update Faculty'}
          </Button>
        </div>
      </form>
    </FormModal>
  );
}
