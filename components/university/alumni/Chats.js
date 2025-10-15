'use client';

import { ChatBubbleLeftRightIcon, UserIcon } from '@heroicons/react/24/outline';

export default function Chats({ onStatsUpdate }) {
  // Mock data for now
  const activeChats = [
    {
      id: 1,
      alumniName: 'Sarah Johnson',
      lastMessage: 'Thanks for connecting me with the startup opportunity!',
      timestamp: '5 minutes ago',
      unread: 1,
      company: 'Google'
    },
    {
      id: 2,
      alumniName: 'Michael Chen',
      lastMessage: 'I\'d be happy to mentor current students in AI/ML.',
      timestamp: '2 hours ago',
      unread: 0,
      company: 'Microsoft'
    },
    {
      id: 3,
      alumniName: 'Priya Sharma',
      lastMessage: 'Can we schedule the guest lecture for next month?',
      timestamp: '1 day ago',
      unread: 3,
      company: 'Amazon'
    }
  ];

  return (
    <div className="space-y-4">
      <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
        <div className="flex">
          <ChatBubbleLeftRightIcon className="h-5 w-5 text-purple-400" />
          <div className="ml-3">
            <h3 className="text-sm font-medium text-purple-800">
              Alumni Chat System Coming Soon
            </h3>
            <p className="mt-1 text-sm text-purple-700">
              Real-time messaging with alumni will be available in the next update.
            </p>
          </div>
        </div>
      </div>

      {activeChats.map((chat) => (
        <div key={chat.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center">
                  <UserIcon className="h-5 w-5 text-purple-600" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <p className="text-sm font-medium text-gray-900">{chat.alumniName}</p>
                  <span className="text-xs text-gray-500">• {chat.company}</span>
                </div>
                <p className="text-sm text-gray-500 truncate">{chat.lastMessage}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-xs text-gray-400">{chat.timestamp}</span>
              {chat.unread > 0 && (
                <span className="inline-flex items-center justify-center px-2 py-1 mr-2 text-xs font-bold leading-none text-white bg-purple-500 rounded-full">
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
