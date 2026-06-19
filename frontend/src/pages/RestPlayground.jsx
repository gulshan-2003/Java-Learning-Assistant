import React, { useState } from 'react';
import SidebarLayout from '../components/SidebarLayout';
import { 
  Send, 
  Terminal, 
  HelpCircle, 
  Settings, 
  Code2, 
  Clock, 
  Activity,
  AlertCircle
} from 'lucide-react';

const API_TEMPLATES = [
  {
    name: 'Get Current Profile (GET /api/auth/me)',
    method: 'GET',
    path: '/api/auth/me',
    body: ''
  },
  {
    name: 'Fetch Java Roadmap (GET /api/roadmap/java)',
    method: 'GET',
    path: '/api/roadmap/java',
    body: ''
  },
  {
    name: 'Update Progress Status (POST /api/roadmap/progress/{id})',
    method: 'POST',
    path: '/api/roadmap/progress/1',
    body: '{\n  "status": "COMPLETED"\n}'
  },
  {
    name: 'Fetch Topic Notes (GET /api/notes/topic/{id})',
    method: 'GET',
    path: '/api/notes/topic/1',
    body: ''
  },
  {
    name: 'Save Notes Content (POST /api/notes/topic/{id})',
    method: 'POST',
    path: '/api/notes/topic/1',
    body: '{\n  "title": "Java Level 1 Notes",\n  "contentMarkdown": "Checked JDK, JRE, and JVM concepts."\n}'
  }
];

