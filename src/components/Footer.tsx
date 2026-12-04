import { FiArrowUp } from 'react-icons/fi';
import { useI18n } from '../i18n/I18n';
import { Brand } from './Header';

export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <div className="footer-top">
          <div className="footer-about">
            <Brand />
            <p>{t('footer.about')}</p>
          </div>
          <nav className="footer-col" aria-labelledby="footer-explore">
            <h2 id="footer-explore">{t('footer.explore')}</h2>
            <ul>
              <li><a href="#experiencias">{t('nav.experiences')}</a></li>
              <li><a href="#explorar">{t('nav.map')}</a></li>
              <li><a href="#cotizar">{t('nav.quote')}</a></li>
            </ul>
          </nav>
        </div>
        <div className="footer-bottom">
          <span>{t('footer.made')}</span>
          <a className="footer-top-link" href="#inicio">
            {t('footer.top')} <FiArrowUp aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
