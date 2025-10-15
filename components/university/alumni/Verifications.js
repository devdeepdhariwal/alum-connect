'use client';

import { useState, useEffect } from 'react';
import { 
  CheckCircleIcon,
  XMarkIcon,
  ClockIcon,
  UserIcon,
  BriefcaseIcon,
  CalendarIcon
} from '@heroicons/react/24/outline';

export default function Verifications({ onStatsUpdate }) {
  const [verificationRequests, setVerificationRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    fetchVerificationRequests();
  }, []);

  const fetchVerificationRequests = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/university/alumni/verification-requests');
      if (response.ok) {
        const data = await response.json();
        console.log('📋 Alumni verification requests loaded:', data.requests);
        setVerificationRequests(data.requests || []);
      } else {
        const error = await response.json();
        console.error('❌ Failed to fetch requests:', error);
      }
    } catch (error) {
      console.error('❌ Failed to fetch verification requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerificationAction = async (alumniId, action) => {
    try {
      console.log('🔍 Processing:', { alumniId, action });
      
      // Validate inputs
      if (!alumniId) {
        console.error('❌ Alumni ID is missing!');
        alert('Error: Alumni ID is missing');
        return;
      }
      
      if (!action) {
        console.error('❌ Action is missing!');
        alert('Error: Action is missing');
        return;
      }

      // Set processing state
      setProcessingId(alumniId);

      // For reject, optionally ask for reason
      let rejectionReason = null;
      if (action === 'reject') {
        rejectionReason = prompt('Enter rejection reason (optional):');
      }

      const payload = { alumniId, action };
      if (rejectionReason) {
        payload.rejectionReason = rejectionReason;
      }

      console.log('📤 Sending to API:', payload);

      const response = await fetch('/api/university/alumni/verification-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      console.log('📦 Response:', data);

      if (response.ok) {
        const actionText = action === 'approve' ? 'approved' : 'rejected';
        alert(`✅ Alumni ${actionText} successfully!`);
        
        // Refresh the list
        fetchVerificationRequests();
        
        // Update parent stats
        if (onStatsUpdate) {
          onStatsUpdate();
        }
      } else {
        console.error('❌ API Error:', data.error);
        alert(`❌ Error: ${data.error || 'Failed to process request'}`);
      }
    } catch (error) {
      console.error('❌ Verification action error:', error);
      alert('❌ Error: Failed to process verification. Please try again.');
    } finally {
      setProcessingId(null);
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
          No pending alumni verification requests at the moment.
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
              These alumni have registered but need university verification to access the platform.
            </p>
          </div>
        </div>
      </div>

      {verificationRequests.map((request) => {
        const isProcessing = processingId === request.id;
        
        return (
          <div 
            key={request.id} 
            className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-4">
                <div className="flex-shrink-0">
                  <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
                    <UserIcon className="h-6 w-6 text-purple-600" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-lg font-medium text-gray-900">{request.name}</h4>
                  <p className="text-sm text-gray-500">{request.email}</p>
                  
                  <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-600">
                    {request.rollNo && (
                      <div className="flex items-center">
                        <span className="font-medium">Roll No:</span>
                        <span className="ml-1">{request.rollNo}</span>
                      </div>
                    )}
                    <div className="flex items-center">
                      <BriefcaseIcon className="h-4 w-4 mr-1" />
                      <span>{request.department}</span>
                    </div>
                    {request.passOutYear && (
                      <div className="flex items-center">
                        <CalendarIcon className="h-4 w-4 mr-1" />
                        <span>Class of {request.passOutYear}</span>
                      </div>
                    )}
                    {request.registeredAt && (
                      <div className="flex items-center">
                        <span>Registered {new Date(request.registeredAt).toLocaleDateString()}</span>
                      </div>
                    )}
                    {request.daysWaiting > 0 && (
                      <div className="flex items-center text-yellow-600">
                        <ClockIcon className="h-4 w-4 mr-1" />
                        <span>Waiting {request.daysWaiting} days</span>
                      </div>
                    )}
                    {request.currentRole && request.company && (
                      <div className="flex items-center text-blue-600">
                        <BriefcaseIcon className="h-4 w-4 mr-1" />
                        <span>{request.currentRole} at {request.company}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleVerificationAction(request.id, 'approve')}
                  disabled={isProcessing}
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CheckCircleIcon className="h-4 w-4 mr-1" />
                  {isProcessing ? 'Processing...' : 'Approve'}
                </button>
                <button
                  onClick={() => handleVerificationAction(request.id, 'reject')}
                  disabled={isProcessing}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <XMarkIcon className="h-4 w-4 mr-1" />
                  {isProcessing ? 'Processing...' : 'Reject'}
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
