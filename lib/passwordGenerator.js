/**
 * Generate password for students
 * Format: FirstName@RollNo
 * Example: John@21CS001
 * 
 * @param {string} name - Student's name
 * @param {string} rollNo - Student's roll number
 * @returns {string} Generated password
 */
export function generateStudentPassword(name, rollNo) {
  try {
    const firstName = name.trim().split(' ')[0];
    const capitalizedFirstName = firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
    
    return `${capitalizedFirstName}@${rollNo}`;
  } catch (error) {
    console.error('Error generating student password:', error);
    return `Student@${rollNo || '2024'}`;
  }
}


/**
 * Generate password for faculty
 * Format: FirstName@DeptYear (if no employeeId)
 * Example: John@CSE24 or John@EMP123
 * 
 * @param {string} name - Faculty's name
 * @param {string} department - Department name
 * @param {string} employeeId - Employee ID (optional)
 * @returns {string} Generated password
 */
export function generateFacultyPassword(name, department, employeeId = null) {
  try {
    const firstName = name.trim().split(' ')[0];
    const capitalizedFirstName = firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
    
    if (employeeId) {
      return `${capitalizedFirstName}@${employeeId}`;
    } else {
      // Use first 3 letters of department + year
      const deptCode = department.slice(0, 3).toUpperCase();
      const year = new Date().getFullYear().toString().slice(-2); // Last 2 digits
      return `${capitalizedFirstName}@${deptCode}${year}`;
    }
  } catch (error) {
    console.error('Error generating faculty password:', error);
    return `Faculty@${new Date().getFullYear()}`;
  }
}


/**
 * Generate password for alumni
 * Format: FirstName@GradYear
 * Example: John@2020
 * 
 * @param {string} name - Alumni's name
 * @param {number|string} passOutYear - Graduation year
 * @returns {string} Generated password
 */
export function generateAlumniPassword(name, passOutYear) {
  try {
    const firstName = name.trim().split(' ')[0];
    const capitalizedFirstName = firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
    
    return `${capitalizedFirstName}@${passOutYear}`;
  } catch (error) {
    console.error('Error generating alumni password:', error);
    return `Alumni@${passOutYear || new Date().getFullYear()}`;
  }
}
