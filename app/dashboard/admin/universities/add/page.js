'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BuildingOfficeIcon,
  ArrowLeftIcon,
  PhotoIcon,
  DocumentIcon
} from '@heroicons/react/24/outline';
import { Button } from '../../../../../components/ui/button';
import { Input } from '../../../../../components/ui/input';

export default function AddUniversityPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    location: {
      city: '',
      state: '',
      country: ''
    },
    established: '',
    website: '',
    contactEmail: '',
    departments: '',
    description: '',
    isActive: true
  });
  const [documents, setDocuments] = useState([]);
  const [logo, setLogo] = useState(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value
      }));
    }

    // Clear errors
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleFileUpload = (e, type) => {
    const files = Array.from(e.target.files);
    if (type === 'logo') {
      setLogo(files[0]);
    } else if (type === 'documents') {
      setDocuments(prev => [...prev, ...files]);
    }
  };

  const removeDocument = (index) => {
    setDocuments(prev => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) newErrors.name = 'University name is required';
    if (!formData.code.trim()) newErrors.code = 'University code is required';
    if (!formData.location.city.trim()) newErrors['location.city'] = 'City is required';
    if (!formData.location.state.trim()) newErrors['location.state'] = 'State is required';
    if (!formData.location.country.trim()) newErrors['location.country'] = 'Country is required';
    if (!formData.contactEmail.trim()) {
      newErrors.contactEmail = 'Contact email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.contactEmail)) {
      newErrors.contactEmail = 'Please enter a valid email address';
    }
    if (formData.website && !/^https?:\/\/.+/.test(formData.website)) {
      newErrors.website = 'Please enter a valid URL (including http:// or https://)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);

    try {
      // Create FormData for file uploads
      const submitData = new FormData();
      
      // Add form data
      const dataToSubmit = {
        ...formData,
        departments: formData.departments.split(',').map(dept => dept.trim()).filter(dept => dept)
      };
      
      submitData.append('data', JSON.stringify(dataToSubmit));
      
      // Add logo if selected
      if (logo) {
        submitData.append('logo', logo);
      }
      
      // Add documents if selected
      documents.forEach((doc, index) => {
        submitData.append(`documents`, doc);
      });

      const response = await fetch('/api/admin/universities', {
        method: 'POST',
        body: submitData
      });

      const result = await response.json();

      if (response.ok) {
        router.push('/dashboard/admin/universities');
      } else {
        setErrors({ submit: result.error || 'Failed to create university' });
      }
    } catch (error) {
      console.error('Error creating university:', error);
      setErrors({ submit: 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg shadow-lg">
        <div className="px-6 py-8 text-white">
          <div className="flex items-center">
            <Link href="/dashboard/admin/universities">
              <button className="mr-4 p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors">
                <ArrowLeftIcon className="h-5 w-5" />
              </button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold">Add New University</h1>
              <p className="mt-2 text-blue-100">
                Register a new educational institution
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <BuildingOfficeIcon className="h-5 w-5 mr-2 text-blue-600" />
            Basic Information
          </h3>

          {errors.submit && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
              {errors.submit}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="name" className="block text-sm font-semibold text-gray-700 mb-2">
                University Name *
              </label>
              <Input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                error={errors.name}
                placeholder="e.g., Harvard University"
                required
                className="text-gray-900 placeholder:text-gray-500"
              />
            </div>

            <div>
              <label htmlFor="code" className="block text-sm font-semibold text-gray-700 mb-2">
                University Code *
              </label>
              <Input
                type="text"
                id="code"
                name="code"
                value={formData.code}
                onChange={handleChange}
                error={errors.code}
                placeholder="e.g., HARVARD"
                required
                className="uppercase text-gray-900 placeholder:text-gray-500"
              />
            </div>

            <div>
              <label htmlFor="established" className="block text-sm font-semibold text-gray-700 mb-2">
                Year Established
              </label>
              <Input
                type="number"
                id="established"
                name="established"
                value={formData.established}
                onChange={handleChange}
                error={errors.established}
                placeholder="e.g., 1636"
                min="1800"
                max={new Date().getFullYear()}
                className="text-gray-900 placeholder:text-gray-500"
              />
            </div>

            <div>
              <label htmlFor="contactEmail" className="block text-sm font-semibold text-gray-700 mb-2">
                Contact Email *
              </label>
              <Input
                type="email"
                id="contactEmail"
                name="contactEmail"
                value={formData.contactEmail}
                onChange={handleChange}
                error={errors.contactEmail}
                placeholder="contact@university.edu"
                required
                className="text-gray-900 placeholder:text-gray-500"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="website" className="block text-sm font-semibold text-gray-700 mb-2">
                Website
              </label>
              <Input
                type="url"
                id="website"
                name="website"
                value={formData.website}
                onChange={handleChange}
                error={errors.website}
                placeholder="https://www.university.edu"
                className="text-gray-900 placeholder:text-gray-500"
              />
            </div>
          </div>
        </div>

        {/* Location Information */}
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Location
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label htmlFor="location.city" className="block text-sm font-semibold text-gray-700 mb-2">
                City *
              </label>
              <Input
                type="text"
                id="location.city"
                name="location.city"
                value={formData.location.city}
                onChange={handleChange}
                error={errors['location.city']}
                placeholder="e.g., Cambridge"
                required
                className="text-gray-900 placeholder:text-gray-500"
              />
            </div>

            <div>
              <label htmlFor="location.state" className="block text-sm font-semibold text-gray-700 mb-2">
                State/Province *
              </label>
              <Input
                type="text"
                id="location.state"
                name="location.state"
                value={formData.location.state}
                onChange={handleChange}
                error={errors['location.state']}
                placeholder="e.g., Massachusetts"
                required
                className="text-gray-900 placeholder:text-gray-500"
              />
            </div>

            <div>
              <label htmlFor="location.country" className="block text-sm font-semibold text-gray-700 mb-2">
                Country *
              </label>
              <Input
                type="text"
                id="location.country"
                name="location.country"
                value={formData.location.country}
                onChange={handleChange}
                error={errors['location.country']}
                placeholder="e.g., USA"
                required
                className="text-gray-900 placeholder:text-gray-500"
              />
            </div>
          </div>
        </div>

        {/* Additional Information */}
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Additional Information
          </h3>

          <div className="space-y-6">
            <div>
              <label htmlFor="departments" className="block text-sm font-semibold text-gray-700 mb-2">
                Departments (comma-separated)
              </label>
              <textarea
                id="departments"
                name="departments"
                rows={3}
                value={formData.departments}
                onChange={handleChange}
                className="w-full px-3 py-2 text-gray-900 placeholder:text-gray-500 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                placeholder="e.g., Computer Science, Engineering, Medicine, Business"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-semibold text-gray-700 mb-2">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                value={formData.description}
                onChange={handleChange}
                className="w-full px-3 py-2 text-gray-900 placeholder:text-gray-500 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                placeholder="Brief description of the university..."
              />
            </div>
          </div>
        </div>

        {/* File Uploads */}
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Documents & Media
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Logo Upload */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                University Logo
              </label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md hover:border-gray-400 transition-colors">
                <div className="space-y-1 text-center">
                  <PhotoIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <div className="flex text-sm text-gray-600">
                    <label htmlFor="logo" className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                      <span>Upload logo</span>
                      <input
                        id="logo"
                        name="logo"
                        type="file"
                        className="sr-only"
                        accept="image/*"
                        onChange={(e) => handleFileUpload(e, 'logo')}
                      />
                    </label>
                    <p className="pl-1">or drag and drop</p>
                  </div>
                  <p className="text-xs text-gray-500">PNG, JPG, GIF up to 5MB</p>
                  {logo && (
                    <p className="text-sm text-green-600 font-medium">{logo.name}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Documents Upload */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Verification Documents
              </label>
              <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md hover:border-gray-400 transition-colors">
                <div className="space-y-1 text-center">
                  <DocumentIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <div className="flex text-sm text-gray-600">
                    <label htmlFor="documents" className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                      <span>Upload documents</span>
                      <input
                        id="documents"
                        name="documents"
                        type="file"
                        className="sr-only"
                        multiple
                        accept=".pdf,.doc,.docx,.jpg,.png"
                        onChange={(e) => handleFileUpload(e, 'documents')}
                      />
                    </label>
                    <p className="pl-1">or drag and drop</p>
                  </div>
                  <p className="text-xs text-gray-500">PDF, DOC, images up to 10MB each</p>
                </div>
              </div>
              
              {/* Documents List */}
              {documents.length > 0 && (
                <div className="mt-4 space-y-2">
                  <h4 className="text-sm font-medium text-gray-900">Selected Documents:</h4>
                  {documents.map((doc, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-md border border-gray-200">
                      <div className="flex items-center space-x-3">
                        <DocumentIcon className="h-5 w-5 text-gray-400" />
                        <div>
                          <p className="text-sm font-medium text-gray-900">{doc.name}</p>
                          <p className="text-xs text-gray-500">
                            {(doc.size / 1024 / 1024).toFixed(2)} MB • {doc.type}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeDocument(index)}
                        className="text-red-600 hover:text-red-800 text-sm font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Status
          </h3>
          
          <div className="flex items-center space-x-3 p-4 bg-gray-50 rounded-lg">
            <input
              id="isActive"
              name="isActive"
              type="checkbox"
              checked={formData.isActive}
              onChange={handleChange}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded transition-colors"
            />
            <div>
              <label htmlFor="isActive" className="block text-sm font-medium text-gray-900">
                University is active and accepting applications
              </label>
              <p className="text-xs text-gray-500 mt-1">
                Active universities will be visible to students and faculty for registration
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-4 bg-white p-6 rounded-lg border border-gray-200">
          <Link href="/dashboard/admin/universities">
            <Button
              type="button"
              className="bg-gray-300 hover:bg-gray-400 text-gray-700 px-6 py-2"
            >
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            loading={loading}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2"
          >
            {loading ? 'Creating University...' : 'Create University'}
          </Button>
        </div>
      </form>
    </div>
  );
}
