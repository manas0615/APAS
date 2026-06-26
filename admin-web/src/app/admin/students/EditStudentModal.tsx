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

const editStudentSchema = z.object({
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  full_name: z.string().min(1, 'Full name is required').optional().or(z.literal('')),
  roll_number: z.string().optional().or(z.literal('')),
  department_id: z.string().uuid('Invalid department').optional().or(z.literal('')),
  class_id: z.string().uuid('Invalid class').optional().or(z.literal('')),
  phone_number: z.string().optional().or(z.literal('')),
});

type EditStudentFormData = z.infer<typeof editStudentSchema>;

interface EditStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  departments: any[];
  classes: any[];
  student: any;
}

export function EditStudentModal({ isOpen, onClose, departments, classes, student }: EditStudentModalProps) {
  const queryClient = useQueryClient();
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, setValue, watch } = useForm<EditStudentFormData>({
    resolver: zodResolver(editStudentSchema),
  });

  useEffect(() => {
    if (student) {
      reset({
        email: student.email || '',
        full_name: student.full_name || '',
        roll_number: student.roll_number || '',
        department_id: student.department_id || '',
        class_id: student.class_id || '',
        phone_number: student.phone_number || '',
      });
      setValue('department_id', student.department_id || '');
      setValue('class_id', student.class_id || '');
    }
  }, [student, reset, setValue]);

  const departmentId = watch('department_id');
  const filteredClasses = classes.filter(c => !departmentId || c.department_id === departmentId);

  const mutation = useMutation({
    mutationFn: (data: any) => adminService.updateStudent(student.id, data),
    onSuccess: () => {
      toast.success('Student updated successfully');
      queryClient.invalidateQueries({ queryKey: ['students'] });
      onClose();
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : (Array.isArray(detail) ? detail[0]?.msg : 'Failed to update student'));
    }
  });

  const onSubmit = (data: EditStudentFormData) => {
    const payload = {
      email: data.email || null,
      full_name: data.full_name || null,
      roll_number: data.roll_number || null,
      department_id: data.department_id || null,
      class_id: data.class_id || null,
      phone_number: data.phone_number || null,
    };
    mutation.mutate(payload);
  };

  if (!student) return null;

  return (
    <FormModal isOpen={isOpen} onClose={onClose} title="Edit Student">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>PRN (Read Only)</Label>
            <Input value={student.prn} disabled />
          </div>
          <div className="space-y-2">
            <Label htmlFor="full_name">Full Name</Label>
            <Input id="full_name" {...register('full_name')} />
            {errors.full_name && <span className="text-sm text-red-500">{errors.full_name.message}</span>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="roll_number">Roll Number</Label>
            <Input id="roll_number" {...register('roll_number')} />
            {errors.roll_number && <span className="text-sm text-red-500">{errors.roll_number.message}</span>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register('email')} />
            {errors.email && <span className="text-sm text-red-500">{errors.email.message}</span>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone_number">Phone Number</Label>
            <Input id="phone_number" {...register('phone_number')} />
            {errors.phone_number && <span className="text-sm text-red-500">{errors.phone_number.message}</span>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Department</Label>
            <Select value={departmentId} onValueChange={(val: string | null) => val && setValue('department_id', val)}>
              <SelectTrigger>
                <SelectValue placeholder="Select department">
                  {departmentId ? departments.find((d: any) => d.id === departmentId)?.name : undefined}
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
          <div className="space-y-2">
            <Label>Class</Label>
            <Select value={watch('class_id')} onValueChange={(val: string | null) => val && setValue('class_id', val)} disabled={!departmentId}>
              <SelectTrigger>
                <SelectValue placeholder="Select class">
                  {/* eslint-disable-next-line react-hooks/incompatible-library */}
                  {watch('class_id') ? (() => {
                    const cls = filteredClasses.find((c: any) => c.id === watch('class_id'));
                    return cls ? (cls.display_name || `${cls.semester} - ${cls.division}`) : undefined;
                  })() : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {filteredClasses.map((c: any) => (
                  <SelectItem key={c.id} value={c.id}>{c.display_name || `${c.semester} - ${c.division}`}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.class_id && <span className="text-sm text-red-500">{errors.class_id.message}</span>}
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button type="button" variant="outline" className="mr-2" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Updating...' : 'Update Student'}
          </Button>
        </div>
      </form>
    </FormModal>
  );
}
