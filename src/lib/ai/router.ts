/**
 * AI Query Router
 *
 * Routes queries between:
 * 1. LOCAL RAG (Course materials, documents, conceptual explanations, syllabus)
 * 2. NL2SQL (Structured database queries: grades, scores, enrollment lists, dates, counts)
 */

export type QueryIntent = "LOCAL_RAG" | "NL2SQL";

export interface RouteDecision {
  intent: QueryIntent;
  confidence: number;
  reason: string;
}

// Patterns that strongly indicate a query about structured LMS records/tables
const SQL_PATTERNS = [
  /\b(how many|count|list of|who scored|which students?|highest marks?|lowest marks?|average score|failed|passed)\b/i,
  /\b(marks?|grades?|gpa|attendance|submissions?|enrolled|enrolled students?|fee|due date)\b/i,
  /\b(database table|records?|total students?|total classes|how many subjects)\b/i,
];

// Patterns that indicate conceptual course materials / theory / document Q&A
const RAG_PATTERNS = [
  /\b(what is|explain|define|how does|why is|difference between|compare|types of|advantages?|disadvantages?)\b/i,
  /\b(normalization|algorithm|time complexity|architecture|derivation|concept|theory|principle)\b/i,
  /\b(slide|lecture|chapter|notes?|unit|document|material|pdf)\b/i,
];

export function routeAIQuery(question: string): RouteDecision {
  const trimmed = question.trim();

  let sqlScore = 0;
  let ragScore = 0;

  for (const pattern of SQL_PATTERNS) {
    if (pattern.test(trimmed)) sqlScore += 1;
  }

  for (const pattern of RAG_PATTERNS) {
    if (pattern.test(trimmed)) ragScore += 1;
  }

  // If question specifically asks for counts, scores, or names list, prefer NL2SQL
  if (sqlScore > ragScore) {
    return {
      intent: "NL2SQL",
      confidence: 0.85,
      reason: "Query requests tabular or quantitative data from the LMS database.",
    };
  }

  // Default to Local RAG for document / conceptual queries
  return {
    intent: "LOCAL_RAG",
    confidence: ragScore > 0 ? 0.9 : 0.7,
    reason: "Query seeks conceptual, theoretical, or course-document explanations.",
  };
}
