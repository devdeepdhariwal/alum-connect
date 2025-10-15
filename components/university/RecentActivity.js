'use client';

import { BellIcon, ClockIcon, UsersIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

export default function RecentActivity() {
  const activities = [
    {
      message: 'New student John Doe registered',
      type: 'registration',
      timestamp: '2 minutes ago'
    },
    {
      message: 'Faculty member Sarah Johnson updated profile',
      type: 'update',
      timestamp: '15 minutes ago'
    },
    {
      message: 'Alumni verification completed for Mike Wilson',
      type: 'verification',
      timestamp: '1 hour ago'
    },
    {
      message: 'New faculty application received',
      type: 'registration',
      timestamp: '2 hours ago'
    },
    {
      message: 'System maintenance completed',
      type: 'other',
      timestamp: '3 hours ago'
    }
  ];

  const getActivityIcon = (type) => {
    switch (type) {
      case 'registration': return UsersIcon;
      case 'verification': return CheckCircleIcon;
      case 'update': return BellIcon;
      default: return BellIcon;
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case 'registration': return 'bg-green-100 text-green-600';
      case 'verification': return 'bg-blue-100 text-blue-600';
      case 'update': return 'bg-yellow-100 text-yellow-600';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  return (
    <div className="bg-white overflow-hidden shadow rounded-lg">
      <div className="px-4 py-5 sm:p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">
            Recent Activity
          </h3>
          <button className="text-sm text-indigo-600 hover:text-indigo-500">
            View all
          </button>
        </div>
        
        <div className="space-y-4">
          {activities.map((activity, index) => {
            const ActivityIcon = getActivityIcon(activity.type);
            const colorClass = getActivityColor(activity.type);
            
            return (
              <div key={index} className="flex items-start space-x-3">
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${colorClass}`}>
                  <ActivityIcon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900">{activity.message}</p>
                  <div className="flex items-center mt-1 text-xs text-gray-500">
                    <ClockIcon className="h-3 w-3 mr-1" />
                    {activity.timestamp}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
