import { confidenceLabel, conditionLabel } from '../../lib/reading';
import { cropLabel } from '../../lib/cropLabel';
import {
  ArrowLeft,
  Camera,
  Info,
  MessageSquareText,
  PhoneCall,
  Sprout,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LANGUAGES, getLanguageById } from '../../lib/languages';
import { useLanguage } from '../../hooks/useLanguage';
import { usePresentation } from '../../hooks/usePresentation';
import { pickVoice, useTTS } from '../../hooks/useTTS';
import { translateAdvisory, type TranslateResult } from '../../lib/translate';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { controlClass } from '../ui/Field';
import { useT } from '../../lib/strings';

import { EvidenceSection } from './EvidenceSection';
import {
  confidenceTone,
  healthState,
  HEALTH_STATE_LABEL,
} from '../../lib/health';

export interface ScanResultData {
  id: string;
  disease: string;
  symptoms: string;
  advisory: string;
  confidence: string | null;
  weather: null;
  translatedAdvisory: string;
  smsStatus: { simulated: boolean; to?: string | null } | null;
}

interface ScanResultProps {
  result: ScanResultData;
  crop: string;
  imageUrl?: string | null;
  onReset: () => void;
}

function SectionTitle({ n, children }: { n: string; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 font-bold text-ink">
      <span className="text-xs font-extrabold text-primary">{n}</span>
      {children}
    </h2>
  );
}

