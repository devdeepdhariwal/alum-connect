'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  HomeIcon, 
  UsersIcon, 
  BuildingOfficeIcon,
  CheckBadgeIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  AcademicCapIcon,
  SpeakerWaveIcon,
  ExclamationTriangleIcon,
  Bars3Icon,
  XMarkIcon
} from '@heroicons/react/24/outline';

const navigation = [
  { name: 'Dashboard', href: '/dashboard/admin', icon: HomeIcon },
  { name: 'University Management', href: '/dashboard/admin/universities', icon: BuildingOfficeIcon },
  { name: 'User Management', href: '/dashboard/admin/users', icon: UsersIcon },
  { name: 'Verifications', href: '/dashboard/admin/verifications', icon: CheckBadgeIcon },
  { name: 'Analytics & Insights', href: '/dashboard/admin/analytics', icon: ChartBarIcon },
  { name: 'Communication', href: '/dashboard/admin/communications', icon: SpeakerWaveIcon },
  { name: 'Platform Settings', href: '/dashboard/admin/settings', icon: Cog6ToothIcon },
  { name: 'System Health', href: '/dashboard/admin/system-health', icon: ExclamationTriangleIcon },
];

export default function Sidebar({ sidebarOpen, setSidebarOpen }) {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-50 flex flex-col bg-white shadow-xl
        ${sidebarOpen ? 'w-64' : 'w-20'} 
        transition-all duration-300 ease-in-out
        border-r border-gray-200
        lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center justify-between px-4 border-b border-gray-200">
          <div className="flex items-center">
            <AcademicCapIcon className="h-8 w-8 text-blue-600" />
            {sidebarOpen && (
              <span className="ml-2 text-xl font-bold text-gray-900">
                Alumni Admin
              </span>
            )}
          </div>
          
          {/* Mobile close button */}
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded-md text-gray-400 hover:text-gray-600"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = pathname.startsWith(item.href);
            
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`
                  group flex items-center px-2 py-3 text-sm font-medium rounded-md
                  transition-colors duration-200 relative
                  ${isActive 
                    ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700' 
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }
                  ${!sidebarOpen ? 'justify-center' : ''}
                `}
                title={!sidebarOpen ? item.name : ''}
              >
                <item.icon 
                  className={`
                    ${sidebarOpen ? 'mr-3' : ''} 
                    h-6 w-6 flex-shrink-0
                    ${isActive ? 'text-blue-700' : 'text-gray-400 group-hover:text-gray-500'}
                  `}
                />
                {sidebarOpen && (
                  <span className="truncate">{item.name}</span>
                )}
                
                {/* Active indicator for collapsed state */}
                {!sidebarOpen && isActive && (
                  <div className="absolute right-1 top-1 w-2 h-2 bg-blue-600 rounded-full"></div>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar toggle */}
        <div className="p-2 border-t border-gray-200">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className={`
              w-full flex items-center px-2 py-2 text-sm font-medium text-gray-600 rounded-md 
              hover:bg-gray-50 hover:text-gray-900 transition-colors duration-200
              ${!sidebarOpen ? 'justify-center' : ''}
            `}
            title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            <svg
              className={`h-5 w-5 transform transition-transform duration-200 ${sidebarOpen ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
            </svg>
            {sidebarOpen && <span className="ml-2">Collapse</span>}
          </button>
        </div>
      </div>
    </>
  );
}
