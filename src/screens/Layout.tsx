import type { ReactNode } from 'react';
import { Icon } from './Icon';

interface LayoutProps {
  className?: string;
  /** Small gold caps line above the title. */
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  backIcon?: 'back' | 'home';
  children: ReactNode;
  /** Buttons pinned to the bottom of the screen. */
  footer?: ReactNode;
}

export function Layout({
  className = '',
  eyebrow,
  title,
  subtitle,
  onBack,
  backLabel = 'Back',
  backIcon = 'back',
  children,
  footer,
}: LayoutProps) {
  return (
    <div className={`screen ${className}`}>
      {(onBack || title) && (
        <header className="screen-header">
          {onBack && (
            <button className="back-button" onClick={onBack}>
              <Icon name={backIcon} size={16} />
              {backLabel}
            </button>
          )}
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          {title && <h1 className="screen-title">{title}</h1>}
          {subtitle && <p className="screen-subtitle">{subtitle}</p>}
        </header>
      )}
      <main className="screen-body">{children}</main>
      {footer && <footer className="screen-footer">{footer}</footer>}
    </div>
  );
}
