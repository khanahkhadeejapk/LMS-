import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { readFileSync } from "node:fs";

const team = JSON.parse(readFileSync(new URL("../src/config/team.json", import.meta.url), "utf8"));

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting LMS database seeding...");

  // Clean existing tables (in order of relations)
  await prisma.activityLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.submission.deleteMany();
  await prisma.assignment.deleteMany();
  await prisma.material.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.teacherAssignment.deleteMany();
  await prisma.classEnrollment.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.class.deleteMany();
  await prisma.course.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.teacherProfile.deleteMany();
  await prisma.adminProfile.deleteMany();
  await prisma.systemSetting.deleteMany();
  await prisma.user.deleteMany();

  // Password hashes
  const adminPassword = await bcrypt.hash("admin123", 10);
  const teacherPassword = await bcrypt.hash("teacher123", 10);
  const studentPassword = await bcrypt.hash("student123", 10);

  // 1. Create Admin
  const adminUser = await prisma.user.create({
    data: {
      email: team.admin.email,
      passwordHash: adminPassword,
      name: team.admin.name,
      role: "ADMIN",
      phone: "+1 (555) 019-2831",
      isActive: true,
      adminProfile: {
        create: {},
      },
    },
  });

  // 2. Create Teachers
  const teacher1 = await prisma.user.create({
    data: {
      email: "sarah.jenkins@example.com",
      passwordHash: teacherPassword,
      name: team.moreTeachers[0],
      role: "TEACHER",
      phone: "+1 (555) 234-5678",
      isActive: true,
      teacherProfile: {
        create: {
          qualification: "Ph.D. in Theoretical Physics, MIT",
          bio: "Passionate about quantum mechanics, classical kinematics, and making STEM accessible to all students.",
          officeHours: "Mon/Wed 2:00 PM - 4:00 PM (Room 304)",
        },
      },
    },
  });

  const teacher2 = await prisma.user.create({
    data: {
      email: team.teacher.email,
      passwordHash: teacherPassword,
      name: team.teacher.name,
      role: "TEACHER",
      phone: "+1 (555) 345-6789",
      isActive: true,
      teacherProfile: {
        create: {
          qualification: "M.S. in Computer Science, Stanford University",
          bio: "Software architect turned educator. Focusing on data structures, algorithms, and full-stack engineering.",
          officeHours: "Tue/Thu 10:00 AM - 12:00 PM",
        },
      },
    },
  });

  const teacher3 = await prisma.user.create({
    data: {
      email: "elena.rostova@example.com",
      passwordHash: teacherPassword,
      name: team.moreTeachers[1],
      role: "TEACHER",
      phone: "+1 (555) 456-7890",
      isActive: true,
      teacherProfile: {
        create: {
          qualification: "M.A. in English Literature, Oxford University",
          bio: "Dedicated to rhetoric, creative writing, analytical reading, and world literature.",
          officeHours: "Friday 1:00 PM - 3:00 PM",
        },
      },
    },
  });

  // 3. Create Students
  const student1 = await prisma.user.create({
    data: {
      email: team.student.email,
      passwordHash: studentPassword,
      name: team.student.name,
      role: "STUDENT",
      phone: "+1 (555) 567-8901",
      isActive: true,
      studentProfile: {
        create: {
          studentId: "STU-2024-001",
          gradeLevel: "Sophomore (Year 2)",
        },
      },
    },
  });

  const student2 = await prisma.user.create({
    data: {
      email: "emily.chen@example.com",
      passwordHash: studentPassword,
      name: team.moreStudents[0],
      role: "STUDENT",
      phone: "+1 (555) 678-9012",
      isActive: true,
      studentProfile: {
        create: {
          studentId: "STU-2024-002",
          gradeLevel: "Sophomore (Year 2)",
        },
      },
    },
  });

  const student3 = await prisma.user.create({
    data: {
      email: "alex.rivera@example.com",
      passwordHash: studentPassword,
      name: team.moreStudents[1],
      role: "STUDENT",
      phone: "+1 (555) 789-0123",
      isActive: true,
      studentProfile: {
        create: {
          studentId: "STU-2024-003",
          gradeLevel: "Junior (Year 3)",
        },
      },
    },
  });

  // 4. Create Courses
  const courseCS = await prisma.course.create({
    data: {
      title: "Computer Science & Engineering",
      code: "CSE-100",
      description: "Comprehensive computing curriculum spanning programming, algorithms, networks, and software engineering.",
      academicYear: "2024-2025",
      status: "ACTIVE",
    },
  });

  const courseSciences = await prisma.course.create({
    data: {
      title: "Physical Sciences & Mathematics",
      code: "SCI-200",
      description: "Rigorous foundation in higher mathematics, classical kinematics, electromagnetism, and chemical analysis.",
      academicYear: "2024-2025",
      status: "ACTIVE",
    },
  });

  // 5. Create Classes
  const classA = await prisma.class.create({
    data: {
      name: "CSE Batch 2024 - Section Alpha",
      description: "Full-time cohort for 2nd year Computer Science students.",
      academicYear: "2024-2025",
      courseId: courseCS.id,
      status: "ACTIVE",
    },
  });

  const classB = await prisma.class.create({
    data: {
      name: "Science Honours - Grade 11",
      description: "Pre-university advanced physics and calculus section.",
      academicYear: "2024-2025",
      courseId: courseSciences.id,
      status: "ACTIVE",
    },
  });

  // 6. Create Subjects
  const subjectAlgorithms = await prisma.subject.create({
    data: {
      name: "Data Structures & Algorithms",
      code: "CS-201",
      description: "Analysis of algorithms, balanced binary trees, dynamic programming, graph algorithms, and asymptotic complexity.",
      classId: classA.id,
      teacherId: teacher2.id,
      status: "ACTIVE",
    },
  });

  const subjectWebDev = await prisma.subject.create({
    data: {
      name: "Full-Stack Web Engineering",
      code: "CS-205",
      description: "Modern web architecture, RESTful API design, database modeling, and state management.",
      classId: classA.id,
      teacherId: teacher2.id,
      status: "ACTIVE",
    },
  });

  const subjectPhysics = await prisma.subject.create({
    data: {
      name: "Classical Mechanics & Kinematics",
      code: "PHY-101",
      description: "Newtonian dynamics, conservation laws, rotational motion, gravitation, and harmonic oscillators.",
      classId: classB.id,
      teacherId: teacher1.id,
      status: "ACTIVE",
    },
  });

  const subjectCalculus = await prisma.subject.create({
    data: {
      name: "Advanced Multivariable Calculus",
      code: "MATH-301",
      description: "Partial derivatives, multiple integrals, vector calculus, Stokes theorem, and green functions.",
      classId: classB.id,
      teacherId: teacher1.id,
      status: "ACTIVE",
    },
  });

  // 7. Enroll Students
  // John and Emily in Class A (CSE)
  await prisma.classEnrollment.createMany({
    data: [
      { studentId: student1.id, classId: classA.id, status: "ACTIVE" },
      { studentId: student2.id, classId: classA.id, status: "ACTIVE" },
      // Alex in Class B (Sciences)
      { studentId: student3.id, classId: classB.id, status: "ACTIVE" },
      // John also cross-enrolled in Class B for math
      { studentId: student1.id, classId: classB.id, status: "ACTIVE" },
    ],
  });

  // 8. Teacher Assignments
  await prisma.teacherAssignment.createMany({
    data: [
      { teacherId: teacher2.id, classId: classA.id, subjectId: subjectAlgorithms.id },
      { teacherId: teacher2.id, classId: classA.id, subjectId: subjectWebDev.id },
      { teacherId: teacher1.id, classId: classB.id, subjectId: subjectPhysics.id },
      { teacherId: teacher1.id, classId: classB.id, subjectId: subjectCalculus.id },
    ],
  });

  // 9. Topics
  const topic1 = await prisma.topic.create({
    data: {
      name: "Binary Trees & Heaps",
      description: "Binary search trees, AVL rotations, priority queues, and max-heap implementations.",
      subjectId: subjectAlgorithms.id,
      orderIndex: 1,
    },
  });

  const topic2 = await prisma.topic.create({
    data: {
      name: "Dynamic Programming",
      description: "Memoization, tabulation, optimal substructure, and knapsack variants.",
      subjectId: subjectAlgorithms.id,
      orderIndex: 2,
    },
  });

  const topicPhysicsKinematics = await prisma.topic.create({
    data: {
      name: "Laws of Motion & Work-Energy Theorem",
      description: "Inertial reference frames, friction, kinetic energy, and potential fields.",
      subjectId: subjectPhysics.id,
      orderIndex: 1,
    },
  });

  // 10. Learning Materials
  await prisma.material.createMany({
    data: [
      {
        title: "Lecture 04: AVL Trees and Balance Factor Analysis",
        description: "Comprehensive lecture slides covering left and right rotations with complete C++ & Python code examples.",
        subjectId: subjectAlgorithms.id,
        topicId: topic1.id,
        fileUrl: "/sample-materials/avl_trees_lecture.pdf",
        fileName: "avl_trees_lecture.pdf",
        fileType: "pdf",
        fileSize: 2450000,
        uploadedById: teacher2.id,
        visibility: "ENROLLED_ONLY",
        downloadCount: 42,
      },
      {
        title: "Dynamic Programming Handbook & 50 Practice Problems",
        description: "Official course guide with step-by-step state transition formulas and visual matrix walkthroughs.",
        subjectId: subjectAlgorithms.id,
        topicId: topic2.id,
        fileUrl: "/sample-materials/dp_handbook.pdf",
        fileName: "dp_handbook.pdf",
        fileType: "pdf",
        fileSize: 4120000,
        uploadedById: teacher2.id,
        visibility: "ENROLLED_ONLY",
        downloadCount: 88,
      },
      {
        title: "Next.js 14 App Router & API Patterns Cheatsheet",
        description: "Reference manual for Server Components, Route Handlers, Server Actions, and Cache tags.",
        subjectId: subjectWebDev.id,
        fileUrl: "/sample-materials/nextjs_architecture.docx",
        fileName: "nextjs_architecture.docx",
        fileType: "docx",
        fileSize: 1250000,
        uploadedById: teacher2.id,
        visibility: "PUBLIC",
        downloadCount: 104,
      },
      {
        title: "Physics Lab 02: Friction Coefficient & Incline Plane Analysis",
        description: "Experimental instructions, error calculation formulas, and expected tabular format.",
        subjectId: subjectPhysics.id,
        topicId: topicPhysicsKinematics.id,
        fileUrl: "/sample-materials/physics_lab_02.pdf",
        fileName: "physics_lab_02.pdf",
        fileType: "pdf",
        fileSize: 1840000,
        uploadedById: teacher1.id,
        visibility: "ENROLLED_ONLY",
        downloadCount: 35,
      },
    ],
  });

  // 11. Assignments
  const now = new Date();
  const assign1 = await prisma.assignment.create({
    data: {
      title: "Problem Set 3: Self-Balancing Red-Black Tree Implementation",
      description: "Implement a Red-Black tree supporting insert, search, and delete with O(log N) verification test suite.",
      instructions: "Submit a compressed ZIP or PDF containing your documented code, test cases with execution outputs, and asymptotic proof.",
      subjectId: subjectAlgorithms.id,
      classId: classA.id,
      createdById: teacher2.id,
      startDate: new Date(now.getTime() - 5 * 24 * 3600 * 1000),
      dueDate: new Date(now.getTime() + 4 * 24 * 3600 * 1000), // 4 days remaining
      maxMarks: 100,
      status: "PUBLISHED",
      attachmentUrl: "/sample-materials/problem_set_3_starter.pdf",
      attachmentName: "problem_set_3_starter.pdf",
    },
  });

  const assign2 = await prisma.assignment.create({
    data: {
      title: "Milestone 1: Relational Schema & REST API Endpoints",
      description: "Design a 3NF normalized PostgreSQL schema with Prisma ORM and write 6 authenticated CRUD routes.",
      instructions: "Upload your exported Prisma schema file and a PDF report showcasing Postman test collection runs.",
      subjectId: subjectWebDev.id,
      classId: classA.id,
      createdById: teacher2.id,
      startDate: new Date(now.getTime() - 10 * 24 * 3600 * 1000),
      dueDate: new Date(now.getTime() - 1 * 24 * 3600 * 1000), // 1 day overdue
      maxMarks: 50,
      status: "PUBLISHED",
      attachmentUrl: "/sample-materials/api_spec.pdf",
      attachmentName: "api_spec.pdf",
    },
  });

  const assign3 = await prisma.assignment.create({
    data: {
      title: "Kinematics Analysis: Two-Dimensional Projectile Motion Simulation",
      description: "Calculate trajectories with atmospheric air resistance modeling and write summary report.",
      instructions: "Provide theoretical derivation along with numerical data tables.",
      subjectId: subjectPhysics.id,
      classId: classB.id,
      createdById: teacher1.id,
      startDate: new Date(now.getTime() - 8 * 24 * 3600 * 1000),
      dueDate: new Date(now.getTime() + 6 * 24 * 3600 * 1000),
      maxMarks: 100,
      status: "PUBLISHED",
    },
  });

  // 12. Submissions & Grades
  // John submitted assign1 (Pending grading)
  await prisma.submission.create({
    data: {
      assignmentId: assign1.id,
      studentId: student1.id,
      fileUrl: "/sample-submissions/john_doe_pset3.pdf",
      fileName: "john_doe_pset3.pdf",
      fileSize: 1540000,
      comments: "Finished all balance tests including double rotation corner cases.",
      status: "SUBMITTED",
      submittedAt: new Date(now.getTime() - 1 * 24 * 3600 * 1000),
    },
  });

  // Emily submitted assign2 (Graded: 48/50)
  await prisma.submission.create({
    data: {
      assignmentId: assign2.id,
      studentId: student2.id,
      fileUrl: "/sample-submissions/emily_chen_milestone1.pdf",
      fileName: "emily_chen_milestone1.pdf",
      fileSize: 2100000,
      comments: "Includes unit test coverage report for all 6 endpoints.",
      status: "GRADED",
      submittedAt: new Date(now.getTime() - 2 * 24 * 3600 * 1000),
      gradeMarks: 48.0,
      gradeFeedback: "Outstanding schema normalization and clean indexing. Excellent API documentation and edge-case testing.",
      gradedAt: new Date(now.getTime() - 12 * 3600 * 1000),
      gradedById: teacher2.id,
    },
  });

  // John submitted assign2 (Graded: 42/50)
  await prisma.submission.create({
    data: {
      assignmentId: assign2.id,
      studentId: student1.id,
      fileUrl: "/sample-submissions/john_doe_milestone1.pdf",
      fileName: "john_doe_milestone1.pdf",
      fileSize: 1800000,
      comments: "Added index on foreign keys as requested.",
      status: "GRADED",
      submittedAt: new Date(now.getTime() - 2 * 24 * 3600 * 1000),
      gradeMarks: 42.5,
      gradeFeedback: "Great work overall! Be sure to add cascading delete constraints on relational joins next time.",
      gradedAt: new Date(now.getTime() - 10 * 3600 * 1000),
      gradedById: teacher2.id,
    },
  });

  // 13. Announcements
  await prisma.announcement.createMany({
    data: [
      {
        title: "Welcome to Fall Academic Semester 2024-2025",
        content: "We are thrilled to welcome all incoming and returning students. Please verify your course enrollments and review your syllabi on the student portal.",
        authorId: adminUser.id,
        targetType: "ALL",
        priority: "IMPORTANT",
        status: "PUBLISHED",
      },
      {
        title: "Midterm Assessment Schedule & Office Hours Shift",
        content: "Due to the upcoming midterm exams, office hours for Data Structures will be extended on Wednesdays from 1:00 PM to 5:00 PM.",
        authorId: teacher2.id,
        targetType: "CLASS",
        targetClassId: classA.id,
        priority: "NORMAL",
        status: "PUBLISHED",
      },
      {
        title: "Physics Laboratory Safety Protocol & Required Equipment",
        content: "All students entering the Physics laboratory must wear protective eyewear and bring their printed lab manuals. No exceptions.",
        authorId: teacher1.id,
        targetType: "SUBJECT",
        targetSubjectId: subjectPhysics.id,
        priority: "URGENT",
        status: "PUBLISHED",
      },
    ],
  });

  // 14. Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: student1.id,
        title: "Assignment Graded: Milestone 1",
        message: `${team.teacher.name} graded your submission with 42.5/50 marks. Click to view teacher feedback.`,
        type: "GRADE",
        link: "/student/assignments",
        isRead: false,
      },
      {
        userId: student1.id,
        title: "New Material Uploaded",
        message: "Lecture 04: AVL Trees and Balance Factor Analysis was uploaded in CS-201.",
        type: "MATERIAL",
        link: "/student/materials",
        isRead: false,
      },
      {
        userId: teacher2.id,
        title: "New Submission Received",
        message: `${team.student.name} submitted Problem Set 3: Self-Balancing Red-Black Tree Implementation.`,
        type: "ASSIGNMENT",
        link: "/teacher/submissions",
        isRead: false,
      },
      {
        userId: adminUser.id,
        title: "System Backup Completed",
        message: "Automated daily snapshot of database and files completed successfully.",
        type: "SYSTEM",
        link: "/admin/settings",
        isRead: true,
      },
    ],
  });

  // 15. Activity Logs
  await prisma.activityLog.createMany({
    data: [
      {
        userId: adminUser.id,
        action: "COURSE_CREATED",
        entityType: "COURSE",
        entityId: courseCS.id,
        details: "Created Computer Science & Engineering course cohort 2024-2025",
        ipAddress: "127.0.0.1",
      },
      {
        userId: teacher2.id,
        action: "MATERIAL_UPLOAD",
        entityType: "MATERIAL",
        details: "Uploaded 'Lecture 04: AVL Trees' for CS-201",
        ipAddress: "192.168.1.15",
      },
      {
        userId: student1.id,
        action: "ASSIGNMENT_SUBMITTED",
        entityType: "SUBMISSION",
        details: "Submitted assignment 'Problem Set 3' on time",
        ipAddress: "192.168.1.42",
      },
      {
        userId: teacher2.id,
        action: "SUBMISSION_GRADED",
        entityType: "SUBMISSION",
        details: `Graded ${team.student.name}'s submission with score 42.5/50`,
        ipAddress: "192.168.1.15",
      },
    ],
  });

  // 16. System Settings
  await prisma.systemSetting.createMany({
    data: [
      { key: "site_name", value: "LMS Portal", description: "Institution display name" },
      { key: "support_email", value: "support@lms.edu", description: "Contact email for support inquiries" },
      { key: "allow_registration", value: "false", description: "Whether new users can self-register" },
      { key: "max_upload_size_mb", value: "25", description: "Maximum file upload limit in megabytes" },
      { key: "academic_session", value: "2024-2025", description: "Current active academic calendar year" },
    ],
  });

  console.log("✅ Seed completed successfully!");
  console.log("Demo Accounts:");
  console.log("  Admin:   admin@example.com / admin123");
  console.log("  Teacher: sarah.jenkins@example.com / teacher123");
  console.log("  Teacher: " + team.teacher.email + " / teacher123");
  console.log("  Student: " + team.student.email + " / student123");
  console.log("  Student: emily.chen@example.com / student123");
}

main()
  .catch((e) => {
    console.error("❌ Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
