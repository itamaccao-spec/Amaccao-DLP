import type { ButtonHTMLAttributes } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' };

export function Button({ variant = 'primary', className = '', ...rest }: Props) {
  const cls = variant === 'ghost' ? 'btn btn-ghost' : 'btn';
  return <button className={`${cls} ${className}`} {...rest} />;
}
