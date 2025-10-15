import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

const Input = forwardRef(({ className, type, error, ...props }, ref) => {
  return (
    <div className="relative">
      <input
        type={type}
        className={cn(
          "form-input",
          // Base styles with proper text visibility
          "flex h-10 w-full rounded-md border border-gray-300 bg-white px-3 py-2",
          "text-gray-900 text-sm", // Ensure dark text color
          "placeholder:text-gray-500", // Lighter placeholder text
          "ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium",
          "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "transition-all duration-200",
          // Error state
          error && "border-red-300 focus:ring-red-500 focus:border-red-500",
          className
        )}
        ref={ref}
        {...props}
      />
      {error && (
        <p className="mt-1 text-sm text-red-600 flex items-center">
          <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
});

Input.displayName = "Input";

export { Input };
