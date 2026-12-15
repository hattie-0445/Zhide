import type { AgentService, AnalysisResult, MaterialInput, ResumeDocument, RewriteStyle } from '../types';

const pause = (ms = 220) => new Promise<void>(resolve => setTimeout(resolve, ms));
const splitLines = (text: string) => text.split(/\n+/).map(s => s.trim()).filter(Boolean);
const keywords = ['AI', 'ERP', 'WMS', 'SaaS', 'ToB', 'SQL', 'Prompt', 'RAG', 'Agent', 'React', 'TypeScript', 'Python', '数据分析', '产品设计', '用户研究', '跨团队协作'];

export function validateInput(input: MaterialInput): Partial<Record<keyof MaterialInput, string>> {
  const errors: Partial<Record<keyof MaterialInput, string>> = {};
  if (!input.role.trim()) errors.role = '请填写目标岗位';
  if (!input.jd.trim()) errors.jd = '请粘贴目标 JD';
  if (!input.resume.trim()) errors.resume = '请粘贴原始简历';
  return errors;
}

function extractSection(text: string, heading: string): string[] {
  const lines = splitLines(text);
  const start = lines.findIndex(line => line.replace(/[：:]/g, '') === heading);
  if (start < 0) return [];
  const headings = ['工作经历', '项目经历', '技能工具', '教育背景', '个人信息', '职业摘要', '核心能力', '求职意向'];
  const end = lines.findIndex((line, i) => i > start && headings.includes(line.replace(/[：:]/g, '')));
  return lines.slice(start + 1, end < 0 ? undefined : end);
}

function buildResume(input: MaterialInput, matches: AnalysisResult['matches']): ResumeDocument {
  const lines = splitLines(input.resume);
  const nameMatch = input.resume.match(/(?:姓名|名字)\s*[：:]\s*([^\n|｜]+)/);
  const firstLine = lines[0] || '姓名待补充';
  const name = nameMatch?.[1].trim() || (/^[\u4e00-\u9fa5·]{2,6}$/.test(firstLine) ? firstLine : '姓名待补充');
  const contact = lines.find(l => /@|手机[：:]|电话[：:]/.test(l)) || '联系方式：待补充';
  const experience = extractSection(input.resume, '工作经历');
  const projects = extractSection(input.resume, '项目经历');
  const skills = extractSection(input.resume, '技能工具');
  const education = extractSection(input.resume, '教育背景');
  const found = matches.filter(m => m.strength !== '弱').map(m => m.requirement);
  const aiTarget = /AI|人工智能|大模型/i.test(input.role);
  return {
    name, contact, role: input.role.trim(), style: 'original',
    sections: [
      { title: '求职意向', lines: [`${input.role.trim()}${input.industry ? ` · ${input.industry}` : ''}`] },
      { title: '职业摘要', lines: [found.length ? `面向${input.role}岗位，已有经历可支持${found.slice(0, 3).join('、')}方向。以实际项目职责、业务问题和交付过程呈现能力。` : `求职方向为${input.role}，以现有经历中的实际职责和交付为基础，补充与目标岗位相关的成果证据。`, ...(aiTarget ? ['转型方向：将已有业务理解迁移至 AI 应用场景；AI 正式上线经验与效果评估数据待补充。'] : [])] },
      { title: '核心能力', lines: [found.length ? found.join(' / ') : '待补充：与 JD 对应的核心能力与项目证据', ...(input.abilities.trim() ? [`希望突出：${input.abilities}（需以经历佐证）`] : [])] },
      { title: '工作经历', lines: experience.length ? experience : [input.resume.trim()] },
      { title: '项目经历', lines: projects.length ? projects : ['待补充：项目背景、个人职责、关键决策、交付结果与可验证的数据。'] },
      { title: '技能工具', lines: skills.length ? skills : [keywords.filter(k => input.resume.toLowerCase().includes(k.toLowerCase())).join(' / ') || '待补充：熟练使用的技能与工具'] },
      { title: '教育背景', lines: education.length ? education : ['待补充：学校、专业、学历、起止时间'] },
    ],
  };
}

