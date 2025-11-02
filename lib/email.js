import nodemailer from 'nodemailer';

// Create reusable transporter object using SMTP transport
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  },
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
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 700px; margin: 0 auto; padding: 0; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 20px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 40px 30px; border-radius: 0 0 10px 10px; }
            .otp-box { background: white; padding: 25px; margin: 25px 0; text-align: center; border-radius: 8px; border: 2px dashed #667eea; }
            .otp-code { font-size: 36px; font-weight: bold; color: #667eea; letter-spacing: 8px; margin: 15px 0; font-family: monospace; }
            .footer { text-align: center; margin-top: 20px; font-size: 13px; color: #666; }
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
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 700px; margin: 0 auto; padding: 0; }
            .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 40px 20px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 40px 30px; border-radius: 0 0 10px 10px; }
            .welcome-box { background: white; padding: 25px; margin: 20px 0; text-align: center; border-radius: 8px; border-left: 4px solid #10b981; }
            .role-badge { display: inline-block; padding: 8px 16px; background: #10b981; color: white; border-radius: 20px; font-size: 14px; font-weight: bold; text-transform: capitalize; }
            .features { background: white; padding: 25px; margin: 20px 0; border-radius: 8px; }
            .feature-item { margin: 12px 0; padding: 10px; border-left: 3px solid #10b981; background: #f0fdf4; }
            .button { display: inline-block; padding: 12px 30px; background: #10b981; color: white; text-decoration: none; border-radius: 6px; font-weight: bold; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; font-size: 13px; color: #666; }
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
                <a href="${process.env.APP_URL || 'http://localhost:3000'}/auth/login" class="button">Get Started</a>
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
export const sendStudentWelcomeEmail = async (email, name, rollNo, department, university, password) => {
  const mailOptions = {
    from: {
      name: process.env.FROM_NAME || 'Alumni Connect',
      address: process.env.FROM_EMAIL || process.env.SMTP_USER
    },
    to: email,
    subject: 'Welcome to AlumConnect - Your Login Credentials',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to AlumConnect</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 700px; margin: 0 auto; padding: 0; }
            .header { background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); color: white; padding: 40px 20px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 40px 30px; border-radius: 0 0 10px 10px; }
            .credentials-box { background: #1e40af; color: white; padding: 30px; margin: 25px 0; border-radius: 10px; text-align: center; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
            .credential-item { background: rgba(255, 255, 255, 0.1); padding: 18px; margin: 12px 0; border-radius: 8px; border-left: 4px solid #60a5fa; }
            .credential-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; opacity: 0.9; margin-bottom: 8px; }
            .credential-value { font-size: 18px; font-weight: bold; font-family: 'Courier New', monospace; letter-spacing: 1px; word-break: break-all; }
            .copy-btn { background: #60a5fa; border: none; color: white; padding: 6px 12px; border-radius: 4px; font-size: 12px; cursor: pointer; margin-top: 8px; }
            .student-details { background: white; padding: 25px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #3b82f6; }
            .detail-row { display: flex; justify-content: space-between; margin: 12px 0; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
            .detail-label { font-weight: bold; color: #374151; }
            .detail-value { color: #6b7280; }
            .warning-box { background: #fef3c7; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #f59e0b; }
            .steps { background: white; padding: 25px; margin: 20px 0; border-radius: 8px; }
            .step { margin: 15px 0; padding: 15px; background: #eff6ff; border-radius: 6px; border-left: 3px solid #3b82f6; }
            .step-number { display: inline-block; width: 24px; height: 24px; background: #3b82f6; color: white; border-radius: 50%; text-align: center; line-height: 24px; font-size: 14px; font-weight: bold; margin-right: 10px; }
            .features { background: white; padding: 25px; margin: 20px 0; border-radius: 8px; }
            .feature-item { margin: 12px 0; padding: 10px; background: #f0f9ff; border-radius: 6px; }
            .button { display: inline-block; padding: 12px 30px; background: #3b82f6; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; font-size: 13px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎓 Welcome to AlumConnect!</h1>
              <p>Your account has been created by ${university}</p>
            </div>
            <div class="content">
              <h2>Hello ${name}!</h2>
              <p>Great news! Your university has created your account on AlumConnect. You can now access our platform to connect with alumni, find opportunities, and build your professional network.</p>
              
              <div class="student-details">
                <h3>📋 Your Profile Details:</h3>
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
                  <span class="detail-label">University:</span>
                  <span class="detail-value">${university}</span>
                </div>
              </div>
              
              <div class="credentials-box">
                <h3 style="margin-top: 0;">🔐 Your Login Credentials</h3>
                <p style="font-size: 14px; opacity: 0.9; margin-bottom: 20px;">Use these to sign in to your account (Click to copy)</p>
                
                <div class="credential-item">
                  <div class="credential-label">Email Address</div>
                  <div class="credential-value" onclick="copyToClipboard('${email}')" style="cursor: pointer; user-select: all;">${email}</div>
                </div>
                
                <div class="credential-item">
                  <div class="credential-label">Temporary Password</div>
                  <div class="credential-value" onclick="copyToClipboard('${password}')" style="cursor: pointer; user-select: all;">${password}</div>
                </div>
              </div>
              
              <div class="warning-box">
                <p><strong>🔒 Important Security Notice:</strong></p>
                <p style="margin: 10px 0;">For your security, please <strong>change your password immediately</strong> after your first login. This is a temporary password and should not be used long-term.</p>
              </div>
              
              <div class="steps">
                <h3>🚀 Getting Started - Follow These Steps:</h3>
                <div class="step">
                  <span class="step-number">1</span>
                  <strong>Visit AlumConnect:</strong> Go to the login page
                </div>
                <div class="step">
                  <span class="step-number">2</span>
                  <strong>Enter Credentials:</strong> Use the email and password provided above
                </div>
                <div class="step">
                  <span class="step-number">3</span>
                  <strong>Change Password:</strong> Update your password from settings after login
                </div>
                <div class="step">
                  <span class="step-number">4</span>
                  <strong>Complete Profile:</strong> Add more details to get better recommendations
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
                <a href="${process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'http://localhost:3000'}/auth/login" class="button">🔓 Login to Your Account</a>
              </div>
              
              <div style="margin-top: 30px; padding: 20px; background: #dbeafe; border-radius: 8px; border-left: 4px solid #3b82f6;">
                <p><strong>💡 Quick Tips:</strong></p>
                <ul style="margin: 10px 0; padding-left: 20px;">
                  <li>Change your password immediately after first login</li>
                  <li>Complete your profile to get better connection recommendations</li>
                  <li>Verify your university email if prompted</li>
                  <li>Explore alumni profiles in your department</li>
                </ul>
              </div>
              
              <div style="margin-top: 30px;">
                <p><strong>Need Help?</strong></p>
                <p>If you have any questions or face any issues logging in, please contact your university administrator or our support team.</p>
                <p>Best regards,<br><strong>The AlumConnect Team</strong></p>
              </div>
            </div>
            <div class="footer">
              <p>© 2025 AlumConnect. All rights reserved.</p>
              <p>This email was sent by your university. If you believe this was sent in error, please contact your university administration.</p>
              <p style="margin-top: 10px; font-size: 11px; color: #999;">
                <strong>Security Note:</strong> Never share your password with anyone. AlumConnect will never ask for your password via email.
              </p>
            </div>
          </div>
          <script>
            function copyToClipboard(text) {
              const temp = document.createElement('textarea');
              temp.value = text;
              document.body.appendChild(temp);
              temp.select();
              document.execCommand('copy');
              document.body.removeChild(temp);
              alert('Copied to clipboard: ' + text);
            }
          </script>
        </body>
      </html>
    `,
    text: `
      Welcome to AlumConnect, ${name}!
      
      Your university (${university}) has created your account on our platform.
      
      YOUR PROFILE DETAILS:
      - Name: ${name}
      - Roll Number: ${rollNo}
      - Department: ${department}
      - University: ${university}
      
      YOUR LOGIN CREDENTIALS:
      - Email: ${email}
      - Temporary Password: ${password}
      
      ⚠️ IMPORTANT: Please change your password immediately after your first login for security.
      
      GETTING STARTED:
      1. Visit: ${process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'http://localhost:3000'}/auth/login
      2. Enter your email and the temporary password above
      3. Change your password from settings after login
      4. Complete your profile to get better recommendations
      
      WHAT YOU CAN DO ON ALUMCONNECT:
      - Connect with alumni from your university
      - Find job opportunities and internships
      - Join university events and activities
      - Get mentorship and career guidance
      - Network with current students
      
      QUICK TIPS:
      - Change your password immediately after first login
      - Complete your profile for better recommendations
      - Verify your university email if prompted
      - Explore alumni profiles in your department
      
      Need help? Contact your university administrator or our support team.
      
      Best regards,
      The AlumConnect Team
      
      ---
      Security Note: Never share your password with anyone. AlumConnect will never ask for your password via email.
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
export const sendAlumniWelcomeEmail = async (email, name, department, graduationYear, university, password) => {
  const mailOptions = {
    from: {
      name: process.env.FROM_NAME || 'Alumni Connect',
      address: process.env.FROM_EMAIL || process.env.SMTP_USER
    },
    to: email,
    subject: 'Welcome to AlumConnect - Your Login Credentials',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to AlumConnect</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 700px; margin: 0 auto; padding: 0; }
            .header { background: linear-gradient(135deg, #8b5cf6 0%, #a855f7 100%); color: white; padding: 40px 20px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 40px 30px; border-radius: 0 0 10px 10px; }
            .credentials-box { background: #6d28d9; color: white; padding: 30px; margin: 25px 0; border-radius: 10px; text-align: center; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
            .credential-item { background: rgba(255, 255, 255, 0.1); padding: 18px; margin: 12px 0; border-radius: 8px; border-left: 4px solid #c4b5fd; }
            .credential-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; opacity: 0.9; margin-bottom: 8px; }
            .credential-value { font-size: 18px; font-weight: bold; font-family: 'Courier New', monospace; letter-spacing: 1px; word-break: break-all; }
            .alumni-details { background: white; padding: 25px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #8b5cf6; }
            .detail-row { display: flex; justify-content: space-between; margin: 12px 0; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
            .detail-label { font-weight: bold; color: #374151; }
            .detail-value { color: #6b7280; }
            .warning-box { background: #fef3c7; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #f59e0b; }
            .steps { background: white; padding: 25px; margin: 20px 0; border-radius: 8px; }
            .step { margin: 15px 0; padding: 15px; background: #f3f4ff; border-radius: 6px; border-left: 3px solid #8b5cf6; }
            .step-number { display: inline-block; width: 24px; height: 24px; background: #8b5cf6; color: white; border-radius: 50%; text-align: center; line-height: 24px; font-size: 14px; font-weight: bold; margin-right: 10px; }
            .features { background: white; padding: 25px; margin: 20px 0; border-radius: 8px; }
            .feature-item { margin: 12px 0; padding: 10px; background: #faf5ff; border-radius: 6px; }
            .button { display: inline-block; padding: 12px 30px; background: #8b5cf6; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; font-size: 13px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎓 Welcome to AlumConnect!</h1>
              <p>Your account has been created by ${university}</p>
            </div>
            <div class="content">
              <h2>Hello ${name}!</h2>
              <p>Congratulations! You have been added to the AlumConnect platform by your university. This is your gateway to reconnect with your alma mater, mentor current students, and build your professional network with fellow alumni.</p>
              
              <div class="alumni-details">
                <h3>📋 Your Profile Details:</h3>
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
              
              <div class="credentials-box">
                <h3 style="margin-top: 0;">🔐 Your Login Credentials</h3>
                <p style="font-size: 14px; opacity: 0.9; margin-bottom: 20px;">Use these to sign in to your account (Click to copy)</p>
                
                <div class="credential-item">
                  <div class="credential-label">Email Address</div>
                  <div class="credential-value" onclick="copyToClipboard('${email}')" style="cursor: pointer; user-select: all;">${email}</div>
                </div>
                
                <div class="credential-item">
                  <div class="credential-label">Temporary Password</div>
                  <div class="credential-value" onclick="copyToClipboard('${password}')" style="cursor: pointer; user-select: all;">${password}</div>
                </div>
              </div>
              
              <div class="warning-box">
                <p><strong>🔒 Important Security Notice:</strong></p>
                <p style="margin: 10px 0;">For your security, please <strong>change your password immediately</strong> after your first login. This is a temporary password and should not be used long-term.</p>
              </div>
              
              <div class="steps">
                <h3>🚀 Getting Started - Follow These Steps:</h3>
                <div class="step">
                  <span class="step-number">1</span>
                  <strong>Visit AlumConnect:</strong> Go to the login page
                </div>
                <div class="step">
                  <span class="step-number">2</span>
                  <strong>Enter Credentials:</strong> Use the email and password provided above
                </div>
                <div class="step">
                  <span class="step-number">3</span>
                  <strong>Change Password:</strong> Update your password from settings after login
                </div>
                <div class="step">
                  <span class="step-number">4</span>
                  <strong>Complete Profile:</strong> Add more details to get better recommendations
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
                <a href="${process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'http://localhost:3000'}/auth/login" class="button">🔓 Login to Your Account</a>
              </div>
              
              <div style="margin-top: 30px; padding: 20px; background: #faf5ff; border-radius: 8px; border-left: 4px solid #8b5cf6;">
                <p><strong>💡 Quick Tips:</strong></p>
                <ul style="margin: 10px 0; padding-left: 20px;">
                  <li>Change your password immediately after first login</li>
                  <li>Complete your profile with your current role and company</li>
                  <li>Verify your email if prompted</li>
                  <li>Explore student profiles in your department</li>
                </ul>
              </div>
              
              <div style="margin-top: 30px;">
                <p><strong>Need Help?</strong></p>
                <p>If you have any questions or face any issues logging in, please contact your university administrator or our support team.</p>
                <p>Best regards,<br><strong>The AlumConnect Team</strong></p>
              </div>
            </div>
            <div class="footer">
              <p>© 2025 AlumConnect. All rights reserved.</p>
              <p>This email was sent by your university. If you believe this was sent in error, please contact your university administration.</p>
              <p style="margin-top: 10px; font-size: 11px; color: #999;">
                <strong>Security Note:</strong> Never share your password with anyone. AlumConnect will never ask for your password via email.
              </p>
            </div>
          </div>
          <script>
            function copyToClipboard(text) {
              const temp = document.createElement('textarea');
              temp.value = text;
              document.body.appendChild(temp);
              temp.select();
              document.execCommand('copy');
              document.body.removeChild(temp);
              alert('Copied to clipboard: ' + text);
            }
          </script>
        </body>
      </html>
    `,
    text: `
      Welcome to AlumConnect, ${name}!
      
      Your university (${university}) has created your account on our platform.
      
      YOUR PROFILE DETAILS:
      - Name: ${name}
      - Department: ${department}
      - Graduation Year: Class of ${graduationYear}
      - Email: ${email}
      
      YOUR LOGIN CREDENTIALS:
      - Email: ${email}
      - Temporary Password: ${password}
      
      ⚠️ IMPORTANT: Please change your password immediately after your first login for security.
      
      GETTING STARTED:
      1. Visit: ${process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'http://localhost:3000'}/auth/login
      2. Enter your email and the temporary password above
      3. Change your password from settings after login
      4. Complete your profile to get better recommendations
      
      WHAT YOU CAN DO ON ALUMCONNECT:
      - Mentor current students in your field
      - Post job opportunities and internships
      - Network with fellow alumni
      - Join university events and reunions
      - Give guest lectures and workshops
      - Support your university community
      
      QUICK TIPS:
      - Change your password immediately after first login
      - Complete your profile with your current role and company
      - Verify your email if prompted
      - Explore student profiles in your department
      
      Need help? Contact your university administrator or our support team.
      
      Best regards,
      The AlumConnect Team
      
      ---
      Security Note: Never share your password with anyone. AlumConnect will never ask for your password via email.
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
export const sendFacultyWelcomeEmail = async (email, name, department, designation, university, password) => {
  const mailOptions = {
    from: {
      name: process.env.FROM_NAME || 'Alumni Connect',
      address: process.env.FROM_EMAIL || process.env.SMTP_USER
    },
    to: email,
    subject: 'Welcome to AlumConnect - Your Login Credentials',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to AlumConnect</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
            .container { max-width: 700px; margin: 0 auto; padding: 0; }
            .header { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: white; padding: 40px 20px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 40px 30px; border-radius: 0 0 10px 10px; }
            .credentials-box { background: #4338ca; color: white; padding: 30px; margin: 25px 0; border-radius: 10px; text-align: center; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
            .credential-item { background: rgba(255, 255, 255, 0.1); padding: 18px; margin: 12px 0; border-radius: 8px; border-left: 4px solid #a5b4fc; }
            .credential-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; opacity: 0.9; margin-bottom: 8px; }
            .credential-value { font-size: 18px; font-weight: bold; font-family: 'Courier New', monospace; letter-spacing: 1px; word-break: break-all; }
            .faculty-details { background: white; padding: 25px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #4f46e5; }
            .detail-row { display: flex; justify-content: space-between; margin: 12px 0; padding: 8px 0; border-bottom: 1px solid #e5e7eb; }
            .detail-label { font-weight: bold; color: #374151; }
            .detail-value { color: #6b7280; }
            .warning-box { background: #fef3c7; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #f59e0b; }
            .steps { background: white; padding: 25px; margin: 20px 0; border-radius: 8px; }
            .step { margin: 15px 0; padding: 15px; background: #eef2ff; border-radius: 6px; border-left: 3px solid #4f46e5; }
            .step-number { display: inline-block; width: 24px; height: 24px; background: #4f46e5; color: white; border-radius: 50%; text-align: center; line-height: 24px; font-size: 14px; font-weight: bold; margin-right: 10px; }
            .features { background: white; padding: 25px; margin: 20px 0; border-radius: 8px; }
            .feature-item { margin: 12px 0; padding: 10px; background: #f0f9ff; border-radius: 6px; }
            .button { display: inline-block; padding: 12px 30px; background: #4f46e5; color: white; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; font-size: 13px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎓 Welcome to AlumConnect!</h1>
              <p>Your account has been created by ${university}</p>
            </div>
            <div class="content">
              <h2>Hello ${name}!</h2>
              <p>Greetings! You have been added to the AlumConnect platform by your university. This is your gateway to connect with students, alumni, fellow faculty, and contribute to the academic community.</p>
              
              <div class="faculty-details">
                <h3>👨‍🏫 Your Profile Details:</h3>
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
              
              <div class="credentials-box">
                <h3 style="margin-top: 0;">🔐 Your Login Credentials</h3>
                <p style="font-size: 14px; opacity: 0.9; margin-bottom: 20px;">Use these to sign in to your account (Click to copy)</p>
                
                <div class="credential-item">
                  <div class="credential-label">Email Address</div>
                  <div class="credential-value" onclick="copyToClipboard('${email}')" style="cursor: pointer; user-select: all;">${email}</div>
                </div>
                
                <div class="credential-item">
                  <div class="credential-label">Temporary Password</div>
                  <div class="credential-value" onclick="copyToClipboard('${password}')" style="cursor: pointer; user-select: all;">${password}</div>
                </div>
              </div>
              
              <div class="warning-box">
                <p><strong>🔒 Important Security Notice:</strong></p>
                <p style="margin: 10px 0;">For your security, please <strong>change your password immediately</strong> after your first login. This is a temporary password and should not be used long-term.</p>
              </div>
              
              <div class="steps">
                <h3>🚀 Getting Started - Follow These Steps:</h3>
                <div class="step">
                  <span class="step-number">1</span>
                  <strong>Visit AlumConnect:</strong> Go to the login page
                </div>
                <div class="step">
                  <span class="step-number">2</span>
                  <strong>Enter Credentials:</strong> Use the email and password provided above
                </div>
                <div class="step">
                  <span class="step-number">3</span>
                  <strong>Change Password:</strong> Update your password from settings after login
                </div>
                <div class="step">
                  <span class="step-number">4</span>
                  <strong>Complete Profile:</strong> Add more details to get better recommendations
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
                <a href="${process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'http://localhost:3000'}/auth/login" class="button">🔓 Login to Your Account</a>
              </div>
              
              <div style="margin-top: 30px; padding: 20px; background: #eef2ff; border-radius: 8px; border-left: 4px solid #4f46e5;">
                <p><strong>💡 Quick Tips:</strong></p>
                <ul style="margin: 10px 0; padding-left: 20px;">
                  <li>Change your password immediately after first login</li>
                  <li>Complete your profile with research areas and courses</li>
                  <li>Verify your email if prompted</li>
                  <li>Explore student and alumni profiles in your department</li>
                </ul>
              </div>
              
              <div style="margin-top: 30px;">
                <p><strong>Need Help?</strong></p>
                <p>If you have any questions or face any issues logging in, please contact your university administrator or our support team.</p>
                <p>Best regards,<br><strong>The AlumConnect Team</strong></p>
              </div>
            </div>
            <div class="footer">
              <p>© 2025 AlumConnect. All rights reserved.</p>
              <p>This email was sent by your university. If you believe this was sent in error, please contact your university administration.</p>
              <p style="margin-top: 10px; font-size: 11px; color: #999;">
                <strong>Security Note:</strong> Never share your password with anyone. AlumConnect will never ask for your password via email.
              </p>
            </div>
          </div>
          <script>
            function copyToClipboard(text) {
              const temp = document.createElement('textarea');
              temp.value = text;
              document.body.appendChild(temp);
              temp.select();
              document.execCommand('copy');
              document.body.removeChild(temp);
              alert('Copied to clipboard: ' + text);
            }
          </script>
        </body>
      </html>
    `,
    text: `
      Welcome to AlumConnect, ${name}!
      
      Your university (${university}) has created your account on our platform.
      
      YOUR PROFILE DETAILS:
      - Name: ${name}
      - Department: ${department}
      - Designation: ${designation}
      - Email: ${email}
      
      YOUR LOGIN CREDENTIALS:
      - Email: ${email}
      - Temporary Password: ${password}
      
      ⚠️ IMPORTANT: Please change your password immediately after your first login for security.
      
      GETTING STARTED:
      1. Visit: ${process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'http://localhost:3000'}/auth/login
      2. Enter your email and the temporary password above
      3. Change your password from settings after login
      4. Complete your profile to get better recommendations
      
      WHAT YOU CAN DO ON ALUMCONNECT:
      - Mentor current students in their academic journey
      - Connect and collaborate with alumni professionals
      - Share research, publications, and academic resources
      - Find research partners and collaboration opportunities
      - Organize and participate in academic events
      - Bridge academia and industry through alumni networks
      
      QUICK TIPS:
      - Change your password immediately after first login
      - Complete your profile with research areas and courses
      - Verify your email if prompted
      - Explore student and alumni profiles in your department
      
      Need help? Contact your university administrator or our support team.
      
      Best regards,
      The AlumConnect Team
      
      ---
      Security Note: Never share your password with anyone. AlumConnect will never ask for your password via email.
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