export function ScanResult({ result, crop, imageUrl, onReset }: ScanResultProps) {
  const { language, setLanguage } = useLanguage();
  const { isSupported, isSpeaking, voices, speak, stop } = useTTS();
  const { presentation } = usePresentation();
  const t = useT();
  const locale = language.id;
  const languageName = (id: string) =>
    locale === 'hi' ? (id === 'hi' ? 'हिंदी' : 'अंग्रेज़ी') : getLanguageById(id).name;

  // Guidance is shown in the persisted language. Translations are cached per
  // language during this visit. English is immediate,
  // everything else is fetched from the translate Edge Function on demand.
  const [langId, setLangId] = useState<string>(() => language.id);
  const [translations, setTranslations] = useState<Record<string, string>>(() => ({
    en: result.advisory,
  }));
  const [isTranslating, setIsTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<{
    language: string;
    message: string;
  } | null>(null);
  const requestRef = useRef(0);

  const state = healthState(result?.disease);

  const guidanceAvailable = Boolean(result?.advisory?.trim());
  const currentLanguage = getLanguageById(langId);

  // `shownLangId` is the language whose text we actually have. While a chosen
  // translation loads, we keep rendering the last available guidance (usually
  // English) under its OWN lang attribute — never translated-looking text
  // mislabeled as the target language.
  const shownLangId = translations[langId] ? langId : 'en';
  const shownLanguage = getLanguageById(shownLangId);
  const guidanceText = translations[shownLangId] ?? result.advisory;
  const voiceAvailable = isSupported && pickVoice(voices, shownLanguage) !== null;
  // A device usually has no voice for the language on screen. Reading Hindi
  // text with an English voice is unintelligible, so fall back to the English
  // advisory in an installed voice and label the button with the language that
  // is actually spoken. With no voices at all this stays disabled and says so.
  const spokenLanguage = voiceAvailable ? shownLanguage : getLanguageById('en');
  const spokenText = voiceAvailable ? guidanceText : (translations.en ?? '');
  const canPlay =
    isSupported && Boolean(spokenText) && pickVoice(voices, spokenLanguage) !== null;

  // If the persisted language isn't cached yet, fetch it on mount so the
  // default view is actually in the language the user asked for.
  const bootedRef = useRef(false);
  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;
    if (guidanceAvailable && !translations[langId]) void chooseGuidanceLanguage(langId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chooseGuidanceLanguage = async (id: string) => {
    const request = ++requestRef.current;
    const previous = langId;
    setLangId(id);
    stop();
    setTranslateError(null);
    if (translations[id]) {
      setIsTranslating(false);
      setLanguage(id);
      return;
    }

    setIsTranslating(true);
    try {
      const translation: TranslateResult = await translateAdvisory(result.id, id);
      if (requestRef.current !== request) return;
      if (!translation.translatedText?.trim() || translation.language !== id) {
        throw new Error(t('result.couldNotLoadFallback'));
      }
      setLanguage(id);
      setTranslations((prev) => ({ ...prev, [id]: translation.translatedText }));
    } catch (err) {
      if (requestRef.current !== request) return;
      // Keep showing a language we actually have, and say so plainly.
      setLangId(translations[previous] ? previous : 'en');
      setTranslateError({
        language: id,
        message: err instanceof Error ? err.message : t('result.couldNotLoadFallback'),
      });
    } finally {
      if (requestRef.current === request) setIsTranslating(false);
    }
  };

  const retryTranslation = () => {
    if (translateError) void chooseGuidanceLanguage(translateError.language);
  };

  const smsTo =
    result.smsStatus?.to && result.smsStatus.to !== 'Unknown'
      ? result.smsStatus.to
      : null;

  const guidanceCard = (
    <div className="advice-body">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-bold text-ink">{t('result.languageGuidance')}</h3>
          <p className="mt-1 text-xs text-muted">{t('result.translatedOnDemand')}</p>
        </div>
        <label className="flex min-w-0 flex-col gap-1 sm:min-w-44">
          <span className="text-xs font-semibold text-muted">
            {t('result.guidanceLanguage')}
          </span>
          <select
            id="guidance-language"
            aria-label={t('result.guidanceLanguage')}
            value={langId}
            onChange={(e) => void chooseGuidanceLanguage(e.target.value)}
            className={`${controlClass} min-h-11`}
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nativeName} · {l.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {guidanceText && (
        <>
          <p className="mt-3 text-xs font-semibold text-muted">
            {t('result.guidanceLabel', { language: languageName(shownLanguage.id) })}
          </p>
          <p lang={shownLangId} className="advisory-copy" aria-live="polite">{guidanceText}</p>
        </>
      )}
      {isTranslating && (
        <p aria-live="polite" className="mt-2 text-sm font-medium text-muted">
          {t('result.loadingGuidance', { language: languageName(currentLanguage.id) })}
        </p>
      )}
      {translateError && (
        <div
          role="alert"
          className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-control border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-medium text-danger"
        >
          <span>
            {t('result.couldNotLoad', {
              language: languageName(translateError.language),
              message: locale === 'hi' ? t('result.couldNotLoadFallback') : translateError.message.replaceAll('AgriN', 'AgriX'),
            })}
          </span>
          <button
            type="button"
            onClick={retryTranslation}
            className="min-h-11 font-bold underline underline-offset-2"
          >
            {t('common.tryAgain')}
          </button>
        </div>
      )}
      <div className="mt-4 border-t border-primary/15 pt-3">
        <p className="text-xs font-semibold text-muted">{t('result.simpleVoice')}</p>
        <Button
          variant="secondary"
          className="mt-2 w-full sm:w-auto"
          onClick={() => (isSpeaking ? stop() : speak(spokenText, spokenLanguage))}
          disabled={!canPlay}
          aria-label={
            isSpeaking
              ? t('result.stopAria', { language: languageName(spokenLanguage.id) })
              : t('result.playAria', { language: languageName(spokenLanguage.id) })
          }
        >
          {isSpeaking ? <VolumeX size={17} aria-hidden /> : <Volume2 size={17} aria-hidden />}
          {isSpeaking ? t('result.playing') : t('result.play')}{canPlay && ' · ' + languageName(spokenLanguage.id)}
        </Button>
        {canPlay && !voiceAvailable && (
          <p className="mt-2 font-semibold" aria-live="polite">
            {locale === 'hi' ? 'ऑडियो अंग्रेज़ी में चलेगा।' : 'Playback will use the English guidance.'}
          </p>
        )}
        {!voiceAvailable && isSupported && (
          <p className="mt-2 text-xs text-muted">
            {t('result.voiceMissing', { language: languageName(shownLanguage.id) })}
          </p>
        )}
        {!isSupported && (
          <p className="mt-2 text-xs text-muted">{t('result.audioUnavailable')}</p>
        )}
      </div>
    </div>
  );

  const tail = (
    <>
      {/* SMS status — honestly labeled */}
      {result.smsStatus && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-control border border-accent/40 bg-accent-soft p-4 text-sm"
        >
          {result.smsStatus.simulated ? (
            <MessageSquareText size={18} className="mt-0.5 shrink-0 text-accent-deep" aria-hidden />
          ) : (
            <PhoneCall size={18} className="mt-0.5 shrink-0 text-accent-deep" aria-hidden />
          )}
          <p className="leading-relaxed text-accent-deep">
            {result.smsStatus.simulated
              ? t('result.smsSimulated', {
                  to: smsTo || t('result.yourPhoneNumber'),
                })
              : t('result.smsSent', { to: smsTo || t('result.yourPhoneNumber') })}
          </p>
        </div>
      )}

      {/* Trust / advisory boundary */}
      <div className="flex items-start gap-3 rounded-control border border-line bg-sunken/60 p-4 text-sm text-muted">
        <Info size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden />
        <p className="leading-relaxed">{t('result.trust')}</p>
      </div>

      {/* Actions — only existing functionality */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button size="lg" onClick={onReset} className="w-full sm:w-auto">
          <Camera size={17} aria-hidden />
          {t('result.scanAnother')}
        </Button>
        <Button variant="secondary" size="lg" to="/health" className="w-full sm:w-auto">
          <Sprout size={17} aria-hidden />
          {t('result.viewHealth')}
        </Button>
        <Button variant="ghost" size="lg" to="/" className="w-full sm:w-auto sm:ml-auto">
          <ArrowLeft size={17} aria-hidden />
          {t('result.backHome')}
        </Button>
      </div>
    </>
  );
  const hi = locale === 'hi';
  const uncertain = !state || state === 'unrecognized' || result.confidence?.toLowerCase() === 'low';
  const confidence = result.confidence && confidenceLabel(result.confidence, locale);
  const condition = conditionLabel(result.disease, result.confidence, locale);
  const simple = presentation === 'simple';
  const label = cropLabel(crop, locale);

  return (
    <article className="report" data-state={uncertain ? 'uncertain' : state}>
      <header>
        <p className="eyeline">{t('result.eyebrow', { crop: label })}</p>
        <h1 tabIndex={-1}>{t('result.title')}</h1>
        <p className="text-muted">{t('result.caveat')}</p>
      </header>
      <section className="finding">
        {imageUrl && (
          <img src={imageUrl} alt={t('result.photoAlt', { crop: label })} />
        )}
        <div>
          {simple ? <p className="eyeline">{t('result.simpleFound')}</p>
            : <SectionTitle n="01">{t('result.diagnosis')}</SectionTitle>}
          {(!uncertain || state === 'unrecognized') && state && (
            <p className="finding-state">{t(HEALTH_STATE_LABEL[state])}</p>
          )}
          <h3>{condition}</h3>
          <div className="finding-tags">
            <span>{label}</span>
            {confidence && (
              <Badge tone={confidenceTone(result.confidence)}>
                {t('result.confidence', { value: confidence })}
              </Badge>
            )}
            <Badge tone="neutral">{t('result.aiAssisted')}</Badge>
          </div>
        </div>
        <div className="assessment" data-state={uncertain ? 'uncertain' : state} role="note">
          <Info aria-hidden size={22} />
          <p>{uncertain
            ? (hi ? 'नतीजा स्पष्ट नहीं है। अच्छी रोशनी में फिर से तस्वीर लें और उपचार से पहले कृषि अधिकारी से पूछें।'
              : 'This reading is uncertain. Retake the photo in good light and check with a local agricultural officer before treatment.')
            : state === 'healthy'
              ? (hi ? 'तस्वीर में पत्ती स्वस्थ लग रही है। बदलाव पर नज़र रखें।' : 'The leaf appears healthy in this photo. Keep watching for changes.')
              : (hi ? 'संभावित समस्या। उपचार से पहले इसकी पुष्टि कराएँ।' : 'Possible problem. Confirm the cause before starting treatment.')}</p>
        </div>
      </section>
      <EvidenceSection simple={simple} number={simple ? undefined : '02'} symptoms={result.symptoms} crop={label} />
      {guidanceAvailable ? (
        <section className="guidance">
          {simple ? <h2>{t('result.actionNow')}</h2> : <SectionTitle n="03">{t('result.whatToDo')}</SectionTitle>}
          {guidanceCard}
        </section>
      ) : (
        <p className="assessment" data-state="uncertain">
          {hi ? 'सलाह उपलब्ध नहीं है। स्थानीय कृषि अधिकारी से संपर्क करें।' :
            'No guidance was returned. Ask your local agricultural officer for help.'}
        </p>
      )}
      <section className="follow-up">
        <Sprout size={26} aria-hidden />
        <div>
          {simple ? <h2>{t('result.simpleWatch')}</h2> : <SectionTitle n="04">{t('result.monitoring')}</SectionTitle>}
          <p className="mt-2 text-muted">{t('result.monitoringCopy')}</p>
          {simple && <p className="mt-2">{t('result.seekHelpCopy')}</p>}
          <Button variant="subtle" size="md" to="/health" className="mt-4">
            {t(simple ? 'result.watchCta' : 'result.viewHealth')}
          </Button>
        </div>
      </section>
      {tail}
    </article>
  );
}
