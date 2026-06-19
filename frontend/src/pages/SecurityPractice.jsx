import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import { 
  ShieldCheck, 
  Send, 
  HelpCircle, 
  CheckCircle2, 
  XCircle, 
  RefreshCw,
  Info
} from 'lucide-react';

export default function SecurityPractice() {
  const [filters, setFilters] = useState([]);
  const [method, setMethod] = useState('GET');
  const [path, setPath] = useState('/api/todos');
  const [credential, setCredential] = useState('ANONYMOUS'); // 'ANONYMOUS', 'USER', 'ADMIN', 'INVALID'
  const [simulation, setSimulation] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchFilters = async () => {
      try {
        const data = await api.practice.getSecurityChain();
        setFilters(data);
      } catch (e) {
        console.error("Error loading filters:", e);
      }
    };

    fetchFilters();
  }, []);

  const handleSimulate = async () => {
    setLoading(true);
    setSimulation(null);

    // Resolve Auth Header based on selection
    let authHeader = '';
    if (credential === 'USER') {
      authHeader = 'Bearer valid_user_token';
    } else if (credential === 'ADMIN') {
      authHeader = 'Bearer valid_admin_token';
    } else if (credential === 'INVALID') {
      authHeader = 'Bearer malformed_token_xyz';
    }

    try {
      const result = await api.practice.simulateSecurity(method, path, authHeader);
      // Wait 1 second to make the simulation animation feel real and satisfying
      setTimeout(() => {
        setSimulation(result);
        setLoading(false);
      }, 1000);
    } catch (err) {
      alert("Simulation failed: " + err.message);
      setLoading(false);
    }
  };

  // Find simulation status for a specific filter
  const getFilterStep = (filterName) => {
    if (!simulation) return null;
    return simulation.steps.find(
      s => s.filter.toLowerCase().startsWith(filterName.toLowerCase())
    );
  };

  return (
    <SidebarLayout>
      <div className="space-y-6">
        
        {/* Header */}
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            Spring Security Filter Chain Simulator
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Build requests, toggle credentials, and trace how servlet filters authorize or reject HTTP requests in Spring Boot.
          </p>
        </div>

        {/* Visual Pipeline Banner */}
        <div className="glass-card rounded-2xl p-6 border border-neutral-800 space-y-6 overflow-x-auto">
          <h3 className="font-bold text-white text-xs uppercase tracking-wider flex items-center space-x-1.5">
            <ShieldCheck size={16} className="text-indigo-400" />
            <span>Active Servlet Filter Pipeline</span>
          </h3>

          {/* Visual node row */}
          <div className="flex items-center space-x-2 min-w-[800px] justify-between py-4">
            {/* Input client */}
            <div className="flex flex-col items-center space-y-1">
              <div className="w-16 h-10 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center font-bold text-xxs text-neutral-300">
                HTTP Client
              </div>
              <span className="text-xxx text-neutral-500">Request</span>
            </div>

            {/* Pipeline nodes */}
            {filters.map((f, idx) => {
              const step = getFilterStep(f.name);
              let statusColor = 'bg-neutral-900 border-neutral-800 text-neutral-400';
              if (step) {
                if (step.status === 'PASSED') {
                  statusColor = 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-inner shadow-emerald-500/5';
                } else if (step.status === 'FAILED') {
                  statusColor = 'bg-red-500/10 border-red-500/30 text-red-400 shadow-inner shadow-red-500/5';
                } else if (step.status === 'SKIPPED') {
                  statusColor = 'bg-neutral-900 border-neutral-850 text-neutral-600';
                } else if (step.status === 'RESOLVED') {
                  statusColor = 'bg-amber-500/10 border-amber-500/30 text-amber-400';
                }
              }

              return (
                <React.Fragment key={idx}>
                  {/* Arrow connector */}
                  <div className="w-4 h-0.5 bg-neutral-800"></div>

                  {/* Filter node */}
                  <div className="flex flex-col items-center space-y-1 group relative">
                    <div className={`
                      h-12 w-28 rounded-xl border flex items-center justify-center text-center p-2 font-bold text-xxx transition-all duration-300
                      ${statusColor}
                    `}>
                      {f.name.replace(' (Custom)', '')}
                    </div>
                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-2 hidden group-hover:block w-48 p-3 rounded-lg bg-neutral-900 border border-neutral-800 text-xxxx text-neutral-400 text-center z-20 shadow-xl leading-relaxed">
                      {f.description}
                    </div>
                  </div>
                </React.Fragment>
              );
            })}

            {/* Arrow connector */}
            <div className="w-4 h-0.5 bg-neutral-800"></div>

            {/* Target Controller */}
            <div className="flex flex-col items-center space-y-1">
              <div className={`
                w-16 h-10 rounded-xl flex items-center justify-center font-bold text-xxs border transition-all duration-300
                ${simulation?.allowed 
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-md' 
                  : simulation 
                    ? 'bg-red-500/10 border-red-500/30 text-red-400' 
                    : 'bg-neutral-900 border-neutral-800 text-neutral-500'}
              `}>
                Controller
              </div>
              <span className="text-xxx text-neutral-500">Destination</span>
            </div>
          </div>
        </div>

        {/* Console control pane */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Left panel: Request Builder */}
          <div className="lg:col-span-5 glass-card rounded-2xl p-5 border border-neutral-800 flex flex-col justify-between space-y-5">
            <h3 className="font-bold text-white text-xs uppercase tracking-wider flex items-center space-x-1.5">
              <Info size={14} className="text-indigo-400" />
              <span>HTTP Request Builder</span>
            </h3>

            <div className="space-y-4">
              {/* Method and path */}
              <div className="grid grid-cols-3 gap-2">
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
                <div className="col-span-2">
                  <label className="block text-xxs text-neutral-500 font-semibold mb-1">URL PATH</label>
                  <select
                    value={path}
                    onChange={(e) => setPath(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 focus:border-indigo-500 text-xs text-white rounded-xl outline-none"
                  >
                    <option value="/api/auth/register">/api/auth/register (Public)</option>
                    <option value="/api/auth/login">/api/auth/login (Public)</option>
                    <option value="/api/todos">/api/todos (Requires Auth)</option>
                    <option value="/api/admin">/api/admin (Requires Admin)</option>
                  </select>
                </div>
              </div>

              {/* Authorization Header selection */}
              <div>
                <label className="block text-xxs text-neutral-500 font-semibold mb-2">SECURITY CREDENTIALS (JWT)</label>
                <div className="grid gap-2 text-xxs">
                  {[
                    { id: 'ANONYMOUS', name: 'Anonymous request', desc: 'No token headers' },
                    { id: 'USER', name: 'Valid User Token', desc: 'ROLE_USER (student_john)' },
                    { id: 'ADMIN', name: 'Valid Admin Token', desc: 'ROLE_ADMIN (admin_director)' },
                    { id: 'INVALID', name: 'Malformed Token', desc: 'Triggers signature error' },
                  ].map(cred => {
                    const isSelected = credential === cred.id;
                    return (
                      <button
                        key={cred.id}
                        onClick={() => setCredential(cred.id)}
                        className={`
                          w-full text-left p-3 rounded-xl border flex items-start justify-between transition-all
                          ${isSelected 
                            ? 'bg-indigo-600/15 border-indigo-500/30 text-white font-semibold' 
                            : 'bg-neutral-950 border-neutral-850 text-neutral-400 hover:bg-neutral-900 hover:text-white'}
                        `}
                      >
                        <span>{cred.name}</span>
                        <span className="text-xxxx text-neutral-500 font-normal italic">{cred.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              onClick={handleSimulate}
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-600/10 flex items-center justify-center space-x-1.5"
            >
              {loading ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  <span>Simulating request pipeline...</span>
                </>
              ) : (
                <>
                  <Send size={14} />
                  <span>Fire Simulated Request</span>
                </>
              )}
            </button>
          </div>

          {/* Right panel: Evaluation logs */}
          <div className="lg:col-span-7 glass-card rounded-2xl border border-neutral-800 overflow-hidden bg-neutral-950 flex flex-col justify-between">
            <div className="h-10 px-4 bg-neutral-900/40 border-b border-neutral-900 flex items-center justify-between">
              <span className="text-xs font-bold text-neutral-400">Pipeline Execution Console</span>
              {simulation && (
                <span className={`text-xxs font-bold flex items-center space-x-1 ${simulation.allowed ? 'text-emerald-400' : 'text-red-400'}`}>
                  {simulation.allowed ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                  <span>HTTP Status: {simulation.status}</span>
                </span>
              )}
            </div>

            <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[45vh]">
              {simulation ? (
                <div className="space-y-3 select-text">
                  <div className={`p-4 rounded-xl border ${simulation.allowed ? 'bg-emerald-500/5 border-emerald-500/15 text-emerald-400' : 'bg-red-500/5 border-red-500/15 text-red-400'}`}>
                    <h4 className="text-xs font-extrabold flex items-center space-x-1.5">
                      {simulation.allowed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                      <span>{simulation.allowed ? 'Request Authorized Successfully' : 'Request Blocked'}</span>
                    </h4>
                    <p className="text-xxs mt-1 text-neutral-400">
                      {simulation.allowed 
                        ? 'The filters successfully resolved the request configurations and verified permissions. Dispatching to REST Controller.' 
                        : `Access rejected. Reason: ${simulation.rejectReason}`}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <h5 className="text-xxs font-bold text-neutral-400 uppercase tracking-wider">Trace logs</h5>
                    {simulation.steps.map((step, idx) => (
                      <div key={idx} className="p-3 bg-neutral-900/40 border border-neutral-850 rounded-lg text-xxs font-mono flex items-start justify-between gap-3 text-neutral-400">
                        <div className="min-w-0">
                          <span className="text-indigo-400 font-semibold">{step.filter}:</span>
                          <span className="ml-1 text-neutral-300">{step.log}</span>
                        </div>
                        <span className={`text-xxxx font-bold px-1.5 py-0.5 rounded ${step.status === 'PASSED' ? 'bg-emerald-500/10 text-emerald-400' : step.status === 'FAILED' ? 'bg-red-500/10 text-red-400' : 'bg-neutral-850 text-neutral-500'}`}>
                          {step.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-neutral-600 text-center py-20">
                  <ShieldCheck size={32} className="mb-2 text-neutral-700" />
                  <span className="text-xxs">Simulation logs are currently offline.<br />Configure request inputs and trigger simulation.</span>
                </div>
              )}
            </div>

            <div className="p-3 border-t border-neutral-900 bg-neutral-900/10 text-neutral-500 text-xxxx text-center leading-relaxed">
              Spring Security handles REST authentication statelessly. JWT tokens decouple local sessions, and validation runs at filter levels.
            </div>
          </div>

        </div>

      </div>
    </SidebarLayout>
  );
}
