'use client';

import { useState } from 'react';
import { 
  DocumentArrowUpIcon,
  PlusIcon,
  CloudArrowUpIcon,
  CheckCircleIcon,
  XCircleIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';

export default function AddAlumni({ onStatsUpdate }) {
  const [activeMethod, setActiveMethod] = useState('excel');
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [manualData, setManualData] = useState({
    name: '',
    email: '',
    rollNo: '',
    department: '',
    graduationYear: new Date().getFullYear() - 1,
    currentCompany: '',
    currentRole: '',
    phone: '',
    cgpa: '',
    experienceYears: '',
    linkedinProfile: ''
  });

  const handleExcelUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploading(true);
    setUploadResult(null);

    const formData = new FormData();
    formData.append('excelFile', file);

    try {
      const response = await fetch('/api/university/alumni/import', {
        method: 'POST',
        body: formData
      });

      const result = await response.json();
      setUploadResult(result);
      
      if (result.success) {
        onStatsUpdate();
      }
    } catch (error) {
      console.error('Upload error:', error);
      setUploadResult({
        success: false,
        error: 'Failed to upload file. Please try again.'
      });
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);

    try {
      const response = await fetch('/api/university/alumni/manual', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(manualData)
      });

      const result = await response.json();
      
      if (result.success) {
        setUploadResult({
          success: true,
          message: 'Alumni added successfully',
          details: { imported: 1, emailsSent: 1 }
        });
        setManualData({
          name: '',
          email: '',
          rollNo: '',
          department: '',
          graduationYear: new Date().getFullYear() - 1,
          currentCompany: '',
          currentRole: '',
          phone: '',
          cgpa: '',
          experienceYears: '',
          linkedinProfile: ''
        });
        onStatsUpdate();
      } else {
        setUploadResult(result);
      }
    } catch (error) {
      console.error('Manual add error:', error);
      setUploadResult({
        success: false,
        error: 'Failed to add alumni. Please try again.'
      });
    } finally {
      setUploading(false);
    }
  };

  const departments = [
    'Computer Science',
    'Information Technology', 
    'Electrical Engineering',
    'Mechanical Engineering',
    'Civil Engineering',
    'Electronics Engineering',
    'Chemical Engineering'
  ];

  const currentYear = new Date().getFullYear();
  const graduationYears = Array.from({ length: 30 }, (_, i) => currentYear - i);

  return (
    <div className="space-y-6">
      {/* Method Selection */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Add Alumni to Database</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => setActiveMethod('excel')}
            className={`p-4 border-2 rounded-lg transition-colors ${
              activeMethod === 'excel'
                ? 'border-purple-500 bg-purple-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <div className="flex items-center justify-center mb-2">
              <DocumentArrowUpIcon className={`h-8 w-8 ${
                activeMethod === 'excel' ? 'text-purple-600' : 'text-gray-400'
              }`} />
            </div>
            <h4 className={`font-medium ${
              activeMethod === 'excel' ? 'text-purple-900' : 'text-gray-900'
            }`}>
              Excel Upload
            </h4>
            <p className="text-sm text-gray-600 mt-1">
              Upload an Excel file with alumni data
            </p>
          </button>

          <button
            onClick={() => setActiveMethod('manual')}
            className={`p-4 border-2 rounded-lg transition-colors ${
              activeMethod === 'manual'
                ? 'border-purple-500 bg-purple-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <div className="flex items-center justify-center mb-2">
              <PlusIcon className={`h-8 w-8 ${
                activeMethod === 'manual' ? 'text-purple-600' : 'text-gray-400'
              }`} />
            </div>
            <h4 className={`font-medium ${
              activeMethod === 'manual' ? 'text-purple-900' : 'text-gray-900'
            }`}>
              Manual Entry
            </h4>
            <p className="text-sm text-gray-600 mt-1">
              Add a single alumni manually
            </p>
          </button>
        </div>
      </div>

      {/* Excel Upload Section */}
      {activeMethod === 'excel' && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-lg font-medium text-gray-900 mb-4">Upload Excel File</h4>
          
          {/* Instructions */}
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-6">
            <div className="flex">
              <InformationCircleIcon className="h-5 w-5 text-purple-400 mt-0.5" />
              <div className="ml-3">
                <h5 className="text-sm font-medium text-purple-800">Excel Format Requirements:</h5>
                <ul className="mt-2 text-sm text-purple-700 list-disc list-inside space-y-1">
                  <li>Required columns: Name, Email, Graduation Year, Department</li>
                  <li>Optional columns: Roll Number, Current Company, Current Role, Phone, CGPA</li>
                  <li>First row should contain column headers</li>
                  <li>Supported formats: .xlsx, .xls, .csv</li>
                </ul>
              </div>
            </div>
          </div>

          {/* File Upload */}
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
            <CloudArrowUpIcon className="mx-auto h-12 w-12 text-gray-400" />
            <div className="mt-4">
              <label htmlFor="excel-upload" className="cursor-pointer">
                <span className="mt-2 block text-sm font-medium text-gray-900">
                  Click to upload Excel file
                </span>
                <span className="mt-1 block text-sm text-gray-500">
                  or drag and drop your file here
                </span>
                <input
                  id="excel-upload"
                  type="file"
                  className="hidden"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleExcelUpload}
                  disabled={uploading}
                />
              </label>
            </div>
          </div>

          {uploading && (
            <div className="mt-4 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
              <p className="mt-2 text-sm text-gray-600">Processing file...</p>
            </div>
          )}
        </div>
      )}

      {/* Manual Entry Section */}
      {activeMethod === 'manual' && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-lg font-medium text-gray-900 mb-4">Add Alumni Manually</h4>
          
          <form onSubmit={handleManualSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={manualData.name}
                  onChange={(e) => setManualData({...manualData, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter alumni's full name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={manualData.email}
                  onChange={(e) => setManualData({...manualData, email: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="alumni@company.com"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Roll Number
                </label>
                <input
                  type="text"
                  value={manualData.rollNo}
                  onChange={(e) => setManualData({...manualData, rollNo: e.target.value.toUpperCase()})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="e.g., CS2020001"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Department *
                </label>
                <select
                  required
                  value={manualData.department}
                  onChange={(e) => setManualData({...manualData, department: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="">Select Department</option>
                  {departments.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Graduation Year *
                </label>
                <select
                  required
                  value={manualData.graduationYear}
                  onChange={(e) => setManualData({...manualData, graduationYear: parseInt(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  {graduationYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Company
                </label>
                <input
                  type="text"
                  value={manualData.currentCompany}
                  onChange={(e) => setManualData({...manualData, currentCompany: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="e.g., Google, Microsoft"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Role
                </label>
                <input
                  type="text"
                  value={manualData.currentRole}
                  onChange={(e) => setManualData({...manualData, currentRole: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="e.g., Software Engineer, Manager"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={manualData.phone}
                  onChange={(e) => setManualData({...manualData, phone: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="+1234567890"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  CGPA
                </label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.01"
                  value={manualData.cgpa}
                  onChange={(e) => setManualData({...manualData, cgpa: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="e.g., 8.5"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Experience Years
                </label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={manualData.experienceYears}
                  onChange={(e) => setManualData({...manualData, experienceYears: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="e.g., 5"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  LinkedIn Profile
                </label>
                <input
                  type="url"
                  value={manualData.linkedinProfile}
                  onChange={(e) => setManualData({...manualData, linkedinProfile: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="https://linkedin.com/in/username"
                />
              </div>
            </div>
            
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={uploading}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {uploading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Adding...
                  </>
                ) : (
                  <>
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Add Alumni
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Upload Result */}
      {uploadResult && (
        <div className={`border rounded-lg p-4 ${
          uploadResult.success 
            ? 'border-green-200 bg-green-50' 
            : 'border-red-200 bg-red-50'
        }`}>
          <div className="flex">
            {uploadResult.success ? (
              <CheckCircleIcon className="h-5 w-5 text-green-400 mt-0.5" />
            ) : (
              <XCircleIcon className="h-5 w-5 text-red-400 mt-0.5" />
            )}
            <div className="ml-3">
              <h5 className={`text-sm font-medium ${
                uploadResult.success ? 'text-green-800' : 'text-red-800'
              }`}>
                {uploadResult.success ? 'Success!' : 'Error'}
              </h5>
              <p className={`text-sm ${
                uploadResult.success ? 'text-green-700' : 'text-red-700'
              }`}>
                {uploadResult.message || uploadResult.error}
              </p>
              
              {uploadResult.details && (
                <div className="mt-2 text-sm text-gray-600">
                  <p>• Alumni imported: {uploadResult.details.imported}</p>
                  <p>• Emails sent: {uploadResult.details.emailsSent}</p>
                  {uploadResult.details.errors > 0 && (
                    <p>• Errors: {uploadResult.details.errors}</p>
                  )}
                </div>
              )}
              
              {uploadResult.errors && uploadResult.errors.length > 0 && (
                <div className="mt-2">
                  <p className="text-sm text-red-700 font-medium">Errors:</p>
                  <ul className="text-sm text-red-600 list-disc list-inside">
                    {uploadResult.errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
