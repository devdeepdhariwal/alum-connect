import connectDB from './mongoose.js';
import University from '../models/University.js';

const sampleUniversities = [
  {
    name: 'Massachusetts Institute of Technology',
    code: 'MIT',
    location: {
      city: 'Cambridge',
      state: 'Massachusetts',
      country: 'USA'
    },
    established: 1861,
    website: 'https://web.mit.edu',
    departments: ['Computer Science', 'Engineering', 'Physics', 'Mathematics'],
    contactEmail: 'admissions@mit.edu'
  },
  {
    name: 'Stanford University',
    code: 'STANFORD',
    location: {
      city: 'Stanford',
      state: 'California',
      country: 'USA'
    },
    established: 1885,
    website: 'https://www.stanford.edu',
    departments: ['Computer Science', 'Business', 'Medicine', 'Engineering'],
    contactEmail: 'admission@stanford.edu'
  },
  {
    name: 'Harvard University',
    code: 'HARVARD',
    location: {
      city: 'Cambridge',
      state: 'Massachusetts',
      country: 'USA'
    },
    established: 1636,
    website: 'https://www.harvard.edu',
    departments: ['Law', 'Medicine', 'Business', 'Arts & Sciences'],
    contactEmail: 'college@harvard.edu'
  }
];

export async function seedUniversities() {
  try {
    await connectDB();
    
    for (const universityData of sampleUniversities) {
      const existingUniversity = await University.findOne({ 
        code: universityData.code 
      });
      
      if (!existingUniversity) {
        const university = new University(universityData);
        await university.save();
        console.log(`Created university: ${universityData.name}`);
      }
    }
    
    console.log('University seeding completed');
  } catch (error) {
    console.error('Error seeding universities:', error);
  }
}
