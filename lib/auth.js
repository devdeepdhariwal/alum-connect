import connectDB from './mongoose';
import User from '../models/User'; 
import bcryptjs from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import crypto from 'crypto';

// JWT Secret as Uint8Array for jose
const getJwtSecretKey = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }
  return new TextEncoder().encode(secret);
};

export const hashPassword = async (password) => {
  const saltRounds = 12;
  return await bcryptjs.hash(password, saltRounds);
};

export const comparePassword = async (password, hashedPassword) => {
  return await bcryptjs.compare(password, hashedPassword);
};

// Enhanced token generation with access and refresh tokens
export const generateAccessToken = async (payload, expiresIn = '15m') => {
  const secret = getJwtSecretKey();
  
  // Convert expiresIn to seconds for jose
  let expirationTime;
  if (expiresIn === '15m') {
    expirationTime = Math.floor(Date.now() / 1000) + (15 * 60);
  } else if (expiresIn === '1h') {
    expirationTime = Math.floor(Date.now() / 1000) + (60 * 60);
  } else {
    expirationTime = Math.floor(Date.now() / 1000) + (15 * 60); // Default 15m
  }

  return await new SignJWT({
    ...payload,
    type: 'access'
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expirationTime)
    .setIssuer('alumni-connect')
    .setAudience('alumni-connect-users')
    .sign(secret);
};

export const generateRefreshToken = async (payload, expiresIn = '7d') => {
  const secret = getJwtSecretKey();
  
  // Convert expiresIn to seconds for jose
  let expirationTime;
  if (expiresIn === '7d') {
    expirationTime = Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60);
  } else if (expiresIn === '30d') {
    expirationTime = Math.floor(Date.now() / 1000) + (30 * 24 * 60 * 60);
  } else {
    expirationTime = Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60); // Default 7d
  }

  return await new SignJWT({
    ...payload,
    type: 'refresh'
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expirationTime)
    .setIssuer('alumni-connect')
    .setAudience('alumni-connect-users')
    .sign(secret);
};

// Backward compatibility - keep the original generateToken
export const generateToken = async (payload, expiresIn = '7d') => {
  return await generateAccessToken(payload, expiresIn);
};

// Enhanced token verification
export const verifyToken = async (token) => {
  try {
    const secret = getJwtSecretKey();
    const { payload } = await jwtVerify(token, secret, {
      issuer: 'alumni-connect',
      audience: 'alumni-connect-users'
    });
    return payload;
  } catch (error) {
    console.error('Token verification error:', error.message);
    throw new Error('Invalid or expired token');
  }
};

// Generate both access and refresh tokens
export const generateTokenPair = async (payload) => {
  const accessToken = await generateAccessToken(payload, '15m');
  const refreshToken = await generateRefreshToken({
    userId: payload.userId,
    email: payload.email,
    tokenVersion: payload.tokenVersion || 1
  }, '7d');
  
  return { accessToken, refreshToken };
};

export const generateVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

export const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Enhanced getUserFromToken with fresh database lookup
export const getUserFromToken = async (request) => {
  try {
    // Try to get token from both possible cookie names for backward compatibility
    const accessToken = request.cookies.get('accessToken')?.value || 
                       request.cookies.get('token')?.value;
    
    if (!accessToken) {
      return null;
    }

    const decoded = await verifyToken(accessToken);
    
    // Ensure it's an access token
    if (decoded.type !== 'access') {
      return null;
    }

    // NEW: Get fresh user data from database instead of relying on JWT payload
    await connectDB();
    const freshUser = await User.findById(decoded.userId);
    
    if (!freshUser) {
      return null;
    }

    return {
      userId: freshUser._id,
      email: freshUser.email,
      role: freshUser.role,
      name: freshUser.name,
      university: freshUser.university,
      isVerified: freshUser.isVerified, // Fresh from database
      isUniVerified: freshUser.isUniVerified, // Fresh from database
      _id: freshUser._id // Include MongoDB _id
    };
  } catch (error) {
    console.error('Error getting user from token:', error.message);
    return null;
  }
};

// Enhanced authentication middleware
export const requireAuth = async (request, options = {}) => {
  const { 
    requiredRoles = [], 
    requireEmailVerification = true,
    requireUniversityVerification = false,
    allowedUniversities = []
  } = options;

  try {
    const user = await getUserFromToken(request);
    
    if (!user) {
      return { 
        error: 'Authentication required. Please log in.', 
        status: 401,
        redirect: '/auth/login'
      };
    }
    
    if (requireEmailVerification && !user.isVerified) {
      return { 
        error: 'Email verification required.', 
        status: 403,
        redirect: '/auth/verify-email'
      };
    }
    
    if (requireUniversityVerification && !user.isUniVerified) {
      return { 
        error: 'University verification pending.', 
        status: 403,
        redirect: '/auth/pending-verification'
      };
    }
    
    if (requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
      return { 
        error: 'Insufficient permissions to access this resource.', 
        status: 403,
        redirect: '/unauthorized'
      };
    }

    if (allowedUniversities.length > 0 && !allowedUniversities.includes(user.university?.toString())) {
      return { 
        error: 'University access not permitted.', 
        status: 403,
        redirect: '/unauthorized'
      };
    }
    
    return { user };
  } catch (error) {
    console.error('Authentication middleware error:', error);
    return { 
      error: 'Authentication failed.', 
      status: 500 
    };
  }
};

