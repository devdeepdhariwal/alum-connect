import nodemailer from 'nodemailer';

// Create reusable transporter object using SMTP transport
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  },
  // Additional options for better reliability
  tls: {
    ciphers: 'SSLv3'
  }
});

// Verify connection configuration
transporter.verify(function(error, success) {
  if (error) {
    console.log('SMTP connection error:', error);
  } else {
    console.log('SMTP server is ready to send emails');
  }
});

// Function to send OTP email
export const sendOTPEmail = async (email, otp, name) => {
  const mailOptions = {
    from: {
      name: process.env.FROM_NAME || 'Alumni Connect',
      address: process.env.FROM_EMAIL || process.env.SMTP_USER
    },
    to: email,
    subject: 'Verify Your Email Address - Alumni Connect',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Email Verification</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .otp-box { background: white; padding: 20px; margin: 20px 0; text-align: center; border-radius: 8px; border: 2px dashed #667eea; }
            .otp-code { font-size: 32px; font-weight: bold; color: #667eea; letter-spacing: 5px; margin: 10px 0; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 6px; font-weight: bold; }
            .footer { text-align: center; margin-top: 20px; font-size: 14px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎓 Alumni Connect</h1>
              <p>Email Verification Required</p>
            </div>
            <div class="content">
              <h2>Hello ${name || 'there'}!</h2>
              <p>Thank you for joining Alumni Connect! To complete your registration, please verify your email address using the OTP code below:</p>
              
              <div class="otp-box">
                <p>Your verification code is:</p>
                <div class="otp-code">${otp}</div>
                <p><small>This code will expire in 10 minutes</small></p>
              </div>
              
              <p>If you didn't create an account with Alumni Connect, you can safely ignore this email.</p>
              
              <div style="margin-top: 30px;">
                <p>Best regards,<br>The Alumni Connect Team</p>
              </div>
            </div>
            <div class="footer">
              <p>© 2025 Alumni Connect. All rights reserved.</p>
              <p>This is an automated email, please do not reply.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
      Hello ${name || 'there'}!
      
      Thank you for joining Alumni Connect! 
      
      Your email verification code is: ${otp}
      
      This code will expire in 10 minutes.
      
      If you didn't create an account with Alumni Connect, you can safely ignore this email.
      
      Best regards,
      The Alumni Connect Team
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('OTP email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending OTP email:', error);
    return { success: false, error: error.message };
  }
};

// Function to send welcome email
export const sendWelcomeEmail = async (email, name, role) => {
  const mailOptions = {
    from: {
      name: process.env.FROM_NAME || 'Alumni Connect',
      address: process.env.FROM_EMAIL || process.env.SMTP_USER
    },
    to: email,
    subject: 'Welcome to Alumni Connect! 🎉',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to Alumni Connect</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .welcome-box { background: white; padding: 25px; margin: 20px 0; text-align: center; border-radius: 8px; border-left: 4px solid #10b981; }
            .role-badge { display: inline-block; padding: 8px 16px; background: #10b981; color: white; border-radius: 20px; font-size: 14px; font-weight: bold; text-transform: capitalize; }
            .features { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; }
            .feature-item { margin: 15px 0; padding: 10px; border-left: 3px solid #10b981; background: #f0fdf4; }
            .button { display: inline-block; padding: 12px 30px; background: #10b981; color: white; text-decoration: none; border-radius: 6px; font-weight: bold; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; font-size: 14px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎓 Welcome to Alumni Connect!</h1>
              <p>Your journey in our community begins now</p>
            </div>
            <div class="content">
              <div class="welcome-box">
                <h2>Hello ${name}!</h2>
                <p>Congratulations! Your account has been successfully created.</p>
                <div class="role-badge">${role}</div>
              </div>
              
              <div class="features">
                <h3>What you can do now:</h3>
                ${role === 'student' ? `
                  <div class="feature-item">🔍 <strong>Find Alumni:</strong> Connect with graduates from your field</div>
                  <div class="feature-item">💼 <strong>Career Guidance:</strong> Get mentorship and career advice</div>
                  <div class="feature-item">📚 <strong>Academic Support:</strong> Access study materials and resources</div>
                ` : role === 'alumni' ? `
                  <div class="feature-item">🤝 <strong>Mentor Students:</strong> Guide current students in their journey</div>
                  <div class="feature-item">💼 <strong>Job Opportunities:</strong> Post jobs and internships</div>
                  <div class="feature-item">🌐 <strong>Network:</strong> Connect with fellow alumni</div>
                ` : `
                  <div class="feature-item">👥 <strong>Manage Students:</strong> Support and guide your students</div>
                  <div class="feature-item">📊 <strong>Academic Insights:</strong> Track student progress</div>
                  <div class="feature-item">🔬 <strong>Research Collaboration:</strong> Connect with peers and alumni</div>
                `}
                <div class="feature-item">📅 <strong>Events:</strong> Join university events and meetups</div>
              </div>
              
              <div style="text-align: center;">
                <a href="${process.env.APP_URL || 'http://localhost:3000'}/auth/login" class="button">
                  Get Started
                </a>
              </div>
              
              <p><strong>Next Steps:</strong></p>
              <ol>
                <li>Complete your profile information</li>
                <li>Upload a profile picture</li>
                <li>Start connecting with others in your network</li>
              </ol>
              
              <div style="margin-top: 30px;">
                <p>If you have any questions, feel free to reach out to our support team.</p>
                <p>Best regards,<br>The Alumni Connect Team</p>
              </div>
            </div>
            <div class="footer">
              <p>© 2025 Alumni Connect. All rights reserved.</p>
              <p>Need help? Contact us at support@alumniconnect.com</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
      Welcome to Alumni Connect, ${name}!
      
      Your ${role} account has been successfully created.
      
      Visit ${process.env.APP_URL || 'http://localhost:3000'}/auth/login to get started.
      
      Best regards,
      The Alumni Connect Team
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Welcome email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return { success: false, error: error.message };
  }
};

// Function to send student welcome email
export const sendStudentWelcomeEmail = async (email, name, rollNo, department, university) => {
  const mailOptions = {
    from: {
      name: process.env.FROM_NAME || 'Alumni Connect',
      address: process.env.FROM_EMAIL || process.env.SMTP_USER
    },
    to: email,
    subject: 'Welcome to AlumConnect - Complete Your Registration',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to AlumConnect</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .student-details { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #3b82f6; }
            .detail-row { display: flex; justify-content: space-between; margin: 10px 0; padding: 5px 0; border-bottom: 1px solid #e5e7eb; }
            .detail-label { font-weight: bold; color: #374151; }
            .detail-value { color: #6b7280; }
            .steps { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; }
            .step { margin: 15px 0; padding: 15px; background: #eff6ff; border-radius: 6px; border-left: 3px solid #3b82f6; }
            .step-number { display: inline-block; width: 24px; height: 24px; background: #3b82f6; color: white; border-radius: 50%; text-align: center; line-height: 24px; font-size: 14px; font-weight: bold; margin-right: 10px; }
            .features { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; }
            .feature-item { margin: 10px 0; padding: 10px; background: #f0f9ff; border-radius: 6px; }
            .button { display: inline-block; padding: 15px 30px; background: #3b82f6; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; text-align: center; }
            .footer { text-align: center; margin-top: 20px; font-size: 14px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎓 Welcome to AlumConnect!</h1>
              <p>Your university has added you to our platform</p>
            </div>
            <div class="content">
              <h2>Hello ${name}!</h2>
              <p>Great news! You have been added to the AlumConnect platform by your university. This is your gateway to connect with alumni, find opportunities, and build your professional network.</p>
              
              <div class="student-details">
                <h3>📋 Your Details:</h3>
                <div class="detail-row">
                  <span class="detail-label">Name:</span>
                  <span class="detail-value">${name}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Roll Number:</span>
                  <span class="detail-value">${rollNo}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Department:</span>
                  <span class="detail-value">${department}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Email:</span>
                  <span class="detail-value">${email}</span>
                </div>
              </div>
              
              <div class="steps">
                <h3>🚀 Complete Your Registration:</h3>
                <div class="step">
                  <span class="step-number">1</span>
                  <strong>Visit AlumConnect:</strong> Go to our platform homepage
                </div>
                <div class="step">
                  <span class="step-number">2</span>
                  <strong>Sign Up:</strong> Click on "Sign Up" and select "Student"
                </div>
                <div class="step">
                  <span class="step-number">3</span>
                  <strong>Use This Email:</strong> Register with <strong>${email}</strong>
                </div>
                <div class="step">
                  <span class="step-number">4</span>
                  <strong>Get Verified:</strong> You'll be automatically verified since you're in our database!
                </div>
              </div>
              
              <div class="features">
                <h3>🌟 What Can You Do on AlumConnect?</h3>
                <div class="feature-item">
                  <strong>🤝 Connect with Alumni:</strong> Network with graduates from your university and department
                </div>
                <div class="feature-item">
                  <strong>💼 Find Jobs & Internships:</strong> Access exclusive opportunities posted by alumni and companies
                </div>
                <div class="feature-item">
                  <strong>📅 Join Events:</strong> Attend university events, workshops, and networking sessions
                </div>
                <div class="feature-item">
                  <strong>💬 Get Mentorship:</strong> Connect with experienced professionals for career guidance
                </div>
                <div class="feature-item">
                  <strong>👥 Student Network:</strong> Collaborate with current students and share resources
                </div>
              </div>
              
              <div style="text-align: center;">
                <a href="${process.env.APP_URL || 'http://localhost:3000'}/auth/signup" class="button">
                  🚀 Start Your Journey
                </a>
              </div>
              
              <div style="margin-top: 30px; padding: 20px; background: #fef3c7; border-radius: 8px; border-left: 4px solid #f59e0b;">
                <p><strong>💡 Pro Tip:</strong> Complete your profile after registration to get better connection recommendations!</p>
              </div>
              
              <div style="margin-top: 30px;">
                <p>If you have any questions or need assistance, please contact your university administrator or our support team.</p>
                <p>Best regards,<br>The AlumConnect Team</p>
              </div>
            </div>
            <div class="footer">
              <p>© 2025 AlumConnect. All rights reserved.</p>
              <p>This email was sent by your university. If you believe this was sent in error, please contact your university administration.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
      Welcome to AlumConnect, ${name}!
      
      Your university has added you to our platform.
      
      Your Details:
      - Name: ${name}
      - Roll Number: ${rollNo}
      - Department: ${department}
      - Email: ${email}
      
      To complete your registration:
      1. Visit ${process.env.APP_URL || 'http://localhost:3000'}/auth/signup
      2. Click on "Sign Up" and select "Student"
      3. Use this email address: ${email}
      4. Complete the registration process
      
      You'll be automatically verified since you're in our university database.
      
      What you can do on AlumConnect:
      - Connect with alumni from your university
      - Find job opportunities and internships
      - Join university events and activities
      - Get mentorship and career guidance
      - Network with current students
      
      Best regards,
      The AlumConnect Team
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Student welcome email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending student welcome email:', error);
    return { success: false, error: error.message };
  }
};

// Generic send email function
export const sendEmail = async ({ to, subject, html, text }) => {
  const mailOptions = {
    from: {
      name: process.env.FROM_NAME || 'Alumni Connect',
      address: process.env.FROM_EMAIL || process.env.SMTP_USER
    },
    to,
    subject,
    html,
    text
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error: error.message };
  }
};

// Function to send alumni welcome email
export const sendAlumniWelcomeEmail = async (email, name, department, graduationYear, university) => {
  const mailOptions = {
    from: {
      name: process.env.FROM_NAME || 'Alumni Connect',
      address: process.env.FROM_EMAIL || process.env.SMTP_USER
    },
    to: email,
    subject: 'Welcome to AlumConnect - Connect with Your University Community',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to AlumConnect</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #8b5cf6 0%, #a855f7 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .alumni-details { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #8b5cf6; }
            .detail-row { display: flex; justify-content: space-between; margin: 10px 0; padding: 5px 0; border-bottom: 1px solid #e5e7eb; }
            .detail-label { font-weight: bold; color: #374151; }
            .detail-value { color: #6b7280; }
            .steps { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; }
            .step { margin: 15px 0; padding: 15px; background: #f3f4ff; border-radius: 6px; border-left: 3px solid #8b5cf6; }
            .step-number { display: inline-block; width: 24px; height: 24px; background: #8b5cf6; color: white; border-radius: 50%; text-align: center; line-height: 24px; font-size: 14px; font-weight: bold; margin-right: 10px; }
            .features { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; }
            .feature-item { margin: 10px 0; padding: 10px; background: #faf5ff; border-radius: 6px; }
            .button { display: inline-block; padding: 15px 30px; background: #8b5cf6; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; text-align: center; }
            .footer { text-align: center; margin-top: 20px; font-size: 14px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎓 Welcome to AlumConnect!</h1>
              <p>Your university has added you to our alumni network</p>
            </div>
            <div class="content">
              <h2>Hello ${name}!</h2>
              <p>Congratulations! You have been added to the AlumConnect platform by your university. This is your gateway to reconnect with your alma mater, mentor current students, and build your professional network with fellow alumni.</p>
              
              <div class="alumni-details">
                <h3>📋 Your Details:</h3>
                <div class="detail-row">
                  <span class="detail-label">Name:</span>
                  <span class="detail-value">${name}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Department:</span>
                  <span class="detail-value">${department}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Graduation Year:</span>
                  <span class="detail-value">Class of ${graduationYear}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Email:</span>
                  <span class="detail-value">${email}</span>
                </div>
              </div>
              
              <div class="steps">
                <h3>🚀 Complete Your Registration:</h3>
                <div class="step">
                  <span class="step-number">1</span>
                  <strong>Visit AlumConnect:</strong> Go to our platform homepage
                </div>
                <div class="step">
                  <span class="step-number">2</span>
                  <strong>Sign Up:</strong> Click on "Sign Up" and select "Alumni"
                </div>
                <div class="step">
                  <span class="step-number">3</span>
                  <strong>Use This Email:</strong> Register with <strong>${email}</strong>
                </div>
                <div class="step">
                  <span class="step-number">4</span>
                  <strong>Get Verified:</strong> You'll be automatically verified since you're in our database!
                </div>
              </div>
              
              <div class="features">
                <h3>🌟 What Can You Do on AlumConnect?</h3>
                <div class="feature-item">
                  <strong>🎯 Mentor Current Students:</strong> Guide students in your field and share your experience
                </div>
                <div class="feature-item">
                  <strong>💼 Post Job Opportunities:</strong> Share openings at your company with students and fellow alumni
                </div>
                <div class="feature-item">
                  <strong>🤝 Network with Alumni:</strong> Connect with graduates from your batch and department
                </div>
                <div class="feature-item">
                  <strong>📅 Join University Events:</strong> Participate in reunions, workshops, and networking sessions
                </div>
                <div class="feature-item">
                  <strong>📚 Give Guest Lectures:</strong> Share your expertise with current students
                </div>
                <div class="feature-item">
                  <strong>🏆 Support Your University:</strong> Stay connected and contribute to university growth
                </div>
              </div>
              
              <div style="text-align: center;">
                <a href="${process.env.APP_URL || 'http://localhost:3000'}/auth/signup" class="button">
                  🚀 Join AlumConnect Today
                </a>
              </div>
              
              <div style="margin-top: 30px; padding: 20px; background: #fef3c7; border-radius: 8px; border-left: 4px solid #f59e0b;">
                <p><strong>💡 Pro Tip:</strong> Complete your profile with your current role and company to get better networking opportunities!</p>
              </div>
              
              <div style="margin-top: 30px;">
                <p>If you have any questions or need assistance, please contact your university administrator or our support team.</p>
                <p>We're excited to have you in our alumni community!</p>
                <p>Best regards,<br>The AlumConnect Team</p>
              </div>
            </div>
            <div class="footer">
              <p>© 2025 AlumConnect. All rights reserved.</p>
              <p>This email was sent by ${university}. If you believe this was sent in error, please contact your university administration.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
      Welcome to AlumConnect, ${name}!
      
      Your university has added you to our alumni network.
      
      Your Details:
      - Name: ${name}
      - Department: ${department}
      - Graduation Year: Class of ${graduationYear}
      - Email: ${email}
      
      To complete your registration:
      1. Visit ${process.env.APP_URL || 'http://localhost:3000'}/auth/signup
      2. Click on "Sign Up" and select "Alumni"
      3. Use this email address: ${email}
      4. Complete the registration process
      
      You'll be automatically verified since you're in our university database.
      
      What you can do on AlumConnect:
      - Mentor current students in your field
      - Post job opportunities and internships
      - Network with fellow alumni
      - Join university events and reunions
      - Give guest lectures and workshops
      - Support your university community
      
      Best regards,
      The AlumConnect Team
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Alumni welcome email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending alumni welcome email:', error);
    return { success: false, error: error.message };
  }
};


// Function to send faculty welcome email
export const sendFacultyWelcomeEmail = async (email, name, department, designation, university) => {
  const mailOptions = {
    from: {
      name: process.env.FROM_NAME || 'Alumni Connect',
      address: process.env.FROM_EMAIL || process.env.SMTP_USER
    },
    to: email,
    subject: 'Welcome to AlumConnect - Faculty Registration Invitation',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to AlumConnect</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .faculty-details { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #4f46e5; }
            .detail-row { display: flex; justify-content: space-between; margin: 10px 0; padding: 5px 0; border-bottom: 1px solid #e5e7eb; }
            .detail-label { font-weight: bold; color: #374151; }
            .detail-value { color: #6b7280; }
            .steps { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; }
            .step { margin: 15px 0; padding: 15px; background: #eef2ff; border-radius: 6px; border-left: 3px solid #4f46e5; }
            .step-number { display: inline-block; width: 24px; height: 24px; background: #4f46e5; color: white; border-radius: 50%; text-align: center; line-height: 24px; font-size: 14px; font-weight: bold; margin-right: 10px; }
            .features { background: white; padding: 20px; margin: 20px 0; border-radius: 8px; }
            .feature-item { margin: 10px 0; padding: 10px; background: #f0f9ff; border-radius: 6px; }
            .button { display: inline-block; padding: 15px 30px; background: #4f46e5; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; text-align: center; }
            .footer { text-align: center; margin-top: 20px; font-size: 14px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎓 Welcome to AlumConnect!</h1>
              <p>Your university has added you to our academic network</p>
            </div>
            <div class="content">
              <h2>Dear ${name},</h2>
              <p>Greetings! You have been added to the AlumConnect platform by your university. This is your gateway to connect with students, alumni, fellow faculty, and contribute to the academic community.</p>
              
              <div class="faculty-details">
                <h3>👨‍🏫 Your Details:</h3>
                <div class="detail-row">
                  <span class="detail-label">Name:</span>
                  <span class="detail-value">${name}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Department:</span>
                  <span class="detail-value">${department}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Designation:</span>
                  <span class="detail-value">${designation}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Email:</span>
                  <span class="detail-value">${email}</span>
                </div>
              </div>
              
              <div class="steps">
                <h3>🚀 Complete Your Registration:</h3>
                <div class="step">
                  <span class="step-number">1</span>
                  <strong>Visit AlumConnect:</strong> Go to our platform homepage
                </div>
                <div class="step">
                  <span class="step-number">2</span>
                  <strong>Sign Up:</strong> Click on "Sign Up" and select "Faculty"
                </div>
                <div class="step">
                  <span class="step-number">3</span>
                  <strong>Use This Email:</strong> Register with <strong>${email}</strong>
                </div>
                <div class="step">
                  <span class="step-number">4</span>
                  <strong>Get Verified:</strong> You'll be automatically verified since you're in our database!
                </div>
              </div>
              
              <div class="features">
                <h3>🌟 What Can You Do on AlumConnect?</h3>
                <div class="feature-item">
                  <strong>👨‍🎓 Mentor Students:</strong> Guide current students in their academic and career journey
                </div>
                <div class="feature-item">
                  <strong>🤝 Connect with Alumni:</strong> Collaborate with graduates who are now industry professionals
                </div>
                <div class="feature-item">
                  <strong>📚 Share Knowledge:</strong> Post research, publications, and academic resources
                </div>
                <div class="feature-item">
                  <strong>🔬 Research Collaboration:</strong> Find research partners and collaborate on projects
                </div>
                <div class="feature-item">
                  <strong>📅 Academic Events:</strong> Organize and participate in seminars, workshops, and conferences
                </div>
                <div class="feature-item">
                  <strong>💼 Industry Connect:</strong> Bridge the gap between academia and industry through alumni networks
                </div>
              </div>
              
              <div style="text-align: center;">
                <a href="${process.env.APP_URL || 'http://localhost:3000'}/auth/signup" class="button">
                  🚀 Join AlumConnect Today
                </a>
              </div>
              
              <div style="margin-top: 30px; padding: 20px; background: #fef3c7; border-radius: 8px; border-left: 4px solid #f59e0b;">
                <p><strong>💡 Pro Tip:</strong> Complete your profile with research areas and courses to get better collaboration opportunities!</p>
              </div>
              
              <div style="margin-top: 30px;">
                <p>If you have any questions or need assistance, please contact your university administrator or our support team.</p>
                <p>We're excited to have you in our academic community!</p>
                <p>Best regards,<br>The AlumConnect Team</p>
              </div>
            </div>
            <div class="footer">
              <p>© 2025 AlumConnect. All rights reserved.</p>
              <p>This email was sent by ${university}. If you believe this was sent in error, please contact your university administration.</p>
            </div>
          </div>
        </body>
      </html>
    `,
    text: `
      Welcome to AlumConnect, ${name}!
      
      Your university has added you to our academic network.
      
      Your Details:
      - Name: ${name}
      - Department: ${department}
      - Designation: ${designation}
      - Email: ${email}
      
      To complete your registration:
      1. Visit ${process.env.APP_URL || 'http://localhost:3000'}/auth/signup
      2. Click on "Sign Up" and select "Faculty"
      3. Use this email address: ${email}
      4. Complete the registration process
      
      You'll be automatically verified since you're in our university database.
      
      What you can do on AlumConnect:
      - Mentor current students in their academic journey
      - Connect and collaborate with alumni professionals
      - Share research, publications, and academic resources
      - Find research partners and collaboration opportunities
      - Organize and participate in academic events
      - Bridge academia and industry through alumni networks
      
      Best regards,
      The AlumConnect Team
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Faculty welcome email sent successfully:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending faculty welcome email:', error);
    return { success: false, error: error.message };
  }
};


export default transporter;
