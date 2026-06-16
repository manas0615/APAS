"use client";

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { apiClient } from '@/lib/api/client';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required'),
  new_password: z.string().min(12, 'Password must be at least 12 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Must contain at least one lowercase letter')
    .regex(/[0-9].*[0-9]/, 'Must contain at least two numbers'),
  confirm_password: z.string().min(1, 'Confirm password is required'),
}).refine(data => data.new_password === data.confirm_password, {
  message: "Passwords don't match",
  path: ["confirm_password"],
}).refine(data => data.new_password !== data.current_password, {
  message: "New password cannot be the same as current password",
  path: ["new_password"],
});

type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
  });

  const onSubmit = async (data: ChangePasswordFormData) => {
    try {
      await apiClient.post('/api/v1/auth/change-password', {
        current_password: data.current_password,
        new_password: data.new_password
      });
      
      toast.success('Password changed successfully');
      
      // If we had the user info, we update it to not have force_password_change, or we just redirect
      if (user?.role === 'ADMIN') {
        router.push('/admin/dashboard');
      } else {
        // Just logout for safety and require re-login, or we could redirect based on role
        toast.info('Please log in again with your new password.');
        logout();
        router.push('/login');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to change password. Please check your current password.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-lg border-slate-200">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto bg-blue-100 p-3 rounded-full w-16 h-16 flex items-center justify-center mb-2">
            <ShieldCheck className="w-8 h-8 text-blue-600" />
          </div>
          <CardTitle className="text-2xl font-bold">Change Password</CardTitle>
          <CardDescription>
            For security reasons, you must change your password before proceeding.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            
            <div className="space-y-2">
              <Label htmlFor="current_password">Current Password</Label>
              <div className="relative">
                <Input 
                  id="current_password" 
                  type={showCurrent ? "text" : "password"} 
                  {...register('current_password')} 
                />
                <button type="button" className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-700" onClick={() => setShowCurrent(!showCurrent)}>
                  {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.current_password && <p className="text-sm text-red-500">{errors.current_password.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="new_password">New Password</Label>
              <div className="relative">
                <Input 
                  id="new_password" 
                  type={showNew ? "text" : "password"} 
                  {...register('new_password')} 
                />
                <button type="button" className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-700" onClick={() => setShowNew(!showNew)}>
                  {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.new_password && <p className="text-sm text-red-500">{errors.new_password.message}</p>}
              <p className="text-xs text-muted-foreground">
                Minimum 12 characters. Must include uppercase, lowercase, and at least two numbers.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm_password">Confirm New Password</Label>
              <div className="relative">
                <Input 
                  id="confirm_password" 
                  type={showConfirm ? "text" : "password"} 
                  {...register('confirm_password')} 
                />
                <button type="button" className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-700" onClick={() => setShowConfirm(!showConfirm)}>
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.confirm_password && <p className="text-sm text-red-500">{errors.confirm_password.message}</p>}
            </div>

            <div className="pt-4">
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Changing Password...' : 'Change Password'}
              </Button>
            </div>
            
            <div className="text-center mt-4">
              <Button variant="link" onClick={() => { logout(); router.push('/login'); }} type="button" className="text-sm text-slate-500">
                Cancel & Sign Out
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
