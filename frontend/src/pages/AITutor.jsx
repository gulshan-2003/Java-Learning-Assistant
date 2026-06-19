import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import { 
  Send, 
  Bot, 
  User, 
  Terminal, 
  HelpCircle, 
  Wrench, 
  Loader2,
  Copy,
  FolderTree,
  BookOpen,
  Award,
  XCircle,
  CheckCircle2,
  Gamepad2,
  Sparkles,
  Zap,
  AlertTriangle,
  FileEdit,
  Trophy,
  ChevronDown,
  ChevronUp,
  Flame,
  Star
} from 'lucide-react';

const BADGES = [
  { id: 'first_question', name: 'Curious Mind', desc: 'Ask your first architecture question', icon: '❓' },
  { id: 'sandbox_wizard', name: 'Sandbox Wizard', desc: 'Load a code example into the sandbox', icon: '⚡' },
  { id: 'quiz_master', name: 'Quiz Master', desc: 'Answer a tutor quiz correctly', icon: '🏆' },
  { id: 'game_master', name: 'Lead Architect', desc: 'Solve a game-for-learning scenario', icon: '👑' },
  { id: 'bug_hunter', name: 'Bug Hunter', desc: 'Diagnose and resolve an error trace', icon: '🐛' },
  { id: 'grand_architect', name: 'Grand Architect', desc: 'Design a complete project template', icon: '🏛️' },
  { id: 'interview_champion', name: 'Interview Champion', desc: 'Get a score of 8/10 or higher in a mock interview', icon: '🎓' },
  { id: 'grandmaster', name: 'Java Grandmaster', desc: 'Reach level 5 (Lead Architect)', icon: '🌌' }
];

