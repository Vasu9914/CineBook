import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthStore } from '../store/useAuthStore';
import { authApi } from '../api/authApi';
import { User, Mail, Lock, Save, KeyRound } from 'lucide-react';
import { toast } from 'react-toastify';
import { FormField, IconInput } from '../components/FormField';

const profileSchema = z.object({
  name: z.string().min(2, 'Name is required'),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(6, 'Current password must be at least 6 characters'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

export const ProfilePage = () => {
  const { user, updateProfile } = useAuthStore();
  const [activeTab, setActiveTab] = useState('details');
  const [loading, setLoading] = useState(false);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || user?.fullName || 'John Doe',
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors },
  } = useForm({
    resolver: zodResolver(passwordSchema),
  });

  const onUpdateProfile = async (data) => {
    setLoading(true);
    try {
      await updateProfile(data);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.message || 'Profile update failed.');
    } finally {
      setLoading(false);
    }
  };

  const onChangePassword = async (data) => {
    setLoading(true);
    try {
      await authApi.changePassword(data);
      toast.success('Password updated successfully!');
      resetPasswordForm();
    } catch (err) {
      toast.error(err.message || 'Password update failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-16">
      
      {/* Profile Header */}
      <div className="bg-[#121824] p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-xl flex items-center space-x-6">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-red-900/40 shrink-0">
          {user?.fullName ? user.fullName[0].toUpperCase() : 'U'}
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            {user?.fullName || 'User Profile'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {user?.email} • <span className="text-amber-400 font-semibold">{user?.role || 'USER'}</span>
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 space-x-6 text-sm font-semibold">
        <button
          onClick={() => setActiveTab('details')}
          className={`pb-3 transition-colors flex items-center space-x-2 ${
            activeTab === 'details'
              ? 'text-red-500 border-b-2 border-red-500'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Edit Profile</span>
        </button>
        
        <button
          onClick={() => setActiveTab('security')}
          className={`pb-3 transition-colors flex items-center space-x-2 ${
            activeTab === 'security'
              ? 'text-red-500 border-b-2 border-red-500'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          <span>Security & Password</span>
        </button>
      </div>

      {/* Edit Profile Details */}
      {activeTab === 'details' && (
        <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="bg-[#121824] p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-xl space-y-5">
          <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
            Personal Details
          </h2>

          <FormField label="Full Name (`name`)" error={profileErrors.name?.message}>
            <IconInput icon={User} {...registerProfile('name')} type="text" placeholder="John Doe" />
          </FormField>

          <FormField label="Email Address (Read-only)">
            <IconInput
              icon={Mail}
              type="email"
              disabled
              value={user?.email || ''}
              className="!bg-slate-950 !border-slate-800 !text-slate-500 cursor-not-allowed"
            />
          </FormField>

          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-red-900/40 flex items-center space-x-2 transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </form>
      )}

      {/* Change Password */}
      {activeTab === 'security' && (
        <form onSubmit={handlePasswordSubmit(onChangePassword)} className="bg-[#121824] p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-xl space-y-5">
          <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
            Change Password
          </h2>

          <FormField label="Current Password (`currentPassword`)" error={passwordErrors.currentPassword?.message}>
            <IconInput icon={Lock} {...registerPassword('currentPassword')} type="password" placeholder="OldPass123" />
          </FormField>

          <FormField label="New Password" error={passwordErrors.newPassword?.message}>
            <IconInput icon={Lock} {...registerPassword('newPassword')} type="password" placeholder="••••••••" />
          </FormField>

          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-red-900/40 flex items-center space-x-2 transition-all disabled:opacity-50"
          >
            <KeyRound className="w-4 h-4" />
            <span>{loading ? 'Updating...' : 'Update Password'}</span>
          </button>
        </form>
      )}
    </div>
  );
};
