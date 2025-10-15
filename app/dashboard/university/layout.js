'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '../../../components/university/Sidebar';
import Header from '../../../components/university/Header';
// import { useAuth } from '../../../contexts/AuthContext';

export default function UniversityLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState({ name: 'University Admin', role: 'Administrator' });
  // const { user, isAuthenticated, isUniversityAdmin } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // For now, let's skip authentication to test
    // if (!loading) {
    //   if (!isAuthenticated || !isUniversityAdmin) {
    //     router.push('/auth/login');
    //     return;
    //   }
    // }
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // if (!isAuthenticated || !isUniversityAdmin) {
  //   return null;
  // }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      
      {/* Main Content */}
      <div className={`${sidebarOpen ? 'lg:pl-64' : 'lg:pl-20'} transition-all duration-300`}>
        {/* Header */}
        <Header 
          sidebarOpen={sidebarOpen} 
          setSidebarOpen={setSidebarOpen}
          user={user}
        />
        
        {/* Page Content */}
        <main className="py-6">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
