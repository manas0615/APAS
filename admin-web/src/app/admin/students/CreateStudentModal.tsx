import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormModal } from '@/components/shared/FormModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Copy, CheckCircle2, Download, Printer } from 'lucide-react';
import { printCredentialSlip } from '@/utils/printCredentialSlip';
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

const createStudentSchema = z.object({
  prn: z.string().min(1, 'PRN is required').regex(/^[a-zA-Z0-9]+$/, 'PRN must be alphanumeric'),
  roll_number: z.string().regex(/^\d+$/, 'Roll number must contain only numbers').optional().or(z.literal('')),
  full_name: z.string().min(1, 'Full name is required').regex(/^[a-zA-Z\s]+$/, 'Full name must contain only alphabets'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  department_id: z.string().min(1, 'Department is required').uuid('Invalid department'),
  class_id: z.string().min(1, 'Class is required').uuid('Invalid class'),
  phone_number: z.string().regex(/^\d+$/, 'Phone number must contain only numbers').optional().or(z.literal('')),
});

type CreateStudentFormData = z.infer<typeof createStudentSchema>;

interface CreateStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  departments: any[];
  classes: any[];
}

export function CreateStudentModal({ isOpen, onClose, departments, classes }: CreateStudentModalProps) {
  const queryClient = useQueryClient();
  
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, setValue, watch } = useForm<CreateStudentFormData>({
    resolver: zodResolver(createStudentSchema),
    defaultValues: {
      prn: '',
      roll_number: '',
      full_name: '',
      email: '',
      department_id: '',
      class_id: '',
      phone_number: '',
    }
  });

  React.useEffect(() => {
    if (isOpen) {
      reset();
      setCreatedSlipData(null);
    }
  }, [isOpen, reset]);

  const departmentId = watch('department_id');
  const filteredClasses = classes.filter(c => !departmentId || c.department_id === departmentId);

  const [createdSlipData, setCreatedSlipData] = useState<{
    name: string;
    prn: string;
    temporaryPassword: string;
  } | null>(null);

  const mutation = useMutation({
    mutationFn: (data: any) => adminService.createStudent(data),
    onSuccess: (data: any, variables: any) => {
      toast.success('Student created successfully');
      queryClient.invalidateQueries({ queryKey: ['students'] });
      setCreatedSlipData({
        name: variables.full_name,
        prn: variables.prn,
        temporaryPassword: data.temporary_password,
      });
    },
    onError: (error: any) => {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : (Array.isArray(detail) ? detail[0]?.msg : 'Failed to create student'));
    }
  });

  const onSubmit = (data: CreateStudentFormData) => {
    const payload = {
      ...data,
      email: data.email || null,
      department_id: data.department_id || null,
      class_id: data.class_id || null,
      phone_number: data.phone_number || null,
    };
    mutation.mutate(payload);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const formView = (
    <FormModal isOpen={isOpen} onClose={handleClose} title="Create Student">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="prn">PRN <span className="text-red-500">*</span></Label>
            <Input id="prn" {...register('prn')} />
            {errors.prn && <span className="text-sm text-red-500">{errors.prn.message}</span>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="roll_number">Roll Number</Label>
            <Input id="roll_number" {...register('roll_number')} />
            {errors.roll_number && <span className="text-sm text-red-500">{errors.roll_number.message}</span>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="full_name">Full Name <span className="text-red-500">*</span></Label>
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
            <Label htmlFor="phone_number">Phone Number</Label>
            <Input id="phone_number" {...register('phone_number')} />
            {errors.phone_number && <span className="text-sm text-red-500">{errors.phone_number.message}</span>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Department</Label>
            <Select value={watch('department_id')} onValueChange={(val: string | null) => val && setValue('department_id', val)}>
              <SelectTrigger>
                <SelectValue placeholder="Select department">
                  {/* eslint-disable-next-line react-hooks/incompatible-library */}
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
          <Button type="button" variant="outline" className="mr-2" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create Student'}
          </Button>
        </div>
      </form>
    </FormModal>
  );

  const successView = (
    <FormModal isOpen={isOpen} onClose={() => {
      setCreatedSlipData(null);
      reset();
      onClose();
    }} title="Student Created">
      <div className="flex flex-col items-center justify-center space-y-6 py-4">
        <CheckCircle2 className="w-16 h-16 text-emerald-500" />
        <div className="text-center">
          <h3 className="text-xl font-semibold">Success!</h3>
          <p className="text-sm text-muted-foreground mt-2">
            The student account has been created. Here is their temporary password.
          </p>
        </div>
        <div className="flex items-center space-x-2 bg-slate-100 p-3 rounded-md w-full">
          <code className="flex-1 text-center text-lg font-mono tracking-wider">{createdSlipData?.temporaryPassword}</code>
          <Button variant="ghost" size="sm" onClick={() => {
            navigator.clipboard.writeText(createdSlipData?.temporaryPassword || '');
            toast.success('Password copied to clipboard');
          }}>
            <Copy className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex w-full gap-2 mt-4">
          <Button 
            className="flex-1" 
            variant="outline"
            onClick={() => {
              if (createdSlipData) {
                printCredentialSlip({
                  name: createdSlipData.name,
                  role: 'Student',
                  identifierLabel: 'PRN',
                  identifier: createdSlipData.prn,
                  temporaryPassword: createdSlipData.temporaryPassword
                });
                toast.success('Credential slip printed');
              }
            }}
          >
            <Printer className="w-4 h-4 mr-2" />
            Print Slip
          </Button>
          <Button 
            className="flex-1 bg-blue-600 hover:bg-blue-700" 
            onClick={() => {
              if (createdSlipData) {
                printCredentialSlip({
                  name: createdSlipData.name,
                  role: 'Student',
                  identifierLabel: 'PRN',
                  identifier: createdSlipData.prn,
                  temporaryPassword: createdSlipData.temporaryPassword
                });
                toast.success('Credential slip downloaded');
              }
            }}
          >
            <Download className="w-4 h-4 mr-2" />
            Download PDF
          </Button>
        </div>
        <p className="text-xs text-amber-600 font-medium text-center bg-amber-50 p-2 rounded w-full">
          Please copy or download this password now. It will not be shown again.
        </p>
        <Button className="w-full" variant="secondary" onClick={() => {
          setCreatedSlipData(null);
          reset();
          onClose();
        }}>
          Close
        </Button>
      </div>
    </FormModal>
  );

  return createdSlipData ? successView : formView;
}
