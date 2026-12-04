import type { Lang } from '../i18n/I18n';

/**
 * Small inline SVG flags (emoji flags do not render on Windows). Spanish uses
 * Colombia, Portuguese uses Brazil and English uses the United States.
 */
export default function Flag({ lang }: { lang: Lang }) {
  return (
    <svg className="flag" viewBox="0 0 30 20" aria-hidden="true" focusable="false">
      {lang === 'es' && (
        <>
          <rect width="30" height="10" fill="#fcd116" />
          <rect y="10" width="30" height="5" fill="#003893" />
          <rect y="15" width="30" height="5" fill="#ce1126" />
        </>
      )}
      {lang === 'pt' && (
        <>
          <rect width="30" height="20" fill="#009c3b" />
          <path d="M15 2.4 27 10 15 17.6 3 10Z" fill="#ffdf00" />
          <circle cx="15" cy="10" r="4.4" fill="#002776" />
          <path d="M10.8 9.1c2.9-.6 5.9-.2 8.5 1.2" stroke="#fff" strokeWidth=".8" fill="none" />
        </>
      )}
      {lang === 'en' && (
        <>
          <rect width="30" height="20" fill="#fff" />
          {[0, 2, 4, 6, 8, 10, 12].map((stripe) => (
            <rect key={stripe} y={(stripe * 20) / 13} width="30" height={20 / 13} fill="#b22234" />
          ))}
          <rect width="12" height={(7 * 20) / 13} fill="#3c3b6e" />
          {[2, 6, 10].flatMap((x) => [2.2, 5.4, 8.6].map((y) => <circle key={x + '-' + y} cx={x} cy={y} r=".7" fill="#fff" />))}
        </>
      )}
    </svg>
  );
}
