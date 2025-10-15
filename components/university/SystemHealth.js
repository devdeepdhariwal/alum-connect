'use client';

import { ServerIcon, CpuChipIcon } from '@heroicons/react/24/outline';

export default function SystemHealth({ healthScore = 98 }) {
  return (
    <div className="bg-white overflow-hidden shadow rounded-lg">
      <div className="px-4 py-5 sm:p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900">
            System Health
          </h3>
          <div className="flex items-center">
            <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
            <span className="text-2xl font-bold text-gray-900">{healthScore}%</span>
          </div>
        </div>
        
        <div className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600">Overall Health</span>
              <span className="text-sm font-medium">{healthScore}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-500 h-2 rounded-full transition-all duration-300"
                style={{width: `${healthScore}%`}}
              ></div>
            </div>
          </div>
          
          <div className="space-y-3 pt-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <ServerIcon className="h-4 w-4 text-gray-400 mr-2" />
                <span className="text-sm text-gray-600">Server Status</span>
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                <span className="text-sm font-medium text-green-500">Healthy</span>
              </div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <CpuChipIcon className="h-4 w-4 text-gray-400 mr-2" />
                <span className="text-sm text-gray-600">Database</span>
              </div>
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                <span className="text-sm font-medium text-green-500">Optimal</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
