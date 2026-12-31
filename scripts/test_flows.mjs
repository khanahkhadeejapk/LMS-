const BASE_URL = "http://localhost:3000";

async function runTests() {
  console.log("🚀 Starting Comprehensive LMS End-to-End API & RBAC Test Suite...\n");
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  // Helper to extract cookies
  function extractCookie(res) {
    const setCookie = res.headers.get("set-cookie");
    if (!setCookie) return "";
    return setCookie.split(";")[0];
  }

  // 1. TEST AUTHENTICATION
  console.log("--- 1. AUTHENTICATION & LOGIN FLOWS ---");

  // Admin login
  const adminRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@example.com", password: "admin123" }),
  });
  const adminData = await adminRes.json();
  const adminCookie = extractCookie(adminRes);
  assert(adminRes.status === 200 && adminData.user?.role === "ADMIN", "Admin login successful");

  // Teacher login
  const teacherRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "marcus.vance@example.com", password: "teacher123" }),
  });
  const teacherData = await teacherRes.json();
  const teacherCookie = extractCookie(teacherRes);
  assert(teacherRes.status === 200 && teacherData.user?.role === "TEACHER", "Teacher login successful");

  // Student login
  const studentRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "john.doe@example.com", password: "student123" }),
  });
  const studentData = await studentRes.json();
  const studentCookie = extractCookie(studentRes);
  assert(studentRes.status === 200 && studentData.user?.role === "STUDENT", "Student login successful");

  // Invalid password
  const invalidRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "admin@example.com", password: "wrongpassword" }),
  });
  assert(invalidRes.status === 401, "Invalid password rejected with 401 Unauthorized");

  // 2. TEST ROLE-BASED ACCESS CONTROL (RBAC)
  console.log("\n--- 2. ROLE-BASED ACCESS CONTROL (RBAC) & PERMISSIONS ---");

  // Student trying to create a course (Admin only)
  const studentCreateCourse = await fetch(`${BASE_URL}/api/courses`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: studentCookie },
    body: JSON.stringify({ title: "Hack Course", code: "HACK-101", academicYear: "2024-2025" }),
  });
  assert(studentCreateCourse.status === 403, "Student blocked from creating courses (403 Forbidden)");

  // Teacher trying to update platform settings (Admin only)
  const teacherUpdateSettings = await fetch(`${BASE_URL}/api/settings`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: teacherCookie },
    body: JSON.stringify({ site_name: "Hacked LMS" }),
  });
  assert(teacherUpdateSettings.status === 403, "Teacher blocked from updating platform settings (403 Forbidden)");

  // Student trying to grade a submission
  const studentGrade = await fetch(`${BASE_URL}/api/submissions/dummy-id/grade`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: studentCookie },
    body: JSON.stringify({ marks: 100 }),
  });
  assert(studentGrade.status === 403, "Student blocked from grading submissions (403 Forbidden)");

  // 3. ADMIN FUNCTIONALITY
  console.log("\n--- 3. ADMIN MANAGEMENT CAPABILITIES ---");

  // Admin stats
  const adminStatsRes = await fetch(`${BASE_URL}/api/dashboard/stats`, {
    headers: { Cookie: adminCookie },
  });
  const adminStats = await adminStatsRes.json();
  assert(
    adminStats.stats?.totalStudents > 0 && adminStats.stats?.totalTeachers > 0,
    `Admin stats returned real database data (Students: ${adminStats.stats?.totalStudents}, Teachers: ${adminStats.stats?.totalTeachers})`
  );

  // Admin creates new course
  const newCourseRes = await fetch(`${BASE_URL}/api/courses`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({
      title: "Bioinformatics & Computational Biology",
      code: `BIO-${Date.now().toString().slice(-4)}`,
      academicYear: "2024-2025",
      description: "Computational genomics, sequence alignment, and structural biology.",
    }),
  });
  const newCourse = await newCourseRes.json();
  assert(newCourseRes.status === 201 && newCourse.course?.id, "Admin created new course");

  // Admin creates new class under course
  const newClassRes = await fetch(`${BASE_URL}/api/classes`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({
      name: "Bio Batch 2024",
      courseId: newCourse.course.id,
      academicYear: "2024-2025",
    }),
  });
  const newClass = await newClassRes.json();
  assert(newClassRes.status === 201 && newClass.class?.id, "Admin created new class batch");

  // Admin creates subject under class
  const newSubjRes = await fetch(`${BASE_URL}/api/subjects`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({
      name: "Genomic Data Science",
      code: `GEN-${Date.now().toString().slice(-4)}`,
      classId: newClass.class.id,
      teacherId: teacherData.user.id,
    }),
  });
  const newSubj = await newSubjRes.json();
  assert(newSubjRes.status === 201 && newSubj.subject?.id, "Admin created subject & assigned teacher");

  // 4. TEACHER FUNCTIONALITY
  console.log("\n--- 4. TEACHER WORKFLOW & MATERIAL/ASSIGNMENT PUBLISHING ---");

  // Teacher uploads material
  const teacherMatRes = await fetch(`${BASE_URL}/api/materials`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: teacherCookie },
    body: JSON.stringify({
      title: "Genome Sequencing Lab Protocol",
      description: "Step-by-step NGS pipeline instructions.",
      subjectId: newSubj.subject.id,
      fileUrl: "/sample-materials/avl_trees_lecture.pdf",
      fileName: "genome_lab.pdf",
      fileType: "pdf",
      fileSize: 1048576,
    }),
  });
  const teacherMat = await teacherMatRes.json();
  assert(teacherMatRes.status === 201 && teacherMat.material?.id, "Teacher uploaded learning material");

  // Teacher creates assignment
  const dueDate = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
  const teacherAssignRes = await fetch(`${BASE_URL}/api/assignments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: teacherCookie },
    body: JSON.stringify({
      title: "Homework 1: FASTA Parser Implementation",
      description: "Write a high-performance parser for FASTA bioinformatics files.",
      instructions: "Upload your tested code script and sample outputs.",
      subjectId: newSubj.subject.id,
      classId: newClass.class.id,
      dueDate,
      maxMarks: 100,
    }),
  });
  const teacherAssign = await teacherAssignRes.json();
  assert(teacherAssignRes.status === 201 && teacherAssign.assignment?.id, "Teacher published coursework assignment");

  // Enroll student in class so they can submit
  await fetch(`${BASE_URL}/api/classes/${newClass.class.id}/enrollments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: adminCookie },
    body: JSON.stringify({ studentId: studentData.user.id }),
  });

  // 5. STUDENT SUBMISSION & TEACHER GRADING
  console.log("\n--- 5. STUDENT SUBMISSION & INTERACTIVE TEACHER GRADING ---");

  // Student submits assignment
  const studentSubmitRes = await fetch(`${BASE_URL}/api/assignments/${teacherAssign.assignment.id}/submissions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: studentCookie },
    body: JSON.stringify({
      fileUrl: "/sample-submissions/john_doe_pset3.pdf",
      fileName: "john_fasta_parser.pdf",
      fileSize: 524288,
      comments: "Tested against 1GB human genome chromosome 1 dataset.",
    }),
  });
  const studentSubmit = await studentSubmitRes.json();
  assert(studentSubmitRes.status === 201 && studentSubmit.submission?.id, "Student successfully submitted assignment");

  // Teacher grades submission
  const gradeRes = await fetch(`${BASE_URL}/api/submissions/${studentSubmit.submission.id}/grade`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: teacherCookie },
    body: JSON.stringify({
      marks: 96.5,
      feedback: "Brilliant performance optimization using memory-mapped I/O. Clean code!",
    }),
  });
  const gradeData = await gradeRes.json();
  assert(
    gradeRes.status === 200 && gradeData.submission?.status === "GRADED" && gradeData.submission?.gradeMarks === 96.5,
    "Teacher evaluated submission, awarded 96.5 marks and feedback"
  );

  // Student checks notifications for grade alert
  const notifRes = await fetch(`${BASE_URL}/api/notifications`, {
    headers: { Cookie: studentCookie },
  });
  const notifData = await notifRes.json();
  const hasGradeNotif = notifData.notifications?.some((n) => n.type === "GRADE" || n.title.includes("Graded"));
  assert(hasGradeNotif, "Student received automated notification of awarded grade");

  // 6. STUDENT PROGRESS CALCULATION
  console.log("\n--- 6. ACADEMIC PROGRESS & GRADE TELEMETRY ---");
  const progressRes = await fetch(`${BASE_URL}/api/progress`, {
    headers: { Cookie: studentCookie },
  });
  const progressData = await progressRes.json();
  assert(
    progressData.overallSummary?.totalSubmitted > 0,
    `Calculated student progress (Completed: ${progressData.overallSummary?.totalSubmitted}, Overall Avg: ${progressData.overallSummary?.overallAverageGrade}%)`
  );

  console.log(`\n=============================================`);
  console.log(`🎯 Test Suite Results: ${passed} Passed, ${failed} Failed`);
  console.log(`=============================================\n`);

  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error("Test runner error:", err);
  process.exit(1);
});
