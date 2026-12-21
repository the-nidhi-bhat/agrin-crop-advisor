import { ArrowUpRight, Camera, CircleHelp, History, ScanLine, Sprout } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from '../components/layout/Brand';
import { LanguageSwitch } from '../components/layout/LanguageSwitch';
import { useAuth } from '../hooks/authContext';
import { useLanguage } from '../hooks/useLanguage';
import { CROPS } from '../lib/crops';
import { cropLabel } from '../lib/cropLabel';
import { useT } from '../lib/strings';
import './field.css';

export function LandingPage() {
  const { user, signedOut } = useAuth();
  const ready = user && !signedOut;
  const { language } = useLanguage();
  const hi = language.id === 'hi';
  const t = useT();
  const steps = [
    [Camera, hi ? 'पत्ती की तस्वीर लें' : 'Photograph a leaf', t('land.how2Copy')],
    [CircleHelp, hi ? 'संभावित कारण समझें' : 'Review possible causes', t('land.trust1')],
    [History, hi ? 'बदलाव पर नज़र रखें' : 'Track changes', t('land.how5Copy')],
  ] as const;

  return (
    <div className="field">
      <header>
        <Brand />
        <nav aria-label={t('layout.navMain')}>
          <a href="#crops">{t('home.supportedCrops')}</a>
          <a href="#guide">{hi ? 'कैसे इस्तेमाल करें' : 'How it works'}</a>
          {ready && <Link to="/health">{t('nav.health')}</Link>}
        </nav>
        <LanguageSwitch />
        <Link className="entry" to={ready ? '/scan' : '/signin'}>
          {ready ? t('land.openApp') : t('gate.signIn')} <ArrowUpRight size={18} aria-hidden />
        </Link>
      </header>
      <main>
        <section className="cover">
          <img src="/landing/hero-1.jpg" alt="" fetchPriority="high" />
          <div>
            <p className="kicker"><Sprout size={20} aria-hidden />{hi ? 'फ़सल स्वास्थ्य गाइड' : 'Crop health field guide'}</p>
            <h1>{hi ? 'पत्तियाँ क्या' : 'What do the'}<br /><em>{hi ? 'कहती हैं?' : 'leaves say?'}</em></h1>
            <p>{hi ? 'पत्ती की तस्वीर से एआई की मदद से संभावित समस्या समझें और जानें कि आगे क्या करें।' : 'Take a leaf photo to explore possible crop problems and get practical next steps with AI.'}</p>
            <Link className="start" to="/scan"><ScanLine aria-hidden />{t('home.scanButton')}</Link>
            {!ready && <Link className="register" to="/signup">{t('gate.createAccount')}</Link>}
          </div>
        </section>
        <section id="crops">
          <h2>{t('scan.stepCrop')}</h2>
          <div className="crop-index">
            {CROPS.map(crop => (
              <Link key={crop.id} to={'/scan?crop=' + crop.id}>
                {cropLabel(crop.name, language.id)}<ArrowUpRight size={17} aria-hidden />
              </Link>
            ))}
          </div>
        </section>
        <section id="guide">
          <img loading="lazy" src="/landing/hero-2.jpg" alt="" />
          <div>
            <h2>{hi ? 'कैसे इस्तेमाल करें' : 'How it works'}</h2>
            {steps.map(([Icon, title, detail]) => (
              <div className="instruction" key={title}>
                <Icon aria-hidden /><div><h3>{title}</h3><p>{detail}</p></div>
              </div>
            ))}
            <p>{t('land.trust2')}</p>
          </div>
        </section>
      </main>
      <footer>
        <Brand />
        <Link to="/health">{t('nav.health')}</Link>
        <Link to="/settings">{t('nav.settings')}</Link>
        <small>{hi ? 'तस्वीरें' : 'Photography'} · Vishal Bhutani, Sudip Rajbanshi / Unsplash · Saifee Art, Dibakar Roy / Pexels</small>
      </footer>
    </div>
  );
}
