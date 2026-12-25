import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

const VoiceInput = ({ onText, field, disabled }) => {
  const { t, i18n } = useTranslation();
  const [state, setState] = useState('idle');
  const [interim, setInterim] = useState('');
  const active = useRef(null);
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  useEffect(() => {
    setState('idle');
    setInterim('');
    return () => {
      const session = active.current;
      active.current = null;
      try { session?.abort(); } catch { /* The browser already ended the session. */ }
    };
  }, [i18n.language, disabled]);

  if (!Recognition) return <small>{t('voice.unsupported')}</small>;

  const toggle = () => {
    try {
      if (active.current) {
        active.current.stop();
        return;
      }
      const session = new Recognition();
      active.current = session;
      session.lang = i18n.language + '-IN';
      session.interimResults = true;
      session.continuous = false;
      session.onresult = event => {
        if (active.current !== session) return;
        const results = Array.from(event.results).slice(event.resultIndex);
        const final = results.filter(r => r.isFinal).map(r => r[0].transcript).join(' ').trim();
        if (final) onText(final);
        setInterim(results.filter(r => !r.isFinal).map(r => r[0].transcript).join(' '));
      };
      session.onerror = () => {
        if (active.current !== session) return;
        active.current = null;
        setInterim('');
        setState('error');
      };
      session.onend = () => {
        if (active.current !== session) return;
        active.current = null;
        setInterim('');
        setState('idle');
      };
      setState('listening');
      session.start();
    } catch {
      active.current = null;
      setInterim('');
      setState('error');
    }
  };

  const listening = state === 'listening';
  const label = t(listening ? 'voice.stop' : 'voice.start');
  return (
    <div className="voice-input">
      <button type="button" disabled={disabled} onClick={toggle} aria-pressed={listening}
        aria-label={label + ' · ' + field}>
        <span aria-hidden="true">{listening ? '◼' : '🎙'}</span> {label}
      </button>
      {state === 'error' && <small role="alert">{t('voice.error')}</small>}
      {interim && <small role="status">{interim}</small>}
    </div>
  );
};

export default VoiceInput;
