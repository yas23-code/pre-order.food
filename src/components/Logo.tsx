import { UtensilsCrossed } from 'lucide-react';
import { Link } from 'react-router-dom';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export function Logo({ size = 'md', showText = true }: LogoProps) {
  const sizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-14 w-14',
  };
  
  const textClasses = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-3xl',
  };

  return (
    <Link to="/" className="flex items-center gap-2 group">
      <img
        src="/preorder_logo.jpg"
        alt="Preorder logo"
        className={`${size === 'lg' ? 'h-14' : size === 'md' ? 'h-10' : 'h-8'} w-auto object-contain`}
        loading="eager"
      />
      {showText && (
        <span className={`${textClasses[size]} font-bold font-display`}>
          <span className="text-foreground">Pre</span>
          <span className="text-gradient">order</span>
        </span>
      )}
    </Link>
  );
}
