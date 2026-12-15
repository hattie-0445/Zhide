import { describe, expect, it } from 'vitest';
import { mockAgent, validateInput, serializeResume, applyStyle } from './mockAgent';
import { exampleInput, emptyInput } from '../data/example';

describe('material validation', () => {
  it('rejects missing required fields and whitespace', () => {
    expect(Object.keys(validateInput({ ...emptyInput, role: '  ' }))).toEqual(['role', 'jd', 'resume']);
    expect(validateInput(exampleInput)).toEqual({});
  });
});
describe('mock Agent contract', () => {
  it('produces complete bounded analysis for the supplied material', async () => {
    const result = await mockAgent.analyze(exampleInput);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.questions).toHaveLength(8);
    expect(result.interview.questions).toHaveLength(10);
    expect(result.matches.length).toBeGreaterThan(3);
    expect(result.resume.sections.map(s => s.title)).toEqual(['求职意向', '职业摘要', '核心能力', '工作经历', '项目经历', '技能工具', '教育背景']);
  });
  it('never leaks sample identity or employers into other users’ results', async () => {
    const result = await mockAgent.analyze({ ...emptyInput, role: '前端工程师', jd: '负责 React TypeScript Web 开发', resume: '姓名：李明\n前端工程师\n独立完成 React 组件库' });
    const text = JSON.stringify(result);
    expect(text).toContain('李明');
    expect(text).toContain('React');
    expect(text).not.toContain('林予安');
    expect(text).not.toContain('云序科技');
    expect(text).not.toContain('WMS');
  });
  it('rejects blank interview answers instead of creating evidence', async () => {
    await expect(mockAgent.generateBullet({ input: exampleInput, question: '项目成果？' }, '   ')).rejects.toThrow('请先填写');
  });
  it('retains supplied evidence without inventing metrics', async () => {
    const bullet = await mockAgent.generateBullet({ input: exampleInput, question: '项目成果？' }, '完成库存预警功能，试点覆盖 6 个仓库');
    expect(bullet).toContain('6 个仓库');
    expect(bullet).not.toMatch(/\d+%/);
    expect(bullet).toContain('待补充');
  });
  it.each(['concise', 'modest', 'ai', 'saas'] as const)('rewrites using %s without losing the original evidence', async style => {
    const result = await mockAgent.analyze(exampleInput);
    const rewritten = applyStyle(result.resume, style);
    expect(rewritten.style).toBe(style);
    expect(rewritten.name).toBe('林予安');
    expect(serializeResume(rewritten)).toContain('求职意向');
    expect(serializeResume(rewritten)).toContain('待补充');
  });
  it('exports all resume sections as plain text', async () => {
    const result = await mockAgent.analyze(exampleInput);
    const text = serializeResume(result.resume);
    expect(text).toContain('林予安');
    expect(text).toContain('教育背景');
    expect(text).not.toContain('<');
    expect(text).not.toContain('[object Object]');
  });
});
