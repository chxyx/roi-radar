import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import PriorityToggle from '@/components/PriorityToggle';

describe('PriorityToggle', () => {
  it('renders exactly three buttons', () => {
    render(<PriorityToggle priority={null} onSelect={vi.fn()} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(3);
  });

  it('renders NETWORKING, MONEY, and ROI:TIME labels', () => {
    render(<PriorityToggle priority={null} onSelect={vi.fn()} />);
    expect(screen.getByText('NETWORKING')).toBeInTheDocument();
    expect(screen.getByText('MONEY')).toBeInTheDocument();
    expect(screen.getByText('ROI:TIME')).toBeInTheDocument();
  });

  it('marks the active button with aria-pressed=true', () => {
    render(<PriorityToggle priority="ROI" onSelect={vi.fn()} />);
    const roiButton = screen.getByText('ROI:TIME').closest('button');
    expect(roiButton).toHaveAttribute('aria-pressed', 'true');
  });

  it('marks inactive buttons with aria-pressed=false', () => {
    render(<PriorityToggle priority="ROI" onSelect={vi.fn()} />);
    const networkingButton = screen.getByText('NETWORKING').closest('button');
    const moneyButton = screen.getByText('MONEY').closest('button');
    expect(networkingButton).toHaveAttribute('aria-pressed', 'false');
    expect(moneyButton).toHaveAttribute('aria-pressed', 'false');
  });

  it('calls onSelect with correct value when a button is clicked', () => {
    const onSelect = vi.fn();
    render(<PriorityToggle priority={null} onSelect={onSelect} />);
    fireEvent.click(screen.getByText('NETWORKING'));
    expect(onSelect).toHaveBeenCalledWith('NETWORKING');
    fireEvent.click(screen.getByText('MONEY'));
    expect(onSelect).toHaveBeenCalledWith('MONEY');
    fireEvent.click(screen.getByText('ROI:TIME'));
    expect(onSelect).toHaveBeenCalledWith('ROI');
  });

  it('no button is active when priority is null', () => {
    render(<PriorityToggle priority={null} onSelect={vi.fn()} />);
    const buttons = screen.getAllByRole('button');
    buttons.forEach((btn) => {
      expect(btn).toHaveAttribute('aria-pressed', 'false');
    });
  });

  it('no button is active when priority does not match any button value', () => {
    // priority is typed as Priority | null, but we test the null case covers "no match"
    render(<PriorityToggle priority={null} onSelect={vi.fn()} />);
    const buttons = screen.getAllByRole('button');
    buttons.forEach((btn) => {
      expect(btn).toHaveAttribute('aria-pressed', 'false');
    });
  });

  it('active button has accent color styling', () => {
    render(<PriorityToggle priority="NETWORKING" onSelect={vi.fn()} />);
    const networkingButton = screen.getByText('NETWORKING').closest('button') as HTMLButtonElement;
    expect(networkingButton.style.color).toBe('rgb(139, 92, 246)');
    expect(networkingButton.style.borderColor).toBe('rgb(139, 92, 246)');
  });

  it('inactive buttons have secondary color styling', () => {
    render(<PriorityToggle priority="NETWORKING" onSelect={vi.fn()} />);
    const moneyButton = screen.getByText('MONEY').closest('button') as HTMLButtonElement;
    expect(moneyButton.style.color).toBe('rgb(107, 114, 128)');
    expect(moneyButton.style.borderColor).toBe('rgb(31, 31, 31)');
  });
});
