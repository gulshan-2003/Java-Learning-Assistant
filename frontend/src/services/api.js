const BASE_URL = 'http://localhost:8080/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, config);
  
  if (response.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
      window.location.href = '/login';
    }
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || data.error || 'Something went wrong');
  }
  return data;
}

export const api = {
  auth: {
    login: (usernameOrEmail, password) => 
      request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ usernameOrEmail, password }),
      }),
    register: (username, email, password) =>
      request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, email, password }),
      }),
    me: () => request('/auth/me'),
  },
  roadmap: {
    get: (syllabusType) => request(`/roadmap/${syllabusType}`),
    getTopic: (topicId) => request(`/roadmap/topic/${topicId}`),
    getProgress: (syllabusType) => request(`/roadmap/progress/${syllabusType}`),
    updateProgress: (topicId, status) =>
      request(`/roadmap/progress/${topicId}`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      }),
    getCertificate: (syllabusType) => request(`/roadmap/certificate/${syllabusType}`),
  },
  tutor: {
    chat: (prompt, topicId, history) =>
      request('/tutor/chat', {
        method: 'POST',
        body: JSON.stringify({ prompt, topicId, history }),
      }),
    debug: (prompt, topicId) =>
      request('/tutor/debug', {
        method: 'POST',
        body: JSON.stringify({ prompt, topicId }),
      }),
    generate: (prompt, topicId) =>
      request('/tutor/generate', {
        method: 'POST',
        body: JSON.stringify({ prompt, topicId }),
      }),
    project: (prompt) =>
      request('/tutor/project', {
        method: 'POST',
        body: JSON.stringify({ prompt }),
      }),
    interview: (prompt) =>
      request('/tutor/interview', {
        method: 'POST',
        body: JSON.stringify({ prompt }),
      }),
  },
  quiz: {
    getQuestions: (topicId) => request(`/quiz/topic/${topicId}`),
    submit: (topicId, answers) =>
      request(`/quiz/submit/${topicId}`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      }),
  },
  practice: {
    compile: (code, className) =>
      request('/practice/compile', {
        method: 'POST',
        body: JSON.stringify({ code, className }),
      }),
    hibernate: (jpqlQuery) =>
      request('/practice/hibernate', {
        method: 'POST',
        body: JSON.stringify({ jpqlQuery }),
      }),
    getSecurityChain: () => request('/practice/security/chain'),
    simulateSecurity: (method, path, authHeader) =>
      request('/practice/security/simulate', {
        method: 'POST',
        body: JSON.stringify({ method, path, authHeader }),
      }),
  },
  notes: {
    get: (topicId) => request(`/notes/topic/${topicId}`),
    save: (topicId, title, contentMarkdown) =>
      request(`/notes/topic/${topicId}`, {
        method: 'POST',
        body: JSON.stringify({ title, contentMarkdown }),
      }),
  },
  admin: {
    getStats: () => request('/admin/stats'),
  },
};
