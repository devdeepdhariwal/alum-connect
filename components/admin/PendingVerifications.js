'use client';

import { useState, useEffect } from 'react';
import { 
  CheckBadgeIcon, 
  ClockIcon, 
  ExclamationTriangleIcon 
} from '@heroicons/react/24/outline';

export default function PendingVerifications() {
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPendingVerifications();
  }, []);

  const fetchPendingVerifications = async () => {
    try {
      const response = await fetch('/api/admin/pending-verifications');
      if (response.ok) {
        const data = await response.json();
        setPendingUsers(data.users || []);
      }
    } catch (error) {
      console.error('Failed to fetch pending verifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (userId, type) => {
    try {
      const response = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          action: type === 'email' ? 'verify_email' : 'verify_university'
        })
      });

      if (response.ok) {
        setPendingUsers(prev => 
          prev.filter(user => user.id !== userId)
        );
      }
    } catch (error) {
      console.error('Failed to verify user:', error);
    }
  };

  const getPendingType = (user) => {
    if (!user.isVerified) return 'email';
    if (!user.isUniVerified) return 'university';
    return null;
  };

  if (loading) {
    return (
      <div className="bg-white shadow-sm rounded-lg border border-gray-200">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg font-medium leading-6 text-gray-900 mb-4">
            Pending Verifications
          </h3>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between p-3 border border-gray-200 rounded-md animate-pulse">
                <div className="flex-1">
                  <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-300 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow-sm rounded-lg border border-gray-200">
      <div className="px-4 py-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium leading-6 text-gray-900">
            Pending Verifications
          </h3>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            {pendingUsers.length} pending
          </span>
        </div>

        <div className="space-y-3">
          {pendingUsers.length === 0 ? (
            <div className="text-center py-6">
              <CheckBadgeIcon className="mx-auto h-8 w-8 text-green-400" />
              <p className="mt-2 text-sm text-gray-500">
                All verifications are up to date!
              </p>
            </div>
          ) : (
            pendingUsers.slice(0, 5).map((user) => {
              const pendingType = getPendingType(user);
              return (
                <div key={user.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-md hover:bg-gray-50">
                  <div className="flex items-center space-x-3">
                    <div className="flex-shrink-0">
                      {pendingType === 'email' ? (
                        <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500" />
                      ) : (
                        <ClockIcon className="h-5 w-5 text-blue-500" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {user.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {pendingType === 'email' ? 'Email verification' : 'University verification'} • {user.role}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleVerify(user.id, pendingType)}
                    className="ml-3 inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Verify
                  </button>
                </div>
              );
            })
          )}
          
          {pendingUsers.length > 5 && (
            <div className="text-center pt-3">
              <button className="text-sm text-blue-600 hover:text-blue-500 font-medium">
                View all {pendingUsers.length} pending verifications
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
