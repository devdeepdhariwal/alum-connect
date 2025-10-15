'use client';

import { useState } from 'react';
import Link from 'next/link';
import { 
  UsersIcon, 
  UserPlusIcon, 
  CheckBadgeIcon, 
  ClockIcon,
  PlusIcon
} from '@heroicons/react/24/outline';
import { Button } from '../../../../components/ui/button';

export default function UserManagementPage() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-green-600 to-teal-600 rounded-lg shadow-lg">
        <div className="px-6 py-8 text-white">
          <h1 className="text-3xl font-bold">User Management</h1>
          <p className="mt-2 text-green-100">
            Manage all platform users, verifications, and alumni requests
          </p>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link href="/dashboard/admin/users/all" className="group">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <UsersIcon className="h-8 w-8 text-blue-600" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-gray-900 group-hover:text-blue-600">All Users</h3>
                <p className="text-sm text-gray-500">View and manage all platform users</p>
              </div>
            </div>
          </div>
        </Link>

        <Link href="/dashboard/admin/verifications" className="group">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <ClockIcon className="h-8 w-8 text-yellow-600" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-gray-900 group-hover:text-yellow-600">Pending Verifications</h3>
                <p className="text-sm text-gray-500">Review pending user verifications</p>
              </div>
            </div>
          </div>
        </Link>

        <Link href="/dashboard/admin/alumni-requests" className="group">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <UserPlusIcon className="h-8 w-8 text-purple-600" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-gray-900 group-hover:text-purple-600">Alumni Requests</h3>
                <p className="text-sm text-gray-500">Handle alumni role requests</p>
              </div>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
