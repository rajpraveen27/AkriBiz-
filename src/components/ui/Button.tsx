import React from 'react';

type ButtonVariant = 'primary' | 'teal' | 'secondary' | 'ghost' | 'danger';
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> { variant?: ButtonVariant; fullWidth?: boolean; compact?: boolean }

const DIS = 'disabled:bg-slate/30 disabled:text-slate disabled:cursor-not-allowed';
const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: `bg-navy text-white hover:bg-navy-dark active:bg-navy-dark border border-transparent ${DIS}`,
  teal: `bg-teal text-white hover:bg-teal-dark active:bg-teal-dark border border-transparent ${DIS}`,
  secondary: `bg-white text-ink border border-slate/35 hover:bg-cloud active:bg-cloud disabled:bg-cloud disabled:text-slate disabled:cursor-not-allowed`,
  ghost: 'bg-transparent text-navy hover:bg-navy/5 active:bg-navy/10 border border-transparent disabled:text-slate disabled:cursor-not-allowed',
  danger: `bg-danger text-white hover:bg-[#a62424] border border-transparent ${DIS}`,
};

export const Button: React.FC<ButtonProps> = ({ variant = 'primary', fullWidth = false, compact = false, className = '', children, type = 'button', ...rest }) => (
  <button type={type} className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors duration-150 ${compact ? 'px-3.5' : 'px-5'} ${VARIANT_CLASSES[variant]} ${fullWidth ? 'w-full' : ''} ${className}`} {...rest}>
    {children}
  </button>
);