export default function AITutor() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('TUTOR'); // 'TUTOR', 'DEBUG', 'GENERATE', 'PROJECT', 'INTERVIEW'
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Gamification States
  const [xp, setXp] = useState(() => parseInt(localStorage.getItem('tutor_xp') || '0', 10));
  const [streak, setStreak] = useState(() => parseInt(localStorage.getItem('tutor_streak') || '1', 10));
  const [unlockedBadges, setUnlockedBadges] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('tutor_badges') || '[]');
    } catch (e) {
      return [];
    }
  });

  // Interactive Quiz/Game Tracking state
  const [quizStates, setQuizStates] = useState({}); // messageIndex -> { chosen, isCorrect, showFeedback }
  const [gameStates, setGameStates] = useState({}); // messageIndex -> { chosen, isCorrect, showFeedback }
  const [acceptedAssignments, setAcceptedAssignments] = useState({}); // messageIndex -> boolean
  const [exploredFiles, setExploredFiles] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('tutor_explored_files') || '{}');
    } catch (e) {
      return {};
    }
  });

  const exploreFile = (messageIndex, componentId) => {
    const key = `${messageIndex}_${componentId}`;
    if (!exploredFiles[key]) {
      setExploredFiles(prev => {
        const updated = { ...prev, [key]: true };
        localStorage.setItem('tutor_explored_files', JSON.stringify(updated));
        return updated;
      });
      addXp(10, `First exploration of ${componentId}`);
    }
  };

  // Notifications/Popups
  const [xpNotification, setXpNotification] = useState(null); // { amount, label }
  const [badgeNotification, setBadgeNotification] = useState(null); // badge object
  const [levelUpEvent, setLevelUpEvent] = useState(null); // { oldLevel, newLevel, title }

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Level thresholds and titles mapping
  const getLevelInfo = (currentXp) => {
    if (currentXp < 150) return { level: 1, title: 'Java Novice', minXp: 0, maxXp: 150 };
    if (currentXp < 450) return { level: 2, title: 'Spring Intern', minXp: 150, maxXp: 450 };
    if (currentXp < 900) return { level: 3, title: 'Boot Developer', minXp: 450, maxXp: 900 };
    if (currentXp < 1600) return { level: 4, title: 'Senior Engineer', minXp: 900, maxXp: 1600 };
    if (currentXp < 2500) return { level: 5, title: 'Lead Architect', minXp: 1600, maxXp: 2500 };
    return { level: 6, title: 'Java Grandmaster', minXp: 2500, maxXp: 5000 };
  };

  const levelInfo = getLevelInfo(xp);

  // Helper to add XP
  const addXp = (amount, label) => {
    setXp(prev => {
      const newXp = prev + amount;
      localStorage.setItem('tutor_xp', newXp.toString());
      
      const oldLevel = getLevelInfo(prev).level;
      const newLevel = getLevelInfo(newXp).level;
      if (newLevel > oldLevel) {
        setLevelUpEvent({
          oldLevel,
          newLevel,
          title: getLevelInfo(newXp).title
        });
      }

      setXpNotification({ amount, label });
      setTimeout(() => setXpNotification(null), 3000);

      if (newLevel >= 5) {
        unlockBadge('grandmaster');
      }

      return newXp;
    });
  };

  // Helper to unlock badges
  const unlockBadge = (badgeId) => {
    setUnlockedBadges(prev => {
      if (prev.includes(badgeId)) return prev;
      const updated = [...prev, badgeId];
      localStorage.setItem('tutor_badges', JSON.stringify(updated));

      const badge = BADGES.find(b => b.id === badgeId);
      if (badge) {
        setBadgeNotification(badge);
        setTimeout(() => setBadgeNotification(null), 4000);
        addXp(100, `Achievement Unlocked: ${badge.name}`);
      }
      return updated;
    });
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input;
    setInput('');
    setLoading(true);

    const currentHistory = messages.map(m => ({
      role: m.sender === 'user' ? 'user' : 'model',
      text: m.text
    }));

    setMessages(prev => [...prev, { sender: 'user', text: userMessage }]);
    if (mode === 'PROJECT') {
      addXp(40, 'Initiated project blueprint design');
      unlockBadge('grand_architect');
    } else if (mode === 'INTERVIEW') {
      addXp(25, 'Answered mock interview question');
    } else if (mode === 'DEBUG') {
      addXp(30, 'Submitted bug log for analysis');
      unlockBadge('bug_hunter');
    } else {
      addXp(15, 'Asked a question');
      unlockBadge('first_question');
    }

    try {
      let response;
      if (mode === 'TUTOR') {
        response = await api.tutor.chat(userMessage, null, currentHistory);
      } else if (mode === 'DEBUG') {
        response = await api.tutor.debug(userMessage, null);
      } else if (mode === 'GENERATE') {
        response = await api.tutor.generate(userMessage, null);
      } else if (mode === 'PROJECT') {
        response = await api.tutor.project(userMessage);
      } else if (mode === 'INTERVIEW') {
        response = await api.tutor.interview(userMessage);
      }

      setMessages(prev => [...prev, { sender: 'ai', text: response.response, mode: mode }]);

      if (mode === 'INTERVIEW') {
        const scoreMatch = response.response.match(/(?:Evaluation Score|Score)\s*:\s*(\d+)\s*\/\s*10/i);
        if (scoreMatch) {
          const scoreVal = parseInt(scoreMatch[1], 10);
          if (scoreVal >= 8) {
            unlockBadge('interview_champion');
          }
        }
      }
    } catch (err) {
      setMessages(prev => [...prev, { sender: 'ai', text: `Error: ${err.message || 'AI service is currently unresponsive.'}` }]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  const loadInSandbox = (code) => {
    localStorage.setItem('sandbox_code', code);
    addXp(20, 'Loaded code into sandbox');
    unlockBadge('sandbox_wizard');
    navigate('/playground');
  };

  return (
    <SidebarLayout>
      {/* Floating Level Up Celebration Modal */}
      {levelUpEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="glass-card max-w-md p-8 rounded-3xl text-center border border-indigo-500/40 shadow-2xl relative overflow-hidden flex flex-col items-center">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent pointer-events-none"></div>
            <div className="w-20 h-20 bg-gradient-to-tr from-indigo-500 to-emerald-500 rounded-full flex items-center justify-center shadow-lg shadow-indigo-500/20 mb-6 animate-pulse">
              <Star size={40} className="text-white animate-spin-slow" />
            </div>
            <h2 className="text-3xl font-black text-white uppercase tracking-wider bg-gradient-to-r from-emerald-400 to-indigo-400 bg-clip-text text-transparent">
              LEVEL UP!
            </h2>
            <p className="text-neutral-400 text-sm mt-2">You climbed the architectural ladder</p>
            <div className="my-6 px-6 py-3 bg-neutral-950 border border-neutral-900 rounded-2xl flex flex-col items-center">
              <span className="text-xs text-neutral-500 uppercase font-bold tracking-widest">New Rank</span>
              <span className="text-lg font-extrabold text-white mt-1">{levelUpEvent.title}</span>
              <span className="text-xxs text-indigo-400 font-bold mt-0.5">Level {levelUpEvent.newLevel}</span>
            </div>
            <button
              onClick={() => setLevelUpEvent(null)}
              className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-emerald-600 hover:from-indigo-500 hover:to-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/20 active:scale-95 transition-all"
            >
              Continue Journey
            </button>
          </div>
        </div>
      )}

      {/* Floating XP Gain Indicator Toast */}
      {xpNotification && (
        <div className="fixed bottom-24 right-8 z-40 bg-indigo-950/90 border border-indigo-500/30 text-white px-5 py-3 rounded-2xl flex items-center space-x-3 shadow-lg animate-slideIn">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/20 flex items-center justify-center font-bold text-indigo-400 text-xs">
            +{xpNotification.amount}
          </div>
          <div className="flex flex-col text-left">
            <span className="text-xxs text-neutral-400 uppercase font-bold tracking-widest">XP Earned</span>
            <span className="text-xs font-bold text-white">{xpNotification.label}</span>
          </div>
        </div>
      )}

      {/* Floating Badge Unlocked Toast */}
      {badgeNotification && (
        <div className="fixed bottom-36 right-8 z-40 bg-emerald-950/90 border border-emerald-500/30 text-white px-5 py-3 rounded-2xl flex items-center space-x-3 shadow-lg animate-slideIn">
          <div className="text-2xl">{badgeNotification.icon}</div>
          <div className="flex flex-col text-left">
            <span className="text-xxs text-emerald-400 uppercase font-bold tracking-widest">Badge Unlocked!</span>
            <span className="text-xs font-bold text-white">{badgeNotification.name}</span>
            <span className="text-xxs text-neutral-400">{badgeNotification.desc}</span>
          </div>
        </div>
      )}

      {/* Top dashboard row: Level progress, Streaks */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center mb-6 glass-card rounded-2xl p-4 border border-neutral-900">
        <div className="md:col-span-4 flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center font-black text-indigo-400 text-lg">
            {levelInfo.level}
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{levelInfo.title}</h3>
            <span className="text-xxs text-neutral-500 font-bold uppercase tracking-widest">Architect Rank</span>
          </div>
        </div>
        
        {/* XP Progress Bar */}
        <div className="md:col-span-5 px-2">
          <div className="flex justify-between items-center text-[10px] text-neutral-400 mb-1.5 font-bold">
            <span>XP Progress</span>
            <span className="text-indigo-400">{xp} / {levelInfo.maxXp} XP</span>
          </div>
          <div className="w-full bg-neutral-950 border border-neutral-900 rounded-full h-2 overflow-hidden shadow-inner">
            <div 
              className="bg-gradient-to-r from-indigo-500 via-indigo-400 to-emerald-500 h-full rounded-full transition-all duration-500" 
              style={{ width: `${Math.min(100, ((xp - levelInfo.minXp) / (levelInfo.maxXp - levelInfo.minXp)) * 100)}%` }}
            ></div>
          </div>
        </div>

        <div className="md:col-span-3 flex justify-around border-t md:border-t-0 md:border-l border-neutral-850 pt-3 md:pt-0">
          <div className="flex items-center space-x-2">
            <Flame className="text-amber-500 animate-pulse" size={20} />
            <div className="flex flex-col">
              <span className="text-xs font-bold text-white">{streak} Days</span>
              <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">Streak</span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Trophy className="text-emerald-400" size={20} />
            <div className="flex flex-col">
              <span className="text-xs font-bold text-white">{unlockedBadges.length} / {BADGES.length}</span>
              <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">Badges</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch h-[72vh]">
        
        {/* Left pane: Mode selection and Achievements */}
        <div className="lg:col-span-3 space-y-4 flex flex-col justify-between h-full overflow-y-auto pr-1">
          <div className="space-y-4">
            <div className="glass-card rounded-2xl p-4 border border-neutral-800 space-y-3">
              <h2 className="font-extrabold text-white text-xs uppercase tracking-wider">Tutor Center</h2>
              <div className="space-y-1.5">
                {[
                  { id: 'TUTOR', name: 'AI Tutor Chat', desc: 'Socratic Java learning chat', icon: HelpCircle },
                  { id: 'DEBUG', name: 'Error Debugger', desc: 'Paste stack traces for fixes', icon: Wrench },
                  { id: 'GENERATE', name: 'Code Generator', desc: 'Create clean Java classes', icon: Terminal },
                  { id: 'PROJECT', name: 'Project Architect', desc: 'Generate starter files layout', icon: FolderTree },
                  { id: 'INTERVIEW', name: 'Mock Interviewer', desc: 'FAANG-level mock sessions', icon: Award },
                ].map(item => {
                  const Icon = item.icon;
                  const isSelected = mode === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setMode(item.id);
                        clearChat();
                      }}
                      className={`
                        w-full text-left px-3 py-2.5 rounded-xl border flex items-start space-x-3 transition-all
                        ${isSelected 
                          ? 'bg-indigo-600/15 border-indigo-500/30 text-white font-medium shadow-inner' 
                          : 'bg-transparent border-transparent text-neutral-400 hover:bg-neutral-900/50 hover:text-white'}
                      `}
                    >
                      <Icon size={16} className={`mt-0.5 ${isSelected ? 'text-indigo-400' : 'text-neutral-400'}`} />
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold">{item.name}</span>
                        <span className="text-[10px] text-neutral-500 truncate">{item.desc}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Badges Panel */}
            <div className="glass-card rounded-2xl p-4 border border-neutral-800 space-y-3">
              <h2 className="font-extrabold text-white text-xs uppercase tracking-wider flex items-center justify-between">
                <span>Achievements</span>
                <span className="text-[10px] text-indigo-400">{unlockedBadges.length} Unlocked</span>
              </h2>
              <div className="space-y-2">
                {BADGES.map(badge => {
                  const isUnlocked = unlockedBadges.includes(badge.id);
                  return (
                    <div 
                      key={badge.id}
                      className={`
                        p-2.5 rounded-xl border flex items-center space-x-3 transition-all
                        ${isUnlocked 
                          ? 'bg-emerald-950/10 border-emerald-500/20 text-neutral-200' 
                          : 'bg-neutral-950/40 border-neutral-900/80 text-neutral-500 opacity-60'}
                      `}
                    >
                      <div className={`text-xl p-1 bg-neutral-950 border border-neutral-900 rounded-lg flex items-center justify-center ${isUnlocked ? 'grayscale-0 border-emerald-500/20' : 'grayscale'}`}>
                        {badge.icon}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[11px] font-bold text-white">{badge.name}</span>
                        <span className="text-[9px] text-neutral-500 leading-tight truncate">{badge.desc}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            onClick={clearChat}
            className="w-full py-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-white text-[11px] font-bold rounded-xl transition-all"
          >
            Clear Discussion Log
          </button>
        </div>

        {/* Right pane: Chat box */}
        <div className="lg:col-span-9 flex flex-col glass-card border border-neutral-800 rounded-3xl overflow-hidden h-full">
          {/* Header */}
          <div className="h-16 px-6 border-b border-neutral-900 bg-neutral-900/20 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Bot className="text-indigo-400" size={20} />
              <div>
                <h3 className="text-sm font-bold text-white">SpringMentor AI</h3>
                <span className="text-xxs text-emerald-400 flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Senior Java Architect Mode</span>
                </span>
              </div>
            </div>
          </div>

          {/* Conversation list */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 min-h-0 bg-neutral-950/20">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20 shadow-lg glow-effect">
                  <Bot size={28} />
                </div>
                <div>
                  <h4 className="font-extrabold text-sm text-white">
                    {mode === 'TUTOR' && 'Start Tutoring Session'}
                    {mode === 'DEBUG' && 'Solve a Bug'}
                    {mode === 'GENERATE' && 'Generate Clean Code'}
                    {mode === 'PROJECT' && 'Structure a Microservice'}
                    {mode === 'INTERVIEW' && 'Mock Interviewer'}
                  </h4>
                  <p className="text-xs text-neutral-500 mt-2 leading-relaxed">
                    {mode === 'TUTOR' && 'Ask a concept, for example: "Explain Java interfaces vs abstract classes and when to use which."'}
                    {mode === 'DEBUG' && 'Paste your stack trace logs and code snippet. AI will scan for solutions.'}
                    {mode === 'GENERATE' && 'Describe what the program should do. E.g. "Create a thread-safe connection pool singleton."'}
                    {mode === 'PROJECT' && 'Enter requirements: "Create a Spring Book Store CRUD microservice catalog."'}
                    {mode === 'INTERVIEW' && 'Ready for a FAANG mock interview? Type "start" or "hello" to begin.'}
                  </p>
                </div>
              </div>
            )}

            {messages.map((m, idx) => {
              const isUser = m.sender === 'user';
              return (
                <div key={idx} className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
                  <div className={`
                    flex items-start space-x-3 max-w-[90%] rounded-2xl p-4 border
                    ${isUser 
                      ? 'bg-indigo-600/10 border-indigo-500/20 text-indigo-50' 
                      : 'bg-neutral-900 border-neutral-850 text-neutral-300'}
                  `}>
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-white font-bold text-xxs ${isUser ? 'bg-indigo-500' : 'bg-neutral-800'}`}>
                      {isUser ? <User size={14} /> : <Bot size={14} />}
                    </div>
                    <div className="space-y-3 min-w-0 flex-1">
                      {isUser ? (
                        <pre className="text-xs font-sans whitespace-pre-wrap leading-relaxed select-text overflow-x-auto">
                          {m.text}
                        </pre>
                      ) : (
                        <TutorMessageRenderer 
                          text={m.text} 
                          messageMode={m.mode}
                          messageIndex={idx}
                          quizState={quizStates[idx]}
                          gameState={gameStates[idx]}
                          assignmentAccepted={acceptedAssignments[idx]}
                          exploredFiles={exploredFiles}
                          onExploreFile={(compId) => exploreFile(idx, compId)}
                          onSelectQuizOption={(opt, correct, exp) => {
                            if (quizStates[idx]) return; // already answered
                            const isCorrect = opt === correct;
                            setQuizStates(prev => ({ ...prev, [idx]: { chosen: opt, isCorrect, showFeedback: true } }));
                            if (isCorrect) {
                              addXp(50, 'Correct Quiz Answer');
                              unlockBadge('quiz_master');
                            } else {
                              addXp(15, 'Attempted Quiz (Incorrect)');
                            }
                          }}
                          onSelectGameOption={(opt, correct, exp) => {
                            if (gameStates[idx]) return; // already answered
                            const isCorrect = opt === correct;
                            setGameStates(prev => ({ ...prev, [idx]: { chosen: opt, isCorrect, showFeedback: true } }));
                            if (isCorrect) {
                              addXp(75, 'Correct Game Decision');
                              unlockBadge('game_master');
                            } else {
                              addXp(15, 'Attempted Game (Incorrect)');
                            }
                          }}
                          onAcceptAssignment={() => {
                            if (acceptedAssignments[idx]) return;
                            setAcceptedAssignments(prev => ({ ...prev, [idx]: true }));
                            addXp(25, 'Accepted Assignment Task');
                          }}
                          onLoadCodeInSandbox={loadInSandbox}
                          onAwardXp={addXp}
                        />
                      )}
                      {!isUser && (
                        <div className="flex justify-end pt-2 border-t border-neutral-800/40">
                          <button
                            onClick={() => copyToClipboard(m.text)}
                            className="p-1 text-neutral-500 hover:text-white rounded transition-colors"
                            title="Copy response"
                          >
                            <Copy size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-neutral-900 border border-neutral-850 rounded-2xl p-4 flex items-center space-x-2 text-neutral-400 text-xs">
                  <Loader2 size={16} className="animate-spin text-indigo-400" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Form bar */}
          <form onSubmit={handleSend} className="p-4 border-t border-neutral-900 bg-neutral-900/10 flex items-center space-x-3">
            <textarea
              required
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(e);
                }
              }}
              placeholder={
                mode === 'TUTOR' ? 'Ask a question...' :
                mode === 'DEBUG' ? 'Paste error message logs here...' :
                mode === 'GENERATE' ? 'Input coding requirements...' :
                mode === 'PROJECT' ? 'Input project specs (e.g. library store)...' :
                'Answer the interview question, or type "start" to begin...'
              }
              className="flex-1 max-h-24 p-3 bg-neutral-950/80 border border-neutral-800 focus:border-indigo-500 rounded-xl outline-none text-xs text-neutral-300 resize-none placeholder-neutral-500"
            ></textarea>
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center transition-all shadow-md shadow-indigo-600/10 disabled:opacity-50"
            >
              <Send size={16} />
            </button>
          </form>
        </div>

      </div>
    </SidebarLayout>
  );
}

const getProjectEntityPrefix = (text) => {
  const cleaned = text.toLowerCase();
  if (cleaned.includes("library") || cleaned.includes("book")) return "Book";
  if (cleaned.includes("hospital") || cleaned.includes("patient")) return "Patient";
  if (cleaned.includes("bank") || cleaned.includes("account")) return "Account";
  if (cleaned.includes("ecommerce") || cleaned.includes("e-commerce") || cleaned.includes("product")) return "Product";
  if (cleaned.includes("learning") || cleaned.includes("course") || cleaned.includes("student")) return "Course";
  if (cleaned.includes("inventory") || cleaned.includes("stock")) return "InventoryItem";
  return "Employee";
};

const parseProjectResponse = (text) => {
  if (!text) return null;
  const sections = [
    { id: 'architecture', name: 'Architecture', patterns: [/(?:^|\n)[#\s]*1\.\s+Architecture/i, /(?:^|\n)[#\s]*Architecture/i] },
    { id: 'databaseSchema', name: 'Database Schema', patterns: [/(?:^|\n)[#\s]*2\.\s+Database\s+Schema/i, /(?:^|\n)[#\s]*Database\s+Schema/i] },
    { id: 'entity', name: 'Entity', patterns: [/(?:^|\n)[#\s]*3\.\s+Entity/i, /(?:^|\n)[#\s]*Entity/i] },
    { id: 'dto', name: 'DTO', patterns: [/(?:^|\n)[#\s]*4\.\s+DTO/i, /(?:^|\n)[#\s]*DTO/i] },
    { id: 'repository', name: 'Repository', patterns: [/(?:^|\n)[#\s]*5\.\s+Repository/i, /(?:^|\n)[#\s]*Repository/i] },
    { id: 'service', name: 'Service', patterns: [/(?:^|\n)[#\s]*6\.\s+Service/i, /(?:^|\n)[#\s]*Service/i] },
    { id: 'controller', name: 'Controller', patterns: [/(?:^|\n)[#\s]*7\.\s+Controller/i, /(?:^|\n)[#\s]*Controller/i] },
    { id: 'security', name: 'Security', patterns: [/(?:^|\n)[#\s]*8\.\s+Security/i, /(?:^|\n)[#\s]*Security/i] },
    { id: 'validation', name: 'Validation', patterns: [/(?:^|\n)[#\s]*9\.\s+Validation/i, /(?:^|\n)[#\s]*Validation/i] },
    { id: 'exceptionHandling', name: 'Exception Handling', patterns: [/(?:^|\n)[#\s]*10\.\s+Exception\s+Handling/i, /(?:^|\n)[#\s]*Exception\s+Handling/i] },
    { id: 'swagger', name: 'Swagger', patterns: [/(?:^|\n)[#\s]*11\.\s+Swagger/i, /(?:^|\n)[#\s]*Swagger/i] },
    { id: 'reactFrontend', name: 'React Frontend', patterns: [/(?:^|\n)[#\s]*12\.\s+React\s+Frontend/i, /(?:^|\n)[#\s]*React\s+Frontend/i] },
    { id: 'deploymentGuide', name: 'Deployment Guide', patterns: [/(?:^|\n)[#\s]*13\.\s+Deployment\s+Guide/i, /(?:^|\n)[#\s]*Deployment\s+Guide/i] }
  ];

  const positions = sections.map(sec => {
    let index = -1;
    for (const pattern of sec.patterns) {
      const match = text.match(pattern);
      if (match) {
        index = match.index;
        break;
      }
    }
    return { ...sec, index };
  }).filter(pos => pos.index !== -1).sort((a, b) => a.index - b.index);

  if (positions.length < 5) {
    return null; // Don't parse structured if we couldn't find at least 5 sections
  }

  const parsed = {};
  parsed.intro = text.substring(0, positions[0].index).trim();

  for (let i = 0; i < positions.length; i++) {
    const current = positions[i];
    const next = positions[i + 1];
    
    let content = text.substring(current.index, next ? next.index : text.length).trim();
    content = content.replace(/^[#\s*\d\.\-\:]*(Architecture|Database Schema|Entity|DTO|Repository|Service|Controller|Security|Validation|Exception Handling|Swagger|React Frontend|Deployment Guide)[a-zA-Z\s]*[\:\-\n]*/i, '').trim();
    parsed[current.id] = content;
  }

  return parsed;
};

const parseInterviewResponse = (text) => {
  if (!text) return null;
  const sections = [
    { id: 'evaluationScore', name: 'Evaluation Score', patterns: [/(?:^|\n)[#\s]*1\.\s+Evaluation\s+Score/i, /(?:^|\n)[#\s]*Evaluation\s+Score/i] },
    { id: 'expectedAnswer', name: 'Expected Answer', patterns: [/(?:^|\n)[#\s]*2\.\s+Expected\s+Answer/i, /(?:^|\n)[#\s]*Expected\s+Answer/i] },
    { id: 'question', name: 'Question', patterns: [/(?:^|\n)[#\s]*3\.\s+Question/i, /(?:^|\n)[#\s]*Question/i] },
    { id: 'commonMistakes', name: 'Common Mistakes', patterns: [/(?:^|\n)[#\s]*4\.\s+Common\s+Mistakes/i, /(?:^|\n)[#\s]*Common\s+Mistakes/i] },
    { id: 'followUpQuestions', name: 'Follow-up Questions', patterns: [/(?:^|\n)[#\s]*5\.\s+Follow-up\s+Questions/i, /(?:^|\n)[#\s]*Follow-up\s+Questions/i] }
  ];

  const positions = sections.map(sec => {
    let index = -1;
    for (const pattern of sec.patterns) {
      const match = text.match(pattern);
      if (match) {
        index = match.index;
        break;
      }
    }
    return { ...sec, index };
  }).filter(pos => pos.index !== -1).sort((a, b) => a.index - b.index);

  if (positions.length < 3) {
    return null; // Not an interview layout
  }

  const parsed = {};
  parsed.intro = text.substring(0, positions[0].index).trim();

  for (let i = 0; i < positions.length; i++) {
    const current = positions[i];
    const next = positions[i + 1];
    
    let content = text.substring(current.index, next ? next.index : text.length).trim();
    content = content.replace(/^[#\s*\d\.\-\:]*(Evaluation Score|Expected Answer|Question|Common Mistakes|Follow-up Questions)[a-zA-Z\s]*[\:\-\n]*/i, '').trim();
    parsed[current.id] = content;
  }

  return parsed;
};

// Custom parser to split reply into 11 sections
const parseTutorResponse = (text) => {
  const sections = [
    { id: 'beginner', name: 'Beginner Explanation', patterns: [/1\.\s+Beginner\s+Explanation/i, /Beginner\s+Explanation/i] },
    { id: 'intermediate', name: 'Intermediate Explanation', patterns: [/2\.\s+Intermediate\s+Explanation/i, /Intermediate\s+Explanation/i] },
    { id: 'advanced', name: 'Advanced Explanation', patterns: [/3\.\s+Advanced\s+Explanation/i, /Advanced\s+Explanation/i] },
    { id: 'analogy', name: 'Real World Analogy', patterns: [/4\.\s+Real\s+World\s+Analogy/i, /Real\s+World\s+Analogy/i] },
    { id: 'code', name: 'Code Example', patterns: [/5\.\s+Code\s+Example/i, /Code\s+Example/i] },
    { id: 'mistakes', name: 'Common Mistakes', patterns: [/6\.\s+Common\s+Mistakes/i, /Common\s+Mistakes/i] },
    { id: 'practices', name: 'Best Practices', patterns: [/7\.\s+Best\s+Practices/i, /Best\s+Practices/i] },
    { id: 'interview', name: 'Interview Questions', patterns: [/8\.\s+Interview\s+Questions/i, /Interview\s+Questions/i] },
    { id: 'quiz', name: 'Quiz', patterns: [/9\.\s+Quiz/i, /Quiz/i] },
    { id: 'assignment', name: 'Assignment', patterns: [/10\.\s+Assignment/i, /Assignment/i] },
    { id: 'game', name: 'Game for learning', patterns: [/11\.\s+Game\s+for\s+learning/i, /Game\s+for\s+learning/i, /Learning\s+Game/i] }
  ];

  // We want to find the positions of each section in the text
  const positions = sections.map(sec => {
    let index = -1;
    for (const pattern of sec.patterns) {
      const match = text.match(pattern);
      if (match) {
        index = match.index;
        break;
      }
    }
    return { ...sec, index };
  }).filter(pos => pos.index !== -1).sort((a, b) => a.index - b.index);

  if (positions.length < 5) {
    return null; // Don't parse structured if we couldn't find at least 5 sections
  }

  const parsed = {};
  parsed.intro = text.substring(0, positions[0].index).trim();

  for (let i = 0; i < positions.length; i++) {
    const current = positions[i];
    const next = positions[i + 1];
    
    let content = text.substring(current.index, next ? next.index : text.length);
    content = content.replace(/^[#\s*\d\.\-\:]*(Beginner|Intermediate|Advanced|Real World|Code|Common|Best|Interview|Quiz|Assignment|Game for learning|Learning Game)[a-zA-Z\s]*[\:\-\n]*/i, '').trim();
    parsed[current.id] = content;
  }

  return parsed;
};

// Custom parser to split debug reply into 7 sections
const parseDebugResponse = (text) => {
  const sections = [
    { id: 'rootCause', name: 'Root Cause', patterns: [/1\.\s+Root\s+Cause/i, /Root\s+Cause/i] },
    { id: 'whyItHappened', name: 'Why it happened', patterns: [/2\.\s+Why\s+it\s+happened/i, /Why\s+it\s+happened/i] },
    { id: 'howToFix', name: 'How to fix', patterns: [/3\.\s+How\s+to\s+fix/i, /How\s+to\s+fix/i] },
    { id: 'correctedCode', name: 'Corrected Code', patterns: [/4\.\s+Corrected\s+Code/i, /Corrected\s+Code/i] },
    { id: 'bestPractices', name: 'Best Practices', patterns: [/5\.\s+Best\s+Practices/i, /Best\s+Practices/i] },
    { id: 'similarErrors', name: 'Similar errors', patterns: [/6\.\s+Similar\s+errors/i, /Similar\s+errors/i] },
    { id: 'preventionTips', name: 'Prevention tips', patterns: [/7\.\s+Prevention\s+tips/i, /Prevention\s+tips/i] }
  ];

  const positions = sections.map(sec => {
    let index = -1;
    for (const pattern of sec.patterns) {
      const match = text.match(pattern);
      if (match) {
        index = match.index;
        break;
      }
    }
    return { ...sec, index };
  }).filter(pos => pos.index !== -1).sort((a, b) => a.index - b.index);

  if (positions.length < 4) {
    return null; // Don't parse structured if we couldn't find at least 4 debug sections
  }

  const parsed = {};
  parsed.intro = text.substring(0, positions[0].index).trim();

  for (let i = 0; i < positions.length; i++) {
    const current = positions[i];
    const next = positions[i + 1];
    
    let content = text.substring(current.index, next ? next.index : text.length);
    content = content.replace(/^[#\s*\d\.\-\:]*(Root Cause|Why it happened|How to fix|Corrected Code|Best Practices|Similar errors|Prevention tips)[a-zA-Z\s]*[\:\-\n]*/i, '').trim();
    parsed[current.id] = content;
  }

  return parsed;
};

// Parser for the Quiz markup
const parseQuizMarkup = (quizText) => {
  if (!quizText) return null;
  const questionMatch = quizText.match(/(?:Q|Question)\s*:\s*([\s\S]*?)(?=[A-D]\)|[A-D]\s*\:|\n[A-D]\s+)/i);
  const question = (questionMatch ? questionMatch[1] : quizText.split('\n')[0] || '').trim();

  const options = {};
  ['A', 'B', 'C', 'D'].forEach(opt => {
    const optRegex = new RegExp(`(?:^|\\n)[\\s\\-\\d]*${opt}[\\)\\:\\.\\s]+([\\s\\S]*?)(?=\\n[A-D][\\)\\:\\.\\s]|\\nCorrect|\\nExplanation|$)`, 'i');
    const match = quizText.match(optRegex);
    if (match) {
      options[opt] = match[1].trim();
    }
  });

  const correctMatch = quizText.match(/Correct\s*(?:Option|Answer)?\s*[\:\-\=\s]*([A-D])/i);
  const correct = correctMatch ? correctMatch[1].toUpperCase() : 'A';

  const expMatch = quizText.match(/Explanation\s*[\:\-\=\s]*([\s\S]*)/i);
  const explanation = expMatch ? expMatch[1].trim() : '';

  return { question, options, correct, explanation };
};

// Parser for the Game markup
const parseGameMarkup = (gameText) => {
  if (!gameText) return null;
  const scenarioMatch = gameText.match(/(?:Scenario)\s*:\s*([\s\S]*?)(?=\-\s*\[Option\s*[A-D]\]|\-\s*Option\s*[A-D]|\n[A-D]\s+)/i);
  const scenario = (scenarioMatch ? scenarioMatch[1] : gameText.split('\n')[0] || '').trim();

  const options = {};
  ['A', 'B', 'C', 'D'].forEach(opt => {
    const optRegex = new RegExp(`\\[Option\\s+${opt}\\]\\s+([\\s\\S]*?)(?=\\n\\-\\s*\\[Option|\\nCorrect|\\nExplanation|$)`, 'i');
    const match = gameText.match(optRegex);
    if (match) {
      options[opt] = match[1].trim();
    } else {
      // Alternate format check: - Option A: ...
      const altRegex = new RegExp(`Option\\s+${opt}[\\:\\.\\s]+([\\s\\S]*?)(?=\\n\\-\\s*Option|\\nCorrect|\\nExplanation|$)`, 'i');
      const altMatch = gameText.match(altRegex);
      if (altMatch) {
        options[opt] = altMatch[1].trim();
      }
    }
  });

  const correctMatch = gameText.match(/Correct\s*(?:Option|Answer)?\s*[\:\-\=\s]*([A-D])/i);
  const correct = correctMatch ? correctMatch[1].toUpperCase() : 'A';

  const expMatch = gameText.match(/Explanation\s*[\:\-\=\s]*([\s\S]*)/i);
  const explanation = expMatch ? expMatch[1].trim() : '';

  return { scenario, options, correct, explanation };
};

// Custom Native Markdown and code block renderer
const MarkdownRenderer = ({ text }) => {
  if (!text) return null;
  const parts = text.split(/(```[a-z]*\n[\s\S]*?\n```)/g);

  return (
    <div className="space-y-2 text-xs leading-relaxed text-neutral-300 font-sans">
      {parts.map((part, idx) => {
        if (part.startsWith('```')) {
          const match = part.match(/```([a-z]*)\n([\s\S]*?)\n```/);
          const lang = match ? match[1] : '';
          const code = match ? match[2] : part.slice(3, -3).trim();
          
          return (
            <div key={idx} className="relative group my-3 rounded-xl border border-neutral-850 overflow-hidden font-mono bg-neutral-950">
              <div className="flex items-center justify-between px-4 py-2 border-b border-neutral-900 bg-neutral-900/40 text-[10px] text-neutral-400 font-bold">
                <span>{lang.toUpperCase() || 'CODE'}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(code);
                    alert('Copied to clipboard!');
                  }}
                  className="hover:text-white transition-colors"
                >
                  Copy
                </button>
              </div>
              <pre className="p-4 overflow-x-auto text-[11px] text-emerald-400 leading-normal">{code}</pre>
            </div>
          );
        }

        const lines = part.split('\n');
        return (
          <div key={idx} className="space-y-1">
            {lines.map((line, lIdx) => {
              if (line.startsWith('### ')) {
                return <h4 key={lIdx} className="text-xs font-bold text-white mt-3 mb-1.5">{line.substring(4)}</h4>;
              }
              if (line.startsWith('## ')) {
                return <h3 key={lIdx} className="text-sm font-extrabold text-white mt-4 mb-2">{line.substring(3)}</h3>;
              }
              if (line.startsWith('# ')) {
                return <h2 key={lIdx} className="text-base font-black text-white mt-5 mb-3">{line.substring(2)}</h2>;
              }
              
              if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
                const cleanLine = line.trim().substring(2);
                return (
                  <ul key={lIdx} className="list-disc pl-5 my-0.5 text-neutral-300">
                    <li>{renderInlineStyles(cleanLine)}</li>
                  </ul>
                );
              }

              if (line.trim() === '') return <div key={lIdx} className="h-1.5" />;
              return <p key={lIdx} className="my-0.5 text-neutral-350">{renderInlineStyles(line)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
};

const renderInlineStyles = (text) => {
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx} className="font-extrabold text-white">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={idx} className="px-1 py-0.5 rounded bg-neutral-950 font-mono text-[10px] text-indigo-400 border border-neutral-900">{part.slice(1, -1)}</code>;
    }
    return part;
  });
};

// Main Structured Message component
const TutorMessageRenderer = ({ 
  text, 
  messageMode,
  messageIndex,
  quizState,
  gameState,
  assignmentAccepted,
  exploredFiles,
  onExploreFile,
  onSelectQuizOption,
  onSelectGameOption,
  onAcceptAssignment,
  onLoadCodeInSandbox,
  onAwardXp
}) => {
  const parsedInterview = parseInterviewResponse(text);
  const parsedProject = parseProjectResponse(text);
  const parsed = parseTutorResponse(text);
  const parsedDebug = parseDebugResponse(text);
  const [debugTab, setDebugTab] = useState('why');
  const [showBestPractices, setShowBestPractices] = useState(false);
  const [xpAwarded, setXpAwarded] = useState(false);
  const [activeProjectFile, setActiveProjectFile] = useState('architecture');
  const [showExpectedAnswer, setShowExpectedAnswer] = useState(false);

  const [openSections, setOpenSections] = useState({
    beginner: true, // start open
    intermediate: false,
    advanced: false,
    analogy: false,
    code: false,
    mistakes: false,
    practices: false,
    interview: false,
    quiz: false,
    assignment: false,
    game: false
  });

  const toggleSection = (sec) => {
    setOpenSections(prev => ({ ...prev, [sec]: !prev[sec] }));
  };

  const handleToggleBestPractices = () => {
    setShowBestPractices(prev => {
      const next = !prev;
      if (next && !xpAwarded) {
        setXpAwarded(true);
        if (onAwardXp) {
          onAwardXp(15, 'Reviewed Best Practices & Prevention Tips');
        }
      }
      return next;
    });
  };

  if (parsedInterview) {
    const scoreMatch = parsedInterview.evaluationScore.match(/(\d+)\s*\/\s*10/);
    const scoreValue = scoreMatch ? parseInt(scoreMatch[1], 10) : null;

    return (
      <div className="space-y-4 w-full">
        {/* 1. Evaluation Dashboard (Only if score is available and not N/A) */}
        {parsedInterview.evaluationScore && !parsedInterview.evaluationScore.includes('N/A') && (
          <div className="border border-neutral-800 rounded-2xl bg-neutral-950 p-4 space-y-4 shadow-lg">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-3">
                {/* Score Circular Badge */}
                <div className={`w-14 h-14 rounded-full flex flex-col items-center justify-center border font-black text-sm shadow-md
                  ${scoreValue >= 8 
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400 shadow-emerald-950/20' 
                    : scoreValue >= 5 
                      ? 'bg-yellow-500/10 border-yellow-500/40 text-yellow-400 shadow-yellow-950/20' 
                      : 'bg-red-500/10 border-red-500/40 text-red-400 shadow-red-950/20'}
                `}>
                  <span>{scoreValue || parsedInterview.evaluationScore.trim().split('/')[0]}</span>
                  <span className="text-[8px] font-bold uppercase tracking-widest text-neutral-500 mt-0.5">Rating</span>
                </div>
                
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">Evaluation & Feedback</h4>
                  <p className="text-[10px] text-neutral-400 mt-1 leading-relaxed">
                    Your response has been analyzed by our FAANG architect.
                  </p>
                </div>
              </div>
              {scoreValue >= 8 && (
                <span className="text-[9px] px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-extrabold tracking-wide uppercase animate-bounce mt-1">
                  ⭐ FAANG Tier
                </span>
              )}
            </div>

            <div className="p-3.5 bg-neutral-900/40 border border-neutral-900 rounded-xl text-xs text-neutral-300 leading-relaxed font-sans select-text">
              <MarkdownRenderer text={parsedInterview.evaluationScore} />
            </div>

            {/* Expected Answer Accordion */}
            {parsedInterview.expectedAnswer && !parsedInterview.expectedAnswer.includes('N/A') && (
              <div className="border border-neutral-850 rounded-xl overflow-hidden bg-neutral-950/40">
                <button
                  type="button"
                  onClick={() => setShowExpectedAnswer(!showExpectedAnswer)}
                  className="w-full px-4 py-2.5 flex items-center justify-between text-left transition-all bg-neutral-900/30 hover:bg-neutral-900/50"
                >
                  <span className="text-xs font-bold text-neutral-300 flex items-center space-x-2">
                    <Award size={14} className="text-indigo-400" />
                    <span>Reveal FAANG Expected Answer</span>
                  </span>
                  {showExpectedAnswer ? <ChevronUp size={14} className="text-neutral-500" /> : <ChevronDown size={14} className="text-neutral-500" />}
                </button>
                
                {showExpectedAnswer && (
                  <div className="p-4 border-t border-neutral-900 bg-neutral-950/30 animate-fadeIn space-y-3">
                    <MarkdownRenderer text={parsedInterview.expectedAnswer} />
                    <div className="flex justify-end pt-2 border-t border-neutral-900/60">
                      <button
                        type="button"
                        onClick={() => {
                          const codeMatch = parsedInterview.expectedAnswer.match(/```java\n([\s\S]*?)\n```/);
                          const cleanCode = codeMatch ? codeMatch[1] : parsedInterview.expectedAnswer;
                          onLoadCodeInSandbox(cleanCode);
                        }}
                        className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold rounded-lg transition-all flex items-center space-x-1.5"
                      >
                        <Zap size={10} />
                        <span>Load in Sandbox</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 2. Current Interview Question Panel */}
        {parsedInterview.question && (
          <div className="border border-indigo-500/20 rounded-2xl overflow-hidden bg-indigo-950/5 shadow-xl shadow-indigo-950/5">
            <div className="bg-indigo-500/10 border-b border-indigo-500/15 px-4 py-3 flex items-center space-x-2.5 text-xs font-bold text-indigo-300 tracking-wider">
              <span className="animate-pulse">🎤</span>
              <span>CURRENT INTERVIEW QUESTION</span>
            </div>
            <div className="p-5 text-sm font-semibold text-white leading-relaxed bg-black/20 font-sans select-text">
              <MarkdownRenderer text={parsedInterview.question} />
            </div>
          </div>
        )}

        {/* 3. Common Mistakes & Follow-ups Insights Panel */}
        {(parsedInterview.commonMistakes || parsedInterview.followUpQuestions) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {parsedInterview.commonMistakes && (
              <div className="border border-red-500/10 rounded-2xl p-4 bg-red-950/5 space-y-3 shadow-md">
                <h5 className="text-[10px] font-black text-red-400 uppercase tracking-widest flex items-center space-x-1.5">
                  <AlertTriangle size={12} />
                  <span>Common Pitfalls</span>
                </h5>
                <div className="text-xs text-neutral-400">
                  <MarkdownRenderer text={parsedInterview.commonMistakes} />
                </div>
              </div>
            )}

            {parsedInterview.followUpQuestions && (
              <div className="border border-indigo-500/10 rounded-2xl p-4 bg-indigo-950/5 space-y-3 shadow-md">
                <h5 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center space-x-1.5">
                  <HelpCircle size={12} />
                  <span>Suggested Follow-ups</span>
                </h5>
                <div className="text-xs text-neutral-400">
                  <MarkdownRenderer text={parsedInterview.followUpQuestions} />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (parsedProject) {
    const prefix = getProjectEntityPrefix(text);
    const projectFiles = [
      { id: 'architecture', name: 'Architecture.md', category: 'architecture', icon: '📐' },
      { id: 'databaseSchema', name: 'schema.sql', category: 'architecture', icon: '🗄️', isCode: true, lang: 'sql' },
      { id: 'entity', name: `${prefix}.java`, category: 'backend', icon: '☕', isCode: true, lang: 'java' },
      { id: 'dto', name: `${prefix}DTO.java`, category: 'backend', icon: '☕', isCode: true, lang: 'java' },
      { id: 'repository', name: `${prefix}Repository.java`, category: 'backend', icon: '☕', isCode: true, lang: 'java' },
      { id: 'service', name: `${prefix}Service.java`, category: 'backend', icon: '☕', isCode: true, lang: 'java' },
      { id: 'controller', name: `${prefix}Controller.java`, category: 'backend', icon: '☕', isCode: true, lang: 'java' },
      { id: 'security', name: 'SecurityConfig.java', category: 'backend', icon: '☕', isCode: true, lang: 'java' },
      { id: 'validation', name: 'ValidationRules.md', category: 'backend', icon: '📝' },
      { id: 'exceptionHandling', name: 'GlobalExceptionHandler.java', category: 'backend', icon: '☕', isCode: true, lang: 'java' },
      { id: 'swagger', name: 'OpenApiConfig.java', category: 'backend', icon: '☕', isCode: true, lang: 'java' },
      { id: 'reactFrontend', name: 'App.jsx', category: 'frontend', icon: '⚛️', isCode: true, lang: 'jsx' },
      { id: 'deploymentGuide', name: 'docker-compose.yml', category: 'devops', icon: '🐳', isCode: true, lang: 'yaml' }
    ];

    const categories = [
      { id: 'architecture', name: 'Architecture & DB', icon: '📐' },
      { id: 'backend', name: 'Backend Code', icon: '☕' },
      { id: 'frontend', name: 'Frontend App', icon: '⚛️' },
      { id: 'devops', name: 'DevOps & Deploy', icon: '🐳' }
    ];

    const availableFiles = projectFiles.filter(f => parsedProject[f.id]);
    const currentFileObj = availableFiles.find(f => f.id === activeProjectFile) || availableFiles[0];
    const currentContent = currentFileObj ? parsedProject[currentFileObj.id] : '';

    return (
      <div className="space-y-4 w-full">
        {parsedProject.intro && (
          <div className="text-xs text-neutral-300 leading-relaxed bg-neutral-900/40 p-4 rounded-xl border border-neutral-850">
            <MarkdownRenderer text={parsedProject.intro} />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 border border-neutral-800 rounded-2xl overflow-hidden min-h-[460px] bg-neutral-950 font-sans shadow-2xl">
          {/* Left Sidebar: Folder Explorer */}
          <div className="md:col-span-4 border-r border-neutral-900 bg-neutral-950/60 flex flex-col min-h-[460px] max-h-[600px] overflow-y-auto">
            <div className="px-4 py-3 border-b border-neutral-900 bg-neutral-900/30 flex items-center space-x-2">
              <FolderTree size={14} className="text-indigo-400" />
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">
                Project Explorer
              </span>
            </div>
            
            <div className="p-2 space-y-3">
              {categories.map(cat => {
                const catFiles = availableFiles.filter(f => f.category === cat.id);
                if (catFiles.length === 0) return null;
                return (
                  <div key={cat.id} className="space-y-1">
                    <div className="px-2.5 py-1 flex items-center space-x-2 text-[9px] font-black text-neutral-500 uppercase tracking-wider">
                      <span>{cat.icon}</span>
                      <span>{cat.name}</span>
                    </div>
                    <div className="space-y-0.5 pl-1.5">
                      {catFiles.map(file => {
                        const isActive = activeProjectFile === file.id;
                        const exploredKey = `${messageIndex}_${file.id}`;
                        const isExplored = exploredFiles && exploredFiles[exploredKey];
                        return (
                          <button
                            key={file.id}
                            type="button"
                            onClick={() => {
                              setActiveProjectFile(file.id);
                              if (onExploreFile) {
                                onExploreFile(file.id);
                              }
                            }}
                            className={`
                              w-full text-left px-3 py-1.5 rounded-lg flex items-center justify-between font-mono text-[11px] transition-all
                              ${isActive 
                                ? 'bg-indigo-600/15 text-indigo-300 border-l-2 border-indigo-500 font-bold' 
                                : 'text-neutral-400 hover:bg-neutral-900/40 hover:text-neutral-200'}
                            `}
                          >
                            <span className="flex items-center space-x-2 truncate">
                              <span>{file.icon}</span>
                              <span className="truncate">{file.name}</span>
                            </span>
                            {!isExplored && (
                              <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 animate-pulse">
                                +10 XP
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Pane: Code/Doc Viewer */}
          <div className="md:col-span-8 bg-neutral-950 flex flex-col min-h-[460px] max-h-[600px] overflow-y-auto">
            {currentFileObj && (
              <>
                <div className="px-4 py-2 border-b border-neutral-900 bg-neutral-900/10 flex items-center justify-between text-[11px] font-mono text-neutral-400">
                  <div className="flex items-center space-x-2 bg-neutral-950 px-3 py-1.5 border-t border-indigo-500 border-x border-neutral-900 rounded-t-md text-neutral-200 font-bold">
                    <span>{currentFileObj.icon}</span>
                    <span>{currentFileObj.name}</span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        const codeMatch = currentContent.match(/```(?:java|properties|sql|jsx|yaml)?\n([\s\S]*?)\n```/);
                        const cleanCode = codeMatch ? codeMatch[1] : currentContent;
                        navigator.clipboard.writeText(cleanCode);
                        alert('Copied to clipboard!');
                      }}
                      className="px-2 py-1 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white rounded border border-neutral-800 text-[10px] transition-all"
                    >
                      Copy
                    </button>
                    {currentFileObj.isCode && (
                      <button
                        type="button"
                        onClick={() => {
                          const codeMatch = currentContent.match(/```(?:java|properties|sql|jsx|yaml)?\n([\s\S]*?)\n```/);
                          const cleanCode = codeMatch ? codeMatch[1] : currentContent;
                          onLoadCodeInSandbox(cleanCode);
                        }}
                        className="px-2 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-[10px] font-bold transition-all flex items-center space-x-1"
                      >
                        <Zap size={10} />
                        <span>Load in Sandbox</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-4 flex-1 overflow-auto bg-black/10">
                  <MarkdownRenderer text={currentContent.includes('```') ? currentContent : `\`\`\`${currentFileObj.lang || 'java'}\n${currentContent}\n\`\`\``} />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (parsedDebug) {
    return (
      <div className="space-y-4 w-full">
        {parsedDebug.intro && (
          <div className="pb-3 border-b border-neutral-800 text-xs font-semibold text-white tracking-wide">
            {parsedDebug.intro}
          </div>
        )}

        {/* Root Cause Card */}
        {parsedDebug.rootCause && (
          <div className="border border-red-500/30 rounded-xl overflow-hidden bg-red-950/10 shadow-lg shadow-red-950/10">
            <div className="bg-red-500/15 border-b border-red-500/20 px-4 py-2.5 flex items-center space-x-2 text-xs font-bold text-red-400">
              <AlertTriangle size={14} className="animate-pulse" />
              <span>ROOT CAUSE DIAGNOSED</span>
            </div>
            <div className="p-4 text-xs font-mono text-neutral-200 whitespace-pre-wrap leading-relaxed select-text bg-black/40">
              {parsedDebug.rootCause}
            </div>
          </div>
        )}

        {/* Why & How to Fix Tabs */}
        {(parsedDebug.whyItHappened || parsedDebug.howToFix) && (
          <div className="border border-neutral-800 rounded-xl overflow-hidden bg-neutral-950/40">
            <div className="flex border-b border-neutral-900 bg-neutral-900/30 text-xs font-bold text-neutral-400">
              {parsedDebug.whyItHappened && (
                <button
                  type="button"
                  onClick={() => setDebugTab('why')}
                  className={`px-4 py-2.5 flex-1 border-r border-neutral-900 transition-all ${debugTab === 'why' ? 'bg-neutral-900/80 text-white shadow-inner' : 'hover:bg-neutral-900/30'}`}
                >
                  Why it happened
                </button>
              )}
              {parsedDebug.howToFix && (
                <button
                  type="button"
                  onClick={() => setDebugTab('fix')}
                  className={`px-4 py-2.5 flex-1 transition-all ${debugTab === 'fix' ? 'bg-neutral-900/80 text-white shadow-inner' : 'hover:bg-neutral-900/30'}`}
                >
                  How to fix
                </button>
              )}
            </div>
            <div className="p-4 bg-neutral-950/20">
              {debugTab === 'why' && parsedDebug.whyItHappened && (
                <MarkdownRenderer text={parsedDebug.whyItHappened} />
              )}
              {debugTab === 'fix' && parsedDebug.howToFix && (
                <MarkdownRenderer text={parsedDebug.howToFix} />
              )}
            </div>
          </div>
        )}

        {/* Corrected Code Card */}
        {parsedDebug.correctedCode && (
          <div className="border border-emerald-500/20 rounded-xl overflow-hidden bg-neutral-950">
            <div className="flex items-center justify-between px-4 py-2 border-b border-neutral-900 bg-neutral-900/40 text-[10px] text-neutral-400 font-bold font-mono">
              <span className="flex items-center space-x-1.5 text-emerald-400">
                <Terminal size={12} />
                <span>CORRECTED IMPLEMENTATION</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  const codeMatch = parsedDebug.correctedCode.match(/```(?:java|properties)?\n([\s\S]*?)\n```/);
                  const cleanCode = codeMatch ? codeMatch[1] : parsedDebug.correctedCode;
                  navigator.clipboard.writeText(cleanCode);
                  alert('Copied corrected code to clipboard!');
                }}
                className="hover:text-white transition-colors"
              >
                Copy
              </button>
            </div>
            <div className="p-4 overflow-x-auto text-[11px] text-emerald-400 font-mono leading-normal bg-black/30">
              <MarkdownRenderer text={parsedDebug.correctedCode.includes('```') ? parsedDebug.correctedCode : `\`\`\`java\n${parsedDebug.correctedCode}\n\`\`\``} />
            </div>
            <div className="px-4 py-2.5 border-t border-neutral-900 bg-neutral-900/20 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const codeMatch = parsedDebug.correctedCode.match(/```(?:java|properties)?\n([\s\S]*?)\n```/);
                  const cleanCode = codeMatch ? codeMatch[1] : parsedDebug.correctedCode;
                  onLoadCodeInSandbox(cleanCode);
                }}
                className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-500 hover:to-emerald-500 text-white text-[10px] font-bold rounded-lg transition-all flex items-center space-x-1.5 shadow-md shadow-emerald-950/20 animate-pulse"
              >
                <Zap size={10} />
                <span>Load in Sandbox</span>
              </button>
            </div>
          </div>
        )}

        {/* Best Practices & Prevention Accordion */}
        {(parsedDebug.bestPractices || parsedDebug.preventionTips) && (
          <div className="border border-neutral-800 rounded-xl overflow-hidden bg-neutral-950/40">
            <button
              type="button"
              onClick={handleToggleBestPractices}
              className={`w-full px-4 py-3 flex items-center justify-between text-left transition-all ${showBestPractices ? 'bg-neutral-900/60' : 'hover:bg-neutral-900/20'}`}
            >
              <div className="flex items-center space-x-3">
                <div className="w-6 h-6 rounded-lg flex items-center justify-center border border-indigo-500/20 text-indigo-400 bg-indigo-500/10">
                  <CheckCircle2 size={12} />
                </div>
                <span className="text-xs font-extrabold text-white tracking-tight">Best Practices & Prevention Tips</span>
                {!xpAwarded && (
                  <span className="text-[9px] px-2 py-0.5 bg-indigo-500/15 border border-indigo-500/20 text-indigo-400 rounded-full font-bold">
                    +15 XP
                  </span>
                )}
              </div>
              {showBestPractices ? <ChevronUp size={16} className="text-neutral-500" /> : <ChevronDown size={16} className="text-neutral-500" />}
            </button>
            
            {showBestPractices && (
              <div className="p-4 border-t border-neutral-900 bg-neutral-950/20 space-y-4 animate-fadeIn">
                {parsedDebug.bestPractices && (
                  <div>
                    <h5 className="text-[10px] font-bold text-neutral-400 mb-2 uppercase tracking-wider">Best Practices</h5>
                    <MarkdownRenderer text={parsedDebug.bestPractices} />
                  </div>
                )}
                {parsedDebug.preventionTips && (
                  <div className={parsedDebug.bestPractices ? "pt-3 border-t border-neutral-900/60" : ""}>
                    <h5 className="text-[10px] font-bold text-neutral-400 mb-2 uppercase tracking-wider">Prevention Tips</h5>
                    <MarkdownRenderer text={parsedDebug.preventionTips} />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Similar Errors Card */}
        {parsedDebug.similarErrors && (
          <div className="border border-neutral-800/60 rounded-xl p-4 bg-neutral-950/20">
            <h5 className="text-[10px] font-bold text-neutral-400 mb-2 uppercase tracking-wider">Similar Errors</h5>
            <div className="text-neutral-300">
              <MarkdownRenderer text={parsedDebug.similarErrors} />
            </div>
          </div>
        )}
      </div>
    );
  }

  if (!parsed) {
    return <MarkdownRenderer text={text} />;
  }

  const sectionsList = [
    { id: 'beginner', title: '1. Beginner Explanation', icon: BookOpen, color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
    { id: 'intermediate', title: '2. Intermediate Explanation', icon: BookOpen, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' },
    { id: 'advanced', title: '3. Advanced Explanation', icon: Terminal, color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' },
    { id: 'analogy', title: '4. Real World Analogy', icon: Bot, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
    { id: 'code', title: '5. Code Example', icon: Terminal, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
    { id: 'mistakes', title: '6. Common Mistakes', icon: AlertTriangle, color: 'text-red-400 bg-red-500/10 border-red-500/20' },
    { id: 'practices', title: '7. Best Practices', icon: CheckCircle2, color: 'text-teal-400 bg-teal-500/10 border-teal-500/20' },
    { id: 'interview', title: '8. Interview Q&As', icon: HelpCircle, color: 'text-sky-400 bg-sky-500/10 border-sky-500/20' },
    { id: 'quiz', title: '9. Interactive Quiz', icon: Trophy, color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20', isInteractive: true },
    { id: 'assignment', title: '10. Coding Assignment', icon: FileEdit, color: 'text-violet-400 bg-violet-500/10 border-violet-500/20', isInteractive: true },
    { id: 'game', title: '11. Game for learning', icon: Gamepad2, color: 'text-pink-400 bg-pink-500/10 border-pink-500/20', isInteractive: true }
  ];

  return (
    <div className="space-y-4">
      {parsed.intro && (
        <div className="pb-3 border-b border-neutral-800 text-xs font-semibold text-white tracking-wide">
          {parsed.intro}
        </div>
      )}

      <div className="space-y-2">
        {sectionsList.map(sec => {
          if (!parsed[sec.id]) return null;
          const Icon = sec.icon;
          const isOpen = openSections[sec.id];

          return (
            <div key={sec.id} className="border border-neutral-800 rounded-xl overflow-hidden bg-neutral-950/40">
              <button
                type="button"
                onClick={() => toggleSection(sec.id)}
                className={`
                  w-full px-4 py-3 flex items-center justify-between text-left transition-all
                  ${isOpen ? 'bg-neutral-900/60' : 'hover:bg-neutral-900/20'}
                `}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center border ${sec.color}`}>
                    <Icon size={12} />
                  </div>
                  <span className="text-xs font-extrabold text-white tracking-tight">{sec.title}</span>
                  {sec.isInteractive && (
                    <span className="text-[9px] px-2 py-0.5 bg-indigo-500/15 border border-indigo-500/20 text-indigo-400 rounded-full font-bold">
                      Interactive
                    </span>
                  )}
                </div>
                {isOpen ? <ChevronUp size={16} className="text-neutral-500" /> : <ChevronDown size={16} className="text-neutral-500" />}
              </button>

              {isOpen && (
                <div className="p-4 border-t border-neutral-900 bg-neutral-950/20 animate-fadeIn">
                  
                  {/* Custom renderers for specific sections */}
                  {sec.id === 'code' && (
                    <div className="space-y-3">
                      <MarkdownRenderer text={parsed[sec.id]} />
                      <div className="flex justify-end pt-2 border-t border-neutral-900">
                        <button
                          type="button"
                          onClick={() => {
                            // Extract clean code block from markdown
                            const codeMatch = parsed[sec.id].match(/```java\n([\s\S]*?)\n```/);
                            const cleanCode = codeMatch ? codeMatch[1] : parsed[sec.id];
                            onLoadCodeInSandbox(cleanCode);
                          }}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold rounded-lg transition-all flex items-center space-x-1.5"
                        >
                          <Zap size={10} />
                          <span>Load in Sandbox</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {sec.id === 'quiz' && (() => {
                    const quiz = parseQuizMarkup(parsed[sec.id]);
                    if (!quiz || !Object.keys(quiz.options).length) {
                      return <MarkdownRenderer text={parsed[sec.id]} />;
                    }
                    return (
                      <div className="space-y-4">
                        <p className="text-xs font-bold text-white mb-2">{quiz.question}</p>
                        <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 text-xs">
                          {Object.keys(quiz.options).map(key => {
                            const isChosen = quizState?.chosen === key;
                            const isCorrect = key === quiz.correct;
                            return (
                              <button
                                key={key}
                                type="button"
                                disabled={!!quizState}
                                onClick={() => onSelectQuizOption(key, quiz.correct, quiz.explanation)}
                                className={`
                                  w-full text-left px-3 py-2.5 rounded-xl border flex items-start space-x-2 transition-all
                                  ${quizState 
                                    ? isCorrect 
                                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                                      : isChosen 
                                        ? 'bg-red-500/10 border-red-500/30 text-red-400' 
                                        : 'bg-neutral-950/40 border-neutral-900 text-neutral-500 opacity-60'
                                    : 'bg-neutral-950/60 border-neutral-850 text-neutral-350 hover:bg-neutral-900/60 hover:text-white'
                                  }
                                `}
                              >
                                <span className={`w-5 h-5 rounded flex items-center justify-center font-bold text-[10px] border ${quizState ? isCorrect ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400' : 'bg-neutral-900 border-neutral-800'}`}>
                                  {key}
                                </span>
                                <span className="flex-1 mt-0.5">{quiz.options[key]}</span>
                              </button>
                            );
                          })}
                        </div>
                        {quizState?.showFeedback && (
                          <div className={`p-4 rounded-xl border mt-3 text-xxs leading-relaxed animate-fadeIn ${quizState.isCorrect ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-300' : 'bg-red-500/5 border-red-500/20 text-red-300'}`}>
                            <div className="font-bold flex items-center space-x-1.5 mb-1 text-xs">
                              {quizState.isCorrect ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                              <span>{quizState.isCorrect ? 'Correct! (+50 XP)' : 'Incorrect! Try checking details below:'}</span>
                            </div>
                            <p className="mt-2 text-neutral-400">
                              <strong>Explanation:</strong> {quiz.explanation}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {sec.id === 'game' && (() => {
                    const game = parseGameMarkup(parsed[sec.id]);
                    if (!game || !Object.keys(game.options).length) {
                      return <MarkdownRenderer text={parsed[sec.id]} />;
                    }
                    return (
                      <div className="space-y-4">
                        <div className="flex items-center space-x-2 text-pink-400 mb-1">
                          <Gamepad2 size={16} />
                          <span className="text-xs font-bold uppercase tracking-wider">Scenario Simulation</span>
                        </div>
                        <p className="text-xs text-neutral-200 leading-relaxed font-medium bg-neutral-950 p-4 rounded-xl border border-neutral-900 mb-3">
                          {game.scenario}
                        </p>
                        <div className="space-y-2 text-xs">
                          {Object.keys(game.options).map(key => {
                            const isChosen = gameState?.chosen === key;
                            const isCorrect = key === game.correct;
                            return (
                              <button
                                key={key}
                                type="button"
                                disabled={!!gameState}
                                onClick={() => onSelectGameOption(key, game.correct, game.explanation)}
                                className={`
                                  w-full text-left px-4 py-3 rounded-xl border flex items-start space-x-3 transition-all
                                  ${gameState 
                                    ? isCorrect 
                                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-bold' 
                                      : isChosen 
                                        ? 'bg-red-500/10 border-red-500/30 text-red-400' 
                                        : 'bg-neutral-950/40 border-neutral-900 text-neutral-500 opacity-60'
                                    : 'bg-neutral-950/60 border-neutral-850 text-neutral-350 hover:bg-neutral-900/60 hover:text-white'
                                  }
                                `}
                              >
                                <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-[10px] border ${gameState ? isCorrect ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400' : 'bg-neutral-900 border-neutral-800'}`}>
                                  {key}
                                </span>
                                <span className="flex-1 mt-0.5 leading-relaxed">{game.options[key]}</span>
                              </button>
                            );
                          })}
                        </div>
                        {gameState?.showFeedback && (
                          <div className={`p-4 rounded-xl border mt-3 text-xxs leading-relaxed animate-fadeIn ${gameState.isCorrect ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-300' : 'bg-red-500/5 border-red-500/20 text-red-300'}`}>
                            <div className="font-bold flex items-center space-x-1.5 mb-1 text-xs">
                              {gameState.isCorrect ? <Sparkles size={14} className="text-pink-400 animate-pulse" /> : <XCircle size={14} />}
                              <span>{gameState.isCorrect ? 'Scenario Mastered! (+75 XP)' : 'Architecture Check Failed! Try reading explanation:'}</span>
                            </div>
                            <p className="mt-2 text-neutral-400">
                              <strong>Architect Evaluation:</strong> {game.explanation}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {sec.id === 'assignment' && (
                    <div className="space-y-4">
                      <MarkdownRenderer text={parsed[sec.id]} />
                      <div className="pt-3 border-t border-neutral-900 flex justify-end">
                        <button
                          type="button"
                          disabled={assignmentAccepted}
                          onClick={onAcceptAssignment}
                          className={`
                            px-4 py-2 text-xs font-bold rounded-xl transition-all shadow-md
                            ${assignmentAccepted 
                              ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 cursor-default' 
                              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/15'}
                          `}
                        >
                          {assignmentAccepted ? 'Assignment Accepted (+25 XP)' : 'Accept Challenge'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Standard text elements rendering */}
                  {sec.id !== 'code' && sec.id !== 'quiz' && sec.id !== 'game' && sec.id !== 'assignment' && (
                    <MarkdownRenderer text={parsed[sec.id]} />
                  )}

                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
