import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import { useAuth } from '../context/AuthContext';
import { 
  Users, 
  BookOpen, 
  FileText, 
  Trophy, 
  HelpCircle, 
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.role !== 'ROLE_ADMIN') {
      setLoading(false);
      return;
    }

    const fetchAdminStats = async () => {
      try {
        const data = await api.admin.getStats();
        setStats(data);
      } catch (err) {
        setError(err.message || 'Failed to load administrator statistics.');
      } finally {
        setLoading(false);
      }
    };

    fetchAdminStats();
  }, [user]);

  if (loading) {
    return (
      <SidebarLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 rounded-full border-t-2 border-indigo-500 animate-spin"></div>
        </div>
      </SidebarLayout>
    );
  }

  // Access Denied fallback for non-admins
  if (user?.role !== 'ROLE_ADMIN') {
    return (
      <SidebarLayout>
        <div className="p-8 rounded-2xl bg-red-500/5 border border-red-500/15 max-w-md mx-auto text-center space-y-4">
          <ShieldAlert size={48} className="text-red-500 mx-auto" />
          <div>
            <h2 className="text-lg font-bold text-white">Access Denied</h2>
            <p className="text-xs text-neutral-400 mt-2 leading-relaxed">
              This terminal is restricted to Administrator privileges. If you are an auditor or tutor, please login with administrator credentials.
            </p>
          </div>
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout>
      <div className="space-y-8">
        
        {/* Header */}
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <ShieldCheck className="text-indigo-400" size={24} />
            <span>Administrator Control Center</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Overview of student registration, roadmap coverage metrics, and platform-wide achievements.
          </p>
        </div>

        {error ? (
          <div className="p-4 rounded-xl bg-red-500/5 border border-red-500/10 text-red-400 text-xs">
            {error}
          </div>
        ) : stats ? (
          <>
            {/* Stats Cards */}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
              {/* Users */}
              <div className="glass-card rounded-2xl p-5 border border-neutral-800 flex items-center space-x-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
                  <Users size={20} />
                </div>
                <div>
                  <h4 className="text-xxs text-neutral-400 uppercase font-semibold">Total Students</h4>
                  <p className="text-xl font-extrabold text-white mt-0.5">{stats.totalUsers}</p>
                </div>
              </div>

              {/* Topics */}
              <div className="glass-card rounded-2xl p-5 border border-neutral-800 flex items-center space-x-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20">
                  <BookOpen size={20} />
                </div>
                <div>
                  <h4 className="text-xxs text-neutral-400 uppercase font-semibold">Syllabus Nodes</h4>
                  <p className="text-xl font-extrabold text-white mt-0.5">{stats.totalTopics}</p>
                </div>
              </div>

              {/* Notes */}
              <div className="glass-card rounded-2xl p-5 border border-neutral-800 flex items-center space-x-4">
                <div className="w-10 h-10 rounded-xl bg-pink-500/10 flex items-center justify-center text-pink-400 border border-pink-500/20">
                  <FileText size={20} />
                </div>
                <div>
                  <h4 className="text-xxs text-neutral-400 uppercase font-semibold">Student Notes</h4>
                  <p className="text-xl font-extrabold text-white mt-0.5">{stats.totalNotes}</p>
                </div>
              </div>

              {/* Quizzes */}
              <div className="glass-card rounded-2xl p-5 border border-neutral-800 flex items-center space-x-4">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400 border border-amber-500/20">
                  <HelpCircle size={20} />
                </div>
                <div>
                  <h4 className="text-xxs text-neutral-400 uppercase font-semibold">Quiz Runs</h4>
                  <p className="text-xl font-extrabold text-white mt-0.5">{stats.totalSubmissions}</p>
                </div>
              </div>

              {/* Certificates */}
              <div className="glass-card rounded-2xl p-5 border border-neutral-800 flex items-center space-x-4">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400 border border-purple-500/20">
                  <Trophy size={20} />
                </div>
                <div>
                  <h4 className="text-xxs text-neutral-400 uppercase font-semibold">Certificates</h4>
                  <p className="text-xl font-extrabold text-white mt-0.5">{stats.totalCertificates}</p>
                </div>
              </div>
            </div>

            {/* Users Table List */}
            <div className="glass-card rounded-2xl border border-neutral-800 overflow-hidden">
              <div className="h-12 px-6 bg-neutral-900/40 border-b border-neutral-900 flex items-center justify-between">
                <h3 className="font-bold text-white text-xs uppercase tracking-wider">Registered Student Accounts</h3>
                <span className="text-xxs text-neutral-500 font-mono">Count: {stats.usersList.length}</span>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-neutral-900/60 border-b border-neutral-850 text-neutral-400 uppercase text-xxs font-bold">
                      <th className="p-4">ID</th>
                      <th className="p-4">Username</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">System Role</th>
                      <th className="p-4">Registration Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-900 bg-neutral-950/10 text-neutral-300">
                    {stats.usersList.map((u) => (
                      <tr key={u.id} className="hover:bg-neutral-900/20">
                        <td className="p-4 font-mono text-neutral-500">{u.id}</td>
                        <td className="p-4 font-semibold text-white">{u.username}</td>
                        <td className="p-4 text-neutral-400">{u.email}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded text-xxx font-bold ${u.role === 'ROLE_ADMIN' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-neutral-800 text-neutral-400'}`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="p-4 text-neutral-400 font-mono text-xxs">{u.createdAt.replace('T', ' ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}

      </div>
    </SidebarLayout>
  );
}