export function applyStyle(resume: ResumeDocument, style: RewriteStyle): ResumeDocument {
  const next: ResumeDocument = { ...resume, style, sections: resume.sections.map(s => ({ ...s, lines: [...s.lines] })) };
  const summary = next.sections.find(s => s.title === '职业摘要')!;
  const approaches: Record<RewriteStyle, string> = {
    original: '',
    concise: '表达重点：用“问题—行动—结果”简洁呈现，每项经历保留一个可验证的重点。',
    modest: '表达重点：依据实际贡献使用“负责 / 参与 / 协同”，不将团队整体成果等同于个人成果。',
    ai: '表达重点：从已有项目提炼数据准备、场景拆解与验收能力；AI 方案设计及实际落地证据待补充。',
    saas: '表达重点：围绕企业角色、业务流程、权限规则与交付复盘组织经历；缺失信息待补充。',
  };
  summary.lines = summary.lines.filter(l => !l.startsWith('表达重点：'));
  if (approaches[style]) summary.lines.push(approaches[style]);
  if (style === 'concise') {
    next.sections = next.sections.map(s => ({ ...s, lines: s.lines.map(l => l.replace(/为运营提供支持/g, '支持运营决策').replace(/负责企业/g, '负责').replace(/并跟进/g, '，跟进')) }));
  }
  if (style === 'modest') {
    next.sections = next.sections.map(s => ({ ...s, lines: s.lines.map(l => l.replace(/独立主导|全面主导/g, '负责').replace(/显著提升|大幅提升/g, '改善（效果待验证）').replace(/精通/g, '熟悉')) }));
  }
  return next;
}

export function withBullets(resume: ResumeDocument, bullets: Record<string, string>): ResumeDocument {
  return { ...resume, sections: resume.sections.map(s => s.title === '项目经历' ? { ...s, lines: [...s.lines, ...Object.values(bullets).filter(Boolean)] } : { ...s, lines: [...s.lines] }) };
}

export function serializeResume(resume: ResumeDocument): string {
  return `${resume.name}\n${resume.contact}\n\n${resume.sections.map(s => `${s.title}\n${s.lines.map(l => `• ${l}`).join('\n')}`).join('\n\n')}`;
}

export function buildInterview(result: AnalysisResult, bullets: Record<string, string>): AnalysisResult['interview'] {
  const answered = Object.values(bullets).filter(Boolean);
  return {
    ...result.interview,
    questions: answered.length ? [`你补充的“${answered[0].slice(0, 42)}…”具体如何验证？`, ...result.interview.questions.slice(1)] : result.interview.questions,
    evidence: [...result.interview.evidence, ...answered.map((_, i) => `补充经历 ${i + 1}：准备原始记录、个人职责边界与结果核验依据。`)],
    intro: `${result.interview.intro}${answered.length ? ` 在补充经历中，${answered[0].replace('（用户补充；待补充：结果指标与验证依据）', '')}。具体数据和验证材料会在面试前核对。` : ''}`,
  };
}

