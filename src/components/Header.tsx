import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { FiCheck, FiChevronDown } from 'react-icons/fi';
import { languages, useI18n, type Lang } from '../i18n/I18n';
import Flag from './Flag';

export function Brand() {
  const { t } = useI18n();
  return (
    <a className="brand" href="#inicio" aria-label={t('brand.home')}>
      <img src="/mark.svg" alt="" width="40" height="40" />
      <span>Colombia <em>en Ruta</em></span>
    </a>
  );
}

function LanguageSwitcher() {
  const { t, lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const current = languages.find((option) => option.code === lang) ?? languages[0];

  // Close on outside click.
  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]);

  // Move focus to the selected option when the menu opens.
  useEffect(() => {
    if (open) listRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
  }, [open]);

  function choose(code: Lang) {
    setLang(code);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onMenuKey(event: KeyboardEvent<HTMLUListElement>) {
    const items = [...(listRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (move) {
      event.preventDefault();
      items[(index + move + items.length) % items.length]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus();
    } else if (event.key === 'Escape') {
      setOpen(false);
      buttonRef.current?.focus();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  }

  return (
    <div className="lang-select" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="lang-select-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={current.label + ' · ' + t('lang.label') + ': ' + current.name}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Flag lang={current.code} />
        <span>{current.label}</span>
        <FiChevronDown className="lang-select-chevron" aria-hidden="true" />
      </button>
      {open && (
        <ul ref={listRef} className="lang-select-menu" role="menu" aria-label={t('lang.label')} onKeyDown={onMenuKey}>
          {languages.map((option) => (
            <li key={option.code} role="none">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={option.code === lang}
                lang={option.htmlLang}
                onClick={() => choose(option.code)}
              >
                <Flag lang={option.code} />
                <span>{option.name}</span>
                {option.code === lang && <FiCheck className="lang-select-check" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function Header() {
  const { t } = useI18n();
  const navigation = [
    ['#experiencias', t('nav.experiences')],
    ['#explorar', t('nav.map')],
    ['#cotizar', t('nav.quote')],
  ] as const;
  return (
    <header className="masthead" id="inicio">
      <a className="skip-link" href="#contenido">{t('skip')}</a>
      <div className="shell masthead-inner">
        <Brand />
        <div className="masthead-end">
          <nav aria-label={t('nav.label')}>
            {navigation.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
}
