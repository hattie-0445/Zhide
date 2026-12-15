import type { MaterialInput } from '../types';

export const emptyInput: MaterialInput = {
  role: '', industry: '企业服务 / SaaS', company: '成长型科技公司', stage: '在职看机会',
  abilities: '', jd: '', resume: '', extra: '',
};

export const exampleInput: MaterialInput = {
  role: 'AI 产品经理',
  industry: '企业服务 / SaaS',
  company: '成长型科技公司',
  stage: '转型 / 跨领域求职',
  abilities: '业务场景理解、复杂流程设计、数据驱动、ToB 产品经验',
  jd: `AI 产品经理｜企业智能应用方向

岗位职责
1. 面向企业客户，挖掘 ERP、供应链与经营分析中的 AI 应用场景，定义产品路线图。
2. 负责智能知识助手、数据问答等产品从需求调研、PRD、原型设计到上线的完整生命周期。
3. 与算法、研发、设计团队协作，设计 Prompt、RAG 知识检索方案与人机协作流程。
4. 建立产品效果评估体系，跟踪准确率、任务完成率、使用率和业务收益，持续迭代。

任职要求
1. 本科及以上学历，3–5 年产品经理经验，有 ToB / SaaS 项目经历。
2. 熟悉大模型基本能力与边界，理解 Prompt、RAG、Agent 的应用方式。
3. 具备需求分析、跨团队协作和数据分析能力，可使用 SQL。
4. 有 AI 应用落地经验者优先，具备 ERP / WMS / 经营分析经验者优先。`,
  resume: `林予安
手机：138 0000 2689 | 邮箱：lin.yuan@example.com | 杭州
4 年产品经理经验 | 本科

工作经历
云序科技有限公司｜产品经理｜2022.07—至今
负责企业 ERP、WMS 及经营数据报表的需求调研、功能设计和项目交付。
对接销售、仓储、财务等业务部门，编写 PRD，组织需求评审并跟进研发上线。
使用 SQL 分析业务数据，制作经营数据报表，为运营提供支持。

项目经历
ERP 采购与库存协同：梳理采购、入库、库存核对流程，设计权限与异常处理规则，推动多部门协同上线。
WMS 仓储作业优化：负责入库、拣货、盘点模块设计，访谈一线仓管，协调研发交付。
经营数据报表：统一销售、库存、资金等指标口径，搭建经营分析看板。

技能工具
Axure、Figma、SQL、Excel、飞书；了解 ChatGPT，尝试过 Prompt 编写，暂无正式 AI 项目上线经历。

教育背景
浙江工业大学｜信息管理与信息系统｜本科｜2018.09—2022.06`,
  extra: '希望转型 AI 产品经理，突出业务理解与复杂流程抽象能力。正在学习大模型和 RAG，希望诚实呈现 AI 项目经验的不足，不编造业绩数据。',
};

export const steps = [
  { title: '输入材料', subtitle: '建立你的求职上下文' },
  { title: 'JD 解析', subtitle: '读懂岗位的真实期待' },
  { title: '简历诊断', subtitle: '找到值得改进的地方' },
  { title: '匹配分析', subtitle: '让经历与要求对上号' },
  { title: '经历追问', subtitle: '挖掘被忽略的价值' },
  { title: '简历优化', subtitle: '把能力写得更清楚' },
  { title: '面试准备', subtitle: '为每一段经历做好准备' },
  { title: '导出结果', subtitle: '带着更好的简历出发' },
];
