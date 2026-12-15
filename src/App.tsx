import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Check, ChevronDown, ChevronRight, CircleHelp, Save as CloudCheck, FileCheck2, FileInput, FileSearch, FileText, LayoutGrid, ListChecks, LockKeyhole, LogOut, MessageSquareText, PanelLeftClose, ScanLine, ShieldCheck, Sparkles, Target, Trash2, X } from 'lucide-react';
import type { MaterialInput, RewriteStyle, Workspace } from './types';
import { exampleInput, steps } from './data/example';
import { applyStyle, mockAgent, serializeResume, validateInput, withBullets } from './agent/mockAgent';
import { clearWorkspace, createWorkspace, loadWorkspace, saveWorkspace } from './state/storage';
import { Badge, Modal } from './components/ui';
import InputPage from './pages/InputPage';
import { DiagnosisPage, ExportPage, FollowUpPage, InterviewPage, JDPage, MatchPage, OptimizationPage } from './pages/ResultPages';
import './styles.css';

type Dialog = { kind: 'help' } | { kind: 'copy'; text: string } | { kind: 'format'; format: string } | { kind: 'confirm'; title: string; message: string; label: string; action: () => void };
const icons = [FileInput, ScanLine, FileSearch, Target, MessageSquareText, Sparkles, ListChecks, FileCheck2];

