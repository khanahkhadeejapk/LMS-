const BASE_URL = "http://localhost:3000";

const pages = [
  "/",
  "/login",
  "/forgot-password",
  "/admin/dashboard",
  "/admin/students",
  "/admin/teachers",
  "/admin/courses",
  "/admin/classes",
  "/admin/subjects",
  "/admin/materials",
  "/admin/assignments",
  "/admin/announcements",
  "/admin/activity",
  "/admin/settings",
  "/admin/profile",
  "/teacher/dashboard",
  "/teacher/classes",
  "/teacher/students",
  "/teacher/subjects",
  "/teacher/materials",
  "/teacher/assignments",
  "/teacher/submissions",
  "/teacher/announcements",
  "/teacher/progress",
  "/teacher/profile",
  "/student/dashboard",
  "/student/courses",
  "/student/subjects",
  "/student/materials",
  "/student/assignments",
  "/student/announcements",
  "/student/grades",
  "/student/progress",
  "/student/profile",
];

async function checkPages() {
  console.log("🔍 Checking all 34 Frontend Routes for HTTP 200 & Renderability...\n");
  let passed = 0;
  let failed = 0;

  for (const page of pages) {
    try {
      const res = await fetch(`${BASE_URL}${page}`);
      if (res.status === 200) {
        console.log(`  ✅ [200 OK] ${page}`);
        passed++;
      } else {
        console.error(`  ❌ [${res.status}] ${page}`);
        failed++;
      }
    } catch (err) {
      console.error(`  ❌ [ERROR] ${page} - ${err.message}`);
      failed++;
    }
  }

  console.log(`\n=============================================`);
  console.log(`📄 Page Health: ${passed}/${pages.length} Pages OK (${failed} Failed)`);
  console.log(`=============================================\n`);

  if (failed > 0) process.exit(1);
}

checkPages();
