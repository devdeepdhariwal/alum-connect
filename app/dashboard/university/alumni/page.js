'use client';

import { useState, useEffect } from 'react';
import { 
  UserGroupIcon,
  PlusIcon,
  CheckCircleIcon,
  ChatBubbleLeftRightIcon,
  MagnifyingGlassIcon,
  DocumentArrowUpIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import AllAlumni from '../../../../components/university/alumni/AllAlumni';
import AddAlumni from '../../../../components/university/alumni/AddAlumni';
import Verifications from '../../../../components/university/alumni/Verifications';
import Chats from '../../../../components/university/alumni/Chats';

const tabs = [
  {
    id: 'all',
    name: 'All Alumni',
    icon: UserGroupIcon,
    component: AllAlumni,
    description: 'View and manage all alumni'
  },
  {
    id: 'add',
    name: 'Add Alumni',
    icon: PlusIcon,
    component: AddAlumni,
    description: 'Add alumni via Excel or manually'
  },
  {
    id: 'verifications',
    name: 'Verifications',
    icon: CheckCircleIcon,
    component: Verifications,
    description: 'Review pending verifications'
  },
  {
    id: 'chats',
    name: 'Chats',
    icon: ChatBubbleLeftRightIcon,
    component: Chats,
    description: 'Alumni communications'
  }
];

export default function AlumniManagement() {
  const [activeTab, setActiveTab] = useState('all');
  const [stats, setStats] = useState({
    totalAlumni: 0,
    totalRegistered: 0,
    pendingVerifications: 0,
    activeChats: 0,
    recentImports: 0,
    blockedAlumni: 0,
    loading: true
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/university/alumni/stats');
      if (response.ok) {
        const data = await response.json();
        setStats({ ...data, loading: false });
      } else {
        // Set mock data for testing
        setStats({
          totalAlumni: 856,
          totalRegistered: 542,
          pendingVerifications: 12,
          activeChats: 28,
          recentImports: 8,
          blockedAlumni: 2,
          loading: false
        });
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
      setStats(prev => ({ ...prev, loading: false }));
    }
  };

  const ActiveComponent = tabs.find(tab => tab.id === activeTab)?.component;

  if (stats.loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 rounded-lg shadow-lg">
        <div className="px-6 py-8 text-white relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Alumni Management</h1>
              <p className="mt-2 text-purple-100">
                Manage alumni, verifications, imports, and communications
              </p>
            </div>
            <div className="hidden md:flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-purple-200">Total Alumni</p>
                <p className="text-2xl font-semibold text-white">{stats.totalAlumni}</p>
              </div>
              {stats.pendingVerifications > 0 && (
                <div className="bg-red-500/20 border border-red-400/50 rounded-lg px-3 py-2 flex items-center">
                  <ExclamationTriangleIcon className="h-4 w-4 text-red-200 mr-2" />
                  <span className="text-sm text-red-200">{stats.pendingVerifications} Pending</span>
                </div>
              )}
            </div>
          </div>
          {/* Background decoration */}
          <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white/5 rounded-full"></div>
          <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-32 h-32 bg-white/5 rounded-full"></div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                <UserGroupIcon className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Alumni</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalAlumni}</p>
              <p className="text-xs text-gray-400">In database</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                <CheckCircleIcon className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Registered</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalRegistered}</p>
              <p className="text-xs text-gray-400">Active accounts</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center">
                <ExclamationTriangleIcon className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Pending Verification</p>
              <p className="text-2xl font-bold text-gray-900">{stats.pendingVerifications}</p>
              <p className="text-xs text-gray-400">Need review</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center">
                <ChatBubbleLeftRightIcon className="h-6 w-6 text-white" />
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Active Chats</p>
              <p className="text-2xl font-bold text-gray-900">{stats.activeChats}</p>
              <p className="text-xs text-gray-400">Ongoing conversations</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6" aria-label="Tabs">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors group
                    ${isActive
                      ? 'border-purple-500 text-purple-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }
                  `}
                >
                  <tab.icon className={`mr-2 h-5 w-5 ${isActive ? 'text-purple-600' : 'text-gray-400 group-hover:text-gray-500'}`} />
                  <div className="text-left">
                    <div>{tab.name}</div>
                    <div className="text-xs text-gray-400 font-normal">{tab.description}</div>
                  </div>
                  {tab.id === 'verifications' && stats.pendingVerifications > 0 && (
                    <span className="ml-2 bg-red-100 text-red-600 py-0.5 px-2 rounded-full text-xs font-medium">
                      {stats.pendingVerifications}
                    </span>
                  )}
                  {tab.id === 'chats' && stats.activeChats > 0 && (
                    <span className="ml-2 bg-green-100 text-green-600 py-0.5 px-2 rounded-full text-xs font-medium">
                      {stats.activeChats}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {ActiveComponent && <ActiveComponent onStatsUpdate={fetchStats} />}
        </div>
      </div>
    </div>
  );
}
