'use client';

import { useState, useEffect } from 'react';
import {
  UsersIcon,
  ChatBubbleLeftRightIcon,
  BriefcaseIcon,
  AcademicCapIcon
} from '@heroicons/react/24/outline';

export default function EngagementChart() {
  const [timeframe, setTimeframe] = useState('7d');
  const [engagementData, setEngagementData] = useState({
    mentorships: { current: 245, change: '+12%' },
    connections: { current: 1420, change: '+8%' },
    jobApplications: { current: 89, change: '+25%' },
    events: { current: 23, change: '+15%' }
  });

  // Simulate chart data
  const chartData = {
    '7d': [65, 72, 68, 75, 82, 90, 95],
    '30d': [45, 52, 48, 65, 72, 78, 82, 88, 85, 90, 95, 92, 98, 105, 110, 108, 115, 120, 118, 125, 130, 128, 135, 140, 138, 145, 150, 148, 155, 160],
    '90d': Array.from({length: 90}, (_, i) => 40 + Math.random() * 120)
  };

  const metrics = [
    {
      name: 'Active Mentorships',
      value: engagementData.mentorships.current,
      change: engagementData.mentorships.change,
      icon: AcademicCapIcon,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50'
    },
    {
      name: 'New Connections',
      value: engagementData.connections.current,
      change: engagementData.connections.change,
      icon: ChatBubbleLeftRightIcon,
      color: 'text-green-600',
      bgColor: 'bg-green-50'
    },
    {
      name: 'Job Applications',
      value: engagementData.jobApplications.current,
      change: engagementData.jobApplications.change,
      icon: BriefcaseIcon,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50'
    },
    {
      name: 'Events Attended',
      value: engagementData.events.current,
      change: engagementData.events.change,
      icon: UsersIcon,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50'
    }
  ];

  return (
    <div className="bg-white shadow-sm rounded-lg border border-gray-200">
      <div className="px-4 py-5 sm:p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-medium leading-6 text-gray-900">
            Platform Engagement
          </h3>
          <div className="flex space-x-2">
            {['7d', '30d', '90d'].map((period) => (
              <button
                key={period}
                onClick={() => setTimeframe(period)}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  timeframe === period
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                {period === '7d' ? 'Last 7 days' : period === '30d' ? 'Last 30 days' : 'Last 90 days'}
              </button>
            ))}
          </div>
        </div>

        {/* Simple Chart Visualization */}
        <div className="mb-6">
          <div className="h-40 flex items-end space-x-1">
            {chartData[timeframe].slice(-20).map((value, index) => (
              <div
                key={index}
                className="flex-1 bg-gradient-to-t from-blue-500 to-blue-300 rounded-t-sm min-h-[4px] transition-all duration-300 hover:from-blue-600 hover:to-blue-400"
                style={{ height: `${(value / 160) * 100}%` }}
                title={`Day ${index + 1}: ${value}%`}
              ></div>
            ))}
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-2">
            <span>{timeframe === '7d' ? '7 days ago' : timeframe === '30d' ? '30 days ago' : '90 days ago'}</span>
            <span>Today</span>
          </div>
        </div>

        {/* Engagement Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((metric) => (
            <div key={metric.name} className={`p-4 rounded-lg ${metric.bgColor}`}>
              <div className="flex items-center justify-between">
                <metric.icon className={`h-6 w-6 ${metric.color}`} />
                <span className={`text-xs font-medium ${metric.color}`}>{metric.change}</span>
              </div>
              <div className="mt-2">
                <p className="text-2xl font-semibold text-gray-900">{metric.value}</p>
                <p className="text-sm text-gray-600 truncate">{metric.name}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
