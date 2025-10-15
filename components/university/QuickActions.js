'use client';

import {
  CheckCircleIcon,
  AcademicCapIcon,
  ChartBarIcon,
  CalendarIcon
} from '@heroicons/react/24/outline';

export default function QuickActions() {
  const actions = [
    {
      title: 'Verify Students',
      description: 'Review and approve student registrations',
      icon: CheckCircleIcon,
      color: 'text-blue-500',
      href: '/dashboard/university/students/verify'
    },
    {
      title: 'Add Faculty',
      description: 'Register new faculty members',
      icon: AcademicCapIcon,
      color: 'text-green-500',
      href: '/dashboard/university/faculty/add'
    },
    {
      title: 'View Analytics',
      description: 'Access detailed reports and insights',
      icon: ChartBarIcon,
      color: 'text-purple-500',
      href: '/dashboard/university/analytics'
    },
    {
      title: 'Manage Events',
      description: 'Create and organize university events',
      icon: CalendarIcon,
      color: 'text-orange-500',
      href: '/dashboard/university/events'
    }
  ];

  return (
    <div className="bg-white overflow-hidden shadow rounded-lg">
      <div className="px-4 py-5 sm:p-6">
        <h3 className="text-lg leading-6 font-medium text-gray-900 mb-6">
          Quick Actions
        </h3>
        <div className="grid grid-cols-2 gap-4">
          {actions.map((action, index) => (
            <a
              key={index}
              href={action.href}
              className="group flex flex-col items-center p-4 border border-gray-200 rounded-lg hover:border-indigo-300 hover:shadow-sm transition-all"
            >
              <action.icon className={`h-8 w-8 ${action.color} mb-2`} />
              <span className="text-xs font-medium text-gray-700 text-center">
                {action.title}
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
