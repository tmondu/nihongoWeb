import React from 'react';

/** Hand-drawn ink circle around its children (a slightly wobbly ellipse). */
export const Ring: React.FC<{
  children: React.ReactNode;
  color?: string;
}> = ({ children, color = '#1d1d1b' }) => (
  <span className='relative inline-flex size-7 items-center justify-center'>
    <svg
      viewBox='0 0 28 28'
      className='pointer-events-none absolute inset-0 size-full'
      fill='none'
      stroke={color}
      strokeWidth='1.6'
      strokeLinecap='round'
      aria-hidden='true'
    >
      <path d='M14 2.2C7 2 1.8 7.4 2.1 14.2c.3 6.6 5.6 11.8 12.2 11.6 6.9-.2 11.9-5.2 11.6-12.1C25.6 7 20 2.2 12.6 3.6' />
    </svg>
    <span className='relative'>{children}</span>
  </span>
);
