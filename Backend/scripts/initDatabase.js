const { connectDB, sql } = require('../config/database');
const bcrypt = require('bcryptjs');

const initDatabase = async () => {
  try {
    const pool = await connectDB();

    // Create Users table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' AND xtype='U')
      CREATE TABLE Users (
        id INT IDENTITY(1,1) PRIMARY KEY,
        username NVARCHAR(50) UNIQUE NOT NULL,
        password NVARCHAR(255) NOT NULL,
        role NVARCHAR(20) DEFAULT 'user',
        isActive BIT DEFAULT 1,
        createdAt DATETIME2 DEFAULT GETDATE(),
        updatedAt DATETIME2 DEFAULT GETDATE()
      )
    `);

    // Create Attendance table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Attendance' AND xtype='U')
      CREATE TABLE Attendance (
        id INT IDENTITY(1,1) PRIMARY KEY,
        userId INT FOREIGN KEY REFERENCES Users(id),
        date DATE NOT NULL,
        status NVARCHAR(20) DEFAULT 'present',
        checkInTime TIME,
        checkOutTime TIME,
        notes NVARCHAR(500),
        createdAt DATETIME2 DEFAULT GETDATE(),
        UNIQUE(userId, date)
      )
    `);

    // Create Curriculum table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Curriculum' AND xtype='U')
      CREATE TABLE Curriculum (
        id INT IDENTITY(1,1) PRIMARY KEY,
        weekNumber INT NOT NULL,
        dayOfWeek INT NOT NULL,
        subject NVARCHAR(100) NOT NULL,
        topic NVARCHAR(200) NOT NULL,
        startTime TIME NOT NULL,
        endTime TIME NOT NULL,
        description NVARCHAR(1000),
        isActive BIT DEFAULT 1,
        createdAt DATETIME2 DEFAULT GETDATE(),
        updatedAt DATETIME2 DEFAULT GETDATE()
      )
    `);

    // Create CurriculumProgress table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='CurriculumProgress' AND xtype='U')
      CREATE TABLE CurriculumProgress (
        id INT IDENTITY(1,1) PRIMARY KEY,
        userId INT FOREIGN KEY REFERENCES Users(id),
        curriculumId INT FOREIGN KEY REFERENCES Curriculum(id),
        date DATE NOT NULL,
        status NVARCHAR(20) DEFAULT 'pending',
        notes NVARCHAR(500),
        createdAt DATETIME2 DEFAULT GETDATE(),
        UNIQUE(userId, curriculumId, date)
      )
    `);

    // Create Tests table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Tests' AND xtype='U')
      CREATE TABLE Tests (
        id INT IDENTITY(1,1) PRIMARY KEY,
        title NVARCHAR(200) NOT NULL,
        description NVARCHAR(1000),
        weekNumber INT NOT NULL,
        scheduledDate DATE NOT NULL,
        duration INT DEFAULT 60,
        totalMarks INT DEFAULT 100,
        referenceLinks NVARCHAR(2000),
        isActive BIT DEFAULT 1,
        createdAt DATETIME2 DEFAULT GETDATE(),
        updatedAt DATETIME2 DEFAULT GETDATE()
      )
    `);

    // Create TestResults table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='TestResults' AND xtype='U')
      CREATE TABLE TestResults (
        id INT IDENTITY(1,1) PRIMARY KEY,
        userId INT FOREIGN KEY REFERENCES Users(id),
        testId INT FOREIGN KEY REFERENCES Tests(id),
        score INT NOT NULL,
        totalMarks INT NOT NULL,
        percentage DECIMAL(5,2),
        feedback NVARCHAR(1000),
        completedAt DATETIME2 DEFAULT GETDATE(),
        UNIQUE(userId, testId)
      )
    `);

    // Create CurriculumRequests table
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='CurriculumRequests' AND xtype='U')
      CREATE TABLE CurriculumRequests (
        id INT IDENTITY(1,1) PRIMARY KEY,
        userId INT FOREIGN KEY REFERENCES Users(id),
        requestType NVARCHAR(20) DEFAULT 'add',
        subject NVARCHAR(100),
        topic NVARCHAR(200),
        description NVARCHAR(1000),
        status NVARCHAR(20) DEFAULT 'pending',
        adminResponse NVARCHAR(1000),
        createdAt DATETIME2 DEFAULT GETDATE(),
        updatedAt DATETIME2 DEFAULT GETDATE()
      )
    `);

    // Insert default users
    const hashedPassword1 = await bcrypt.hash('admin123', 10);
    const hashedPassword2 = await bcrypt.hash('user123', 10);

    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM Users WHERE username = 'admin')
      INSERT INTO Users (username, password, role) VALUES ('admin', '${hashedPassword1}', 'admin')
    `);

    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM Users WHERE username = 'student')
      INSERT INTO Users (username, password, role) VALUES ('student', '${hashedPassword2}', 'user')
    `);

    // Insert sample curriculum data
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM Curriculum WHERE weekNumber = 1)
      BEGIN
        INSERT INTO Curriculum (weekNumber, dayOfWeek, subject, topic, startTime, endTime, description) VALUES
        (1, 1, 'DSA', 'Arrays and Strings', '08:00', '10:00', 'Introduction to arrays, string manipulation, and basic algorithms'),
        (1, 1, 'System Design', 'Fundamentals', '10:30', '12:00', 'Basic system design concepts and scalability'),
        (1, 2, 'DSA', 'Linked Lists', '08:00', '10:00', 'Singly and doubly linked lists, operations and applications'),
        (1, 2, 'Web Development', 'React Basics', '10:30', '12:00', 'Component lifecycle, state management, and hooks'),
        (1, 3, 'DSA', 'Stacks and Queues', '08:00', '10:00', 'Implementation and real-world applications'),
        (1, 3, 'Database', 'SQL Fundamentals', '10:30', '12:00', 'Basic queries, joins, and database design'),
        (1, 4, 'DSA', 'Trees', '08:00', '10:00', 'Binary trees, BST, and tree traversals'),
        (1, 4, 'System Design', 'Load Balancing', '10:30', '12:00', 'Types of load balancers and their applications'),
        (1, 5, 'DSA', 'Graphs', '08:00', '10:00', 'Graph representation and basic algorithms'),
        (1, 5, 'Mock Interview', 'Practice Session', '10:30', '12:00', 'Technical interview practice and feedback')
      END
    `);

    // Insert sample test
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM Tests WHERE weekNumber = 1)
      INSERT INTO Tests (title, description, weekNumber, scheduledDate, referenceLinks) VALUES
      ('Week 1 Assessment', 'Comprehensive test covering arrays, strings, and linked lists', 1, DATEADD(day, 7, GETDATE()), 'https://leetcode.com/tag/array/, https://leetcode.com/tag/string/')
    `);

    console.log('✅ Database initialized successfully!');
    console.log('👤 Default users created:');
    console.log('   - Username: admin, Password: admin123 (Admin)');
    console.log('   - Username: student, Password: user123 (Student)');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
};

// Run initialization if this file is executed directly
if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = initDatabase;
