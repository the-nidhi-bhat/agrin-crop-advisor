import { useState } from 'react';
import { Specimen } from '../components/scan/Specimen';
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
  const [tip, setTip] = useState(0);
  const [category, setCategory] = useState(0);
  const tips = hi
    ? ['पूरी पत्ती को फ़्रेम में रखें।', 'प्रभावित किनारे साफ़ दिखाएँ।', 'पत्ती पर फ़ोकस करें और फ़ोन स्थिर रखें।']
    : ['Fit the whole leaf inside the frame.', 'Keep affected edges in view.', 'Focus on the leaf and hold steady.'];
  const groups: [string, string[]][] = [
    [hi ? 'सभी' : 'All crops', []],
    [hi ? 'सब्ज़ियाँ' : 'Vegetables', ['tomato', 'onion', 'chili']],
    [hi ? 'अनाज' : 'Grains', ['paddy', 'wheat', 'maize']],
    [hi ? 'तिलहन' : 'Oilseeds', ['soybean', 'groundnut']],
    [hi ? 'अन्य' : 'Other', ['cotton', 'sugarcane']],
  ];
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
          <div className="cover-copy">
            <p className="kicker"><Sprout size={20} aria-hidden />{hi ? 'एआई फ़सल स्वास्थ्य गाइड' : 'AI crop health guide'}</p>
            <h1>{hi ? 'एक पत्ती से' : 'Read the signs'}<br /><em>{hi ? 'शुरुआत करें।' : 'in a leaf.'}</em></h1>
            <p>{hi ? 'पत्ती की तस्वीर लें। एआई की मदद से संभावित समस्या समझें और अपनी फ़सल की देखभाल के अगले कदम जानें।' : 'Photograph a leaf to check for signs of crop trouble. Get an AI assessment and practical next steps in English or Hindi.'}</p>
            <div className="cover-actions">
              <Link className="start" to="/scan"><ScanLine aria-hidden />{t('home.scanButton')}</Link>
              <a href="#crops">{t('scan.stepCrop')} ↓</a>
            </div>
            {!ready && <Link className="register" to="/signup">{t('gate.createAccount')}</Link>}
          </div>
          <figure className="photo-lesson">
            <div className="finder">
              <img src="/landing/hero-2.jpg" alt={hi ? 'पत्ती की नसों और किनारों का उदाहरण' : 'Close view of leaf veins and edges'} fetchPriority="high" />
              <div className="frame" aria-hidden="true" data-tip={tip} />
              <span><Camera size={16} aria-hidden />{hi ? 'तस्वीर लेने के सुझाव' : 'Photo guide'}</span>
            </div>
            <figcaption>
              <p aria-live="polite">{tips[tip]}</p>
              <div>{tips.map((item, i) => (
                <button type="button" key={item} aria-label={item} aria-pressed={tip === i} onClick={() => setTip(i)}>0{i + 1}</button>
              ))}</div>
            </figcaption>
          </figure>
        </section>
        <section id="crops">
          <div className="directory-heading">
            <h2>{t('scan.stepCrop')}</h2>
            <Link to="/scan?crop=custom">{hi ? 'अन्य फ़सल का नाम लिखें' : 'Enter another crop'} <ArrowUpRight size={18} aria-hidden /></Link>
          </div>
          <div className="filters" role="group" aria-label={hi ? 'फ़सल का प्रकार' : 'Crop category'}>
            {groups.map(([label], index) => (
              <button key={label} type="button" aria-pressed={index === category} onClick={() => setCategory(index)}>{label}</button>
            ))}
          </div>
          <div className="crop-index">
            {CROPS.filter(crop => !category || groups[category][1].includes(crop.id)).map(crop => (
              <Link key={crop.id} to={'/scan?crop=' + crop.id}>
                <Specimen id={crop.id} />
                {cropLabel(crop.name, language.id)}<ArrowUpRight size={17} aria-hidden />
              </Link>
            ))}
          </div>
          <p className="directory-note">{hi ? 'ये फ़सलें जल्दी चुनने के लिए हैं। हर तस्वीर से समस्या पहचानना संभव नहीं है।' : 'These are quick selections. A photo may not be enough to identify the problem.'}</p>
        </section>
        <section id="guide">
          <img loading="lazy" src="/landing/hero-1.jpg" alt="" />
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
