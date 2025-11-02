'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  UserIcon,
  BuildingOfficeIcon,
  AcademicCapIcon,
  EnvelopeIcon,
  KeyIcon,
  CalendarDaysIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  EyeIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline';
import { Input } from '../../../../components/ui/input';
import { Button } from '../../../../components/ui/button';
import { Select } from '../../../../components/ui/select';

export default function AlumniSignup() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [universities, setUniversities] = useState([]);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    department: '',
    university: '',
    email: '',
    password: '',
    confirmPassword: '',
    passOutYear: '',
    isPlaced: false,
    currentRole: '',
    company: ''
  });

  useEffect(() => {
    fetchUniversities();
  }, []);

  const fetchUniversities = async () => {
    try {
      const response = await fetch('/api/universities');
      const data = await response.json();
      if (response.ok) {
        setUniversities(data.universities);
      }
    } catch (error) {
      console.error('Failed to fetch universities:', error);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? checked : value 
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    const currentYear = new Date().getFullYear();

    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.department.trim()) newErrors.department = 'Department is required';
    if (!formData.university) newErrors.university = 'University is required';
    if (!formData.passOutYear) {
      newErrors.passOutYear = 'Pass out year is required';
    } else if (parseInt(formData.passOutYear) < 1950 || parseInt(formData.passOutYear) > currentYear) {
      newErrors.passOutYear = `Pass out year must be between 1950 and ${currentYear}`;
    }
    if (formData.isPlaced && !formData.currentRole.trim()) {
      newErrors.currentRole = 'Current role is required when marked as placed';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          role: 'alumni',
          name: formData.name,
          email: formData.email,
          password: formData.password,
          department: formData.department,
          university: formData.university,
          passOutYear: formData.passOutYear,
          isPlaced: formData.isPlaced,
          currentRole: formData.currentRole || undefined,
          company: formData.company || undefined
        })
      });

      const data = await response.json();

      if (response.ok) {
        router.push(`/auth/verify-otp?email=${encodeURIComponent(formData.email)}`);
      } else {
        setErrors({ submit: data.error || 'Registration failed' });
      }
    } catch (error) {
      console.error('Registration error:', error);
      setErrors({ submit: 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const generateYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = currentYear; year >= 1950; year--) {
      years.push(year);
    }
    return years;
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Animated Background - Same as Login Page */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
        <div className="absolute top-0 left-0 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-0 left-1/2 w-96 h-96 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
      </div>

      {/* Main Content */}
      <div className="relative w-full max-w-lg space-y-8 z-10">
        {/* Logo & Branding */}
        <div className="text-center">
          <Link href="/" className="inline-block">
            <div className="flex justify-center mb-6">
              <div className="bg-gradient-to-br from-purple-600 to-pink-600 rounded-full p-4 border-4 border-white shadow-2xl hover:scale-105 transition-transform duration-300">
                <AcademicCapIcon className="h-12 w-12 text-white" />
              </div>
            </div>
          </Link>
          <h2 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            Join Alumni Network
          </h2>
          <p className="mt-3 text-lg text-gray-600">
            Connect, mentor, and give back to your university community
          </p>
        </div>

        {/* Registration Form */}
        <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 p-8">
          {errors.submit && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl flex items-center animate-fade-in">
              <ExclamationCircleIcon className="h-5 w-5 text-red-500 mr-3 flex-shrink-0" />
              <span className="text-sm font-medium">{errors.submit}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Personal Information Section */}
            <div className="space-y-4">
              <div className="border-b border-gray-200 pb-2">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <UserIcon className="h-5 w-5 text-purple-600 mr-2" />
                  Personal Information
                </h3>
              </div>

              {/* Full Name */}
              <div>
                <label htmlFor="name" className="block text-sm font-semibold text-gray-700 mb-2">
                  Full Name *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <UserIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    error={errors.name}
                    placeholder="Enter your full name"
                    className="pl-10 h-12 border-gray-200 focus:ring-purple-500 focus:border-purple-500 text-gray-900 rounded-xl"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                  Email Address *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <EnvelopeIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    error={errors.email}
                    placeholder="Enter your email address"
                    className="pl-10 h-12 border-gray-200 focus:ring-purple-500 focus:border-purple-500 text-gray-900 rounded-xl"
                  />
                </div>
              </div>
            </div>

            {/* Academic Information Section */}
            <div className="space-y-4">
              <div className="border-b border-gray-200 pb-2">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <BuildingOfficeIcon className="h-5 w-5 text-blue-600 mr-2" />
                  Academic Information
                </h3>
              </div>

              {/* University */}
              <div>
                <label htmlFor="university" className="block text-sm font-semibold text-gray-700 mb-2">
                  University *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                    <BuildingOfficeIcon className="h-5 w-5 text-gray-400" />
                  </div>
                  <Select
                    id="university"
                    name="university"
                    required
                    value={formData.university}
                    onChange={handleChange}
                    error={errors.university}
                    className="pl-10 h-12 border-gray-200 focus:ring-purple-500 focus:border-purple-500 text-gray-900 rounded-xl"
                  >
                    <option value="">Select your university</option>
                    {universities.map((uni) => (
                      <option key={uni._id} value={uni._id}>
                        {uni.name}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Department */}
                <div>
                  <label htmlFor="department" className="block text-sm font-semibold text-gray-700 mb-2">
                    Department *
                  </label>
                  <Input
                    id="department"
                    name="department"
                    type="text"
                    required
                    value={formData.department}
                    onChange={handleChange}
                    error={errors.department}
                    placeholder="e.g., Computer Science"
                    className="h-12 border-gray-200 focus:ring-purple-500 focus:border-purple-500 text-gray-900 rounded-xl"
                  />
                </div>

                {/* Pass Out Year */}
                <div>
                  <label htmlFor="passOutYear" className="block text-sm font-semibold text-gray-700 mb-2">
                    Pass Out Year *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                      <CalendarDaysIcon className="h-5 w-5 text-gray-400" />
                    </div>
                    <Select
                      id="passOutYear"
                      name="passOutYear"
                      required
                      value={formData.passOutYear}
                      onChange={handleChange}
                      error={errors.passOutYear}
                      className="pl-10 h-12 border-gray-200 focus:ring-purple-500 focus:border-purple-500 text-gray-900 rounded-xl"
                    >
                      <option value="">Select year</option>
                      {generateYearOptions().map((year) => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              </div>
            </div>

            {/* Employment Information Section */}
            <div className="space-y-4">
              <div className="border-b border-gray-200 pb-2">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <BriefcaseIcon className="h-5 w-5 text-green-600 mr-2" />
                  Employment Status
                </h3>
              </div>

              {/* Employment Checkbox */}
              <div className="flex items-start space-x-3 p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border-2 border-green-200">
                <input
                  id="isPlaced"
                  name="isPlaced"
                  type="checkbox"
                  checked={formData.isPlaced}
                  onChange={handleChange}
                  className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded mt-1"
                />
                <div>
                  <label htmlFor="isPlaced" className="text-sm font-medium text-gray-900">
                    I am currently employed
                  </label>
                  <p className="text-xs text-gray-600 mt-1">
                    Check this if you're currently working and want to mentor students
                  </p>
                </div>
              </div>

              {/* Employment Details */}
              {formData.isPlaced && (
                <div className="space-y-4 p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border-2 border-green-200 animate-fade-in">
                  <div>
                    <label htmlFor="currentRole" className="block text-sm font-semibold text-gray-700 mb-2">
                      Current Role *
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <BriefcaseIcon className="h-5 w-5 text-gray-400" />
                      </div>
                      <Input
                        id="currentRole"
                        name="currentRole"
                        type="text"
                        required={formData.isPlaced}
                        value={formData.currentRole}
                        onChange={handleChange}
                        error={errors.currentRole}
                        placeholder="e.g., Software Engineer, Product Manager"
                        className="pl-10 h-12 border-gray-200 focus:ring-green-500 focus:border-green-500 text-gray-900 rounded-xl"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="company" className="block text-sm font-semibold text-gray-700 mb-2">
                      Company
                    </label>
                    <Input
                      id="company"
                      name="company"
                      type="text"
                      value={formData.company}
                      onChange={handleChange}
                      placeholder="Enter your company name"
                      className="h-12 border-gray-200 focus:ring-green-500 focus:border-green-500 text-gray-900 rounded-xl"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Security Section */}
            <div className="space-y-4">
              <div className="border-b border-gray-200 pb-2">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <KeyIcon className="h-5 w-5 text-gray-600 mr-2" />
                  Security Information
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Password */}
                <div>
                  <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-2">
                    Password *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <KeyIcon className="h-5 w-5 text-gray-400" />
                    </div>
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={formData.password}
                      onChange={handleChange}
                      error={errors.password}
                      placeholder="Create a password"
                      className="pl-10 pr-12 h-12 border-gray-200 focus:ring-purple-500 focus:border-purple-500 text-gray-900 rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showPassword ? (
                        <EyeSlashIcon className="h-5 w-5" />
                      ) : (
                        <EyeIcon className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    Minimum 6 characters
                  </p>
                </div>

                {/* Confirm Password */}
                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-semibold text-gray-700 mb-2">
                    Confirm Password *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <KeyIcon className="h-5 w-5 text-gray-400" />
                    </div>
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      error={errors.confirmPassword}
                      placeholder="Confirm your password"
                      className="pl-10 pr-12 h-12 border-gray-200 focus:ring-purple-500 focus:border-purple-500 text-gray-900 rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showConfirmPassword ? (
                        <EyeSlashIcon className="h-5 w-5" />
                      ) : (
                        <EyeIcon className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full h-12 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-[1.02]"
              loading={loading}
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Creating Account...
                </div>
              ) : (
                'Create Alumni Account'
              )}
            </Button>
          </form>

          {/* Divider */}
          <div className="my-8">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-gray-500 font-medium">
                  Already have an account?
                </span>
              </div>
            </div>
          </div>

          {/* Login Link */}
          <div className="text-center">
            <Link
              href="/auth/login"
              className="inline-flex items-center justify-center w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm font-semibold text-gray-700 bg-gradient-to-r from-gray-50 to-white hover:from-gray-100 hover:to-gray-50 hover:border-purple-300 transition-all duration-200"
            >
              Sign in to existing account
            </Link>
          </div>

          {/* Other Signup Options */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600 mb-3 font-medium">
              Or create a different account type:
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/auth/signup/student"
                className="group flex items-center justify-center px-3 py-2 border-2 border-gray-200 rounded-xl text-xs font-semibold text-gray-700 bg-gradient-to-br from-blue-50 to-purple-50 hover:from-blue-100 hover:to-purple-100 hover:border-blue-300 transition-all duration-200"
              >
                <div className="w-2 h-2 bg-blue-500 rounded-full mr-2 group-hover:scale-125 transition-transform"></div>
                Student
              </Link>
              <Link
                href="/auth/signup/faculty"
                className="group flex items-center justify-center px-3 py-2 border-2 border-gray-200 rounded-xl text-xs font-semibold text-gray-700 bg-gradient-to-br from-green-50 to-emerald-50 hover:from-green-100 hover:to-emerald-100 hover:border-green-300 transition-all duration-200"
              >
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2 group-hover:scale-125 transition-transform"></div>
                Faculty
              </Link>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center">
          <p className="text-sm text-gray-600">
            By creating an account, you agree to our{' '}
            <Link href="/terms" className="text-purple-600 hover:text-purple-700 font-medium underline underline-offset-2 transition-colors">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className="text-purple-600 hover:text-purple-700 font-medium underline underline-offset-2 transition-colors">
              Privacy Policy
            </Link>
          </p>
        </div>
      </div>

      {/* Custom Animations */}
      <style jsx global>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          25% { transform: translate(20px, -50px) scale(1.1); }
          50% { transform: translate(-20px, 20px) scale(0.9); }
          75% { transform: translate(50px, 50px) scale(1.05); }
        }

        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-blob {
          animation: blob 7s infinite;
        }

        .animation-delay-2000 {
          animation-delay: 2s;
        }

        .animation-delay-4000 {
          animation-delay: 4s;
        }

        .animate-fade-in {
          animation: fade-in 0.5s ease-out;
        }
      `}</style>
    </div>
  );
}
