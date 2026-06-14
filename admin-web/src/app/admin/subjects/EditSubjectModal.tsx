import React, { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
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

const editSubjectSchema = z.object({
  subject_name: z.string().min(1, 'Subject name is required').optional().or(z.literal('')),
  credits: z.number().min(1, 'Credits must be at least 1').max(10, 'Credits must be less than 10').optional(),
  semester: z.number().min(1, 'Semester must be at least 1').max(10, 'Semester must be less than 10').optional(),
  department_id: z.string().uuid('Invalid department').optional().or(z.literal('')),
});

type EditSubjectFormData = z.infer<typeof editSubjectSchema>;

interface EditSubjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  departments: any[];
  subject: any;
}

export function EditSubjectModal({ isOpen, onClose, departments, subject }: EditSubjectModalProps) {
  const queryClient = useQueryClient();
  const { register, handleSubmit, control, formState: { errors, isSubmitting }, reset, setValue } = useForm<EditSubjectFormData>({
    resolver: zodResolver(editSubjectSchema),
  });

  useEffect(() => {
    if (subject) {
      reset({
        subject_name: subject.subject_name || subject.name || '',
        credits: subject.credits || 3,
        semester: subject.semester || 1,
        department_id: subject.department_id || '',
      });
      setValue('department_id', subject.department_id || '');
    }
  }, [subject, reset, setValue]);

  const mutation = useMutation({
    mutationFn: (data: any) => adminService.updateSubject(subject.id, data),
    onSuccess: () => {
      toast.success('Subject updated successfully');
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      onClose();
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : (Array.isArray(detail) ? detail[0]?.msg : 'Failed to update subject'));
    }
  });

  const onSubmit = (data: EditSubjectFormData) => {
    mutation.mutate(data);
  };

  if (!subject) return null;

  return (
    <FormModal isOpen={isOpen} onClose={onClose} title="Edit Subject">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Subject Code (Read Only)</Label>
            <Input value={subject.subject_code} disabled />
          </div>
          <div className="space-y-2">
            <Label htmlFor="subject_name">Subject Name</Label>
            <Input id="subject_name" {...register('subject_name')} />
            {errors.subject_name && <span className="text-sm text-red-500">{errors.subject_name.message}</span>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="credits">Credits</Label>
            <Input id="credits" type="number" {...register('credits', { valueAsNumber: true })} />
            {errors.credits && <span className="text-sm text-red-500">{errors.credits.message}</span>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="semester">Semester</Label>
            <Input id="semester" type="number" {...register('semester', { valueAsNumber: true })} />
            {errors.semester && <span className="text-sm text-red-500">{errors.semester.message}</span>}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Department</Label>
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
                  {departments.map((d: any) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.department_id && <span className="text-sm text-red-500">{errors.department_id.message}</span>}
        </div>

        <div className="flex justify-end pt-4">
          <Button type="button" variant="outline" className="mr-2" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Updating...' : 'Update Subject'}
          </Button>
        </div>
      </form>
    </FormModal>
  );
}
