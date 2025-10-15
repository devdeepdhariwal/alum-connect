'use client';

import { useState, useEffect } from 'react';
import { 
  UsersIcon, 
  BuildingOfficeIcon, 
  CheckBadgeIcon, 
  ClockIcon,
  CurrencyDollarIcon,
  SpeakerWaveIcon,
  ExclamationTriangleIcon,
  ArrowTrendingUpIcon  
} from '@heroicons/react/24/outline';
import StatsCard from '../../../components/admin/StatsCard';
import RecentActivity from '../../../components/admin/RecentActivity';
import PendingVerifications from '../../../components/admin/PendingVerifications';
import QuickActions from '../../../components/admin/QuickActions';
import SystemHealth from '../../../components/admin/SystemHealth';
import EngagementChart from '../../../components/admin/EngagementChart';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalUniversities: 0,
    pendingVerifications: 0,
    recentRegistrations: 0,
    monthlyRevenue: 0,
    activeConnections: 0,
    supportTickets: 0,
    systemHealth: 98,
    loading: true
  });

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const response = await fetch('/api/admin/dashboard-stats');
      if (response.ok) {
        const data = await response.json();
        setStats({ ...data, loading: false });
      }
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
      setStats(prev => ({ ...prev, loading: false }));
    }
  };

  const statsCards = [
    {
      name: 'Total Users',
      value: stats.totalUsers,
      change: '+12%',
      changeType: 'increase',
      icon: UsersIcon,
      color: 'blue',
      description: 'Active platform users'
    },
    {
      name: 'Universities',
      value: stats.totalUniversities,
      change: '+2%',
      changeType: 'increase',
      icon: BuildingOfficeIcon,
      color: 'green',
      description: 'Registered institutions'
    },
    {
      name: 'Monthly Revenue',
      value: `$${stats.monthlyRevenue?.toLocaleString() || 0}`,
      change: '+18%',
      changeType: 'increase',
      icon: CurrencyDollarIcon,
      color: 'purple',
      description: 'Subscription revenue'
    },
    {
      name: 'Active Connections',
      value: stats.activeConnections,
      change: '+45%',
      changeType: 'increase',
      icon: ArrowTrendingUpIcon  ,
      color: 'orange',
      description: 'Alumni-student connections'
    },
    {
      name: 'Pending Verifications',
      value: stats.pendingVerifications,
      change: '-8%',
      changeType: 'decrease',
      icon: ClockIcon,
      color: 'yellow',
      description: 'Awaiting approval'
    },
    {
      name: 'Support Tickets',
      value: stats.supportTickets,
      change: '-15%',
      changeType: 'decrease',
      icon: SpeakerWaveIcon,
      color: 'red',
      description: 'Open tickets'
    },
    {
      name: 'System Health',
      value: `${stats.systemHealth}%`,
      change: '+2%',
      changeType: 'increase',
      icon: ExclamationTriangleIcon,
      color: 'green',
      description: 'Platform uptime'
    },
    {
      name: 'New Registrations',
      value: stats.recentRegistrations,
      change: '+23%',
      changeType: 'increase',
      icon: CheckBadgeIcon,
      color: 'blue',
      description: 'This week'
    }
  ];

  if (stats.loading) {
    return (
      <div className="space-y-6">
        {/* Loading skeleton */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="bg-white overflow-hidden shadow rounded-lg animate-pulse">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="h-8 w-8 bg-gray-300 rounded"></div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <div className="h-4 bg-gray-300 rounded w-20 mb-2"></div>
                    <div className="h-6 bg-gray-300 rounded w-16"></div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Enhanced Welcome Header */}
      <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 rounded-lg shadow-lg">
        <div className="px-6 py-8 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Alumni Platform Control Center</h1>
              <p className="mt-2 text-blue-100">
                Comprehensive university management, analytics, and communication tools
              </p>
            </div>
            <div className="hidden md:flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-blue-200">System Status</p>
                <p className="text-xl font-semibold text-white">{stats.systemHealth}% Uptime</p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <ExclamationTriangleIcon className="h-6 w-6 text-white" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Stats Grid - 4 columns, 2 rows */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((stat) => (
          <StatsCard key={stat.name} {...stat} />
        ))}
      </div>

      {/* Main Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Engagement Chart - Takes 2 columns */}
        <div className="lg:col-span-2">
          <EngagementChart />
        </div>

        {/* System Health - Takes 1 column */}
        <div>
          <SystemHealth healthScore={stats.systemHealth} />
        </div>
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity - Takes 2 columns */}
        <div className="lg:col-span-2">
          <RecentActivity />
        </div>

        {/* Right Sidebar - Takes 1 column */}
        <div className="space-y-6">
          <QuickActions />
          <PendingVerifications />
        </div>
      </div>
    </div>
  );
}
