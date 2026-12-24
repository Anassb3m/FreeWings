import React from 'react';

interface FilterButtonProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}

const FilterButton: React.FC<FilterButtonProps> = ({ active, onClick, children }) => {
  return (
    <button
      onClick={onClick}
      className={`filter-button ${active ? 'active' : ''}`}
      aria-pressed={active}
    >
      {children}
    </button>
  );
};

export default FilterButton;