export default function App() {
  const [workspace, setWorkspace] = useState<Workspace>(loadWorkspace);
  const [saved, setSaved] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [rewriting, setRewriting] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof MaterialInput, string>>>({});
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [toast, setToast] = useState('');
  const [tab, setTab] = useState<'comparison' | 'resume'>('comparison');
  const [navCollapsed, setNavCollapsed] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const mounted = useRef(true);
  const { input, result, step, answers, bullets, style } = workspace;
  const dirty = !!result && JSON.stringify(result.source) !== JSON.stringify(input);
  const resume = useMemo(() => result ? applyStyle(withBullets(result.resume, bullets), style) : null, [result, bullets, style]);
  const closeDialog = useCallback(() => setDialog(null), []);

  useEffect(() => { setSaved(saveWorkspace(workspace)); }, [workspace]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 4300); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { mainRef.current?.scrollTo?.({ top: 0, behavior: 'instant' }); }, [step]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const go = (next: number) => setWorkspace(w => ({ ...w, step: next }));
  const change = (key: keyof MaterialInput, value: string) => {
    if (busy) return;
    setWorkspace(w => ({ ...w, input: { ...w.input, [key]: value } }));
    setErrors(e => ({ ...e, [key]: undefined }));
  };
  const confirm = (title: string, message: string, label: string, action: () => void) => setDialog({ kind: 'confirm', title, message, label, action });
  const loadExample = () => {
    const action = () => { setWorkspace({ ...createWorkspace(), input: { ...exampleInput } }); setErrors({}); setToast('示例材料已填入，点击“开始分析”体验完整流程'); };
    if (input.resume.trim() || input.jd.trim()) confirm('使用示例材料？', '这会替换当前材料、分析结果和追问回答。请先复制需要保留的内容。', '使用示例', action);
    else action();
  };
  const analyze = async () => {
    if (busy) return;
    const validation = validateInput(input);
    setErrors(validation);
    if (Object.keys(validation).length) { go(0); setToast('请先补全三项必填材料'); return; }
    setBusy(true); setProgress(6);
    const timer = setInterval(() => setProgress(v => Math.min(94, v + 13)), 160);
    try {
      const snapshot = { ...input };
      const [analysis] = await Promise.all([mockAgent.analyze(snapshot), new Promise(resolve => setTimeout(resolve, 1500))]);
      if (!mounted.current) return;
      setWorkspace(w => ({ ...w, result: analysis, step: 1, answers: {}, bullets: {}, style: 'original' }));
      setProgress(100); setToast('分析已完成，先来读懂你的目标岗位');
    } catch (error) { setToast(error instanceof Error ? error.message : '分析未完成，材料已保留，请重试'); }
    finally { clearInterval(timer); if (mounted.current) setBusy(false); }
  };
  const startAnalysis = () => {
    if (result && !Object.keys(validateInput(input)).length) confirm('重新分析材料？', '重新分析将替换当前分析结果、追问回答和优化版本。', '重新分析', () => { void analyze(); });
    else void analyze();
  };
  const generate = async (id: string) => {
    if (!result || pendingQuestion) return;
    const question = result.questions.find(q => q.id === id);
    if (!question) return;
    if (!answers[id]?.trim()) { setToast('请先填写追问回答，再生成优化表达'); return; }
    setPendingQuestion(id);
    try {
      const bullet = await mockAgent.generateBullet({ input: result.source, question: question.title }, answers[id]);
      if (mounted.current) { setWorkspace(w => ({ ...w, bullets: { ...w.bullets, [id]: bullet } })); setToast('优化表达已加入最终简历'); }
    } catch (error) { setToast(error instanceof Error ? error.message : '生成失败，请重试'); }
    finally { if (mounted.current) setPendingQuestion(null); }
  };
  const rewrite = async (nextStyle: RewriteStyle) => {
    if (!result || rewriting) return;
    setRewriting(true);
    try {
      const rewritten = await mockAgent.rewriteResume({ result, bullets }, nextStyle);
      if (mounted.current) { setWorkspace(w => ({ ...w, style: rewritten.style })); setToast('表达风格已更新，原始事实和补充经历已保留'); }
    } catch { setToast('改写失败，当前版本已保留，请重试'); }
    finally { if (mounted.current) setRewriting(false); }
  };
  const copy = async () => {
    if (!resume) return;
    const text = serializeResume(resume);
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text);
      setToast('最终简历已复制到剪贴板');
    } catch { setDialog({ kind: 'copy', text }); }
  };
  const clear = () => confirm('清除本地数据？', '将清除当前浏览器中的材料、分析结果和追问回答。此操作无法撤销，请先复制需要的简历。', '确认清除', () => { clearWorkspace(); setWorkspace(createWorkspace()); setErrors({}); setTab('comparison'); setToast('本地数据已清除'); });

  const content = () => {
    if (step === 0) return <InputPage input={input} errors={errors} busy={busy} progress={progress} onChange={change} onExample={loadExample} onAnalyze={startAnalysis} onHelp={() => setDialog({ kind: 'help' })} />;
    if (!result || !resume) return <div className="empty-state"><span><FileText size={30} /></span><Badge tone="green">从真实经历开始</Badge><h1>先放入材料，再一起看见更多可能</h1><p>填写目标岗位、JD 与简历，职得会为你准备完整的分析和优化建议。</p><button className="btn primary" onClick={() => go(0)}>前往输入材料<ArrowRight size={16} /></button></div>;
    switch (step) {
      case 1: return <JDPage result={result} next={() => go(2)} />;
      case 2: return <DiagnosisPage result={result} next={() => go(3)} />;
      case 3: return <MatchPage result={result} next={() => go(4)} />;
      case 4: return <FollowUpPage result={result} answers={answers} bullets={bullets} pending={pendingQuestion} onAnswer={(id, value) => setWorkspace(w => {
        const nextBullets = { ...w.bullets };
        delete nextBullets[id];
        return { ...w, answers: { ...w.answers, [id]: value }, bullets: nextBullets };
      })} onGenerate={id => void generate(id)} next={() => go(5)} />;
      case 5: return <OptimizationPage result={result} resume={resume} bullets={bullets} tab={tab} onTab={setTab} style={style} pending={rewriting} onStyle={s => void rewrite(s)} onCopy={() => void copy()} next={() => go(6)} />;
      case 6: return <InterviewPage result={result} bullets={bullets} next={() => go(7)} />;
      default: return <ExportPage resume={resume} onCopy={() => void copy()} onFormat={format => setDialog({ kind: 'format', format })} />;
    }
  };

  return <div className={`app-shell ${navCollapsed ? 'nav-collapsed' : ''}`}>
    <header className="topbar"><button className="brand" onClick={() => go(0)} aria-label="职得首页"><span className="brand-mark"><i /><i /><i /></span><span>职得<span className="brand-dot">.</span></span></button><div className="brand-divider" /><span className="brand-tagline">让能力被看见，让机会更接近</span><div className="topbar-right"><span className="mode-label"><span />本地模拟模式</span><button className="topbar-help" onClick={() => setDialog({ kind: 'help' })}><CircleHelp size={16} /><span>使用指南</span></button><span className="topbar-divider" /><button className="profile-button" onClick={() => setDialog({ kind: 'help' })} aria-label="本地访客说明"><span>访</span><ChevronDown size={13} /></button></div></header>
    <aside className="sidebar"><div className="workspace-label"><span><LayoutGrid size={15} />我的求职工作台</span><button className="icon-btn" onClick={() => setNavCollapsed(v => !v)} aria-label={navCollapsed ? '展开导航' : '收起导航'}><PanelLeftClose size={15} /></button></div><div className="sidebar-section-title">简历优化流程<span>WORKFLOW</span></div><nav aria-label="简历优化流程">{steps.map((s, i) => { const Icon = icons[i]; const done = !!result && (i < step || (i === 0 && step > 0)); return <button key={s.title} className={`step-button ${step === i ? 'active' : ''} ${done ? 'complete' : ''}`} onClick={() => go(i)} disabled={busy} aria-current={step === i ? 'step' : undefined} title={s.title}><span className="step-icon"><Icon size={18} /></span><span className="step-text"><strong>{s.title}</strong><small>{s.subtitle}</small></span><span className="step-tail">{done ? <Check size={13} /> : step === i ? <ChevronRight size={14} /> : String(i + 1).padStart(2, '0')}</span></button>; })}</nav><div className="sidebar-bottom"><div className="agent-note"><span className="agent-note-icon"><Sparkles size={18} /></span><strong>你的求职表达伙伴</strong><p>懂岗位，也认真对待<br />你的每一段经历。</p><span><span className="status-dot" />准备就绪，随时开始</span></div><div className="local-state"><CloudCheck size={14} /><span>{saved ? '已自动保存到本地' : '本地保存失败，请及时复制'}</span></div><button className="clear-button" onClick={clear} disabled={busy || !!pendingQuestion || rewriting}><Trash2 size={14} />清除数据<LogOut size={13} /></button><div className="sidebar-version">职得 ZHIDE<span>V 1.0</span></div></div></aside>
    <div className="workspace"><div className="breadcrumb"><div><BookOpen size={14} /><span>求职工作台</span><ChevronRight size={12} /><strong>{steps[step].title}</strong></div><span><LockKeyhole size={12} />本地存储 · 仅你可见</span></div><main ref={mainRef} className="main-scroll"><div className="main-content">{dirty && <div className="dirty-banner"><span>材料已修改，当前结果基于上次分析。请重新分析以更新。</span><button onClick={() => go(0)}>返回材料<ArrowRight size={13} /></button></div>}{content()}<footer className="workspace-footer"><span>职得 · 让每一段真实经历，都更有分量。</span><span><ShieldCheck size={12} />真实表达，认真求职</span></footer></div></main></div>
    {toast && <div className="toast" role="status"><Check size={16} /><span>{toast}</span><button onClick={() => setToast('')} aria-label="关闭提示"><X size={14} /></button></div>}
    {dialog && <Modal title={dialog.kind === 'help' ? '欢迎使用职得' : dialog.kind === 'copy' ? '手动复制最终简历' : dialog.kind === 'format' ? `${dialog.format} 导出暂未开放` : dialog.title} onClose={closeDialog} actions={dialog.kind === 'confirm' ? <><button className="btn secondary" onClick={closeDialog}>取消</button><button className="btn primary" onClick={() => { if (dialog.kind === 'confirm') { const action = dialog.action; closeDialog(); action(); } }}>{dialog.label}</button></> : <button className="btn primary" onClick={closeDialog}>知道了</button>}>
      {dialog.kind === 'help' && <div className="guide"><p className="guide-lead">让能力被看见，让机会更接近。</p><p>职得围绕一个目标岗位，陪你完成简历诊断、经历挖掘与定制表达。</p><ol><li><strong>放入材料</strong><span>填写目标岗位，粘贴 JD 与原始简历。也可以先使用示例数据。</span></li><li><strong>读懂匹配</strong><span>开始分析后，沿左侧流程查看岗位解析、诊断与匹配证据。</span></li><li><strong>补充真实经历</strong><span>回答追问并生成表达，内容会同步到最终简历和面试准备。</span></li><li><strong>核实并带走</strong><span>在简历优化中调整表达，核实“待补充”内容，再复制最终简历。</span></li></ol><div className="guide-note"><ShieldCheck size={17} /><span>当前使用本地模拟服务，材料不会上传。数据保存在本浏览器，可在左下角清除；使用共享设备时请注意及时清理。</span></div></div>}
      {dialog.kind === 'copy' && <><p>浏览器暂未允许自动复制。点击下方文本后按 Ctrl+A / ⌘A，再复制到你的文档。</p><textarea className="copy-textarea" aria-label="手动复制简历" readOnly value={dialog.text} onFocus={e => e.target.select()} /></>}
      {dialog.kind === 'format' && <><p>当前版本提供完整简历的纯文本复制。你可以粘贴到 Word 或文档编辑器，排版后另存为 {dialog.format}。</p><p className="muted">后续版本将提供直接下载。</p></>}
      {dialog.kind === 'confirm' && <p>{dialog.message}</p>}
    </Modal>}
  </div>;
}
