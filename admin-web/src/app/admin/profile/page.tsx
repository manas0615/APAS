"use client";

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuthStore } from '@/store/authStore';
import { apiClient } from '@/lib/api/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Eye, EyeOff, UserCircle } from 'lucide-react';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';

const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required'),
  new_password: z.string().min(8, 'Password must be at least 8 characters'),
  confirm_password: z.string().min(1, 'Confirm password is required'),
}).refine(data => data.new_password === data.confirm_password, {
  message: "Passwords don't match",
  path: ["confirm_password"],
}).refine(data => data.new_password !== data.current_password, {
  message: "New password cannot be the same as current password",
  path: ["new_password"],
});

type ChangePasswordFormData = z.infer<typeof changePasswordSchema>;

export default function ProfilePage() {
  const { user } = useAuthStore();
  const [profile, setProfile] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isResetFirstModalOpen, setIsResetFirstModalOpen] = useState(false);
  const [isResetSecondModalOpen, setIsResetSecondModalOpen] = useState(false);
  const [resetPassword, setResetPassword] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
  });

  const handleFactoryReset = async () => {
    try {
      setIsResetting(true);
      const { adminService } = await import('@/services/adminService');
      await adminService.factoryReset(resetPassword);
      toast.success('Factory Reset completed successfully. Redirecting...', { duration: 5000 });
      setIsResetSecondModalOpen(false);
      setResetPassword('');
      setTimeout(() => {
        window.location.href = '/admin/dashboard'; // Reloads the app from scratch
      }, 2000);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to complete Factory Reset');
    } finally {
      setIsResetting(false);
    }
  };

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/api/v1/auth/me');
      setProfile(res.data.data);
      setEmail(res.data.data.email || '');
      setPhone(res.data.data.phone_number || '');
    } catch (error) {
      toast.error('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleUpdateProfile = async () => {
    try {
      await apiClient.put('/api/v1/auth/me', { email, phone_number: phone });
      toast.success('Profile updated successfully');
      setIsEditing(false);
      fetchProfile();
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  const onChangePassword = async (data: ChangePasswordFormData) => {
    try {
      await apiClient.post('/api/v1/auth/change-password', {
        current_password: data.current_password,
        new_password: data.new_password
      });
      toast.success('Password changed successfully');
      reset();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to change password.');
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading profile...</div>;
  }

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex items-center space-x-4">
        <UserCircle className="w-12 h-12 text-slate-400" />
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Profile</h1>
          <p className="text-muted-foreground text-sm">Manage your account settings and password.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Profile Details</CardTitle>
            <CardDescription>Your current administrative profile.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Full Name / Username</Label>
              <Input value={profile?.full_name} disabled className="bg-slate-50" />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Input value={profile?.role} disabled className="bg-slate-50" />
            </div>
            <div className="space-y-2">
              <Label>Identifier</Label>
              <Input value={profile?.identifier} disabled className="bg-slate-50" />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                disabled={!isEditing} 
                className={!isEditing ? "bg-slate-50" : ""}
              />
            </div>
            
            {user?.role !== 'ADMIN' && (
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input 
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)} 
                  disabled={!isEditing} 
                  className={!isEditing ? "bg-slate-50" : ""}
                />
              </div>
            )}

            <div className="pt-4 flex justify-end space-x-2">
              {isEditing ? (
                <>
                  <Button variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
                  <Button onClick={handleUpdateProfile}>Save Changes</Button>
                </>
              ) : (
                <Button onClick={() => setIsEditing(true)}>Edit Profile</Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
            <CardDescription>Update your password to keep your account secure.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onChangePassword)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="current_password">Current Password</Label>
                <div className="relative">
                  <Input 
                    id="current_password" 
                    type={showCurrent ? "text" : "password"} 
                    {...register('current_password')} 
                  />
                  <button type="button" className="absolute right-3 top-2.5 text-slate-500" onClick={() => setShowCurrent(!showCurrent)}>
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
                  <button type="button" className="absolute right-3 top-2.5 text-slate-500" onClick={() => setShowNew(!showNew)}>
                    {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.new_password && <p className="text-sm text-red-500">{errors.new_password.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm_password">Confirm New Password</Label>
                <div className="relative">
                  <Input 
                    id="confirm_password" 
                    type={showConfirm ? "text" : "password"} 
                    {...register('confirm_password')} 
                  />
                  <button type="button" className="absolute right-3 top-2.5 text-slate-500" onClick={() => setShowConfirm(!showConfirm)}>
                    {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.confirm_password && <p className="text-sm text-red-500">{errors.confirm_password.message}</p>}
              </div>

              <div className="pt-4">
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? 'Updating...' : 'Change Password'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="pt-8">
        <Card className="border-red-200">
          <CardHeader className="bg-red-50/50 rounded-t-xl border-b border-red-100">
            <CardTitle className="text-red-700 flex items-center gap-2">
              <span className="bg-red-100 p-1 rounded">⚠️</span> Danger Zone
            </CardTitle>
            <CardDescription className="text-red-600">
              Irreversible, destructive actions that affect the entire system.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold text-slate-900">Factory Reset Database</h3>
                <p className="text-sm text-slate-500">
                  Permanently delete all Students, Faculty, Classes, Subjects, Devices, Sessions, and Audit Logs. Only Admin accounts and Departments will remain.
                </p>
              </div>
              <Button variant="destructive" onClick={() => setIsResetFirstModalOpen(true)}>
                Factory Reset
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* First Confirmation Modal */}
      <ConfirmationDialog 
        isOpen={isResetFirstModalOpen}
        onClose={() => setIsResetFirstModalOpen(false)}
        onConfirm={() => {
          setIsResetFirstModalOpen(false);
          setTimeout(() => setIsResetSecondModalOpen(true), 150);
        }}
        title="WARNING: Factory Reset"
        description="You are about to wipe the entire database. This action is IRREVERSIBLE. Are you absolutely sure you want to proceed to the final step?"
        confirmText="Yes, I understand"
        variant="destructive"
      />

      {/* Second Confirmation Modal with Password */}
      {isResetSecondModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6">
              <h2 className="text-xl font-bold text-slate-900 mb-2">Final Confirmation</h2>
              <p className="text-sm text-slate-500 mb-6">
                To confirm the permanent deletion of all operational data, please enter your admin password.
              </p>
              
              <div className="space-y-4 mb-6">
                <div className="space-y-2">
                  <Label htmlFor="reset_password">Admin Password</Label>
                  <Input 
                    id="reset_password" 
                    type="password" 
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    placeholder="Enter your password"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setIsResetSecondModalOpen(false);
                    setResetPassword('');
                  }}
                  disabled={isResetting}
                >
                  Cancel
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={handleFactoryReset}
                  disabled={!resetPassword || isResetting}
                >
                  {isResetting ? 'Wiping Database...' : 'Confirm Factory Reset'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
