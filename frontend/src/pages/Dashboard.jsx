import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Trophy, 
  BookOpen, 
  Activity, 
  Terminal, 
  ArrowRight, 
  CheckCircle2, 
  FileText,
  BadgeAlert
} from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    javaTotal: 15,
    javaCompleted: 0,
    sbTotal: 20,
    sbCompleted: 0,
    javaCert: null,
    sbCert: null,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch Java roadmap and progress
        const javaTopics = await api.roadmap.get('java');
        const javaProgress = await api.roadmap.getProgress('java');
        const javaDone = Object.values(javaProgress).filter(s => s === 'COMPLETED').length;

        // Fetch Spring Boot roadmap and progress
        const sbTopics = await api.roadmap.get('springboot');
        const sbProgress = await api.roadmap.getProgress('springboot');
        const sbDone = Object.values(sbProgress).filter(s => s === 'COMPLETED').length;

        // Fetch certs
        let jCert = null;
        let sCert = null;
        try {
          const res = await api.roadmap.getCertificate('java');
          if (res.eligible) jCert = res.certificateCode;
        } catch (e) {}

        try {
          const res = await api.roadmap.getCertificate('springboot');
          if (res.eligible) sCert = res.certificateCode;
        } catch (e) {}

        setStats({
          javaTotal: javaTopics.length || 15,
          javaCompleted: javaDone,
          sbTotal: sbTopics.length || 20,
          sbCompleted: sbDone,
          javaCert: jCert,
          sbCert: sCert,
        });
      } catch (err) {
        console.error("Error fetching stats:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const getPercent = (completed, total) => {
    if (total === 0) return 0;
    return Math.round((completed / total) * 100);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 rounded-full border-t-2 border-indigo-500 animate-spin"></div>
      </div>
    );
  }

  const javaPercent = getPercent(stats.javaCompleted, stats.javaTotal);
  const sbPercent = getPercent(stats.sbCompleted, stats.sbTotal);

  return (
    <div className="space-y-8">
      {/* Welcome Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950 via-slate-900 to-emerald-950 border border-neutral-800 p-8 shadow-2xl">
        <div className="absolute inset-0 bg-neutral-950/20 pointer-events-none"></div>
        <div className="relative z-10 max-w-2xl space-y-3">
          <span className="px-3 py-1 text-xs font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 rounded-full">
            Active Study Account
          </span>
          <h1 className="text-3xl font-extrabold text-white md:text-4xl tracking-tight">
            Happy coding, <span className="bg-gradient-to-r from-emerald-400 to-indigo-400 bg-clip-text text-transparent">{user?.username}</span>!
          </h1>
          <p className="text-neutral-300 leading-relaxed text-sm md:text-base">
            Welcome to SpringMentor AI. Master Java and enterprise Spring Boot development step-by-step with interactive compilers, security chains simulators, and private AI tutor modules.
          </p>
        </div>
      </div>

      {/* Progress Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Java Card */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden group border-neutral-800 border">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full filter blur-xl group-hover:bg-indigo-500/10 transition-colors"></div>
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
                  <BookOpen size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-white">Java Language Track</h3>
                  <p className="text-xs text-neutral-400">15 curriculum levels</p>
                </div>
              </div>
              <span className="text-2xl font-black text-indigo-400">{javaPercent}%</span>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-neutral-900 h-2 rounded-full overflow-hidden mb-6 border border-neutral-800">
              <div 
                className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${javaPercent}%` }}
              ></div>
            </div>

            <div className="flex items-center justify-between text-xs text-neutral-400 mb-6">
              <span>{stats.javaCompleted} of {stats.javaTotal} topics completed</span>
              {stats.javaCert ? (
                <span className="flex items-center space-x-1 text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <Trophy size={12} />
                  <span>Cert Issued</span>
                </span>
              ) : (
                <span>Cert Locked</span>
              )}
            </div>
          </div>

          <Link 
            to="/roadmap/java" 
            className="inline-flex items-center justify-center space-x-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl transition-all shadow-md shadow-indigo-600/10"
          >
            <span>Resume Java Track</span>
            <ArrowRight size={16} />
          </Link>
        </div>

        {/* Spring Boot Card */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden group border border-neutral-800">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full filter blur-xl group-hover:bg-emerald-500/10 transition-colors"></div>
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20">
                  <BookOpen size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-white">Spring Boot Track</h3>
                  <p className="text-xs text-neutral-400">20 curriculum phases</p>
                </div>
              </div>
              <span className="text-2xl font-black text-emerald-400">{sbPercent}%</span>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-neutral-900 h-2 rounded-full overflow-hidden mb-6 border border-neutral-800">
              <div 
                className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${sbPercent}%` }}
              ></div>
            </div>

            <div className="flex items-center justify-between text-xs text-neutral-400 mb-6">
              <span>{stats.sbCompleted} of {stats.sbTotal} topics completed</span>
              {stats.sbCert ? (
                <span className="flex items-center space-x-1 text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <Trophy size={12} />
                  <span>Cert Issued</span>
                </span>
              ) : (
                <span>Cert Locked</span>
              )}
            </div>
          </div>

          <Link 
            to="/roadmap/springboot" 
            className="inline-flex items-center justify-center space-x-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-xl transition-all shadow-md shadow-emerald-600/10"
          >
            <span>Resume Spring Boot</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      {/* Certifications & Quick Access Layout */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Certificate Section */}
        <div className="glass-card rounded-2xl p-6 md:col-span-1 border border-neutral-800 flex flex-col justify-between">
          <h3 className="font-bold text-white mb-4 flex items-center space-x-2">
            <Trophy size={18} className="text-indigo-400" />
            <span>My Certifications</span>
          </h3>

          <div className="space-y-4">
            {stats.javaCert ? (
              <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-white">Java Language Cert</h4>
                  <p className="text-xxs text-neutral-500 truncate mt-0.5">Code: {stats.javaCert.substring(0, 16)}...</p>
                </div>
                <CheckCircle2 size={20} className="text-emerald-400 flex-shrink-0" />
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-neutral-900/40 border border-neutral-900/60 flex items-center justify-between text-neutral-500">
                <div>
                  <h4 className="text-sm font-medium">Java Language Cert</h4>
                  <p className="text-xxs mt-0.5">Complete all 15 levels to unlock</p>
                </div>
                <BadgeAlert size={20} className="text-neutral-700 flex-shrink-0" />
              </div>
            )}

            {stats.sbCert ? (
              <div className="p-4 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-white">Spring Boot Cert</h4>
                  <p className="text-xxs text-neutral-500 truncate mt-0.5">Code: {stats.sbCert.substring(0, 16)}...</p>
                </div>
                <CheckCircle2 size={20} className="text-emerald-400 flex-shrink-0" />
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-neutral-900/40 border border-neutral-900/60 flex items-center justify-between text-neutral-500">
                <div>
                  <h4 className="text-sm font-medium">Spring Boot Cert</h4>
                  <p className="text-xxs mt-0.5">Complete all 20 phases to unlock</p>
                </div>
                <BadgeAlert size={20} className="text-neutral-700 flex-shrink-0" />
              </div>
            )}
          </div>

          <div className="mt-6 text-xxs text-neutral-500 text-center">
            Certificates include cryptographic hash tracking codes.
          </div>
        </div>

        {/* Playgrounds Quick Links */}
        <div className="glass-card rounded-2xl p-6 md:col-span-2 border border-neutral-800 space-y-4">
          <h3 className="font-bold text-white flex items-center space-x-2">
            <Activity size={18} className="text-emerald-400" />
            <span>Interactive Playgrounds</span>
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <Link to="/playground" className="p-4 rounded-xl bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 hover:border-indigo-500/30 transition-all flex items-start space-x-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20 mt-0.5">
                <Terminal size={18} />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Coding Playground</h4>
                <p className="text-xs text-neutral-400 mt-1">Compile and run Java code snippets securely.</p>
              </div>
            </Link>

            <Link to="/practice/hibernate" className="p-4 rounded-xl bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 hover:border-indigo-500/30 transition-all flex items-start space-x-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20 mt-0.5">
                <Database size={18} />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Hibernate Practice</h4>
                <p className="text-xs text-neutral-400 mt-1">Execute JPQL/HQL on sample database schemas.</p>
              </div>
            </Link>

            <Link to="/practice/security" className="p-4 rounded-xl bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 hover:border-indigo-500/30 transition-all flex items-start space-x-3">
              <div className="w-10 h-10 rounded-lg bg-pink-500/10 flex items-center justify-center text-pink-400 border border-pink-500/20 mt-0.5">
                <ShieldCheck size={18} />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Security Simulator</h4>
                <p className="text-xs text-neutral-400 mt-1">Inspect and simulate Spring Security chains.</p>
              </div>
            </Link>

            <Link to="/tutor" className="p-4 rounded-xl bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 hover:border-indigo-500/30 transition-all flex items-start space-x-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400 border border-amber-500/20 mt-0.5">
                <FileText size={18} />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">AI Tutor & Debugger</h4>
                <p className="text-xs text-neutral-400 mt-1">Interact with AI to debug errors or generate classes.</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
