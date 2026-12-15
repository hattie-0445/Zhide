import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BriefcaseBusiness, Check, CheckCheck, CircleHelp, FileText, Info, Layers3, LockKeyhole, MessageSquareText, Plus, ScanText, Sparkles, Target, WandSparkles, X } from 'lucide-react';
import type { MaterialInput } from '../types';
import { industryCategories, jobFamilies } from '../data/taxonomy';
import { Badge, SectionCard, PageHeading } from '../components/ui';

interface Props {
  input: MaterialInput;
  errors: Partial<Record<keyof MaterialInput, string>>;
  busy: boolean;
  progress: number;
  onChange: (key: keyof MaterialInput, value: string) => void;
  onExample: () => void;
  onAnalyze: () => void;
  onHelp: () => void;
}

export default function InputPage({ input, errors, busy, progress, onChange, onExample, onAnalyze, onHelp }: Props) {
  const [roleOpen, setRoleOpen] = useState(false);
  const [industryOpen, setIndustryOpen] = useState(false);
  const [industryQuery, setIndustryQuery] = useState('');
  const roleFieldRef = useRef<HTMLDivElement>(null);
  const industryFieldRef = useRef<HTMLDivElement>(null);
  const roleInputRef = useRef<HTMLInputElement>(null);
  const industryInputRef = useRef<HTMLInputElement>(null);
  const manualFocusRef = useRef<'role' | 'industry' | null>(null);
  useEffect(() => {
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!roleFieldRef.current?.contains(target)) setRoleOpen(false);
      if (!industryFieldRef.current?.contains(target)) setIndustryOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, []);
  const normalizeSearch = (value: string) => value.replace(/\s+/g, '').toLocaleLowerCase();
  const roleQuery = normalizeSearch(input.role);
  const visibleJobFamilies = jobFamilies.map(family => ({
    ...family,
    roles: !roleQuery
      ? family.roles.slice(0, 2)
      : family.roles.filter(role => normalizeSearch(role).includes(roleQuery) || normalizeSearch(family.label).includes(roleQuery)),
  })).filter(family => family.roles.length > 0);
  const normalizedIndustryQuery = normalizeSearch(industryQuery);
  const visibleIndustries = industryCategories.filter(industry => !normalizedIndustryQuery || normalizeSearch(industry).includes(normalizedIndustryQuery));
  const completed = [input.role, input.jd, input.resume].filter(s => s.trim()).length;
  const stageMessages = ['正在理解岗位要求…', '正在寻找简历中的证据…', '正在梳理能力与经历…', '正在准备优化建议…'];
  return <>
    <PageHeading eyebrow="YOUR NEXT OPPORTUNITY STARTS HERE" title="让你的经历，遇见对的机会" description="从一份目标 JD 开始，把做过的事，变成被看见的能力。" action={<span className="page-meta"><span className="status-dot" />专注你的下一步</span>} />
    <div className="welcome-strip"><div className="welcome-symbol"><Sparkles size={21} /></div><div><strong>不止润色，更懂你的目标岗位</strong><p>读懂 JD · 发现差距 · 挖掘经历 · 定制表达，一步步打磨属于你的简历。</p></div><Badge tone="green">JD 定制优化</Badge></div>
    <div className="input-layout"><div className="input-main">
      <SectionCard title="先认识一下，你想去哪里" description="告诉我们你的求职方向，让每一条建议都有的放矢。" icon={<Target size={18} />} extra={<span className="section-number">01 / 03</span>}>
        <div className="form-grid">
          <div className="field purpose-field" ref={roleFieldRef}><span>期望职位 <em>*</em></span><div className="purpose-input input-with-icon"><BriefcaseBusiness size={16} /><input ref={roleInputRef} role="combobox" aria-label="期望职位" aria-expanded={roleOpen} aria-controls="job-suggestions" value={input.role} onFocus={() => { if (manualFocusRef.current !== 'role') setRoleOpen(true); }} onKeyDown={e => { if (e.key === 'Escape') setRoleOpen(false); }} onChange={e => onChange('role', e.target.value)} placeholder="搜索职位，如：产品经理、护士、会计" aria-invalid={!!errors.role} /><button type="button" aria-label="清空期望职位" onClick={() => onChange('role', '')}><X size={15}/></button></div>{roleOpen && <div className="purpose-menu job-menu" id="job-suggestions" role="listbox" aria-label="职位选项"><strong>{roleQuery ? '职位搜索结果' : '热门职位（按类别浏览）'}</strong>{visibleJobFamilies.length ? visibleJobFamilies.map(family => <div className="job-family" role="group" aria-label={family.label} key={family.label}><span>{family.label}</span>{family.roles.map(role => <button type="button" role="option" aria-selected={input.role === role} key={role} onMouseDown={e => e.preventDefault()} onClick={() => { onChange('role', role); setRoleOpen(false); }}>{role}</button>)}</div>) : <p className="no-suggestions">没有找到对应职位，可直接使用输入的“{input.role}”。</p>}<button type="button" className="manual-entry" onMouseDown={e => e.preventDefault()} onClick={() => { manualFocusRef.current = 'role'; setRoleOpen(false); roleInputRef.current?.focus(); manualFocusRef.current = null; }}>手动输入职位</button><small>选择建议职位，或手动输入任意职位名称</small></div>}{errors.role && <small className="field-error">{errors.role}</small>}</div>
          <div className="field purpose-field" ref={industryFieldRef}><span>期望行业</span><div className="purpose-input"><input ref={industryInputRef} role="combobox" aria-label="期望行业" aria-expanded={industryOpen} aria-controls="industry-suggestions" value={input.industry} onFocus={() => { if (manualFocusRef.current !== 'industry') { setIndustryQuery(''); setIndustryOpen(true); } }} onKeyDown={e => { if (e.key === 'Escape') setIndustryOpen(false); }} onChange={e => { setIndustryQuery(e.target.value); onChange('industry', e.target.value); setIndustryOpen(true); }} placeholder="请选择或搜索行业" /><button type="button" aria-label="展开行业选择" onClick={() => { if (!industryOpen) setIndustryQuery(''); setIndustryOpen(v => !v); }}><Target size={15}/></button></div>{industryOpen && <div className="purpose-menu industry-menu" id="industry-suggestions" role="listbox" aria-label="行业选项"><strong>{normalizedIndustryQuery ? '行业搜索结果' : '全部行业'}</strong>{visibleIndustries.map(x => <button type="button" role="option" aria-selected={input.industry === x} key={x} onMouseDown={e => e.preventDefault()} onClick={() => { onChange('industry', x === '不限行业' ? '' : x); setIndustryQuery(''); setIndustryOpen(false); }}>{x}</button>)}{!visibleIndustries.length && <p className="no-suggestions">没有匹配行业，也可以保留自定义输入。</p>}<button type="button" className="manual-entry" onMouseDown={e => e.preventDefault()} onClick={() => { manualFocusRef.current = 'industry'; setIndustryOpen(false); industryInputRef.current?.focus(); manualFocusRef.current = null; }}>手动输入行业</button></div>}</div>
          <label className="field"><span>公司类型</span><select value={input.company} onChange={e => onChange('company', e.target.value)}>{['成长型科技公司', '大型互联网公司', '初创公司', '成熟企业 / 集团', '外资企业', '不限'].map(x => <option key={x}>{x}</option>)}</select></label>
          <label className="field"><span>求职阶段</span><select value={input.stage} onChange={e => onChange('stage', e.target.value)}>{['在职看机会', '积极求职中', '转型 / 跨领域求职', '应届 / 实习求职', '准备内部转岗'].map(x => <option key={x}>{x}</option>)}</select></label>
          <label className="field full"><span>希望突出的能力 <small>选填</small></span><input value={input.abilities} onChange={e => onChange('abilities', e.target.value)} placeholder="例如：业务理解、数据分析、跨团队协作，多个能力用逗号分隔" /></label>
        </div>
      </SectionCard>
      <SectionCard title="放入岗位与经历，让匹配开始" description="建议粘贴完整内容，细节越充分，建议越有针对性。" icon={<ScanText size={18} />} extra={<span className="section-number">02 / 03</span>}>
        <div className="material-grid">
          <div className="material-field"><label htmlFor="jd"><span><Target size={15} />目标岗位 JD <em>*</em></span><Badge>岗位要求</Badge></label><textarea id="jd" value={input.jd} onChange={e => onChange('jd', e.target.value)} placeholder={'粘贴你心仪岗位的职位描述…\n\n建议包含：\n· 岗位职责\n· 任职要求\n· 加分项\n\n我们会帮你读懂岗位背后的真实期待。'} aria-invalid={!!errors.jd} /><div className="textarea-foot"><span>{errors.jd ? <span className="field-error">{errors.jd}</span> : '支持直接粘贴文本'}</span><span>{input.jd.length.toLocaleString()} 字</span></div></div>
          <div className="material-field"><label htmlFor="resume"><span><FileText size={15} />原始简历 <em>*</em></span><Badge>你的经历</Badge></label><textarea id="resume" value={input.resume} onChange={e => onChange('resume', e.target.value)} placeholder={'粘贴你现有的简历内容…\n\n建议包含：\n· 工作与项目经历\n· 个人职责与成果\n· 技能、工具与教育背景\n\n还不够完美也没关系，从真实经历开始。'} aria-invalid={!!errors.resume} /><div className="textarea-foot"><span>{errors.resume ? <span className="field-error">{errors.resume}</span> : '内容仅保存在当前浏览器'}</span><span>{input.resume.length.toLocaleString()} 字</span></div></div>
        </div>
        <div className="example-bar"><div><Layers3 size={16} /><span>还没准备好材料？先体验一次完整优化</span></div><button className="text-link" onClick={onExample} disabled={busy}>使用示例数据<ArrowRight size={14} /></button></div>
      </SectionCard>
      <SectionCard title="还有什么，想让我们知道" description="那些没来得及写进简历的细节，也可能是你的亮点。" icon={<MessageSquareText size={18} />} extra={<span className="optional-label">选填 · 03 / 03</span>}>
        <label className="field"><span className="sr-only">补充信息</span><textarea className="extra-textarea" value={input.extra} onChange={e => onChange('extra', e.target.value)} placeholder="例如：希望转型 AI 方向、参与过尚未写进简历的项目，或不希望被夸大的部分…" /></label>
      </SectionCard>
      <div className="analysis-bar"><div><LockKeyhole size={16} /><div><strong>你的经历，始终由你掌控</strong><span>材料仅保存在本地浏览器，不会上传至服务器</span></div></div><button className="btn primary large" disabled={busy} onClick={onAnalyze}>{busy ? <><span className="spinner" />分析中…</> : <><Sparkles size={17} />开始分析<ArrowRight size={17} /></>}</button></div>
      {busy && <div className="analysis-progress" role="status"><div><span>{stageMessages[Math.min(3, Math.floor(progress / 25))]}</span><strong>{progress}%</strong></div><progress max="100" value={progress} /></div>}
      <p className="mock-footnote"><Info size={12} />当前为本地模拟分析，用于体验完整流程；建议与评分需结合实际情况核实。</p>
    </div><aside className="input-aside">
      <section className="journey-card"><div className="aside-eyebrow"><span className="tiny-mark">✦</span> 一次更有方向的优化</div><h2>每段经历，<br />都值得被好好表达。</h2><p>把简历交给一个理解目标、<br />会追问、懂表达的求职伙伴。</p><div className="journey-list">{[{ icon: ScanText, title: '先读懂岗位', text: '拆解职责与要求，找准关键词' }, { icon: Target, title: '再看清差距', text: '对齐真实经历，定位能力缺口' }, { icon: MessageSquareText, title: '一起挖掘价值', text: '通过追问，找回被忽略的亮点' }, { icon: WandSparkles, title: '让表达更有力量', text: '生成定制简历与面试准备材料' }].map(({ icon: Icon, title, text }) => <div className="journey-item" key={title}><span className="journey-icon"><Icon size={17} /></span><div><strong>{title}</strong><span>{text}</span></div></div>)}</div><div className="journey-footer"><CheckCheck size={14} />真实经历，有据可依</div><div className="corner-decoration" aria-hidden="true"><span /><span /><span /></div></section>
      <section className="checklist-card"><div className="checklist-heading"><h3>开始前的小清单</h3><span>{completed}/3</span></div><div className="mini-progress"><span style={{ width: `${completed / 3 * 100}%` }} /></div>{[{ text: '明确一个目标岗位', done: !!input.role.trim() }, { text: '准备完整的岗位 JD', done: !!input.jd.trim() }, { text: '粘贴一份真实简历', done: !!input.resume.trim() }].map(({ text, done }) => <div className={`checklist-row ${done ? 'done' : ''}`} key={text}><span>{done ? <Check size={11} /> : null}</span>{text}</div>)}<p>不必一次完美，后续还可以补充经历。</p></section>
      <div className="help-card"><CircleHelp size={18} /><div><strong>第一次使用职得？</strong><p>了解我们如何帮助你找到表达的重点。</p><button className="text-link" onClick={onHelp}>查看使用指南<ArrowRight size={13} /></button></div></div>
      <div className="aside-quote"><Plus size={15} /><span>让能力被看见，<br />让机会更接近。</span></div>
    </aside></div>
  </>;
}
