'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BuildingOfficeIcon,
  ArrowLeftIcon,
  PlusIcon,
  UserGroupIcon,
  TrashIcon,
  PencilIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  EnvelopeIcon,
  UserIcon,
  KeyIcon,
  EyeIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline';
import { Button } from '../../../../../../components/ui/button';
import { Input } from '../../../../../../components/ui/input';

export default function UniversityAdminsPage() {
  const params = useParams();
  const router = useRouter();
  const [university, setUniversity] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    permissions: []
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const availablePermissions = [
    { id: 'manage_students', name: 'Manage Students', description: 'Add, edit, and remove student accounts' },
    { id: 'manage_faculty', name: 'Manage Faculty', description: 'Add, edit, and remove faculty accounts' },
    { id: 'manage_alumni', name: 'Manage Alumni', description: 'Add, edit, and remove alumni accounts' },
    { id: 'view_analytics', name: 'View Analytics', description: 'Access university analytics and reports' },
    { id: 'manage_events', name: 'Manage Events', description: 'Create and manage university events' },
    { id: 'manage_jobs', name: 'Manage Jobs', description: 'Post and manage job opportunities' },
    { id: 'manage_mentorship', name: 'Manage Mentorship', description: 'Oversee mentorship programs' },
    { id: 'view_users', name: 'View Users', description: 'View user profiles and information' }
  ];

  useEffect(() => {
    if (params.id) {
      fetchUniversityAdmins();
    }
  }, [params.id]);

  const fetchUniversityAdmins = async () => {
    try {
      const response = await fetch(`/api/admin/universities/${params.id}/admins`);
      if (response.ok) {
        const data = await response.json();
        setUniversity(data.university);
        setAdmins(data.admins);
      } else if (response.status === 404) {
        router.push('/dashboard/admin/universities');
      }
    } catch (error) {
      console.error('Failed to fetch university admins:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (name === 'permissions') {
      const updatedPermissions = checked
        ? [...formData.permissions, value]
        : formData.permissions.filter(p => p !== value);
      
      setFormData(prev => ({
        ...prev,
        permissions: updatedPermissions
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }

    // Clear errors
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.password || formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (formData.permissions.length === 0) {
      newErrors.permissions = 'Please select at least one permission';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setSubmitting(true);

    try {
      const response = await fetch(`/api/admin/universities/${params.id}/admins`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        setAdmins(prev => [...prev, data.admin]);
        setShowAddModal(false);
        setFormData({ name: '', email: '', password: '', permissions: [] });
        setErrors({});
      } else {
        setErrors({ submit: data.error || 'Failed to add university admin' });
      }
    } catch (error) {
      console.error('Error adding admin:', error);
      setErrors({ submit: 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAdmin = async () => {
    if (!selectedAdmin) return;

    try {
      const response = await fetch(`/api/admin/universities/${params.id}/admins/${selectedAdmin._id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        setAdmins(prev => prev.filter(admin => admin._id !== selectedAdmin._id));
        setShowDeleteModal(false);
        setSelectedAdmin(null);
      }
    } catch (error) {
      console.error('Failed to delete admin:', error);
    }
  };

  const filteredAdmins = admins.filter(admin =>
    admin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    admin.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="h-8 bg-gray-300 rounded w-64 animate-pulse"></div>
          <div className="h-10 bg-gray-300 rounded w-32 animate-pulse"></div>
        </div>
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-gray-200 rounded animate-pulse"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-lg shadow-lg">
        <div className="px-6 py-8 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Link href={`/dashboard/admin/universities/${params.id}`}>
                <button className="mr-4 p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors">
                  <ArrowLeftIcon className="h-5 w-5" />
                </button>
              </Link>
              <div>
                <h1 className="text-3xl font-bold">University Admins</h1>
                <p className="mt-2 text-green-100">
                  Manage administrators for {university?.name}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-green-200">Total Admins</p>
                <p className="text-2xl font-bold">{admins.length}</p>
              </div>
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <UserGroupIcon className="h-6 w-6 text-white" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex flex-col sm:flex-row gap-4 justify-between">
          {/* Search */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <Input
                type="text"
                placeholder="Search admins..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Add Admin Button */}
          <Button
            onClick={() => setShowAddModal(true)}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Add University Admin
          </Button>
        </div>
      </div>

      {/* Admins List */}
      <div className="bg-white shadow-sm rounded-lg border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            University Administrators ({filteredAdmins.length})
          </h3>
        </div>

        <div className="divide-y divide-gray-200">
          {filteredAdmins.length === 0 ? (
            <div className="p-12 text-center">
              <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No administrators found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {searchQuery ? 'Try adjusting your search terms.' : 'Get started by adding a university administrator.'}
              </p>
              {!searchQuery && (
                <div className="mt-6">
                  <Button
                    onClick={() => setShowAddModal(true)}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Add University Admin
                  </Button>
                </div>
              )}
            </div>
          ) : (
            filteredAdmins.map((admin) => (
              <div key={admin._id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
                        <UserIcon className="h-6 w-6 text-green-600" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3">
                        <p className="text-lg font-medium text-gray-900 truncate">
                          {admin.name}
                        </p>
                        <div className="flex items-center space-x-2">
                          {admin.isVerified ? (
                            <CheckCircleIcon className="h-5 w-5 text-green-500" title="Email Verified" />
                          ) : (
                            <XCircleIcon className="h-5 w-5 text-red-500" title="Email Not Verified" />
                          )}
                          {admin.isUniVerified ? (
                            <CheckCircleIcon className="h-5 w-5 text-blue-500" title="University Verified" />
                          ) : (
                            <XCircleIcon className="h-5 w-5 text-yellow-500" title="University Not Verified" />
                          )}
                        </div>
                      </div>
                      <div className="mt-1">
                        <p className="text-sm text-gray-600 flex items-center">
                          <EnvelopeIcon className="h-4 w-4 mr-2" />
                          {admin.email}
                        </p>
                      </div>
                      <div className="mt-2">
                        <div className="flex flex-wrap gap-1">
                          {admin.permissions?.slice(0, 3).map((permission) => (
                            <span
                              key={permission}
                              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"
                            >
                              {availablePermissions.find(p => p.id === permission)?.name || permission}
                            </span>
                          ))}
                          {admin.permissions?.length > 3 && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                              +{admin.permissions.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="mt-2 text-xs text-gray-500">
                        Added {new Date(admin.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Button
                      className="bg-blue-50 hover:bg-blue-100 text-blue-700"
                      size="sm"
                    >
                      <PencilIcon className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      onClick={() => {
                        setSelectedAdmin(admin);
                        setShowDeleteModal(true);
                      }}
                      className="bg-red-50 hover:bg-red-100 text-red-700"
                      size="sm"
                    >
                      <TrashIcon className="h-4 w-4 mr-1" />
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add Admin Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Add University Administrator</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircleIcon className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleAddAdmin} className="space-y-6">
                {errors.submit && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
                    {errors.submit}
                  </div>
                )}

                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name *
                    </label>
                    <Input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleFormChange}
                      error={errors.name}
                      placeholder="Enter full name"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address *
                    </label>
                    <Input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleFormChange}
                      error={errors.email}
                      placeholder="Enter email address"
                      required
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                    Password *
                  </label>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleFormChange}
                      error={errors.password}
                      placeholder="Enter password (min 6 characters)"
                      className="pr-12"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? (
                        <EyeSlashIcon className="h-5 w-5" />
                      ) : (
                        <EyeIcon className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Permissions */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Permissions * {errors.permissions && <span className="text-red-500 text-sm">({errors.permissions})</span>}
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {availablePermissions.map((permission) => (
                      <div
                        key={permission.id}
                        className="relative flex items-start p-3 border border-gray-200 rounded-lg hover:bg-gray-50"
                      >
                        <div className="flex items-center h-5">
                          <input
                            id={permission.id}
                            name="permissions"
                            type="checkbox"
                            value={permission.id}
                            checked={formData.permissions.includes(permission.id)}
                            onChange={handleFormChange}
                            className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                          />
                        </div>
                        <div className="ml-3 text-sm">
                          <label htmlFor={permission.id} className="font-medium text-gray-700 cursor-pointer">
                            {permission.name}
                          </label>
                          <p className="text-gray-500">{permission.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Submit Buttons */}
                <div className="flex justify-end space-x-4 pt-4 border-t border-gray-200">
                  <Button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="bg-gray-300 hover:bg-gray-400 text-gray-700"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    loading={submitting}
                    disabled={submitting}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    {submitting ? 'Adding Admin...' : 'Add Administrator'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedAdmin && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mt-4">Remove Administrator</h3>
              <div className="mt-2 px-7 py-3">
                <p className="text-sm text-gray-500">
                  Are you sure you want to remove <strong>{selectedAdmin.name}</strong> as a university administrator? 
                  This action cannot be undone.
                </p>
              </div>
              <div className="flex justify-center space-x-4 mt-4">
                <Button
                  onClick={() => {
                    setShowDeleteModal(false);
                    setSelectedAdmin(null);
                  }}
                  className="bg-gray-300 hover:bg-gray-400 text-gray-700"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleDeleteAdmin}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  Remove Administrator
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
