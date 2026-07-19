"use client";

import { useState, useEffect } from "react";
import { ArrowRight, Loader2, Sparkles, TrendingUp, CircleCheck, CircleAlert, RotateCcw, BrainCircuit, Code, Network, Users, Youtube, CheckCircle2, PlayCircle, Star, ArrowUpRight, Moon, Sun } from "lucide-react";

const STAGES = { ROLE: "role", QUESTIONS: "questions", LOADING_Q: "loading_q", LOADING_EVAL: "loading_eval", RESULTS: "results", ERROR: "error" };
const STORAGE_KEY = "skillcoach_session";
const THEME_KEY = "skillcoach_theme";

function GrowthRing({ score }) {
  const rings = [
    { r: 80, color: "rgba(139, 92, 246, 0.2)" },
    { r: 62, color: "rgba(139, 92, 246, 0.4)" },
    { r: 44, color: "rgba(139, 92, 246, 0.6)" },
  ];
  const circumference = 2 * Math.PI * 90;
  const filled = (score / 5) * circumference;

  let strokeColor = "#EF4444"; // danger
  if (score >= 3) strokeColor = "#F59E0B"; // warning
  if (score >= 4) strokeColor = "#10B981"; // success

  return (
    <div className="relative flex justify-center items-center">
      <div className="absolute inset-0 bg-primary-glow/20 blur-3xl rounded-full"></div>
      <svg viewBox="0 0 220 220" className="w-48 h-48 md:w-56 md:h-56 relative z-10 drop-shadow-2xl">
        {rings.map((ring, i) => (
          <circle key={i} cx="110" cy="110" r={ring.r} fill="none" stroke={ring.color} strokeWidth="1" />
        ))}
        <circle cx="110" cy="110" r="90" fill="none" stroke="rgba(139,92,246,0.15)" strokeWidth="12" />
        <circle
          cx="110"
          cy="110"
          r="90"
          fill="none"
          stroke={strokeColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          transform="rotate(-90 110 110)"
          className="transition-all duration-1000 ease-out"
        />
        <text x="110" y="102" textAnchor="middle" className="fill-paper" style={{ font: "600 46px Fraunces, serif" }}>
          {score}/5
        </text>
        <text x="110" y="128" textAnchor="middle" className="fill-muted" style={{ font: "500 12px Inter, sans-serif", letterSpacing: "0.15em" }}>
          RATING
        </text>
      </svg>
    </div>
  );
}

export default function Home() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [stage, setStage] = useState(STAGES.ROLE);
  const [role, setRole] = useState("");
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Load state from local storage on mount
  useEffect(() => {
    // Forcefully remove light mode if they got stuck in it
    document.documentElement.classList.remove("light");
    localStorage.removeItem(THEME_KEY);

    const saved = localStorage.getItem(STORAGE_KEY);
    
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.stage) setStage(parsed.stage);
        if (parsed.role) setRole(parsed.role);
        if (parsed.questions) setQuestions(parsed.questions);
        if (parsed.answers) setAnswers(parsed.answers);
        if (parsed.result) setResult(parsed.result);
      } catch (e) {
        console.error("Failed to parse local storage", e);
      }
    }
    setIsLoaded(true);
  }, []);

  // Save state to local storage when it changes
  useEffect(() => {
    if (isLoaded) {
      const stateToSave = { stage, role, questions, answers, result };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    }
  }, [stage, role, questions, answers, result, isLoaded]);

  async function handleStart(e) {
    e.preventDefault();
    if (!role.trim()) return;
    setStage(STAGES.LOADING_Q);
    setErrorMsg("");
    try {
      const res = await fetch("/api/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: role.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate questions.");
      
      const parsedQuestions = Array.isArray(data.questions) ? data.questions : [];
      setQuestions(parsedQuestions);
      setAnswers(new Array(parsedQuestions.length).fill(""));
      setStage(STAGES.QUESTIONS);
    } catch (err) {
      setErrorMsg(err.message);
      setStage(STAGES.ERROR);
    }
  }

  async function handleSubmitAnswers(e) {
    e.preventDefault();
    setStage(STAGES.LOADING_EVAL);
    setErrorMsg("");
    try {
      const qaPairs = questions.map((q, i) => ({ question: q, answer: answers[i] }));
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, qaPairs }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to evaluate answers.");
      setResult(data);
      setStage(STAGES.RESULTS);
    } catch (err) {
      setErrorMsg(err.message);
      setStage(STAGES.ERROR);
    }
  }

  function handleRestart() {
    setStage(STAGES.ROLE);
    setRole("");
    setQuestions([]);
    setAnswers([]);
    setResult(null);
    setErrorMsg("");
    localStorage.removeItem(STORAGE_KEY);
  }

  const getQuestionIcon = (text) => {
    if (text.includes("Theoretical")) return <BrainCircuit className="text-primary-glow" size={20} />;
    if (text.includes("Practical")) return <Code className="text-accent-glow" size={20} />;
    if (text.includes("Architecture")) return <Network className="text-warning" size={20} />;
    if (text.includes("Behavioral")) return <Users className="text-success" size={20} />;
    return <Sparkles className="text-primary-glow" size={20} />;
  }

  if (!isLoaded) return null;

  return (
    <main className="relative min-h-screen bg-[#0F172A] overflow-hidden selection:bg-primary/30">

      {/* Dynamic Background */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary/20 rounded-full mix-blend-screen filter blur-[100px] animate-blob"></div>
        <div className="absolute top-[20%] right-[-10%] w-96 h-96 bg-accent/20 rounded-full mix-blend-screen filter blur-[100px] animate-blob" style={{ animationDelay: '2s' }}></div>
        <div className="absolute bottom-[-20%] left-[20%] w-[500px] h-[500px] bg-primary-dark/20 rounded-full mix-blend-screen filter blur-[120px] animate-blob" style={{ animationDelay: '4s' }}></div>
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-16 md:py-24 animate-fade-in">
        <header className="mb-14 text-center animate-slide-up">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass border border-primary/30 text-primary-glow text-xs font-semibold tracking-widest uppercase mb-6 shadow-lg shadow-primary/10">
            <Sparkles size={14} />
            SkillCoach AI
          </div>
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-semibold leading-tight text-paper mb-6 drop-shadow-sm">
            Master your skills with <br />
            <span className="text-gradient">SkillCoach</span>
          </h1>
          <p className="text-muted md:text-lg max-w-xl mx-auto leading-relaxed">
            Face a strict, realistic AI coach. Get 4 tough role-specific questions and receive a brutal, honest rating.
          </p>
        </header>

        {stage === STAGES.ROLE && (
          <div className="glass-card rounded-2xl p-8 animate-slide-up hover:shadow-primary/20 transition-all duration-500 max-w-3xl mx-auto">
            <form onSubmit={handleStart} className="flex flex-col gap-6">
              <div>
                <label className="block text-sm font-medium text-paper mb-3" htmlFor="role">
                  What exact role are you assessing for?
                </label>
                <input
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Senior React Developer, Backend Node.js Engineer"
                  className="w-full bg-ink-light/50 border border-muted/20 rounded-xl px-5 py-4 text-paper placeholder:text-muted/50 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all shadow-inner"
                />
              </div>
              <button
                type="submit"
                disabled={!role.trim()}
                className="group w-full flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-accent text-white font-semibold px-6 py-4 rounded-xl hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/25"
              >
                Start Skill Assessment <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </form>
          </div>
        )}

        {stage === STAGES.LOADING_Q && (
          <div className="glass-card max-w-3xl mx-auto rounded-2xl p-12 flex flex-col items-center justify-center gap-6 animate-fade-in">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full"></div>
              <Loader2 className="animate-spin text-primary-glow relative z-10" size={40} />
            </div>
            <p className="text-paper font-medium text-lg">Generating specific questions for {role}...</p>
            <p className="text-muted text-sm text-center max-w-md">Our coach is designing theoretical, practical, architectural, and behavioral scenarios.</p>
          </div>
        )}

        {stage === STAGES.QUESTIONS && (
          <form onSubmit={handleSubmitAnswers} className="space-y-8 animate-slide-up max-w-3xl mx-auto">
            <div className="glass rounded-xl p-4 flex items-center justify-between border-primary/20">
              <span className="text-paper font-medium">{role}</span>
              <span className="text-primary-glow text-sm bg-primary/10 px-3 py-1 rounded-full font-mono">4 Questions</span>
            </div>

            <div className="space-y-8">
              {questions.map((q, i) => (
                <div key={i} className="glass-card rounded-2xl p-6 md:p-8 relative overflow-hidden group">
                  <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-primary to-accent opacity-50 group-hover:opacity-100 transition-opacity"></div>
                  
                  <div className="flex gap-4 items-start mb-4">
                    <div className="mt-1 bg-ink/50 p-2 rounded-lg border border-white/5">
                      {getQuestionIcon(q)}
                    </div>
                    <div>
                      <span className="text-muted text-xs font-bold uppercase tracking-wider mb-1 block">Question {i + 1}</span>
                      <p className="text-paper text-lg font-medium leading-relaxed">{q}</p>
                    </div>
                  </div>

                  <textarea
                    value={answers[i]}
                    onChange={(e) => {
                      const next = [...answers];
                      next[i] = e.target.value;
                      setAnswers(next);
                    }}
                    rows={4}
                    placeholder="Write your detailed answer here..."
                    className="w-full mt-4 bg-ink/40 border border-muted/10 rounded-xl px-5 py-4 text-paper placeholder:text-muted/40 focus:outline-none focus:border-primary/50 focus:bg-ink-light/40 transition-all resize-y shadow-inner"
                  />
                </div>
              ))}
            </div>

            <div className="sticky bottom-8 z-20">
              <button
                type="submit"
                className="group w-full flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-accent text-white font-semibold px-6 py-4 rounded-xl hover:shadow-[0_0_40px_rgba(139,92,246,0.4)] transition-all"
              >
                Submit for Rating <Sparkles size={18} />
              </button>
            </div>
            
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={handleRestart}
                className="text-muted hover:text-danger transition-colors text-sm"
              >
                Clear Answers & Restart
              </button>
            </div>
          </form>
        )}

        {stage === STAGES.LOADING_EVAL && (
          <div className="glass-card max-w-3xl mx-auto rounded-2xl p-16 flex flex-col items-center justify-center gap-6 animate-fade-in">
             <div className="relative">
              <div className="absolute inset-0 bg-accent/20 blur-xl rounded-full"></div>
              <Loader2 className="animate-spin text-accent-glow relative z-10" size={48} />
            </div>
            <p className="text-paper font-medium text-xl mt-4">Evaluating your answers...</p>
            <p className="text-muted text-center max-w-sm">The coach is reviewing your responses for depth, correctness, and practical knowledge.</p>
          </div>
        )}

        {stage === STAGES.RESULTS && result && (
          <div className="space-y-12 animate-slide-up">
            <div className="glass-card rounded-3xl p-8 md:p-12 border-t border-white/10 flex flex-col items-center text-center relative overflow-hidden max-w-3xl mx-auto shadow-2xl">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[80px]"></div>
              
              <GrowthRing score={result.score ?? 0} />
              
              <div className="mt-8 relative z-10 w-full">
                <h2 className="text-3xl font-display font-semibold text-paper mb-4">Skill Result</h2>
                <p className="text-paper/90 text-lg max-w-xl mx-auto leading-relaxed p-5 bg-ink-light/80 rounded-2xl border border-white/10 shadow-inner backdrop-blur-sm">
                  {result.summary}
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              <div className="glass-card rounded-2xl p-8 border-t-[3px] border-t-success hover:-translate-y-1 transition-transform duration-300">
                <div className="flex items-center gap-3 text-success font-semibold mb-6 text-xl">
                  <div className="bg-success/10 p-2.5 rounded-xl"><CircleCheck size={24} /></div>
                  Strengths
                </div>
                <ul className="space-y-4">
                  {(result.strengths || []).map((s, i) => (
                    <li key={i} className="flex gap-4 text-paper/90 text-base leading-relaxed bg-ink-light/30 p-4 rounded-xl border border-white/5">
                      <span className="text-success mt-1"><Star size={16} fill="currentColor" /></span> {s}
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="glass-card rounded-2xl p-8 border-t-[3px] border-t-danger hover:-translate-y-1 transition-transform duration-300">
                <div className="flex items-center gap-3 text-danger font-semibold mb-6 text-xl">
                  <div className="bg-danger/10 p-2.5 rounded-xl"><CircleAlert size={24} /></div>
                  Critical Gaps
                </div>
                <ul className="space-y-4">
                  {(result.gaps || []).map((g, i) => (
                    <li key={i} className="flex gap-4 text-paper/90 text-base leading-relaxed bg-ink-light/30 p-4 rounded-xl border border-white/5">
                      <span className="text-danger mt-1">●</span> {g}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* HIGH-END DASHBOARD FOR LOW SCORES */}
            {result.score < 4 ? (
              <div className="max-w-5xl mx-auto mt-16 animate-fade-in">
                <div className="text-center mb-12">
                  <h2 className="text-4xl font-display text-white font-semibold mb-4 drop-shadow-md">
                    Targeted Improvement Dashboard
                  </h2>
                  <p className="text-muted text-lg max-w-2xl mx-auto">
                    Your skill rating was {result.score}/5. Follow this customized daily routine and video curriculum to elevate your expertise.
                  </p>
                </div>

                <div className="grid lg:grid-cols-12 gap-8">
                  {/* Daily Routine Column */}
                  <div className="lg:col-span-7 glass-card rounded-3xl p-8 md:p-10 border border-primary/20 bg-gradient-to-br from-ink-light/40 to-ink/60 relative overflow-hidden">
                    <div className="absolute -top-32 -left-32 w-64 h-64 bg-primary/20 blur-[80px] rounded-full"></div>
                    
                    <div className="flex items-center gap-4 text-white font-semibold mb-8 text-2xl relative z-10">
                      <div className="bg-gradient-to-br from-primary to-accent p-3 rounded-2xl shadow-lg">
                        <TrendingUp className="text-white" size={28} />
                      </div>
                      Your Daily Routine
                    </div>
                    
                    <div className="space-y-6 relative z-10">
                      {(result.dailyRoutine || []).map((step, i) => (
                        <div key={i} className="flex items-start gap-5 group">
                          <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-ink border border-primary/30 text-primary-glow font-bold text-lg shrink-0 group-hover:scale-110 group-hover:bg-primary/20 transition-all shadow-inner">
                            {i + 1}
                          </div>
                          <div className="glass p-5 rounded-2xl border border-white/5 group-hover:border-primary/40 w-full transition-colors bg-ink-light/20 shadow-md">
                            <p className="text-paper/95 text-base leading-relaxed">{step}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* YouTube Resources Column */}
                  <div className="lg:col-span-5 glass-card rounded-3xl p-8 md:p-10 border border-danger/20 bg-gradient-to-bl from-ink-light/40 to-ink/60 relative overflow-hidden">
                    <div className="absolute -bottom-32 -right-32 w-64 h-64 bg-danger/20 blur-[80px] rounded-full"></div>

                    <div className="flex items-center gap-4 text-white font-semibold mb-8 text-2xl relative z-10">
                      <div className="bg-gradient-to-br from-danger to-orange-500 p-3 rounded-2xl shadow-lg">
                        <PlayCircle className="text-white" size={28} />
                      </div>
                      Video Curriculum
                    </div>
                    
                    <div className="space-y-4 relative z-10">
                      {(result.youtubeSearches || []).map((search, i) => (
                        <a 
                          key={i} 
                          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(search)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-4 glass p-5 rounded-2xl border border-white/5 hover:border-danger/60 hover:bg-danger/10 transition-all group overflow-hidden relative shadow-md"
                        >
                          <div className="absolute inset-0 bg-gradient-to-r from-danger/0 via-danger/5 to-danger/0 -translate-x-[100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                          
                          <div className="flex items-center gap-4 relative z-10">
                            <div className="bg-ink/80 p-3 rounded-xl border border-white/10 group-hover:scale-110 group-hover:border-danger/50 transition-all shadow-inner">
                              <Youtube className="text-danger" size={22} />
                            </div>
                            <p className="text-paper text-sm md:text-base font-medium leading-relaxed group-hover:text-white transition-colors">{search}</p>
                          </div>
                          
                          <ArrowUpRight className="text-muted group-hover:text-danger-glow shrink-0 transition-colors" size={20} />
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="glass-card rounded-3xl p-12 border-t-[4px] border-t-success/80 max-w-3xl mx-auto text-center mt-12 bg-gradient-to-b from-ink-light/50 to-ink/50 shadow-2xl">
                <CheckCircle2 className="text-success mx-auto mb-6 drop-shadow-[0_0_15px_rgba(16,185,129,0.5)]" size={64} />
                <h3 className="text-4xl font-display text-white font-semibold mb-4">Exceptional Performance</h3>
                <p className="text-muted text-lg max-w-lg mx-auto">
                  You scored {result.score}/5. You have a solid grasp on this role and do not require remedial routines. Keep up the excellent work!
                </p>
              </div>
            )}

            <div className="flex justify-center pt-12 pb-12">
              <button
                onClick={handleRestart}
                className="inline-flex items-center justify-center gap-2 text-paper bg-ink-light border border-white/10 hover:border-primary/50 hover:bg-primary/10 hover:text-white transition-all px-8 py-4 rounded-full font-medium shadow-lg hover:shadow-primary/20"
              >
                <RotateCcw size={18} /> Clear Session & Start New Role
              </button>
            </div>
          </div>
        )}

        {stage === STAGES.ERROR && (
          <div className="glass-card rounded-3xl p-10 border border-danger/30 text-center animate-slide-up max-w-lg mx-auto shadow-2xl">
            <CircleAlert className="text-danger mx-auto mb-6 drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]" size={56} />
            <h3 className="text-2xl font-bold text-white mb-3">Error Occurred</h3>
            <p className="text-muted mb-8 text-lg">{errorMsg || "Something went wrong communicating with the AI."}</p>
            <button
              onClick={handleRestart}
              className="inline-flex items-center gap-2 bg-ink-light text-paper border border-white/10 px-8 py-3.5 rounded-xl hover:bg-white/10 hover:text-white transition-all shadow-md"
            >
              <RotateCcw size={18} /> Try Again
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
