'use client';

import { useState, useEffect } from 'react';
import { 
  CheckCircleIcon,
  XMarkIcon,
  ClockIcon,
  UserIcon,
  AcademicCapIcon,
  BuildingOfficeIcon
} from '@heroicons/react/24/outline';

export default function Verifications({ onStatsUpdate }) {
  const [verificationRequests, setVerificationRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVerificationRequests();
  }, []);

  const fetchVerificationRequests = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/university/faculty/verification-requests');
      if (response.ok) {
        const data = await response.json();
        setVerificationRequests(data.requests);
      }
    } catch (error) {
      console.error('Failed to fetch verification requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerificationAction = async (facultyId, action) => {
    try {
      const response = await fetch('/api/university/faculty/verification-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ facultyId, action })
      });

      if (response.ok) {
        fetchVerificationRequests();
        onStatsUpdate();
      }
    } catch (error) {
      console.error('Verification action error:', error);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="bg-white border border-gray-200 rounded-lg p-6 animate-pulse">
            <div className="flex items-center space-x-4">
              <div className="h-12 w-12 bg-gray-300 rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-300 rounded w-1/4 mb-2"></div>
                <div className="h-3 bg-gray-300 rounded w-1/3"></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (verificationRequests.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-12 text-center">
        <CheckCircleIcon className="mx-auto h-12 w-12 text-green-400" />
        <h3 className="mt-4 text-lg font-medium text-gray-900">All caught up!</h3>
        <p className="mt-2 text-sm text-gray-500">
          No pending faculty verification requests at the moment.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex">
          <ClockIcon className="h-5 w-5 text-yellow-400" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800">
              Pending Verifications ({verificationRequests.length})
            </h3>
            <p className="mt-1 text-sm text-yellow-700">
              These faculty members have registered but need university verification to access the platform.
            </p>
          </div>
        </div>
      </div>

      {verificationRequests.map((request) => (
        <div key={request._id} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
                  <UserIcon className="h-6 w-6 text-indigo-600" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-lg font-medium text-gray-900">{request.name}</h4>
                <p className="text-sm text-gray-500">{request.email}</p>
                
                <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-600">
                  {request.employeeId && (
                    <div className="flex items-center">
                      <span className="font-medium">Employee ID:</span>
                      <span className="ml-1">{request.employeeId}</span>
                    </div>
                  )}
                  <div className="flex items-center">
                    <BuildingOfficeIcon className="h-4 w-4 mr-1" />
                    <span>{request.department}</span>
                  </div>
                  <div className="flex items-center">
                    <AcademicCapIcon className="h-4 w-4 mr-1" />
                    <span>{request.designation}</span>
                  </div>
                  <div className="flex items-center">
                    <span>Registered {new Date(request.createdAt).toLocaleDateString()}</span>
                  </div>
                  {request.qualification && (
                    <div className="flex items-center">
                      <span>{request.qualification}</span>
                    </div>
                  )}
                  {request.specialization && (
                    <div className="flex items-center">
                      <span>Specialization: {request.specialization}</span>
                    </div>
                  )}
                  {request.experienceYears && (
                    <div className="flex items-center">
                      <span>{request.experienceYears} years experience</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleVerificationAction(request._id, 'approve')}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
              >
                <CheckCircleIcon className="h-4 w-4 mr-1" />
                Approve
              </button>
              <button
                onClick={() => handleVerificationAction(request._id, 'reject')}
                className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                <XMarkIcon className="h-4 w-4 mr-1" />
                Reject
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
