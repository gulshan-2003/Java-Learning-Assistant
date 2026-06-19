import React, { useState } from 'react';
import { api } from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import { 
  Play, 
  Database, 
  HelpCircle, 
  Table, 
  Loader2,
  AlertCircle
} from 'lucide-react';

const JPQL_EXAMPLES = [
  {
    name: 'List all Customers',
    query: 'SELECT c FROM Customer c'
  },
  {
    name: 'Filter expensive Electronics',
    query: "SELECT p FROM Product p WHERE p.category = 'Electronics' AND p.price > 500"
  },
  {
    name: 'Customer orders with join fetch',
    query: 'SELECT o FROM PurchaseOrder o JOIN FETCH o.customer c'
  },
  {
    name: 'Total spent grouped by customer',
    query: 'SELECT c.name, SUM(o.amount) FROM PurchaseOrder o JOIN o.customer c GROUP BY c.name'
  }
];

export default function HibernatePractice() {
  const [query, setQuery] = useState('SELECT c FROM Customer c');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRun = async () => {
    if (!query.trim() || loading) return;
    setLoading(true);
    setError('');
    setResults(null);

    try {
      const response = await api.practice.hibernate(query);
      if (response.success) {
        setResults(response);
      } else {
        setError(response.error || 'Failed to execute query.');
      }
    } catch (err) {
      setError(err.message || 'Error executing JPQL query.');
    } finally {
      setLoading(false);
    }
  };

  const loadExample = (exQuery) => {
    setQuery(exQuery);
    setError('');
    setResults(null);
  };

  return (
    <SidebarLayout>
      <div className="space-y-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              Hibernate JPQL Query Console
            </h1>
            <p className="text-xs text-neutral-400 mt-1">
              Practice writing Java Persistence Query Language (JPQL) queries against mock database schemas.
            </p>
          </div>

          <button
            onClick={handleRun}
            disabled={loading || !query.trim()}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-600/10 flex items-center space-x-1.5"
          >
            {loading ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Running Query...</span>
              </>
            ) : (
              <>
                <Play size={14} />
                <span>Run Query</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left: Schema definition & examples */}
          <div className="lg:col-span-4 space-y-4">
            {/* Database Tables Schema */}
            <div className="glass-card rounded-2xl p-5 border border-neutral-800 space-y-4">
              <h3 className="font-bold text-white text-xs uppercase tracking-wider flex items-center space-x-1.5">
                <Database size={14} className="text-indigo-400" />
                <span>Entity Schemas</span>
              </h3>

              <div className="space-y-3 text-xxs">
                {/* Customer */}
                <div className="p-3 bg-neutral-900 border border-neutral-850 rounded-xl space-y-1">
                  <h4 className="font-bold text-indigo-300">Customer</h4>
                  <ul className="list-disc pl-4 text-neutral-400 space-y-0.5 font-mono">
                    <li>Long id</li>
                    <li>String name</li>
                    <li>String email</li>
                    <li>String city</li>
                  </ul>
                </div>

                {/* Product */}
                <div className="p-3 bg-neutral-900 border border-neutral-850 rounded-xl space-y-1">
                  <h4 className="font-bold text-emerald-300">Product</h4>
                  <ul className="list-disc pl-4 text-neutral-400 space-y-0.5 font-mono">
                    <li>Long id</li>
                    <li>String name</li>
                    <li>Double price</li>
                    <li>String category</li>
                  </ul>
                </div>

                {/* PurchaseOrder */}
                <div className="p-3 bg-neutral-900 border border-neutral-850 rounded-xl space-y-1">
                  <h4 className="font-bold text-pink-300">PurchaseOrder</h4>
                  <ul className="list-disc pl-4 text-neutral-400 space-y-0.5 font-mono">
                    <li>Long id</li>
                    <li>Customer customer <span className="text-neutral-500 font-sans italic">(@ManyToOne)</span></li>
                    <li>LocalDate orderDate</li>
                    <li>Double amount</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* JPQL Examples */}
            <div className="glass-card rounded-2xl p-5 border border-neutral-800 space-y-3">
              <h3 className="font-bold text-white text-xs uppercase tracking-wider flex items-center space-x-1.5">
                <HelpCircle size={14} className="text-emerald-400" />
                <span>Quick Templates</span>
              </h3>

              <div className="space-y-1.5">
                {JPQL_EXAMPLES.map((ex, idx) => (
                  <button
                    key={idx}
                    onClick={() => loadExample(ex.query)}
                    className="w-full text-left p-2.5 bg-neutral-900 hover:bg-neutral-850 border border-neutral-850 hover:border-indigo-500/20 rounded-xl text-xxs text-neutral-400 hover:text-white transition-all truncate"
                    title={ex.query}
                  >
                    <div className="font-semibold text-neutral-300 mb-0.5">{ex.name}</div>
                    <code className="font-mono text-neutral-500 text-xxx">{ex.query}</code>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Code Console & Table */}
          <div className="lg:col-span-8 space-y-6">
            {/* Editor */}
            <div className="glass-card rounded-2xl border border-neutral-800 overflow-hidden">
              <div className="h-10 px-4 bg-neutral-900/40 border-b border-neutral-900 flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-400">JPQL Query Editor</span>
                <span className="text-xxs text-neutral-500 font-mono">Console</span>
              </div>
              
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full h-24 p-4 bg-neutral-950 font-mono text-xs text-neutral-300 outline-none leading-relaxed border-none resize-none"
                placeholder="Enter JPQL query here..."
                spellCheck="false"
              ></textarea>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/10 text-red-400 text-xs flex items-start space-x-3">
                <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-red-500 mb-1">Query Analysis Failure</h4>
                  <pre className="font-mono text-xxs whitespace-pre-wrap leading-relaxed select-text">{error}</pre>
                </div>
              </div>
            )}

            {/* Result Grid Table */}
            {results && (
              <div className="glass-card rounded-2xl border border-neutral-800 overflow-hidden">
                <div className="h-10 px-4 bg-neutral-900/40 border-b border-neutral-900 flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-400 flex items-center space-x-1.5">
                    <Table size={14} />
                    <span>Result Grid Panel</span>
                  </span>
                  <span className="text-xxs text-neutral-500">
                    Duration: {results.executionTimeMs} ms
                  </span>
                </div>

                <div className="overflow-x-auto max-h-[50vh]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-neutral-900 border-b border-neutral-850 text-neutral-400 uppercase text-xxs font-bold">
                        {results.columns.map((col, idx) => (
                          <th key={idx} className="p-3.5 tracking-wider">{col}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-900 bg-neutral-950/20">
                      {results.rows.map((row, rowIdx) => (
                        <tr key={rowIdx} className="hover:bg-neutral-900/30 text-neutral-300">
                          {results.columns.map((col, colIdx) => (
                            <td key={colIdx} className="p-3.5 font-mono text-xxs">
                              {/* If string or number check */}
                              {typeof row[col] === 'object' ? JSON.stringify(row[col]) : String(row[col])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

        </div>

      </div>
    </SidebarLayout>
  );
}
