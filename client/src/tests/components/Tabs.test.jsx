import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

// Simple Tabs component
const Tabs = ({ tabs, activeTab, onChange }) => (
  <div>
    <div data-testid="tab-list">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          data-testid={`tab-${tab.id}`}
          className={activeTab === tab.id ? 'active' : ''}
          onClick={() => onChange?.(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
    <div data-testid="tab-content">
      {tabs.find(t => t.id === activeTab)?.content}
    </div>
  </div>
);

describe('Tabs Component', () => {
  const tabs = [
    { id: 'tab1', label: 'Tab 1', content: 'Content 1' },
    { id: 'tab2', label: 'Tab 2', content: 'Content 2' },
    { id: 'tab3', label: 'Tab 3', content: 'Content 3' }
  ];

  it('should render all tabs', () => {
    render(<Tabs tabs={tabs} activeTab="tab1" />);
    expect(screen.getByText('Tab 1')).toBeInTheDocument();
    expect(screen.getByText('Tab 2')).toBeInTheDocument();
    expect(screen.getByText('Tab 3')).toBeInTheDocument();
  });

  it('should show active tab content', () => {
    render(<Tabs tabs={tabs} activeTab="tab1" />);
    expect(screen.getByTestId('tab-content')).toHaveTextContent('Content 1');
  });

  it('should mark active tab', () => {
    render(<Tabs tabs={tabs} activeTab="tab2" />);
    expect(screen.getByTestId('tab-tab2')).toHaveClass('active');
  });

  it('should call onChange when tab clicked', () => {
    const handleChange = vi.fn();
    render(<Tabs tabs={tabs} activeTab="tab1" onChange={handleChange} />);
    
    fireEvent.click(screen.getByText('Tab 2'));
    expect(handleChange).toHaveBeenCalledWith('tab2');
  });

  it('should update content when active tab changes', () => {
    const { rerender } = render(<Tabs tabs={tabs} activeTab="tab1" />);
    expect(screen.getByTestId('tab-content')).toHaveTextContent('Content 1');
    
    rerender(<Tabs tabs={tabs} activeTab="tab3" />);
    expect(screen.getByTestId('tab-content')).toHaveTextContent('Content 3');
  });
});
