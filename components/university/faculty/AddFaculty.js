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

export default function AddFaculty({ onStatsUpdate }) {
  const [activeMethod, setActiveMethod] = useState('excel');
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [manualData, setManualData] = useState({
    name: '',
    email: '',
    employeeId: '',
    department: '',
    designation: '',
    qualification: '',
    specialization: '',
    experienceYears: '',
    phone: '',
    officeLocation: '',
    officeHours: '',
    linkedinProfile: '',
    researchAreas: '',
    coursesTeaching: ''
  });

  const handleExcelUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploading(true);
    setUploadResult(null);

    const formData = new FormData();
    formData.append('excelFile', file);

    try {
      const response = await fetch('/api/university/faculty/import', {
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
      // Process research areas and courses as arrays
      const processedData = {
        ...manualData,
        researchAreas: manualData.researchAreas.split(',').map(area => area.trim()).filter(area => area),
        coursesTeaching: manualData.coursesTeaching.split(',').map(course => course.trim()).filter(course => course),
        experienceYears: manualData.experienceYears ? parseInt(manualData.experienceYears) : 0
      };

      const response = await fetch('/api/university/faculty/manual', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(processedData)
      });

      const result = await response.json();
      
      if (result.success) {
        setUploadResult({
          success: true,
          message: 'Faculty added successfully',
          details: { imported: 1, emailsSent: 1 }
        });
        setManualData({
          name: '',
          email: '',
          employeeId: '',
          department: '',
          designation: '',
          qualification: '',
          specialization: '',
          experienceYears: '',
          phone: '',
          officeLocation: '',
          officeHours: '',
          linkedinProfile: '',
          researchAreas: '',
          coursesTeaching: ''
        });
        onStatsUpdate();
      } else {
        setUploadResult(result);
      }
    } catch (error) {
      console.error('Manual add error:', error);
      setUploadResult({
        success: false,
        error: 'Failed to add faculty. Please try again.'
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

  const designations = [
    'Professor',
    'Associate Professor',
    'Assistant Professor',
    'Lecturer',
    'Senior Lecturer'
  ];

  return (
    <div className="space-y-6">
      {/* Method Selection */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Add Faculty to Database</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => setActiveMethod('excel')}
            className={`p-4 border-2 rounded-lg transition-colors ${
              activeMethod === 'excel'
                ? 'border-indigo-500 bg-indigo-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <div className="flex items-center justify-center mb-2">
              <DocumentArrowUpIcon className={`h-8 w-8 ${
                activeMethod === 'excel' ? 'text-indigo-600' : 'text-gray-400'
              }`} />
            </div>
            <h4 className={`font-medium ${
              activeMethod === 'excel' ? 'text-indigo-900' : 'text-gray-900'
            }`}>
              Excel Upload
            </h4>
            <p className="text-sm text-gray-600 mt-1">
              Upload an Excel file with faculty data
            </p>
          </button>

          <button
            onClick={() => setActiveMethod('manual')}
            className={`p-4 border-2 rounded-lg transition-colors ${
              activeMethod === 'manual'
                ? 'border-indigo-500 bg-indigo-50'
                : 'border-gray-300 hover:border-gray-400'
            }`}
          >
            <div className="flex items-center justify-center mb-2">
              <PlusIcon className={`h-8 w-8 ${
                activeMethod === 'manual' ? 'text-indigo-600' : 'text-gray-400'
              }`} />
            </div>
            <h4 className={`font-medium ${
              activeMethod === 'manual' ? 'text-indigo-900' : 'text-gray-900'
            }`}>
              Manual Entry
            </h4>
            <p className="text-sm text-gray-600 mt-1">
              Add a single faculty member manually
            </p>
          </button>
        </div>
      </div>

      {/* Excel Upload Section */}
      {activeMethod === 'excel' && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-lg font-medium text-gray-900 mb-4">Upload Excel File</h4>
          
          {/* Instructions */}
          <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 mb-6">
            <div className="flex">
              <InformationCircleIcon className="h-5 w-5 text-indigo-400 mt-0.5" />
              <div className="ml-3">
                <h5 className="text-sm font-medium text-indigo-800">Excel Format Requirements:</h5>
                <ul className="mt-2 text-sm text-indigo-700 list-disc list-inside space-y-1">
                  <li>Required columns: Name, Email, Department, Designation</li>
                  <li>Optional columns: Employee ID, Qualification, Specialization, Experience Years, Phone</li>
                  <li>Research Areas and Courses can be comma-separated</li>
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
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
              <p className="mt-2 text-sm text-gray-600">Processing file...</p>
            </div>
          )}
        </div>
      )}

      {/* Manual Entry Section */}
      {activeMethod === 'manual' && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h4 className="text-lg font-medium text-gray-900 mb-4">Add Faculty Manually</h4>
          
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Enter faculty's full name"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="faculty@university.edu"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Employee ID
                </label>
                <input
                  type="text"
                  value={manualData.employeeId}
                  onChange={(e) => setManualData({...manualData, employeeId: e.target.value.toUpperCase()})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="e.g., FAC001"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Select Department</option>
                  {departments.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Designation *
                </label>
                <select
                  required
                  value={manualData.designation}
                  onChange={(e) => setManualData({...manualData, designation: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Select Designation</option>
                  {designations.map(designation => (
                    <option key={designation} value={designation}>{designation}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Qualification
                </label>
                <input
                  type="text"
                  value={manualData.qualification}
                  onChange={(e) => setManualData({...manualData, qualification: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="e.g., Ph.D. in Computer Science"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Specialization
                </label>
                <input
                  type="text"
                  value={manualData.specialization}
                  onChange={(e) => setManualData({...manualData, specialization: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="e.g., Machine Learning, AI"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="e.g., 10"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="+1234567890"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Office Location
                </label>
                <input
                  type="text"
                  value={manualData.officeLocation}
                  onChange={(e) => setManualData({...manualData, officeLocation: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="e.g., Room 205, CS Building"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Office Hours
                </label>
                <input
                  type="text"
                  value={manualData.officeHours}
                  onChange={(e) => setManualData({...manualData, officeHours: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="e.g., Mon-Fri 10:00-12:00"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  LinkedIn Profile
                </label>
                <input
                  type="url"
                  value={manualData.linkedinProfile}
                  onChange={(e) => setManualData({...manualData, linkedinProfile: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="https://linkedin.com/in/username"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Research Areas (comma-separated)
                </label>
                <input
                  type="text"
                  value={manualData.researchAreas}
                  onChange={(e) => setManualData({...manualData, researchAreas: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="e.g., Machine Learning, Data Science, AI"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Courses Teaching (comma-separated)
                </label>
                <input
                  type="text"
                  value={manualData.coursesTeaching}
                  onChange={(e) => setManualData({...manualData, coursesTeaching: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="e.g., Data Structures, Algorithms, Database Systems"
                />
              </div>
            </div>
            
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={uploading}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {uploading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Adding...
                  </>
                ) : (
                  <>
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Add Faculty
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
                  <p>• Faculty imported: {uploadResult.details.imported}</p>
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
