const BASE = 'http://localhost:8000/api';

export const api = {
    getCases: () => fetch(`${BASE}/cases`).then(r => r.json()),
    getCase: (id) => fetch(`${BASE}/cases/${id}`).then(r => r.json()),
    createCase: (data) => fetch(`${BASE}/cases`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json()),
    uploadDocument: (caseId, file, docType) => {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('doc_type', docType);
        return fetch(`${BASE}/cases/${caseId}/documents`, { method: 'POST', body: fd }).then(r => r.json());
    },
    runIngestion: (caseId) => fetch(`${BASE}/cases/${caseId}/ingest`, { method: 'POST' }).then(r => r.json()),
    runContradictions: (caseId) => fetch(`${BASE}/cases/${caseId}/contradictions`, { method: 'POST' }).then(r => r.json()),
    getContradictions: (caseId) => fetch(`${BASE}/cases/${caseId}/contradictions`).then(r => r.json()),
    runResearch: (caseId) => fetch(`${BASE}/cases/${caseId}/research`, { method: 'POST' }).then(r => r.json()),
    getResearch: (caseId) => fetch(`${BASE}/cases/${caseId}/research`).then(r => r.json()),
    submitDD: (caseId, entry) => fetch(`${BASE}/cases/${caseId}/dd`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(entry) }).then(r => r.json()),
    getDD: (caseId) => fetch(`${BASE}/cases/${caseId}/dd`).then(r => r.json()),
    getScore: (caseId) => fetch(`${BASE}/cases/${caseId}/score`).then(r => r.json()),
    generateCAM: (caseId) => fetch(`${BASE}/cases/${caseId}/cam`, { method: 'POST' }).then(r => r.json()),
    getAudit: (caseId) => fetch(`${BASE}/cases/${caseId}/audit`).then(r => r.json()),
};