export default function RestPlayground() {
  const [method, setMethod] = useState('GET');
  const [path, setPath] = useState('/api/auth/me');
  const [requestBody, setRequestBody] = useState('');
  const [tokenToggle, setTokenToggle] = useState(true);

  // Response States
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);
  const [duration, setDuration] = useState(null);
  const [responseHeaders, setResponseHeaders] = useState(null);
  const [responseBody, setResponseBody] = useState('');
  const [error, setError] = useState('');

  const loadTemplate = (tpl) => {
    setMethod(tpl.method);
    setPath(tpl.path);
    setRequestBody(tpl.body);
    setError('');
    setStatus(null);
    setResponseBody('');
  };

  const handleSendRequest = async () => {
    setLoading(true);
    setError('');
    setStatus(null);
    setResponseBody('');
    setResponseHeaders(null);

    const startTime = System.currentTimeMillis();
    const token = localStorage.getItem('token');
    
    const headers = {
      'Content-Type': 'application/json',
      ...(tokenToggle && token && { 'Authorization': `Bearer ${token}` }),
    };

    const config = {
      method,
      headers,
      ...(method !== 'GET' && requestBody.trim() && { body: requestBody.trim() })
    };

    try {
      const targetUrl = `http://localhost:8080${path}`;
      const response = await fetch(targetUrl, config);
      const endTime = System.currentTimeMillis();

      setStatus(response.status);
      setDuration(endTime - startTime);

      // Extract Headers
      const hdrs = {};
      response.headers.forEach((val, key) => {
        hdrs[key] = val;
      });
      setResponseHeaders(hdrs);

      const text = await response.text();
      try {
        const json = JSON.parse(text);
        setResponseBody(JSON.stringify(json, null, 2));
      } catch (e) {
        setResponseBody(text || '[Empty Response]');
      }
    } catch (err) {
      setError(err.message || 'Network connection failed. Make sure the Spring Boot backend server is running on port 8080.');
    } finally {
      setLoading(false);
    }
  };

  // Helper System milliseconds query since Date.now() is standard in JS
  const System = {
    currentTimeMillis: () => Date.now()
  };

  return (
    <SidebarLayout>
      <div className="space-y-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              REST API Playground Console
            </h1>
            <p className="text-xs text-neutral-400 mt-1">
              Construct REST requests, transmit headers, and inspect real-time JSON payloads processed by the Spring Boot endpoints.
            </p>
          </div>

          <button
            onClick={handleSendRequest}
            disabled={loading}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-600/10 flex items-center space-x-1.5"
          >
            {loading ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                <span>Request firing...</span>
              </>
            ) : (
              <>
                <Send size={14} />
                <span>Transmit Request</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left: Templates list & Headers config */}
          <div className="lg:col-span-4 space-y-4">
            {/* Quick Templates */}
            <div className="glass-card rounded-2xl p-5 border border-neutral-800 space-y-3">
              <h3 className="font-bold text-white text-xs uppercase tracking-wider flex items-center space-x-1.5">
                <Code2 size={14} className="text-indigo-400" />
                <span>API Routing Templates</span>
              </h3>

              <div className="space-y-1.5">
                {API_TEMPLATES.map((tpl, idx) => (
                  <button
                    key={idx}
                    onClick={() => loadTemplate(tpl)}
                    className="w-full text-left p-3 bg-neutral-900 hover:bg-neutral-850 border border-neutral-850 hover:border-indigo-500/20 rounded-xl text-xxs text-neutral-400 hover:text-white transition-all"
                  >
                    <div className="font-semibold text-neutral-200 mb-1">{tpl.name}</div>
                    <span className={`px-1.5 py-0.5 rounded text-xxx font-extrabold font-mono ${tpl.method === 'GET' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-indigo-500/10 text-indigo-400'}`}>
                      {tpl.method}
                    </span>
                    <span className="ml-2 font-mono text-neutral-500 text-xxxx">{tpl.path}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Request Settings */}
            <div className="glass-card rounded-2xl p-5 border border-neutral-800 space-y-4">
              <h3 className="font-bold text-white text-xs uppercase tracking-wider flex items-center space-x-1.5">
                <Settings size={14} className="text-emerald-400" />
                <span>Authorization Headers</span>
              </h3>

              <button
                type="button"
                onClick={() => setTokenToggle(!tokenToggle)}
                className={`
                  w-full text-left p-3.5 rounded-xl border flex items-center justify-between transition-all
                  ${tokenToggle 
                    ? 'bg-indigo-600/15 border-indigo-500/30 text-white font-semibold' 
                    : 'bg-neutral-950 border-neutral-850 text-neutral-400 hover:bg-neutral-900'}
                `}
              >
                <div className="flex flex-col">
                  <span className="text-xxs">Bearer Token Authorization</span>
                  <span className="text-xxxx text-neutral-500 font-normal italic mt-0.5">Appends current logged JWT token</span>
                </div>
                <div className={`w-8 h-4 rounded-full transition-all duration-300 relative border ${tokenToggle ? 'bg-indigo-600 border-indigo-500' : 'bg-neutral-800 border-neutral-700'}`}>
                  <div className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0 transition-transform ${tokenToggle ? 'translate-x-4' : 'translate-x-0'}`}></div>
                </div>
              </button>
            </div>
          </div>

          {/* Right: Request payload & Response inspector */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Request Details */}
            <div className="glass-card rounded-2xl border border-neutral-800 overflow-hidden space-y-4 p-5">
              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="block text-xxs text-neutral-500 font-semibold mb-1">METHOD</label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 focus:border-indigo-500 text-xs text-white rounded-xl outline-none"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                    <option value="PUT">PUT</option>
                    <option value="DELETE">DELETE</option>
                  </select>
                </div>
                <div className="col-span-3">
                  <label className="block text-xxs text-neutral-500 font-semibold mb-1">URL ENDPOINT PATH</label>
                  <input
                    type="text"
                    value={path}
                    onChange={(e) => setPath(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 focus:border-indigo-500 text-xs text-white rounded-xl outline-none font-mono"
                    placeholder="/api/auth/me"
                  />
                </div>
              </div>

              {method !== 'GET' && (
                <div className="space-y-1">
                  <label className="block text-xxs text-neutral-500 font-semibold">JSON REQUEST BODY</label>
                  <textarea
                    value={requestBody}
                    onChange={(e) => setRequestBody(e.target.value)}
                    className="w-full h-24 p-3 bg-neutral-950 border border-neutral-800 focus:border-indigo-500 rounded-xl outline-none font-mono text-xxs text-neutral-300 resize-none"
                    placeholder={'{\n  "key": "value"\n}'}
                  ></textarea>
                </div>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/10 text-red-400 text-xs flex items-start space-x-3">
                <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-red-500 mb-1">Request Failure</h4>
                  <p className="text-xxs leading-relaxed font-sans">{error}</p>
                </div>
              </div>
            )}

            {/* Response console */}
            {(status !== null || responseBody) && (
              <div className="glass-card rounded-2xl border border-neutral-800 overflow-hidden bg-neutral-950">
                
                {/* Meta details bar */}
                <div className="h-10 px-4 bg-neutral-900/40 border-b border-neutral-900 flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-400 flex items-center space-x-1.5">
                    <Activity size={14} />
                    <span>Response Inspector</span>
                  </span>
                  
                  <div className="flex items-center space-x-3 text-xxs">
                    <span className={`font-bold ${status >= 200 && status < 300 ? 'text-emerald-400' : 'text-red-400'}`}>
                      STATUS: {status}
                    </span>
                    <span className="text-neutral-500 font-mono flex items-center space-x-1">
                      <Clock size={12} />
                      <span>{duration} ms</span>
                    </span>
                  </div>
                </div>

                {/* Body viewer */}
                <div className="p-5 overflow-x-auto max-h-[50vh]">
                  <pre className="text-xxs font-mono text-emerald-400 leading-relaxed select-text">
                    {responseBody}
                  </pre>
                </div>

                {/* Headers collapse details */}
                {responseHeaders && (
                  <details className="border-t border-neutral-900 bg-neutral-950/40">
                    <summary className="px-4 py-2 cursor-pointer text-xxs text-neutral-400 hover:text-white font-bold select-none list-none flex items-center justify-between">
                      <span>View Response Headers</span>
                      <span className="text-neutral-600 font-normal">({Object.keys(responseHeaders).length})</span>
                    </summary>
                    <div className="p-4 bg-neutral-950 border-t border-neutral-900 max-h-[30vh] overflow-y-auto">
                      <pre className="font-mono text-xxxx text-neutral-500 leading-relaxed">
                        {JSON.stringify(responseHeaders, null, 2)}
                      </pre>
                    </div>
                  </details>
                )}
              </div>
            )}
          </div>

        </div>

      </div>
    </SidebarLayout>
  );
}

// Extra loader spinner helper
function RefreshCw(props) {
  return <RefreshCwIcon {...props} />
}
function RefreshCwIcon(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={props.className}
      style={{ width: props.size, height: props.size }}
    >
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M16 3h5v5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 21H3v-5" />
    </svg>
  );
}
