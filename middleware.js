import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

// JWT verification for edge runtime
const verifyToken = async (token) => {
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    return payload;
  } catch (error) {
    throw new Error('Invalid token');
  }
};

// Define protected and auth routes
const protectedRoutes = [
  '/dashboard',
  '/profile',
  '/connections',
  '/mentorship',
  '/events',
  '/jobs'
];

const authRoutes = [
  '/auth/login',
  '/auth/signup',
  '/auth/verify-otp'
];

const roleBasedRoutes = {
  student: ['/dashboard/student', '/mentorship/find', '/jobs/search'],
  faculty: ['/dashboard/faculty', '/mentorship/provide', '/students/manage'],
  alumni: ['/dashboard/alumni', '/mentorship/provide', '/networking'],
  university: ['/dashboard/university', '/verification/pending', '/reports'],
  admin: ['/admin', '/dashboard/admin', '/users/manage', '/universities/manage', '/verification/manage']
};

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  
  // Skip middleware for API routes, static files, etc.
  if (pathname.startsWith('/api') || pathname.startsWith('/_next') || pathname.includes('.')) {
    return NextResponse.next();
  }
  
  // Check if the current path is protected
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname.startsWith(route)
  );
  
  // Check if the current path is an auth route
  const isAuthRoute = authRoutes.some(route => 
    pathname.startsWith(route)
  );

  // Get tokens from cookies
  const accessToken = request.cookies.get('accessToken')?.value;

  // Handle protected routes
  if (isProtectedRoute) {
    const loginUrl = new URL('/auth/login', request.url);
    loginUrl.searchParams.set('redirect', pathname + request.nextUrl.search);

    if (!accessToken) {
      console.log(`No access token found, redirecting to login from ${pathname}`);
      return NextResponse.redirect(loginUrl);
    }

    try {
      // Verify access token using jose (edge-compatible)
      const decoded = await verifyToken(accessToken);
      
      if (decoded.type !== 'access') {
        console.log('Invalid token type, redirecting to login');
        return NextResponse.redirect(loginUrl);
      }

      const userRole = decoded.role;
      console.log(`User authenticated as ${userRole}, accessing ${pathname}`);

      // Admin has access to all routes
      if (userRole === 'admin') {
        const response = NextResponse.next();
        response.headers.set('x-user-id', decoded.userId);
        response.headers.set('x-user-role', decoded.role);
        response.headers.set('x-user-email', decoded.email);
        return response;
      }

      // Check role-based access for non-admin users
      const hasRoleAccess = Object.entries(roleBasedRoutes).some(([role, routes]) => {
        if (role === userRole) {
          return routes.some(route => pathname.startsWith(route)) || 
                 pathname === '/dashboard' || 
                 pathname.startsWith('/profile') ||
                 pathname.startsWith('/connections');
        }
        return false;
      });

      // Redirect to appropriate dashboard if accessing wrong role-specific route
      if (pathname.startsWith('/dashboard/') && !pathname.startsWith(`/dashboard/${userRole}`)) {
        console.log(`Redirecting ${userRole} from ${pathname} to /dashboard/${userRole}`);
        return NextResponse.redirect(new URL(`/dashboard/${userRole}`, request.url));
      }

      // Allow access
      const response = NextResponse.next();
      response.headers.set('x-user-id', decoded.userId);
      response.headers.set('x-user-role', decoded.role);
      response.headers.set('x-user-email', decoded.email);
      // Only set university header for non-admin users
      if (userRole !== 'admin' && decoded.university) {
        response.headers.set('x-user-university', decoded.university);
      }
      
      return response;

    } catch (error) {
      console.log('Token verification failed:', error.message);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Handle auth routes (redirect authenticated users)
  if (isAuthRoute && accessToken) {
    try {
      const decoded = await verifyToken(accessToken);
      
      if (decoded.type === 'access') {
        console.log(`Authenticated user ${decoded.role} accessing auth route, redirecting to dashboard`);
        // Check if there's a redirect parameter
        const redirectUrl = request.nextUrl.searchParams.get('redirect');
        if (redirectUrl) {
          return NextResponse.redirect(new URL(redirectUrl, request.url));
        }
        
        // Redirect to appropriate dashboard
        return NextResponse.redirect(new URL(`/dashboard/${decoded.role}`, request.url));
      }
    } catch (error) {
      console.log('Token verification failed on auth route, allowing access');
      return NextResponse.next();
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|public).*)',
  ],
};
