import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";

function createPDF(outputPath, title, sections) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const writeStream = fs.createWriteStream(outputPath);
    doc.pipe(writeStream);

    // Title
    doc.fontSize(22).fillColor("#1e293b").text(title, { align: "center" });
    doc.moveDown(1);
    doc.fontSize(10).fillColor("#64748b").text("Academic Course Material • Department of Computer Science", { align: "center" });
    doc.moveDown(2);

    sections.forEach((sec, idx) => {
      if (idx > 0 && sec.newPage) {
        doc.addPage();
      }
      doc.fontSize(14).fillColor("#4338ca").text(sec.heading);
      doc.moveDown(0.5);
      doc.fontSize(11).fillColor("#334155").text(sec.body, {
        align: "justify",
        lineGap: 4,
      });
      doc.moveDown(1.5);
    });

    doc.end();
    writeStream.on("finish", () => resolve(outputPath));
    writeStream.on("error", reject);
  });
}

async function generateSamplePdfs() {
  const dir = path.join(process.cwd(), "public", "sample-materials");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  // 1. DBMS Normalization PDF
  await createPDF(
    path.join(dir, "dbms_normalization_unit2.pdf"),
    "Database Management Systems: Unit 2 - Normalization Theory",
    [
      {
        heading: "1. Introduction to Relational Normalization",
        body: "Normalization is the systematic process of organizing data in a relational database to minimize redundancy and eliminate data anomalies such as insertion, update, and deletion anomalies. It was originally proposed by Edgar F. Codd as part of the relational model.",
        newPage: false,
      },
      {
        heading: "2. First Normal Form (1NF)",
        body: "A relation is in First Normal Form (1NF) if and only if all domain values are atomic (indivisible) and each attribute contains only a single value from that domain. Repeating groups and multi-valued attributes are prohibited.",
        newPage: false,
      },
      {
        heading: "3. Second Normal Form (2NF)",
        body: "A table is in Second Normal Form (2NF) if it is in 1NF and all non-key attributes are fully functionally dependent on the entire primary key. In other words, there must be NO partial dependency, where a non-prime attribute depends only on a proper subset of a composite candidate key.",
        newPage: true,
      },
      {
        heading: "4. Third Normal Form (3NF) and Boyce-Codd Normal Form (BCNF)",
        body: "A relation is in Third Normal Form (3NF) if it is in 2NF and no non-prime attribute is transitively dependent on the primary key (X -> Y and Y -> Z is not allowed where Z is non-prime). BCNF is a stricter version where for every functional dependency X -> Y, X must be a super key.",
        newPage: false,
      },
    ]
  );

  // 2. Data Structures: AVL Trees PDF
  await createPDF(
    path.join(dir, "avl_trees_lecture.pdf"),
    "Data Structures: Lecture 04 - AVL Balanced Search Trees",
    [
      {
        heading: "1. Definition of AVL Trees",
        body: "An AVL tree is a self-balancing binary search tree named after its inventors Georgy Adelson-Velsky and Evgenii Landis. In an AVL tree, the heights of the two child subtrees of any node differ by at most one. If at any time they differ by more than one, rebalancing is done via rotations.",
        newPage: false,
      },
      {
        heading: "2. The Balance Factor",
        body: "The balance factor of a node in an AVL tree is defined as BalanceFactor = height(LeftSubtree) - height(RightSubtree). For any valid AVL tree node, the balance factor is strictly restricted to {-1, 0, +1}.",
        newPage: false,
      },
      {
        heading: "3. Tree Rotations and Complexity",
        body: "When an insertion or deletion causes the balance factor to become +2 or -2, four rotation cases restore balance: Left-Left (Single Right Rotation), Right-Right (Single Left Rotation), Left-Right (Double Rotation), and Right-Left (Double Rotation). AVL tree search, insertion, and deletion all guarantee worst-case O(log n) time complexity.",
        newPage: true,
      },
    ]
  );

  // 3. Dynamic Programming Handbook
  await createPDF(
    path.join(dir, "dp_handbook.pdf"),
    "Algorithms: Dynamic Programming Handbook",
    [
      {
        heading: "1. Core Principles of Dynamic Programming",
        body: "Dynamic Programming (DP) is an algorithmic optimization technique based on breaking down complex problems into overlapping subproblems and optimal substructure. Solutions to subproblems are stored in memory to avoid redundant recomputations.",
        newPage: false,
      },
      {
        heading: "2. Memoization vs Tabulation",
        body: "Top-Down DP with Memoization solves the problem recursively starting from the top, caching results in a hash table or array. Bottom-Up DP with Tabulation iteratively fills an array starting from base cases, often saving call stack overhead and enabling memory space optimization.",
        newPage: false,
      },
    ]
  );

  console.log("Sample educational PDFs generated successfully with real text and pages!");
}

generateSamplePdfs().catch(console.error);
