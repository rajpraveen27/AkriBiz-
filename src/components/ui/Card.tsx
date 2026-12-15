import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PADDING_MAP = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
};

export const Card: React.FC<CardProps> = ({ children, className = '', padding = 'md' }) => {
  return (
    <div
      className={`min-w-0 max-w-full rounded-card border border-[#DCE3EC] bg-white shadow-card ${PADDING_MAP[padding]} ${className}`}
    >
      {children}
    </div>
  );
};
