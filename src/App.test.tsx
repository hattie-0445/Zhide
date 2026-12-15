import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';

describe('职得 workflow', () => {
  it('searches non-product roles across job families and saves a selected role', () => {
    render(<App />);
    const role = screen.getByRole('combobox', { name: '期望职位' });
    fireEvent.focus(role);
    fireEvent.change(role, { target: { value: '护士' } });
    expect(screen.getByText('医疗健康 / 护理')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: '护士' }));
    expect(role).toHaveValue('护士');
  });

  it.each([
    ['Java', '互联网 / 技术'],
    ['会计', '财务 / 会计 / 审计'],
    ['教师', '教育 / 培训 / 科研'],
    ['AI 产品经理', '产品 / 运营'],
    ['证券', '金融 / 保险'],
    ['律师', '咨询 / 翻译 / 法律'],
    ['游戏策划', '游戏 / 动漫'],
  ])('finds %s in the %s job family', (query, family) => {
    render(<App />);
    const role = screen.getByRole('combobox', { name: '期望职位' });
    fireEvent.focus(role);
    fireEvent.change(role, { target: { value: query } });
    expect(screen.getByText(family)).toBeInTheDocument();
  });

  it('offers non-tech industry categories such as healthcare and manufacturing', () => {
    render(<App />);
    const industry = screen.getByRole('combobox', { name: '期望行业' });
    fireEvent.focus(industry);
    fireEvent.change(industry, { target: { value: '医疗' } });
    expect(screen.getByRole('option', { name: '医疗健康 / 生物医药' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: '医疗健康 / 生物医药' }));
    expect(industry).toHaveValue('医疗健康 / 生物医药');
  });

  it('shows the full industry list when opening the selector, regardless of saved default', () => {
    render(<App />);
    fireEvent.focus(screen.getByRole('combobox', { name: '期望行业' }));
    expect(screen.getByRole('option', { name: '金融 / 银行 / 证券 / 保险' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '医疗健康 / 生物医药' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: '制造业 / 工业自动化' })).toBeInTheDocument();
  });

  it('keeps explicit manual-entry actions for both position and industry', () => {
    render(<App />);
    fireEvent.focus(screen.getByRole('combobox', { name: '期望职位' }));
    fireEvent.click(screen.getByRole('button', { name: '手动输入职位' }));
    expect(screen.getByRole('combobox', { name: '期望职位' })).toHaveFocus();
    expect(screen.queryByRole('listbox', { name: /职位/ })).not.toBeInTheDocument();

    fireEvent.focus(screen.getByRole('combobox', { name: '期望行业' }));
    fireEvent.click(screen.getByRole('button', { name: '手动输入行业' }));
    expect(screen.getByRole('combobox', { name: '期望行业' })).toHaveFocus();
  });

  it('closes open suggestions when the user clicks elsewhere on the page', () => {
    render(<App />);
    fireEvent.focus(screen.getByRole('combobox', { name: '期望职位' }));
    expect(screen.getByRole('listbox', { name: /职位/ })).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('listbox', { name: /职位/ })).not.toBeInTheDocument();

    fireEvent.focus(screen.getByRole('combobox', { name: '期望行业' }));
    expect(screen.getByRole('listbox', { name: '行业选项' })).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('listbox', { name: '行业选项' })).not.toBeInTheDocument();
  });

  it('offers manufacturing as an industry search result', () => {
    render(<App />);
    const industry = screen.getByRole('combobox', { name: '期望行业' });
    fireEvent.focus(industry);
    fireEvent.change(industry, { target: { value: '制造' } });
    expect(screen.getByRole('option', { name: '制造业 / 工业自动化' })).toBeInTheDocument();
  });

  it('validates empty materials without starting an analysis', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /开始分析/ }));
    expect(screen.getByText('请填写目标岗位')).toBeInTheDocument();
    expect(screen.getByText('请粘贴目标 JD')).toBeInTheDocument();
  });
  it('completes the example-to-bullet-to-export path and restores locally', async () => {
    const { unmount } = render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /使用示例数据/ }));
    expect(screen.getByRole('combobox', { name: '期望职位' })).toHaveValue('AI 产品经理');
    fireEvent.click(screen.getByRole('button', { name: /开始分析/ }));
    expect(screen.getByRole('button', { name: /分析中/ })).toBeDisabled();
    await screen.findByRole('heading', { name: '读懂岗位，找准发力点' }, { timeout: 7000 });
    fireEvent.click(screen.getByRole('button', { name: /经历追问/ }));
    fireEvent.change(screen.getByLabelText('追问回答 1'), { target: { value: '我负责库存预警，覆盖 6 个仓库。' } });
    fireEvent.click(screen.getAllByRole('button', { name: /生成优化表达/ })[0]);
    await screen.findByText(/待补充：结果指标/);
    fireEvent.click(within(screen.getByRole('navigation', { name: '简历优化流程' })).getByRole('button', { name: /简历优化/ }));
    fireEvent.click(screen.getByRole('button', { name: '最终简历' }));
    expect(screen.getByText(/我负责库存预警，覆盖 6 个仓库/)).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('navigation', { name: '简历优化流程' })).getByRole('button', { name: /面试准备/ }));
    expect(screen.getByRole('heading', { name: '把简历里的每句话，都准备好' })).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('navigation', { name: '简历优化流程' })).getByRole('button', { name: /导出结果/ }));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    fireEvent.click(screen.getByRole('button', { name: /复制最终简历/ }));
    await screen.findByRole('dialog');
    expect((screen.getByLabelText('手动复制简历') as HTMLTextAreaElement).value).toContain('6 个仓库');
    fireEvent.click(screen.getByRole('button', { name: '关闭弹窗' }));
    unmount();
    render(<App />);
    await waitFor(() => expect(screen.getByRole('heading', { name: '准备好，向下一个机会出发' })).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /清除数据/ }));
    fireEvent.click(screen.getByRole('button', { name: '确认清除' }));
    expect(screen.getByRole('combobox', { name: '期望职位' })).toHaveValue('');
  }, 15000);
});
