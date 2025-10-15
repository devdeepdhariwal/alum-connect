'use client';

import { CheckCircleIcon, ClockIcon } from '@heroicons/react/24/outline';

export default function PendingVerifications() {
  const verifications = [
    {
      name: 'John Doe',
      type: 'Student',
      submitted: '2 hours ago',
      priority: 'high'
    },
    {
      name: 'Sarah Johnson',
      type: 'Faculty',
      submitted: '4 hours ago',
      priority: 'medium'
    },
    {
      name: 'Mike Wilson',
      type: 'Alumni',
      submitted: '1 day ago',
      priority: 'low'
    }
  ];

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-600';
      case 'medium': return 'bg-yellow-100 text-yellow-600';
      case 'low': return 'bg-green-100 text-green-600';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  return (
    <div className="bg-white overflow-hidden shadow rounded-lg">
      <div className="px-4 py-5 sm:p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">
            Pending Verifications
          </h3>
          <span className="text-sm text-gray-500">{verifications.length} pending</span>
        </div>
        
        <div className="space-y-3">
          {verifications.map((item, index) => (
            <div key={index} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
              <div className="flex items-center space-x-3">
                <ClockIcon className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium text-gray-900">{item.name}</p>
                  <p className="text-xs text-gray-500">{item.type} • {item.submitted}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <span className={`px-2 py-1 text-xs rounded-full ${getPriorityColor(item.priority)}`}>
                  {item.priority}
                </span>
                <button className="text-indigo-600 hover:text-indigo-500">
                  <CheckCircleIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