// Role-based permission checker with enhanced logic
export const hasPermission = (userRole, requiredRoles, userPermissions = []) => {
  if (!Array.isArray(requiredRoles)) {
    requiredRoles = [requiredRoles];
  }

  // Check role-based access
  if (requiredRoles.includes(userRole)) {
    return true;
  }

  // Check permission-based access for university admins
  if (userRole === 'university' && userPermissions.length > 0) {
    return requiredRoles.some(role => {
      const rolePermissionMap = {
        'student': ['manage_students', 'view_students'],
        'faculty': ['manage_faculty', 'view_faculty'],
        'alumni': ['manage_alumni', 'view_alumni'],
        'analytics': ['view_analytics'],
        'events': ['manage_events']
      };
      
      return rolePermissionMap[role]?.some(perm => userPermissions.includes(perm));
    });
  }

  return false;
};

// University access checker with enhanced validation
export const hasUniversityAccess = (userUniversity, targetUniversity, userRole = null) => {
  // Admin has access to all universities
  if (userRole === 'admin') {
    return true;
  }

  // Check if user belongs to the target university
  if (!userUniversity || !targetUniversity) {
    return false;
  }

  return userUniversity.toString() === targetUniversity.toString();
};

// Token refresh utility
export const refreshAccessToken = async (refreshToken) => {
  try {
    const decoded = await verifyToken(refreshToken);
    
    if (decoded.type !== 'refresh') {
      throw new Error('Invalid token type');
    }

    // In a real application, you'd want to:
    // 1. Check if the refresh token exists in the database
    // 2. Validate the tokenVersion to prevent replay attacks
    // 3. Update the tokenVersion in the database for security

    const newAccessToken = await generateAccessToken({
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      name: decoded.name,
      university: decoded.university,
      isVerified: decoded.isVerified,
      isUniVerified: decoded.isUniVerified
    });

    return { accessToken: newAccessToken };
  } catch (error) {
    throw new Error('Failed to refresh token');
  }
};

// Secure cookie options
export const getCookieOptions = (isProduction = false) => ({
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax',
  path: '/'
});

// Set authentication cookies
export const setAuthCookies = (response, accessToken, refreshToken) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const cookieOptions = getCookieOptions(isProduction);

  // Set access token cookie (shorter expiry)
  response.cookies.set('accessToken', accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 // 15 minutes
  });

  // Set refresh token cookie (longer expiry)
  response.cookies.set('refreshToken', refreshToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 // 7 days
  });
};

// Clear authentication cookies
export const clearAuthCookies = (response) => {
  const cookieOptions = getCookieOptions(process.env.NODE_ENV === 'production');
  
  response.cookies.set('accessToken', '', {
    ...cookieOptions,
    maxAge: 0
  });

  response.cookies.set('refreshToken', '', {
    ...cookieOptions,
    maxAge: 0
  });

  // Also clear the old token cookie for backward compatibility
  response.cookies.set('token', '', {
    ...cookieOptions,
    maxAge: 0
  });
};

// Rate limiting utility
export const createRateLimiter = (windowMs = 15 * 60 * 1000, maxRequests = 5) => {
  const requests = new Map();
  
  return (identifier) => {
    const now = Date.now();
    const windowStart = now - windowMs;
    
    // Clean old entries
    for (const [key, timestamps] of requests.entries()) {
      const validTimestamps = timestamps.filter(timestamp => timestamp > windowStart);
      if (validTimestamps.length === 0) {
        requests.delete(key);
      } else {
        requests.set(key, validTimestamps);
      }
    }
    
    // Check current identifier
    const userRequests = requests.get(identifier) || [];
    const recentRequests = userRequests.filter(timestamp => timestamp > windowStart);
    
    if (recentRequests.length >= maxRequests) {
      return false; // Rate limit exceeded
    }
    
    recentRequests.push(now);
    requests.set(identifier, recentRequests);
    return true; // Request allowed
  };
};

// Create rate limiter instances
export const loginRateLimit = createRateLimiter(15 * 60 * 1000, 5); // 5 attempts per 15 minutes
export const otpRateLimit = createRateLimiter(1 * 60 * 1000, 1); // 1 OTP per minute
export const signupRateLimit = createRateLimiter(60 * 60 * 1000, 3); // 3 signups per hour
