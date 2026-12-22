import React, { useEffect, useRef, useState } from 'react';
import i18n from '../i18n';

const VoiceInput = ({ onText }) => {
  const [state, setState] = useState('idle');
  const recognitionRef = useRef(null);

  useEffect(() => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return undefined;
    const recognition = new Recognition();
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.lang = i18n.language === 'hi' ? 'hi-IN' : i18n.language === 'kn' ? 'kn-IN' : 'en-IN';
    recognition.onresult = event => {
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) finalText += event.results[i][0].transcript;
      }
      if (finalText) onText(finalText);
    };
    recognition.onend = () => setState('idle');
    recognition.onerror = () => setState('error');
    recognitionRef.current = recognition;
    return () => { try { recognition.stop(); } catch (_) {} };
  }, [onText]);

  const toggle = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return;
    if (state === 'listening') {
      try { recognitionRef.current?.stop(); } catch (_) {}
      setState('idle');
      return;
    }
    try {
      recognitionRef.current.lang = i18n.language === 'hi' ? 'hi-IN' : i18n.language === 'kn' ? 'kn-IN' : 'en-IN';
      recognitionRef.current.start();
      setState('listening');
    } catch (_) { setState('error'); }
  };

  if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) return null;
  return (
    <button type="button" onClick={toggle} title={state === 'error' ? 'Voice input permission denied or unavailable' : state === 'listening' ? 'Stop voice input' : 'Start voice input'} aria-label="Voice input" style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1.5px solid #E5E7EB', background: state === 'listening' ? '#FFF7ED' : '#FFFFFF', cursor: 'pointer', color: '#FF6B1A', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
      <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: state === 'error' ? '#DC2626' : '#FF6B1A', animation: state === 'listening' ? 'voicePulse 1s infinite' : 'none' }}>🎤</span>
    </button>
  );
};

export default VoiceInput;
