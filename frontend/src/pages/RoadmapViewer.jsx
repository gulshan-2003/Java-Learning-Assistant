import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import SidebarLayout from '../components/SidebarLayout';
import Mermaid from '../components/Mermaid';
import { 
  CheckCircle2, 
  HelpCircle, 
  Code2, 
  BookOpen, 
  FileEdit, 
  ChevronRight,
  Play,
  Copy,
  Save,
  Award,
  Trophy
} from 'lucide-react';

export default function RoadmapViewer() {
  const { syllabusType } = useParams(); // 'java' or 'springboot'
  const navigate = useNavigate();
  const [topics, setTopics] = useState([]);
  const [progress, setProgress] = useState({});
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [activeTab, setActiveTab] = useState('learn'); // 'learn', 'code', 'quiz', 'notes', 'assignments'
  const [loading, setLoading] = useState(true);

  // Quiz States
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  // Notes States
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteMessage, setNoteMessage] = useState('');

  // Certificate Eligibility
  const [certCode, setCertCode] = useState(null);

  useEffect(() => {
    const loadRoadmap = async () => {
      setLoading(true);
      try {
        const data = await api.roadmap.get(syllabusType);
        const progressData = await api.roadmap.getProgress(syllabusType);
        setTopics(data);
        setProgress(progressData);
        if (data.length > 0) {
          setSelectedTopic(data[0]);
        }
        checkCertEligibility();
      } catch (err) {
        console.error("Error loading roadmap:", err);
      } finally {
        setLoading(false);
      }
    };

    loadRoadmap();
  }, [syllabusType]);

  // Load Quiz & Notes whenever selectedTopic changes
  useEffect(() => {
    if (!selectedTopic) return;
    
    // Reset States
    setQuizResult(null);
    setQuizAnswers({});
    setNoteMessage('');
    setActiveTab('learn');

    const loadTopicDetails = async () => {
      try {
        // Load questions
        const questions = await api.quiz.getQuestions(selectedTopic.id);
        setQuizQuestions(questions);

        // Load Note
        const noteData = await api.notes.get(selectedTopic.id);
        setNoteContent(noteData.contentMarkdown || '');
      } catch (e) {
        console.error("Error loading topic details:", e);
      }
    };

    loadTopicDetails();
  }, [selectedTopic]);

  const checkCertEligibility = async () => {
    try {
      const certData = await api.roadmap.getCertificate(syllabusType);
      if (certData.eligible) {
        setCertCode(certData.certificateCode);
      } else {
        setCertCode(null);
      }
    } catch (e) {}
  };

  const handleStatusChange = async (status) => {
    if (!selectedTopic) return;
    try {
      await api.roadmap.updateProgress(selectedTopic.id, status);
      setProgress(prev => ({ ...prev, [selectedTopic.id]: status }));
      checkCertEligibility();
    } catch (err) {
      alert("Failed to update progress: " + err.message);
    }
  };

  const handleQuizAnswer = (questionId, option) => {
    setQuizAnswers(prev => ({ ...prev, [questionId]: option }));
  };

  const handleQuizSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTopic) return;
    setSubmittingQuiz(true);
    try {
      const result = await api.quiz.submit(selectedTopic.id, quizAnswers);
      setQuizResult(result);
      if (result.passed) {
        handleStatusChange('COMPLETED');
      }
    } catch (err) {
      alert("Quiz submission failed: " + err.message);
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleSaveNote = async () => {
    if (!selectedTopic) return;
    setSavingNote(true);
    setNoteMessage('');
    try {
      await api.notes.save(selectedTopic.id, selectedTopic.title + " Notes", noteContent);
      setNoteMessage('Notes saved successfully!');
      setTimeout(() => setNoteMessage(''), 3000);
    } catch (err) {
      setNoteMessage('Error saving notes: ' + err.message);
    } finally {
      setSavingNote(false);
    }
  };

  const loadInPlayground = () => {
    if (!selectedTopic) return;
    localStorage.setItem('sandbox_code', selectedTopic.codeExample);
    navigate('/playground');
  };

  const parseJsonList = (jsonStr) => {
    try {
      return JSON.parse(jsonStr || '[]');
    } catch (e) {
      return [];
    }
  };

  const parseJsonObject = (jsonStr) => {
    try {
      return JSON.parse(jsonStr || '{}');
    } catch (e) {
      return {};
    }
  };

  if (loading) {
    return (
      <SidebarLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-12 h-12 rounded-full border-t-2 border-indigo-500 animate-spin"></div>
        </div>
      </SidebarLayout>
    );
  }

  const interviewQAs = parseJsonList(selectedTopic?.interviewQuestions);
  const practiceExs = parseJsonList(selectedTopic?.practiceExercises);
  const assignmentTasks = parseJsonList(selectedTopic?.assignments);

  const completedCount = topics.filter(t => progress[t.id] === 'COMPLETED').length;
  const totalCount = topics.length;
  const completionPercentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <SidebarLayout>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left column: Topic index */}
        <div className="lg:col-span-4 space-y-4">
          <div className="glass-card rounded-2xl p-4 border border-neutral-800">
            <h2 className="font-extrabold text-lg text-white mb-3 px-2 flex items-center justify-between">
              <span>Syllabus Checklist</span>
              {certCode && (
                <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 flex items-center space-x-1 animate-pulse">
                  <Award size={12} />
                  <span>Certified</span>
                </span>
              )}
            </h2>
            
            {/* Visual Progress Bar */}
            <div className="mb-5 px-2">
              <div className="flex justify-between items-center text-xs text-neutral-400 mb-1.5 font-bold">
                <span>Overall Completion</span>
                <span className="text-indigo-400">{completionPercentage}%</span>
              </div>
              <div className="w-full bg-neutral-950 border border-neutral-900 rounded-full h-2 overflow-hidden shadow-inner">
                <div 
                  className="bg-gradient-to-r from-indigo-500 via-indigo-400 to-emerald-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${completionPercentage}%` }}
                ></div>
              </div>
            </div>
            
            <div className="space-y-1 max-h-[70vh] overflow-y-auto pr-1">
              {topics.map((t, index) => {
                const isSelected = selectedTopic?.id === t.id;
                const status = progress[t.id] || 'NOT_STARTED';
                return (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTopic(t)}
                    className={`
                      w-full text-left px-3 py-3 rounded-xl flex items-center justify-between transition-all border
                      ${isSelected 
                        ? 'bg-indigo-600/15 border-indigo-500/30 text-white font-medium shadow-inner' 
                        : 'bg-transparent border-transparent text-neutral-400 hover:bg-neutral-900/50 hover:text-white'}
                    `}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <span className="text-xs font-semibold px-2 py-0.5 bg-neutral-900 border border-neutral-800 text-neutral-400 rounded-md">
                        {t.level}
                      </span>
                      <span className="text-sm truncate pr-2">{t.title}</span>
                    </div>
                    {status === 'COMPLETED' ? (
                      <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
                    ) : status === 'IN_PROGRESS' ? (
                      <div className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0 animate-pulse"></div>
                    ) : (
                      <div className="w-2.5 h-2.5 rounded-full border border-neutral-600 flex-shrink-0"></div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          
          {/* Certificate unlock alert */}
          {certCode && (
            <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/40 to-teal-950/40 border border-emerald-500/20 flex flex-col items-center text-center space-y-3">
              <Award size={36} className="text-emerald-400" />
              <div>
                <h4 className="text-sm font-bold text-white">Course Completed!</h4>
                <p className="text-xxs text-neutral-400 mt-1">Verifiable completion code generated successfully</p>
                <div className="mt-3 px-3 py-1.5 bg-neutral-950 border border-neutral-800 text-xs font-mono text-emerald-400 rounded-lg select-all">
                  {certCode}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right column: Active Syllabus Detail Pane */}
        {selectedTopic && (
          <div className="lg:col-span-8 space-y-6">
            <div className="glass-card rounded-3xl border border-neutral-800 p-6 md:p-8 space-y-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full filter blur-2xl pointer-events-none"></div>
              
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-800">
                <div>
                  <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">
                    Level {selectedTopic.level}
                  </span>
                  <h1 className="text-2xl font-extrabold text-white tracking-tight mt-1">
                    {selectedTopic.title}
                  </h1>
                </div>

                {/* Progress selectors */}
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleStatusChange('IN_PROGRESS')}
                    className={`
                      px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border
                      ${progress[selectedTopic.id] === 'IN_PROGRESS'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'}
                    `}
                  >
                    In Progress
                  </button>
                  <button
                    onClick={() => handleStatusChange('COMPLETED')}
                    className={`
                      px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border
                      ${progress[selectedTopic.id] === 'COMPLETED'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'}
                    `}
                  >
                    Completed
                  </button>
                </div>
              </div>

              {/* Tabs Panel */}
              <div className="flex border-b border-neutral-900 overflow-x-auto gap-2 pb-2">
                {[
                  { id: 'learn', name: 'Learn', icon: BookOpen },
                  { id: 'code', name: 'Code Sandbox', icon: Code2 },
                  { id: 'quiz', name: 'Quiz', icon: HelpCircle },
                  { id: 'project', name: 'Mini Project', icon: Trophy },
                  { id: 'notes', name: 'My Notes', icon: FileEdit },
                ].map(tab => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`
                        flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap border
                        ${isActive 
                          ? 'bg-indigo-600/10 border-indigo-500/20 text-white' 
                          : 'bg-transparent border-transparent text-neutral-400 hover:text-neutral-200'}
                      `}
                    >
                      <Icon size={14} />
                      <span>{tab.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tab Contents */}
              <div className="space-y-6 min-h-[40vh]">
                
                {/* Mini Project Tab */}
                {activeTab === 'project' && (() => {
                  const miniProj = parseJsonObject(selectedTopic?.miniProject);
                  return (
                    <div className="space-y-6 animate-fadeIn">
                      <div className="p-6 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-4">
                        <div className="flex items-center space-x-3 text-indigo-400">
                          <Trophy size={24} className="animate-bounce" />
                          <h3 className="text-lg font-bold text-white">
                            {miniProj.title || 'Mini Project Assignment'}
                          </h3>
                        </div>
                        <p className="text-sm text-neutral-300 leading-relaxed">
                          {miniProj.description || 'Build a custom application applying the concepts learned in this phase.'}
                        </p>
                        
                        <div className="pt-4 border-t border-neutral-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-center space-x-2 text-xxs text-neutral-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            <span>Hands-on practice builds deep mastery.</span>
                          </div>
                          <button
                            onClick={() => {
                              alert("Mini Project marked as started! Build it in your IDE and test it locally.");
                              handleStatusChange('IN_PROGRESS');
                            }}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 active:scale-95"
                          >
                            Start Project
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Learn Tab */}
                {activeTab === 'learn' && (
                  <div className="space-y-6 animate-fadeIn">
                    <div className="space-y-4">
                      <h3 className="text-lg font-bold text-white">Theory</h3>
                      <p className="text-neutral-300 leading-relaxed text-sm">
                        {selectedTopic.explanation}
                      </p>
                    </div>

                    {selectedTopic.realWorldExample && (
                      <div className="p-5 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-2">
                        <h4 className="text-sm font-bold text-indigo-300">Visual Analogy</h4>
                        <p className="text-xs text-neutral-400 leading-relaxed">
                          {selectedTopic.realWorldExample}
                        </p>
                      </div>
                    )}

                    {selectedTopic.flowDiagram && (
                      <div className="space-y-3">
                        <h4 className="text-sm font-bold text-white">Flow Diagram</h4>
                        <Mermaid chart={selectedTopic.flowDiagram} />
                      </div>
                    )}
                  </div>
                )}

                {/* Code Tab */}
                {activeTab === 'code' && (
                  <div className="space-y-4 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-neutral-400">Main.java Example</span>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(selectedTopic.codeExample);
                            alert("Code copied to clipboard!");
                          }}
                          className="p-2 bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white rounded-lg transition-colors border border-neutral-800"
                          title="Copy Code"
                        >
                          <Copy size={16} />
                        </button>
                        <button
                          onClick={loadInPlayground}
                          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-all flex items-center space-x-1.5"
                        >
                          <Play size={14} />
                          <span>Load in Playground</span>
                        </button>
                      </div>
                    </div>

                    <pre className="p-5 bg-neutral-950 border border-neutral-900 text-sm font-mono text-emerald-400 rounded-xl overflow-x-auto leading-relaxed">
                      {selectedTopic.codeExample}
                    </pre>
                  </div>
                )}

                {/* Quiz Tab */}
                {activeTab === 'quiz' && (
                  <div className="space-y-6 animate-fadeIn">
                    {quizQuestions.length === 0 ? (
                      <div className="p-6 rounded-xl bg-neutral-900/40 text-center text-neutral-500 text-xs border border-neutral-900">
                        No quiz questions available for this level.
                      </div>
                    ) : quizResult ? (
                      // Quiz graded result view
                      <div className="space-y-6">
                        <div className="p-6 rounded-2xl bg-neutral-900 border border-neutral-800 text-center space-y-3">
                          <Trophy size={40} className={`mx-auto ${quizResult.passed ? 'text-emerald-400' : 'text-amber-500'}`} />
                          <div>
                            <h3 className="font-extrabold text-lg text-white">
                              {quizResult.passed ? 'Congratulations, you passed!' : 'Keep learning, try again!'}
                            </h3>
                            <p className="text-sm text-neutral-400 mt-1">
                              Your Score: <span className="font-bold text-white">{quizResult.score} / {quizResult.maxScore}</span> ({quizResult.percentage}%)
                            </p>
                          </div>
                          <button
                            onClick={() => setQuizResult(null)}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl"
                          >
                            Retake Quiz
                          </button>
                        </div>

                        {/* Breakdown */}
                        <div className="space-y-4">
                          <h4 className="text-sm font-bold text-white">Answer Details</h4>
                          {quizResult.questionResults.map((q, idx) => (
                            <div 
                              key={idx} 
                              className={`p-4 rounded-xl border ${q.isCorrect ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-red-500/5 border-red-500/20'}`}
                            >
                              <p className="text-xs font-bold text-white mb-2">Q{idx+1}: {q.questionText}</p>
                              <div className="text-xxs space-y-1 text-neutral-400">
                                <p>Correct Answer: <span className="text-emerald-400 font-semibold">{q.correctOption}</span></p>
                                <p>Your Selection: <span className={q.isCorrect ? 'text-emerald-400' : 'text-red-400'}>{q.chosenOption || 'None'}</span></p>
                              </div>
                              {q.explanation && (
                                <p className="text-xxs text-neutral-500 mt-3 border-t border-neutral-800/40 pt-2 leading-relaxed">
                                  <strong>Explanation:</strong> {q.explanation}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      // Quiz questions rendering form
                      <form onSubmit={handleQuizSubmit} className="space-y-6">
                        {quizQuestions.map((q, idx) => (
                          <div key={q.id} className="space-y-3 p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800">
                            <h4 className="text-sm font-bold text-white">
                              Q{idx + 1}: {q.questionText}
                            </h4>
                            <div className="grid gap-2 text-xs">
                              {['A', 'B', 'C', 'D'].map(opt => {
                                const optionText = q[`option${opt}`];
                                const isSelected = quizAnswers[q.id] === opt;
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => handleQuizAnswer(q.id, opt)}
                                    className={`
                                      w-full text-left px-4 py-3 rounded-xl transition-all border flex items-center space-x-3
                                      ${isSelected 
                                        ? 'bg-indigo-600/15 border-indigo-500/30 text-white font-medium' 
                                        : 'bg-neutral-950/60 border-neutral-800 text-neutral-400 hover:bg-neutral-900/60 hover:text-white'}
                                    `}
                                  >
                                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xxs border ${isSelected ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-400' : 'bg-neutral-900 border-neutral-800'}`}>
                                      {opt}
                                    </span>
                                    <span>{optionText}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                        <button
                          type="submit"
                          disabled={submittingQuiz}
                          className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-emerald-600 text-white font-bold rounded-xl disabled:opacity-50"
                        >
                          {submittingQuiz ? 'Evaluating Answers...' : 'Submit Answers'}
                        </button>
                      </form>
                    )}
                  </div>
                )}

                {/* Notes Tab */}
                {activeTab === 'notes' && (
                  <div className="space-y-4 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-neutral-400">Personal Study Notebook</span>
                      <button
                        onClick={handleSaveNote}
                        disabled={savingNote}
                        className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-all flex items-center space-x-1.5"
                      >
                        <Save size={14} />
                        <span>{savingNote ? 'Saving...' : 'Save Notes'}</span>
                      </button>
                    </div>

                    {noteMessage && (
                      <div className="p-3 rounded-lg text-xs bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                        {noteMessage}
                      </div>
                    )}

                    <textarea
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder="Write your study notes here (Markdown format supported)..."
                      className="w-full h-64 p-4 bg-neutral-950 border border-neutral-900 rounded-xl outline-none focus:border-indigo-500 text-xs font-mono text-neutral-300 resize-y"
                    ></textarea>
                  </div>
                )}
              </div>

              {/* Accordion list for interview, practice exercises and assignments at the bottom of learn tab */}
              {activeTab === 'learn' && (
                <div className="pt-6 border-t border-neutral-800 space-y-6">
                  {/* Interview QAs */}
                  {interviewQAs.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-white flex items-center space-x-2">
                        <HelpCircle size={16} className="text-indigo-400" />
                        <span>Curated Interview Questions</span>
                      </h4>
                      <div className="space-y-2">
                        {interviewQAs.map((item, idx) => (
                          <details key={idx} className="group p-4 bg-neutral-900/60 border border-neutral-850 rounded-xl">
                            <summary className="list-none flex justify-between items-center cursor-pointer font-semibold text-xs text-white">
                              <span>{item.question}</span>
                              <ChevronRight size={14} className="text-neutral-500 group-open:rotate-90 transition-transform" />
                            </summary>
                            <p className="text-xxs text-neutral-400 mt-3 border-t border-neutral-800/60 pt-2 leading-relaxed">
                              {item.answer}
                            </p>
                          </details>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Practice Exercises & Assignments */}
                  <div className="grid gap-6 sm:grid-cols-2">
                    {practiceExs.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-sm font-bold text-white flex items-center space-x-2">
                          <Code2 size={16} className="text-emerald-400" />
                          <span>Coding Exercises</span>
                        </h4>
                        <ul className="list-disc pl-5 text-xs text-neutral-400 space-y-1.5 leading-relaxed">
                          {practiceExs.map((ex, idx) => <li key={idx}>{ex}</li>)}
                        </ul>
                      </div>
                    )}

                    {assignmentTasks.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-sm font-bold text-white flex items-center space-x-2">
                          <FileEdit size={16} className="text-indigo-400" />
                          <span>Practical Assignments</span>
                        </h4>
                        <ul className="list-disc pl-5 text-xs text-neutral-400 space-y-1.5 leading-relaxed">
                          {assignmentTasks.map((task, idx) => <li key={idx}>{task}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
