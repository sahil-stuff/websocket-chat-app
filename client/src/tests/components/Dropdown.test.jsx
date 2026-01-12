import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useState } from 'react';

// Simple Dropdown component
const Dropdown = ({ trigger, items, onSelect }) => {
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <div>
      <button data-testid="dropdown-trigger" onClick={() => setIsOpen(!isOpen)}>
        {trigger}
      </button>
      {isOpen && (
        <ul data-testid="dropdown-menu">
          {items.map((item, index) => (
            <li
              key={index}
              data-testid={`dropdown-item-${index}`}
              onClick={() => {
                onSelect?.(item);
                setIsOpen(false);
              }}
            >
              {item.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

describe('Dropdown Component', () => {
  const items = [
    { label: 'Option 1', value: 1 },
    { label: 'Option 2', value: 2 },
    { label: 'Option 3', value: 3 }
  ];

  it('should render trigger button', () => {
    render(<Dropdown trigger="Select" items={items} />);
    expect(screen.getByTestId('dropdown-trigger')).toHaveTextContent('Select');
  });

  it('should not show menu initially', () => {
    render(<Dropdown trigger="Select" items={items} />);
    expect(screen.queryByTestId('dropdown-menu')).not.toBeInTheDocument();
  });

  it('should show menu when trigger clicked', () => {
    render(<Dropdown trigger="Select" items={items} />);
    
    fireEvent.click(screen.getByTestId('dropdown-trigger'));
    expect(screen.getByTestId('dropdown-menu')).toBeInTheDocument();
  });

  it('should render all items', () => {
    render(<Dropdown trigger="Select" items={items} />);
    
    fireEvent.click(screen.getByTestId('dropdown-trigger'));
    expect(screen.getByText('Option 1')).toBeInTheDocument();
    expect(screen.getByText('Option 2')).toBeInTheDocument();
    expect(screen.getByText('Option 3')).toBeInTheDocument();
  });

  it('should call onSelect when item clicked', () => {
    const handleSelect = vi.fn();
    render(<Dropdown trigger="Select" items={items} onSelect={handleSelect} />);
    
    fireEvent.click(screen.getByTestId('dropdown-trigger'));
    fireEvent.click(screen.getByText('Option 2'));
    
    expect(handleSelect).toHaveBeenCalledWith(items[1]);
  });

  it('should close menu after item selection', () => {
    render(<Dropdown trigger="Select" items={items} />);
    
    fireEvent.click(screen.getByTestId('dropdown-trigger'));
    fireEvent.click(screen.getByText('Option 1'));
    
    expect(screen.queryByTestId('dropdown-menu')).not.toBeInTheDocument();
  });
});