export const mockAgent: AgentService = {
  async analyze(input) {
    if (Object.keys(validateInput(input)).length) throw new Error('请完整填写目标岗位、JD 和简历');
    await pause(650);
    const lowerJD = input.jd.toLowerCase();
    const lowerResume = input.resume.toLowerCase();
    const foundKeywords = keywords.filter(k => lowerJD.includes(k.toLowerCase()));
    const jdLines = splitLines(input.jd).map(l => l.replace(/^\d+[.、．]\s*/, '')).filter(l => l.length > 9);
    const ai = /AI|人工智能|大模型/i.test(input.role + input.jd);
    const requirements = foundKeywords.length ? foundKeywords : [input.role.trim(), '需求理解', '项目交付', '沟通协作'];
    const resumeLines = splitLines(input.resume);
    const matches = requirements.slice(0, 9).map(requirement => {
      const evidence = resumeLines.find(l => l.toLowerCase().includes(requirement.toLowerCase()));
      const uncertain = evidence && /暂无|了解|尝试|学习|未上线|没有/.test(evidence);
      return {
        requirement, evidence: evidence || '原始材料中尚未找到直接证据',
        strength: !evidence ? '弱' as const : uncertain ? '中' as const : '强' as const,
        supplement: !evidence || !!uncertain,
        advice: !evidence ? `补充${requirement}的真实实践；没有相关经历时呈现学习计划，不写成已落地。` : uncertain ? '说明掌握程度与实践边界，补充具体过程、产物和验证方法。' : '保留事实，补充个人决策、交付范围与可验证成果。',
      };
    });
    const strong = matches.filter(m => m.strength === '强').length;
    const medium = matches.filter(m => m.strength === '中').length;
    const score = Math.min(95, Math.max(20, Math.round(35 + (strong + medium * .5) / matches.length * 55)));
    const resume = buildResume(input, matches);
    const extractedResponsibilities = jdLines.filter(l => /负责|协作|挖掘|建立|设计|开发|维护/.test(l));
    const hard = jdLines.filter(l => /要求|学历|本科|经验|熟悉|具备|掌握/.test(l));
    const questions = [
      ['业务成果', '选一个最有代表性的项目，它解决了什么业务问题？', '补充：原有流程的痛点、受影响的人、你的职责和最终变化。', '例如：库存信息分散导致盘点困难，我负责……'],
      ['个人贡献', '你亲自做了哪些关键决策，而不是团队做了什么？', '描述一个方案取舍：候选方案、判断依据、你的决定。', '我比较了两种方案，最终选择……'],
      ['量化证据', '有哪些可以核实的前后对比数据？', '可提供耗时、错误率、覆盖范围；没有数据时说明如何补采。', '上线前……上线后……数据来自……'],
      ['用户洞察', '你如何确认用户真的需要这个功能？', '补充访谈对象、样本、反馈和需求优先级依据。', '访谈了……发现……因此调整了……'],
      ['数据分析', '你用数据推动过哪一次具体的产品决策？', '说明指标定义、分析方法、发现和采取的行动。', '通过……分析发现……于是……'],
      ['协作交付', '遇到业务、研发意见不一致时，你如何推进？', '描述冲突、约束、协调动作和验收方式。', '在……项目中，双方分歧是……'],
      [ai ? 'AI 实践' : '岗位实践', ai ? '你做过哪些 AI 探索？哪些只是学习，哪些经过验证？' : `与${input.role}最相关的实践是什么？`, '区分尝试与正式上线，说明输入、输出、失败案例和评估方式。', '我尝试过……实际完成……尚未验证……'],
      ['复盘成长', '如果重做这个项目，你会改进什么？', '补充一次失败、复盘与后续调整，展示判断能力。', '当时忽略了……复盘后……'],
    ].map(([tag, title, hint, placeholder], i) => ({ id: `q${i + 1}`, tag, title, hint, placeholder }));
    const originalEvidence = resumeLines.filter(l => /负责|完成|使用|设计|梳理|搭建|开发/.test(l)).slice(0, 4);
    const revisions = (originalEvidence.length ? originalEvidence : [input.resume.trim()]).map((before, i) => ({
      before,
      after: i === 0 ? `围绕${input.role}相关业务场景，${before.replace(/[。.]$/, '')}；明确需求边界、交付物和验收标准（具体成果待补充）。` : `${before.replace(/[。.]$/, '')}；补充个人职责、方案取舍与结果验证，使经历形成完整证据链。`,
      reason: ['先明确业务问题，再呈现职责与交付，让岗位相关性更容易被识别。', '从任务描述转为“行动—产物—验证”，减少泛泛的能力判断。'][i % 2],
      risk: '结果指标与验收细节尚未提供；核实后使用，避免把建议补充的内容当作事实。',
    }));
    // Suggestions stay visibly marked until the user verifies them.
    resume.sections = resume.sections.map(s => s.title === '工作经历' ? { ...s, lines: s.lines.map(l => revisions.find(r => r.before === l)?.after || l) } : s);
    const result: AnalysisResult = {
      source: { ...input }, score,
      dimensions: [
        { name: '岗位关键词', score, note: '按 JD 关键词与已有材料的直接对应情况估算' },
        { name: '业务场景经验', score: Math.min(96, score + 9), note: '有相关经历，仍需说明场景与复杂度' },
        { name: '成果与数据', score: /\d+%|提升\s*\d|覆盖\s*\d/.test(input.resume) ? 74 : 48, note: '优先补充可验证的成果与指标来源' },
        { name: ai ? 'AI 应用能力' : '专业实践深度', score: ai && /暂无|没有.*AI/.test(input.resume) ? 38 : Math.max(32, score - 12), note: '区分了解、尝试与实际落地' },
        { name: '表达与结构', score: 66, note: '增加个人行动与结果之间的联系' },
      ],
      jd: {
        responsibilities: extractedResponsibilities.slice(0, 4).length ? extractedResponsibilities.slice(0, 4) : jdLines.slice(0, 4),
        hard: hard.length ? hard.slice(0, 4) : ['以原始 JD 为准；补充岗位所需经验、技能与学历的直接证据。'],
        implicit: ['能将模糊需求转化为可交付、可验收的方案。', '能够清楚解释个人贡献与团队协作边界。', '关注实际业务价值，有持续复盘与迭代意识。'],
        keywords: requirements,
        ideal: `具备${requirements.slice(0, 4).join('、')}相关实践，能够结合${input.industry || '目标行业'}业务场景定义问题、推动交付，并用真实证据说明结果的${input.role}候选人。`,
        competencies: matches.map(m => ({ name: m.requirement, importance: /优先/.test(jdLines.find(l => l.toLowerCase().includes(m.requirement.toLowerCase())) || '') ? '加分项' : '重点关注', evidence: `能够展示${m.requirement}相关项目过程、交付物和验收依据` })),
      },
      issues: [
        { priority: 'P0', title: '经历与目标岗位的连接不够明确', detail: `已有经历需要解释为什么能支持${input.role}，仅罗列任务难以展示迁移价值。`, action: '优先重写职业摘要和最相关的两段项目经历。' },
        { priority: 'P0', title: '成果缺少可验证的数据', detail: '任务与交付已经出现，但效果、统计口径和个人贡献尚不完整。', action: '先补充基线、覆盖范围、前后变化及数据来源，不编造提升比例。' },
        { priority: 'P1', title: ai ? 'AI 实践的证据链仍需补齐' : '专业能力还需要具体案例', detail: ai ? '了解工具与正式落地是不同层次；需要说明具体探索过程与能力边界。' : '技能关键词不能替代实际项目中的判断和产物。', action: '通过经历追问补充真实案例；尚未完成的实践明确标为学习或探索。' },
      ],
      matches, questions, revisions, resume,
      interview: {
        questions: [
          `为什么希望应聘${input.role}？你的已有经验如何迁移？`,
          '请用一个具体项目说明你如何发现并定义问题。',
          '项目中最关键的产品或技术取舍是什么？为什么？',
          '你承担的个人职责和团队整体职责如何区分？',
          '简历里的成果来自什么数据？统计口径是什么？',
          '你如何确定需求优先级，拒绝不合理的需求？',
          '跨部门目标不一致时，你是如何推动协作的？',
          ai ? '你会如何评估 AI 输出质量，并处理错误与幻觉？' : '如何定义产品或项目的验收标准？',
          ai ? '你对 Prompt、RAG 和 Agent 的理解分别是什么？' : '你最熟悉的工具在项目中解决了什么问题？',
          '如果重新做这个项目，你会如何改进？',
        ],
        evidence: ['脱敏后的需求文档、原型或关键方案记录。', '项目时间线、职责分工、评审与验收记录。', '原始数据或报表截图，以及指标定义与统计区间。'],
        risks: ['“主导 / 独立负责”：确认是否确实拥有决策权。', '“显著提升 / 大幅降低”：没有可核验数据时应删除。', ai ? '“AI 产品落地”：学习、试用与正式上线需要分开表达。' : '“精通 / 专家”：准备足以证明深度的实际案例。'],
        data: ['业务基线与上线后的同口径数据。', '覆盖用户、部门、仓库或项目范围。', '使用率、任务耗时、错误率及样本规模。'],
        intro: `您好，我是${resume.name === '姓名待补充' ? '本次应聘的候选人' : resume.name}，希望应聘${input.role}。我的经历主要围绕${matches.filter(m => m.strength !== '弱').slice(0, 3).map(m => m.requirement).join('、') || '简历中所述的项目'}展开。我重视从真实问题出发，说明个人职责、方案判断与交付过程。${ai ? '希望将已有业务经验迁移到 AI 应用场景，并如实说明目前的实践边界。' : '希望在目标岗位继续深化专业实践。'}关于具体成果，我会结合可验证的项目材料进行说明。`,
      },
    };
    // A mention with an explicit learning qualifier does not prove production experience.
    if (!lowerResume.trim()) throw new Error('简历内容为空');
    return result;
  },
  async generateBullet(_context, answer) {
    if (!answer.trim()) throw new Error('请先填写追问回答');
    await pause();
    return `${answer.trim().replace(/[。；;]+$/, '')}（用户补充；待补充：结果指标与验证依据）`;
  },
  async rewriteResume({ result, bullets }, style) {
    await pause();
    return applyStyle(withBullets(result.resume, bullets), style);
  },
};
