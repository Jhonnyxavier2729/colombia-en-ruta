import { useId, useState, type ReactNode } from 'react';

/**
 * Small tooltip shown on hover or keyboard focus (and on tap, which focuses
 * the trigger). Escape hides it. The bubble text is also linked with
 * aria-describedby so screen readers read it.
 */
export default function InfoTip({ trigger, children, className, label }: {
  trigger: ReactNode;
  children: ReactNode;
  className?: string;
  /** Accessible name for the trigger when its visible content is not enough. */
  label?: string;
}) {
  const id = useId();
  const [hidden, setHidden] = useState(false);
  return (
    <span
      className={'info-tip' + (hidden ? ' is-hidden' : '') + (className ? ' ' + className : '')}
      onMouseLeave={() => setHidden(false)}
      onBlur={() => setHidden(false)}
    >
      <span
        className="info-tip-trigger"
        tabIndex={0}
        role="button"
        aria-label={label}
        aria-describedby={id}
        onKeyDown={(event) => event.key === 'Escape' && setHidden(true)}
      >
        {trigger}
      </span>
      <span className="info-tip-bubble" role="tooltip" id={id}>{children}</span>
    </span>
  );
}
