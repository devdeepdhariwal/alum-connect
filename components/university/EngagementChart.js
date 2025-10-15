'use client';

import { useState } from 'react';
import { ChartBarIcon } from '@heroicons/react/24/outline';

export default function EngagementChart() {
  const [selectedPeriod, setSelectedPeriod] = useState('Last 30 days');
  const periods = ['Last 7 days', 'Last 30 days', 'Last 90 days'];

  return (
    <div className="bg-white overflow-hidden shadow rounded-lg">
      <div className="px-4 py-5 sm:p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">
            Platform Engagement
          </h3>
          <div className="flex space-x-2">
            {periods.map((period) => (
              <button
                key={period}
                onClick={() => setSelectedPeriod(period)}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  selectedPeriod === period
                    ? 'bg-indigo-100 text-indigo-700 font-medium'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {period}
              </button>
            ))}
          </div>
        </div>
        
        <div className="h-80 flex items-center justify-center bg-gray-50 rounded-lg">
          <div className="text-center">
            <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Engagement Analytics</h3>
            <p className="mt-1 text-sm text-gray-500">Chart visualization for {selectedPeriod}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
