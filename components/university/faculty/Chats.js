'use client';

import { ChatBubbleLeftRightIcon, UserIcon } from '@heroicons/react/24/outline';

export default function Chats({ onStatsUpdate }) {
  // Mock data for faculty chats
  const activeChats = [
    {
      id: 1,
      facultyName: 'Dr. Sarah Wilson',
      lastMessage: 'I can mentor students interested in AI research.',
      timestamp: '10 minutes ago',
      unread: 2,
      department: 'Computer Science',
      designation: 'Professor'
    },
    {
      id: 2,
      facultyName: 'Prof. Michael Johnson',
      lastMessage: 'The new curriculum changes look promising.',
      timestamp: '1 hour ago',
      unread: 0,
      department: 'Electrical Engineering',
      designation: 'Associate Professor'
    },
    {
      id: 3,
      facultyName: 'Dr. Emily Chen',
      lastMessage: 'Can we schedule a meeting for the upcoming conference?',
      timestamp: '3 hours ago',
      unread: 1,
      department: 'Mechanical Engineering',
      designation: 'Assistant Professor'
    }
  ];

  return (
    <div className="space-y-4">
      <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
        <div className="flex">
          <ChatBubbleLeftRightIcon className="h-5 w-5 text-indigo-400" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-indigo-800">
              Faculty Chat System Coming Soon
            </h3>
            <p className="mt-1 text-sm text-indigo-700">
              Real-time messaging with faculty will be available in the next update.
            </p>
          </div>
        </div>
      </div>

      {activeChats.map((chat) => (
        <div key={chat.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center">
                  <UserIcon className="h-5 w-5 text-indigo-600" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <p className="text-sm font-medium text-gray-900">{chat.facultyName}</p>
                  <span className="text-xs text-gray-500">• {chat.designation}</span>
                  <span className="text-xs text-gray-500">• {chat.department}</span>
                </div>
                <p className="text-sm text-gray-500 truncate">{chat.lastMessage}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-xs text-gray-400">{chat.timestamp}</span>
              {chat.unread > 0 && (
                <span className="inline-flex items-center justify-center px-2 py-1 mr-2 text-xs font-bold leading-none text-white bg-indigo-500 rounded-full">
                  {chat.unread}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
