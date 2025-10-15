'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BuildingOfficeIcon,
  ArrowLeftIcon,
  PencilIcon,
  TrashIcon,
  UserGroupIcon,
  DocumentCheckIcon,
  GlobeAltIcon,
  EnvelopeIcon,
  MapPinIcon,
  CalendarIcon,
  UsersIcon,
  AcademicCapIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { Button } from '../../../../../components/ui/button';

export default function UniversityDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [university, setUniversity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    if (params.id) {
      fetchUniversity();
    }
  }, [params.id]);

  const fetchUniversity = async () => {
    try {
      const response = await fetch(`/api/admin/universities/${params.id}`);
      if (response.ok) {
        const data = await response.json();
        setUniversity(data.university);
      } else if (response.status === 404) {
        router.push('/dashboard/admin/universities');
      }
    } catch (error) {
      console.error('Failed to fetch university:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      const response = await fetch(`/api/admin/universities/${params.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        router.push('/dashboard/admin/universities');
      }
    } catch (error) {
      console.error('Failed to delete university:', error);
    }
  };

  const getStatusBadge = () => {
    if (!university?.isActive) {
      return <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">Inactive</span>;
    }
    if (university?.status === 'pending') {
      return <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">Pending Verification</span>;
    }
    return <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">Active</span>;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-300 rounded w-1/2"></div>
            <div className="h-4 bg-gray-300 rounded w-3/4"></div>
            <div className="h-4 bg-gray-300 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!university) {
    return (
      <div className="text-center py-12">
        <BuildingOfficeIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">University not found</h3>
        <p className="mt-1 text-sm text-gray-500">The university you're looking for doesn't exist.</p>
        <div className="mt-6">
          <Link href="/dashboard/admin/universities">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              Back to Universities
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg shadow-lg">
        <div className="px-6 py-8 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Link href="/dashboard/admin/universities">
                <button className="mr-4 p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors">
                  <ArrowLeftIcon className="h-5 w-5" />
                </button>
              </Link>
              <div>
                <h1 className="text-3xl font-bold">{university.name}</h1>
                <p className="mt-2 text-blue-100 flex items-center">
                  <span>{university.code}</span>
                  {university.established && (
                    <span className="ml-2">• Established {university.established}</span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {getStatusBadge()}
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                <BuildingOfficeIcon className="h-8 w-8 text-white" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
        <div className="flex flex-wrap gap-4">
          <Link href={`/dashboard/admin/universities/${university._id}/edit`}>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              <PencilIcon className="h-4 w-4 mr-2" />
              Edit University
            </Button>
          </Link>
          <Link href={`/dashboard/admin/universities/${university._id}/admins`}>
            <Button className="bg-green-600 hover:bg-green-700 text-white">
              <UserGroupIcon className="h-4 w-4 mr-2" />
              Manage Admins ({university.admins?.length || 0})
            </Button>
          </Link>
          <Link href={`/dashboard/admin/universities/${university._id}/verification`}>
            <Button className="bg-purple-600 hover:bg-purple-700 text-white">
              <DocumentCheckIcon className="h-4 w-4 mr-2" />
              Verify Documents
            </Button>
          </Link>
          <Button
            onClick={() => setShowDeleteModal(true)}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            <TrashIcon className="h-4 w-4 mr-2" />
            Delete University
          </Button>
        </div>
      </div>

      {/* University Information Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Details */}
          <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">University Details</h3>
            <div className="space-y-4">
              <div className="flex items-center">
                <MapPinIcon className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Location</p>
                  <p className="text-sm text-gray-500">
                    {university.location?.city}, {university.location?.state}, {university.location?.country}
                  </p>
                </div>
              </div>
              
              {university.established && (
                <div className="flex items-center">
                  <CalendarIcon className="h-5 w-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Established</p>
                    <p className="text-sm text-gray-500">{university.established}</p>
                  </div>
                </div>
              )}

              <div className="flex items-center">
                <EnvelopeIcon className="h-5 w-5 text-gray-400 mr-3" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Contact Email</p>
                  <a href={`mailto:${university.contactEmail}`} className="text-sm text-blue-600 hover:text-blue-800">
                    {university.contactEmail}
                  </a>
                </div>
              </div>

              {university.website && (
                <div className="flex items-center">
                  <GlobeAltIcon className="h-5 w-5 text-gray-400 mr-3" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Website</p>
                    <a
                      href={university.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:text-blue-800"
                    >
                      {university.website}
                    </a>
                  </div>
                </div>
              )}
            </div>

            {university.description && (
              <div className="mt-6">
                <h4 className="text-sm font-medium text-gray-900 mb-2">Description</h4>
                <p className="text-sm text-gray-600 leading-relaxed">{university.description}</p>
              </div>
            )}
          </div>

          {/* Departments */}
          {university.departments && university.departments.length > 0 && (
            <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <AcademicCapIcon className="h-5 w-5 mr-2 text-blue-600" />
                Departments ({university.departments.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {university.departments.map((dept, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800"
                  >
                    {dept}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Stats Sidebar */}
        <div className="space-y-6">
          {/* User Statistics */}
          <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">User Statistics</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <UsersIcon className="h-5 w-5 text-blue-600 mr-2" />
                  <span className="text-sm font-medium text-gray-900">Students</span>
                </div>
                <span className="text-2xl font-bold text-blue-600">
                  {university.studentsCount?.toLocaleString() || 0}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <AcademicCapIcon className="h-5 w-5 text-green-600 mr-2" />
                  <span className="text-sm font-medium text-gray-900">Faculty</span>
                </div>
                <span className="text-2xl font-bold text-green-600">
                  {university.facultyCount?.toLocaleString() || 0}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <UserGroupIcon className="h-5 w-5 text-purple-600 mr-2" />
                  <span className="text-sm font-medium text-gray-900">Alumni</span>
                </div>
                <span className="text-2xl font-bold text-purple-600">
                  {university.alumniCount?.toLocaleString() || 0}
                </span>
              </div>
            </div>
          </div>

          {/* Status Information */}
          <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Status Information</h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-900 mb-1">Current Status</p>
                {getStatusBadge()}
              </div>
              
              <div>
                <p className="text-sm font-medium text-gray-900 mb-1">Created</p>
                <p className="text-sm text-gray-500">
                  {new Date(university.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>
              
              <div>
                <p className="text-sm font-medium text-gray-900 mb-1">Last Updated</p>
                <p className="text-sm text-gray-500">
                  {new Date(university.updatedAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mt-4">Delete University</h3>
              <div className="mt-2 px-7 py-3">
                <p className="text-sm text-gray-500">
                  Are you sure you want to delete <strong>{university.name}</strong>? 
                  This action cannot be undone and will affect all associated users.
                </p>
              </div>
              <div className="flex justify-center space-x-4 mt-4">
                <Button
                  onClick={() => setShowDeleteModal(false)}
                  className="bg-gray-300 hover:bg-gray-400 text-gray-700"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleDelete}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  Delete
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
