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

const createSubjectSchema = z.object({
  subject_code: z.string().min(1, 'Subject code is required'),
  subject_name: z.string().min(1, 'Subject name is required'),
  credits: z.number().min(1, 'Credits must be at least 1').max(10, 'Credits must be less than 10'),
  semester: z.number().min(1, 'Semester must be at least 1').max(10, 'Semester must be less than 10'),
  department_id: z.string().uuid('Invalid department'),
});

type CreateSubjectFormData = z.infer<typeof createSubjectSchema>;

interface CreateSubjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  departments: any[];
}

export function CreateSubjectModal({ isOpen, onClose, departments }: CreateSubjectModalProps) {
  const queryClient = useQueryClient();
  const { register, handleSubmit, control, formState: { errors, isSubmitting }, reset } = useForm<CreateSubjectFormData>({
    resolver: zodResolver(createSubjectSchema),
    defaultValues: {
      subject_code: '',
      subject_name: '',
      credits: 3,
      semester: 1,
      department_id: '',
    }
  });

  useEffect(() => {
    if (isOpen) reset();
  }, [isOpen, reset]);

  const mutation = useMutation({
    mutationFn: (data: any) => adminService.createSubject(data),
    onSuccess: () => {
      toast.success('Subject created successfully');
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      reset();
      onClose();
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : (Array.isArray(detail) ? detail[0]?.msg : 'Failed to create subject'));
    }
  });

  const onSubmit = (data: CreateSubjectFormData) => {
    mutation.mutate(data);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  return (
    <FormModal isOpen={isOpen} onClose={handleClose} title="Create Subject">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="subject_code">Subject Code <span className="text-red-500">*</span></Label>
            <Input id="subject_code" {...register('subject_code')} />
            {errors.subject_code && <span className="text-sm text-red-500">{errors.subject_code.message}</span>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">Subject Name <span className="text-red-500">*</span></Label>
            <Input id="subject_name" {...register('subject_name')} />
            {errors.subject_name && <span className="text-sm text-red-500">{errors.subject_name.message}</span>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="credits">Credits <span className="text-red-500">*</span></Label>
            <Input id="credits" type="number" {...register('credits', { valueAsNumber: true })} />
            {errors.credits && <span className="text-sm text-red-500">{errors.credits.message}</span>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="semester">Semester <span className="text-red-500">*</span></Label>
            <Input id="semester" type="number" {...register('semester', { valueAsNumber: true })} />
            {errors.semester && <span className="text-sm text-red-500">{errors.semester.message}</span>}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Department <span className="text-red-500">*</span></Label>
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

        {mutation.isError && (
          <div className="p-3 bg-red-100 text-red-700 rounded-md text-sm font-medium">
            Error: {typeof (mutation.error as any)?.response?.data?.detail === 'string' 
              ? (mutation.error as any).response.data.detail 
              : Array.isArray((mutation.error as any)?.response?.data?.detail) 
                ? (mutation.error as any).response.data.detail[0]?.msg 
                : 'Failed to create subject. Please check the network tab or logs.'}
          </div>
        )}

        <div className="flex justify-end pt-4">
          <Button type="button" variant="outline" className="mr-2" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create Subject'}
          </Button>
        </div>
      </form>
    </FormModal>
  );
}
