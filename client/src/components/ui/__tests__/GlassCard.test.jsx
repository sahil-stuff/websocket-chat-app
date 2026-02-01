import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import GlassCard from '../GlassCard';

/**
 * Unit tests for GlassCard component
 * Tests glassmorphism styling, hover effects, and accessibility
 */
describe('GlassCard Component', () => {
  it('renders children correctly', () => {
    render(
      <GlassCard>
        <div>Test Content</div>
      </GlassCard>
    );
    
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('applies glassmorphism classes', () => {
    const { container } = render(
      <GlassCard>
        <div>Test</div>
      </GlassCard>
    );
    
    const card = container.firstChild;
    expect(card).toHaveClass('backdrop-blur-[10px]');
    expect(card).toHaveClass('bg-white/10');
    expect(card).toHaveClass('border');
    expect(card).toHaveClass('rounded-[20px]');
    expect(card).toHaveClass('shadow-glass');
  });

  it('applies hover effects by default', () => {
    const { container } = render(
      <GlassCard>
        <div>Test</div>
      </GlassCard>
    );
    
    const card = container.firstChild;
    expect(card).toHaveClass('hover:scale-[1.02]');
    expect(card).toHaveClass('hover:-translate-y-1');
    expect(card).toHaveClass('hover:shadow-glass-hover');
  });

  it('disables hover effects when hover prop is false', () => {
    const { container } = render(
      <GlassCard hover={false}>
        <div>Test</div>
      </GlassCard>
    );
    
    const card = container.firstChild;
    expect(card).not.toHaveClass('hover:scale-[1.02]');
  });

  it('applies custom className', () => {
    const { container } = render(
      <GlassCard className="custom-class">
        <div>Test</div>
      </GlassCard>
    );
    
    const card = container.firstChild;
    expect(card).toHaveClass('custom-class');
  });

  it('handles onClick events', () => {
    let clicked = false;
    const handleClick = () => { clicked = true; };
    
    const { container } = render(
      <GlassCard onClick={handleClick}>
        <div>Test</div>
      </GlassCard>
    );
    
    const card = container.firstChild;
    card.click();
    expect(clicked).toBe(true);
  });

  it('applies cursor-pointer when onClick is provided', () => {
    const { container } = render(
      <GlassCard onClick={() => {}}>
        <div>Test</div>
      </GlassCard>
    );
    
    const card = container.firstChild;
    expect(card).toHaveClass('cursor-pointer');
  });
});
