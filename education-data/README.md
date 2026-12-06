# MediConnect Approved Education Data (`education-data/`)

This folder holds editorially approved medical education modules used by **Healthcare — AI Medical Assistant** for retrieval-augmented educational answers.

## Structure
- `subjects/endocrinology.js` — Diabetes & metabolic health education
- `subjects/infectiousDiseases.js` — Viruses vs. bacteria, antibiotic mechanisms & stewardship
- `subjects/anatomyPhysiology.js` — Circulatory system & core human anatomy/physiology
- `subjects/pulmonology.js` — Asthma & respiratory care education
- `subjects/labDiagnostics.js` — Complete Blood Count (CBC) & lab test guides
- `subjects/firstAidWellness.js` — First aid principles, preventive care & nutrition
- `subjects/medicalTerminology.js` — Medical prefixes, roots, suffixes & procedures
- `index.js` — Approved document registry and keyword/subject retrieval engine

## Clinical Governance Rules
1. Only reviewed educational modules inside `education-data/` are retrieved by Healthcare AI.
2. Unverified community uploads are **never** treated as authoritative medical guidance.
3. Every response referencing knowledge-base content returns its exact source title and subject so users can see the provenance of the educational material.
