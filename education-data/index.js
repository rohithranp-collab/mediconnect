import { endocrinologyDocs } from './subjects/endocrinology.js';
import { infectiousDiseaseDocs } from './subjects/infectiousDiseases.js';
import { anatomyPhysiologyDocs } from './subjects/anatomyPhysiology.js';
import { pulmonologyDocs } from './subjects/pulmonology.js';
import { labDiagnosticsDocs } from './subjects/labDiagnostics.js';
import { firstAidWellnessDocs } from './subjects/firstAidWellness.js';
import { medicalTerminologyDocs } from './subjects/medicalTerminology.js';

/**
 * MediConnect Approved Medical Education Knowledge Base.
 *
 * SECURITY & CLINICAL INTEGRITY POLICY:
 * - Only editorially reviewed educational files stored inside `education-data/`
 *   are indexed for Healthcare AI retrieval.
 * - Unverified user-uploaded community documents are NEVER ingested here or
 *   treated as authoritative medical guidance.
 */
export const APPROVED_EDUCATION_DOCS = [
  ...endocrinologyDocs,
  ...infectiousDiseaseDocs,
  ...anatomyPhysiologyDocs,
  ...pulmonologyDocs,
  ...labDiagnosticsDocs,
  ...firstAidWellnessDocs,
  ...medicalTerminologyDocs,
];

export const APPROVED_SUBJECTS = Array.from(
  new Set(APPROVED_EDUCATION_DOCS.map((doc) => doc.subject))
);

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her', 'was',
  'one', 'our', 'out', 'has', 'how', 'what', 'when', 'where', 'why', 'who',
  'which', 'with', 'from', 'that', 'this', 'have', 'does', 'about', 'into',
  'explain', 'explained', 'simple', 'terms', 'help', 'understand', 'common',
  'difference', 'between', 'approaches', 'guide', 'overview', 'general',
  'basic', 'basics', 'mean', 'means', 'tell', 'please', 'could', 'would',
]);

function tokenize(text = '') {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

/**
 * Retrieve the most relevant approved educational documents for a user question.
 * Returns matched documents with provenance metadata (id, title, subject, approvedBy).
 */
export function retrieveApprovedKnowledge(query, maxResults = 3) {
  const normalized = (query || '').trim().toLowerCase();
  if (!normalized) return [];

  const tokens = tokenize(normalized);

  const scored = APPROVED_EDUCATION_DOCS.map((doc) => {
    let score = 0;

    // Medical domain keywords carry highest weight
    for (const kw of doc.keywords) {
      const kwLower = kw.toLowerCase();
      if (normalized.includes(kwLower)) {
        score += kwLower.includes(' ') ? 14 : 10;
      }
    }

    // Subject and title overlap on meaningful non-stopword medical tokens
    const titleLower = doc.title.toLowerCase();
    const subjectLower = doc.subject.toLowerCase();
    const bodyLower = doc.content.toLowerCase();

    for (const token of tokens) {
      if (titleLower.includes(token)) score += 4;
      if (subjectLower.includes(token)) score += 3;
      if (bodyLower.includes(token)) score += 0.5;
    }

    return { doc, score };
  })
    .filter((item) => item.score >= 5)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults)
    .map(({ doc, score }) => ({
      id: doc.id,
      title: doc.title,
      subject: doc.subject,
      approvedBy: doc.approvedBy,
      summary: doc.summary,
      content: doc.content,
      relevanceScore: Number(score.toFixed(1)),
    }));

  return scored;
}
