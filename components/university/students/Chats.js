'use client';

import { ChatBubbleLeftRightIcon, UserIcon } from '@heroicons/react/24/outline';

export default function Chats({ onStatsUpdate }) {
  // Mock data for now
  const activeChats = [
    {
      id: 1,
      studentName: 'John Doe',
      lastMessage: 'Thank you for the guidance!',
      timestamp: '2 minutes ago',
      unread: 2
    },
    {
      id: 2,
      studentName: 'Jane Smith',
      lastMessage: 'Can you help me with course selection?',
      timestamp: '1 hour ago',
      unread: 1
    },
    {
      id: 3,
      studentName: 'Mike Johnson',
      lastMessage: 'The internship application was successful!',
      timestamp: '3 hours ago',
      unread: 0
    }
  ];

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex">
          <ChatBubbleLeftRightIcon className="h-5 w-5 text-blue-400" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">
              Chat System Coming Soon
            </h3>
            <p className="mt-1 text-sm text-blue-700">
              Real-time messaging with students will be available in the next update.
            </p>
          </div>
        </div>
      </div>

      {activeChats.map((chat) => (
        <div key={chat.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center">
                  <UserIcon className="h-5 w-5 text-gray-600" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">{chat.studentName}</p>
                <p className="text-sm text-gray-500 truncate">{chat.lastMessage}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-xs text-gray-400">{chat.timestamp}</span>
              {chat.unread > 0 && (
                <span className="inline-flex items-center justify-center px-2 py-1 mr-2 text-xs font-bold leading-none text-white bg-red-500 rounded-full">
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
