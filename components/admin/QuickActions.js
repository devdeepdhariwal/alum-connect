import Link from 'next/link';
import { 
  UserPlusIcon, 
  BuildingOfficeIcon, 
  CheckBadgeIcon, 
  ChartBarIcon,
  Cog6ToothIcon,
  UsersIcon,
  SpeakerWaveIcon,
  CurrencyDollarIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

const quickActions = [
  {
    name: 'Add University',
    description: 'Register new institution',
    href: '/dashboard/admin/universities/add',
    icon: BuildingOfficeIcon,
    color: 'bg-blue-500 hover:bg-blue-600',
    urgent: false
  },
  {
    name: 'Verify Users',
    description: 'Review pending verifications',
    href: '/dashboard/admin/verifications',
    icon: CheckBadgeIcon,
    color: 'bg-green-500 hover:bg-green-600',
    urgent: true,
    count: 5
  },
  {
    name: 'View Analytics',
    description: 'Platform performance',
    href: '/dashboard/admin/analytics/growth',
    icon: ChartBarIcon,
    color: 'bg-purple-500 hover:bg-purple-600',
    urgent: false
  },
  {
    name: 'Support Tickets',
    description: 'Handle user issues',
    href: '/dashboard/admin/communications/tickets',
    icon: SpeakerWaveIcon,
    color: 'bg-yellow-500 hover:bg-yellow-600',
    urgent: true,
    count: 3
  },
  {
    name: 'Subscription Plans',
    description: 'Manage pricing',
    href: '/dashboard/admin/settings/subscriptions',
    icon: CurrencyDollarIcon,
    color: 'bg-green-600 hover:bg-green-700',
    urgent: false
  },
  {
    name: 'System Health',
    description: 'Monitor platform',
    href: '/dashboard/admin/system-health',
    icon: ExclamationTriangleIcon,
    color: 'bg-red-500 hover:bg-red-600',
    urgent: false
  }
];

export default function QuickActions() {
  return (
    <div className="bg-white shadow-sm rounded-lg border border-gray-200">
      <div className="px-4 py-5 sm:p-6">
        <h3 className="text-lg font-medium leading-6 text-gray-900 mb-4">
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 gap-3">
          {quickActions.map((action) => (
            <Link
              key={action.name}
              href={action.href}
              className="relative rounded-lg p-3 hover:bg-gray-50 transition-colors duration-200 group border border-gray-200 hover:border-gray-300"
            >
              <div className="flex items-center space-x-3">
                <div className={`${action.color} p-2 rounded-lg transition-colors duration-200 relative`}>
                  <action.icon className="h-5 w-5 text-white" />
                  {action.urgent && action.count && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {action.count}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-900 group-hover:text-gray-700">
                      {action.name}
                    </p>
                    {action.urgent && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        Urgent
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500">
                    {action.description}
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-gray-400 group-hover:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </Link>
          ))}
        </div>
        
        <div className="mt-4 pt-4 border-t border-gray-200">
          <Link
            href="/dashboard/admin/settings"
            className="text-sm text-blue-600 hover:text-blue-500 font-medium"
          >
            View all admin tools →
          </Link>
        </div>
      </div>
    </div>
  );
}
