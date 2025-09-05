// Simple in-memory database for development
class MockDatabase {
  constructor() {
    this.departments = [];
    this.subjects = [];
    this.faculty = [];
    this.rooms = [];
    this.users = [];
    this.timetables = [];
  }

  // Department methods
  async createDepartment(data) {
    const department = {
      _id: this.generateId(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.departments.push(department);
    return department;
  }

  async findDepartments() {
    return this.departments.sort((a, b) => a.name.localeCompare(b.name));
  }

  async findDepartmentById(id) {
    return this.departments.find(d => d._id === id);
  }

  async updateDepartment(id, data) {
    const index = this.departments.findIndex(d => d._id === id);
    if (index === -1) return null;
    
    this.departments[index] = {
      ...this.departments[index],
      ...data,
      updatedAt: new Date()
    };
    return this.departments[index];
  }

  async deleteDepartment(id) {
    const index = this.departments.findIndex(d => d._id === id);
    if (index === -1) return false;
    
    this.departments.splice(index, 1);
    return true;
  }

  // Subject methods
  async createSubject(data) {
    const subject = {
      _id: this.generateId(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.subjects.push(subject);
    return subject;
  }

  async findSubjects() {
    return this.subjects.sort((a, b) => {
      if (a.department !== b.department) return a.department.localeCompare(b.department);
      return a.name.localeCompare(b.name);
    });
  }

  async findSubjectById(id) {
    return this.subjects.find(s => s._id === id);
  }

  async updateSubject(id, data) {
    const index = this.subjects.findIndex(s => s._id === id);
    if (index === -1) return null;
    
    this.subjects[index] = {
      ...this.subjects[index],
      ...data,
      updatedAt: new Date()
    };
    return this.subjects[index];
  }

  async deleteSubject(id) {
    const index = this.subjects.findIndex(s => s._id === id);
    if (index === -1) return false;
    
    this.subjects.splice(index, 1);
    return true;
  }

  // Sort subjects by department, then by name
  sortSubjects() {
    this.subjects.sort((a, b) => {
      if (a.department !== b.department) return a.department.localeCompare(b.department);
      return a.name.localeCompare(b.name);
    });
  }

  // Faculty methods
  async createFaculty(data) {
    const faculty = {
      _id: this.generateId(),
      ...data,
      role: 'faculty',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.faculty.push(faculty);
    this.users.push(faculty);
    return faculty;
  }

  async findFaculty() {
    return this.faculty.map(f => {
      const { password, ...facultyWithoutPassword } = f;
      return facultyWithoutPassword;
    });
  }

  async findFacultyById(id) {
    return this.faculty.find(f => f._id === id);
  }

  async updateFaculty(id, data) {
    const index = this.faculty.findIndex(f => f._id === id);
    if (index === -1) return null;
    
    this.faculty[index] = {
      ...this.faculty[index],
      ...data,
      updatedAt: new Date()
    };
    
    // Update in users array as well
    const userIndex = this.users.findIndex(u => u._id === id);
    if (userIndex !== -1) {
      this.users[userIndex] = { ...this.faculty[index] };
    }
    
    return this.faculty[index];
  }

  async deleteFaculty(id) {
    const index = this.faculty.findIndex(f => f._id === id);
    if (index === -1) return false;
    
    this.faculty.splice(index, 1);
    
    // Remove from users array as well
    const userIndex = this.users.findIndex(u => u._id === id);
    if (userIndex !== -1) {
      this.users.splice(userIndex, 1);
    }
    
    return true;
  }

  // Room methods
  async createRoom(data) {
    const room = {
      _id: this.generateId(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.rooms.push(room);
    return room;
  }

  async findRooms() {
    return this.rooms.sort((a, b) => {
      if (a.department !== b.department) return a.department.localeCompare(b.department);
      return a.roomNumber.localeCompare(b.roomNumber);
    });
  }

  async findRoomById(id) {
    return this.rooms.find(r => r._id === id);
  }

  async updateRoom(id, data) {
    const index = this.rooms.findIndex(r => r._id === id);
    if (index === -1) return null;
    
    this.rooms[index] = {
      ...this.rooms[index],
      ...data,
      updatedAt: new Date()
    };
    return this.rooms[index];
  }

  async deleteRoom(id) {
    const index = this.rooms.findIndex(r => r._id === id);
    if (index === -1) return false;
    
    this.rooms.splice(index, 1);
    return true;
  }

  // User methods
  async createUser(data) {
    const user = {
      _id: this.generateId(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.users.push(user);
    return user;
  }

  async findUserByEmail(email) {
    return this.users.find(u => u.email === email);
  }

  async findUserById(id) {
    return this.users.find(u => u._id === id);
  }

  async findUserByRole(role) {
    return this.users.find(u => u.role === role);
  }

  // Helper methods
  generateId() {
    return Math.random().toString(36).substr(2, 9);
  }

  // Setup sample data
  setupSampleData() {
    console.log('📤 Setting up sample data in mock database...');
    
    // Add sample department
    this.createDepartment({
      name: 'Computer Science Engineering',
      code: 'CSE',
      description: 'Computer Science and Engineering Department'
    });

    // Add sample subjects
    const sampleSubjects = [
        {
            name: 'Data Structures',
            code: 'CS201',
            department: 'CSE',
            departments: ['CSE'],
            year: 2,
            semester: 3,
            periodsPerWeek: 4,
            isLab: false,
            labPeriods: 0,
            description: 'Fundamental data structures and algorithms'
        },
        {
            name: 'Object Oriented Programming',
            code: 'CS202',
            department: 'CSE',
            departments: ['CSE'],
            year: 2,
            semester: 3,
            periodsPerWeek: 3,
            isLab: true,
            labPeriods: 2,
            description: 'Object-oriented programming concepts'
        },
        {
            name: 'Database Management Systems',
            code: 'CS301',
            department: 'CSE',
            departments: ['CSE'],
            year: 3,
            semester: 5,
            periodsPerWeek: 4,
            isLab: true,
            labPeriods: 2,
            description: 'Database design and SQL'
        },
        {
            name: 'Computer Networks',
            code: 'CS302',
            department: 'CSE',
            departments: ['CSE'],
            year: 3,
            semester: 5,
            periodsPerWeek: 3,
            isLab: false,
            labPeriods: 0,
            description: 'Network protocols and architecture'
        },
        {
            name: 'Software Engineering',
            code: 'CS401',
            department: 'CSE',
            departments: ['CSE'],
            year: 4,
            semester: 7,
            periodsPerWeek: 3,
            isLab: false,
            labPeriods: 0,
            description: 'Software development lifecycle'
        },

        {
            name: 'Digital Electronics',
            code: 'EC201',
            department: 'ECE',
            departments: ['ECE'],
            year: 2,
            semester: 3,
            periodsPerWeek: 4,
            isLab: true,
            labPeriods: 2,
            description: 'Digital circuit design'
        },
        {
            name: 'Signals and Systems',
            code: 'EC202',
            department: 'ECE',
            departments: ['ECE'],
            year: 2,
            semester: 3,
            periodsPerWeek: 3,
            isLab: false,
            labPeriods: 0,
            description: 'Signal processing fundamentals'
        },
        {
            name: 'Communication Systems',
            code: 'EC301',
            department: 'ECE',
            departments: ['ECE'],
            year: 3,
            semester: 5,
            periodsPerWeek: 4,
            isLab: true,
            labPeriods: 2,
            description: 'Analog and digital communication'
        },
        {
            name: 'VLSI Design',
            code: 'EC302',
            department: 'ECE',
            departments: ['ECE'],
            year: 3,
            semester: 5,
            periodsPerWeek: 3,
            isLab: false,
            labPeriods: 0,
            description: 'Very Large Scale Integration design'
        },
        {
            name: 'Power Systems',
            code: 'EE201',
            department: 'EEE',
            departments: ['EEE'],
            year: 2,
            semester: 3,
            periodsPerWeek: 4,
            isLab: true,
            labPeriods: 2,
            description: 'Electrical power generation and distribution'
        },
        {
            name: 'Control Systems',
            code: 'EE202',
            department: 'EEE',
            departments: ['EEE'],
            year: 2,
            semester: 3,
            periodsPerWeek: 3,
            isLab: false,
            labPeriods: 0,
            description: 'Automatic control theory'
        },
        {
            name: 'Electrical Machines',
            code: 'EE301',
            department: 'EEE',
            departments: ['EEE'],
            year: 3,
            semester: 5,
            periodsPerWeek: 4,
            isLab: true,
            labPeriods: 2,
            description: 'DC and AC machines'
        },
        {
            name: 'Power Electronics',
            code: 'EE302',
            department: 'EEE',
            departments: ['EEE'],
            year: 3,
            semester: 5,
            periodsPerWeek: 3,
            isLab: false,
            labPeriods: 0,
            description: 'Power electronic devices and circuits'
        },
        {
            name: 'Thermodynamics',
            code: 'ME201',
            department: 'MECH',
            departments: ['MECH'],
            year: 2,
            semester: 3,
            periodsPerWeek: 4,
            isLab: false,
            labPeriods: 0,
            description: 'Thermodynamic principles and cycles'
        },
        {
            name: 'Fluid Mechanics',
            code: 'ME202',
            department: 'MECH',
            departments: ['MECH'],
            year: 2,
            semester: 3,
            periodsPerWeek: 3,
            isLab: true,
            labPeriods: 2,
            description: 'Fluid flow and properties'
        },
        {
            name: 'Machine Design',
            code: 'ME301',
            department: 'MECH',
            departments: ['MECH'],
            year: 3,
            semester: 5,
            periodsPerWeek: 4,
            isLab: true,
            labPeriods: 2,
            description: 'Mechanical component design'
        },
        {
            name: 'Manufacturing Processes',
            code: 'ME302',
            department: 'MECH',
            departments: ['MECH'],
            year: 3,
            semester: 5,
            periodsPerWeek: 3,
            isLab: false,
            labPeriods: 0,
            description: 'Various manufacturing techniques'
        },

    ];

    sampleSubjects.forEach(subject => {
      this.createSubject(subject);
    });

    // Add sample faculty
    const sampleUsers = [
        {
            title: 'Dr',
            name: 'John Smith',
            email: 'john.smith@example.com',
            password: 'faculty123',
            role: 'faculty',
            departments: ['CSE'],
            facultyId: 'FAC001',
            subjects: ['Data Structures', 'Object Oriented Programming']
        },
        {
            title: 'Prof',
            name: 'Sarah Johnson',
            email: 'sarah.johnson@example.com',
            password: 'faculty123',
            role: 'faculty',
            departments: ['CSE'],
            facultyId: 'FAC002',
            subjects: ['Database Management Systems', 'Computer Networks']
        },
        {
            title: 'Dr',
            name: 'Michael Brown',
            email: 'michael.brown@example.com',
            password: 'faculty123',
            role: 'faculty',
            departments: ['ECE'],
            facultyId: 'FAC003',
            subjects: ['Digital Electronics', 'Signals and Systems']
        },
        {
            title: 'Prof',
            name: 'Emily Davis',
            email: 'emily.davis@example.com',
            password: 'faculty123',
            role: 'faculty',
            departments: ['ECE'],
            facultyId: 'FAC004',
            subjects: ['Communication Systems', 'VLSI Design']
        },
        {
            title: 'Dr',
            name: 'David Wilson',
            email: 'david.wilson@example.com',
            password: 'faculty123',
            role: 'faculty',
            departments: ['EEE'],
            facultyId: 'FAC005',
            subjects: ['Power Systems', 'Control Systems']
        },
        {
            title: 'Prof',
            name: 'Lisa Anderson',
            email: 'lisa.anderson@example.com',
            password: 'faculty123',
            role: 'faculty',
            departments: ['EEE'],
            facultyId: 'FAC006',
            subjects: ['Electrical Machines', 'Power Electronics']
        },
        {
            title: 'Dr',
            name: 'Robert Taylor',
            email: 'robert.taylor@example.com',
            password: 'faculty123',
            role: 'faculty',
            departments: ['MECH'],
            facultyId: 'FAC007',
            subjects: ['Thermodynamics', 'Fluid Mechanics']
        },
        {
            title: 'Prof',
            name: 'Jennifer Martinez',
            email: 'jennifer.martinez@example.com',
            password: 'faculty123',
            role: 'faculty',
            departments: ['MECH'],
            facultyId: 'FAC008',
            subjects: ['Machine Design', 'Manufacturing Processes']
        },

    ];

    sampleUsers.forEach(user => {
      this.createUser(user);
    });

    // Add sample rooms
    const rooms = [
      {
        roomNumber: 'CSE101',
        department: 'CSE',
        capacity: 60,
        isLab: false,
        isActive: true
      },
      {
        roomNumber: 'CSE102',
        department: 'CSE',
        capacity: 60,
        isLab: false,
        isActive: true
      },
      {
        roomNumber: 'CSE201',
        department: 'CSE',
        capacity: 60,
        isLab: false,
        isActive: true
      },
      {
        roomNumber: 'CSE202',
        department: 'CSE',
        capacity: 60,
        isLab: false,
        isActive: true
      },
      {
        roomNumber: 'CSE301',
        department: 'CSE',
        capacity: 60,
        isLab: false,
        isActive: true
      }
    ];

    rooms.forEach(room => {
      this.createRoom(room);
    });

    // Add admin user
    this.createUser({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'admin123',
      role: 'admin'
    });

    console.log('✅ Sample data setup completed in mock database');
    return {
      departments: 1,
      subjects: sampleSubjects.length,
      faculty: sampleUsers.length,
      rooms: rooms.length,
      admin: 1
    };
  }
}

module.exports = MockDatabase; 