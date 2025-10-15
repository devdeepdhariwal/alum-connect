'use client';

import { useState, useEffect } from 'react';
import {
  ServerIcon,
  WifiIcon,
  CpuChipIcon,
  CircleStackIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';

export default function SystemHealth({ healthScore = 98 }) {
  const [systemMetrics, setSystemMetrics] = useState({
    serverStatus: 'healthy',
    databaseStatus: 'healthy',
    apiLatency: 45,
    activeUsers: 1250,
    errorRate: 0.12,
    lastUpdated: new Date()
  });

  useEffect(() => {
    // Simulate real-time updates
    const interval = setInterval(() => {
      setSystemMetrics(prev => ({
        ...prev,
        apiLatency: 40 + Math.random() * 20,
        activeUsers: 1200 + Math.floor(Math.random() * 100),
        errorRate: Math.random() * 0.5,
        lastUpdated: new Date()
      }));
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy': return 'text-green-600';
      case 'warning': return 'text-yellow-600';
      case 'critical': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'healthy': return CheckCircleIcon;
      case 'warning': 
      case 'critical': return ExclamationTriangleIcon;
      default: return CircleStackIcon;
    }
  };

  const metrics = [
    {
      name: 'Server Status',
      value: systemMetrics.serverStatus,
      icon: ServerIcon,
      status: systemMetrics.serverStatus
    },
    {
      name: 'Database',
      value: systemMetrics.databaseStatus,
      icon: CircleStackIcon,
      status: systemMetrics.databaseStatus
    },
    {
      name: 'API Latency',
      value: `${systemMetrics.apiLatency.toFixed(0)}ms`,
      icon: WifiIcon,
      status: systemMetrics.apiLatency > 100 ? 'warning' : 'healthy'
    },
    {
      name: 'Error Rate',
      value: `${systemMetrics.errorRate.toFixed(2)}%`,
      icon: CpuChipIcon,
      status: systemMetrics.errorRate > 1 ? 'critical' : systemMetrics.errorRate > 0.5 ? 'warning' : 'healthy'
    }
  ];

  return (
    <div className="bg-white shadow-sm rounded-lg border border-gray-200">
      <div className="px-4 py-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium leading-6 text-gray-900">
            System Health
          </h3>
          <div className="flex items-center space-x-2">
            <div className={`w-3 h-3 rounded-full ${healthScore > 95 ? 'bg-green-500' : healthScore > 90 ? 'bg-yellow-500' : 'bg-red-500'}`}></div>
            <span className="text-2xl font-bold text-gray-900">{healthScore}%</span>
          </div>
        </div>

        {/* Health Score Progress */}
        <div className="mb-6">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Overall Health</span>
            <span>{healthScore}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${
                healthScore > 95 ? 'bg-green-500' : 
                healthScore > 90 ? 'bg-yellow-500' : 
                'bg-red-500'
              }`}
              style={{ width: `${healthScore}%` }}
            ></div>
          </div>
        </div>

        {/* System Metrics */}
        <div className="space-y-4">
          {metrics.map((metric) => {
            const StatusIcon = getStatusIcon(metric.status);
            return (
              <div key={metric.name} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <metric.icon className="h-5 w-5 text-gray-400" />
                  <span className="text-sm font-medium text-gray-900">{metric.name}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600 capitalize">{metric.value}</span>
                  <StatusIcon className={`h-4 w-4 ${getStatusColor(metric.status)}`} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Active Users */}
        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-900">Active Users</span>
            <span className="text-lg font-semibold text-blue-600">{systemMetrics.activeUsers.toLocaleString()}</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Last updated: {systemMetrics.lastUpdated.toLocaleTimeString()}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="mt-4 flex space-x-2">
          <button className="flex-1 bg-blue-50 text-blue-700 px-3 py-2 rounded-md text-sm font-medium hover:bg-blue-100 transition-colors">
            View Details
          </button>
          <button className="flex-1 bg-gray-50 text-gray-700 px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-100 transition-colors">
            Refresh
          </button>
        </div>
      </div>
    </div>
  );
}
