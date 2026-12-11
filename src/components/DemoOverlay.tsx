import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DemoChapter } from '../types/sdlc';

interface DemoOverlayProps {
  chapters: DemoChapter[];
  currentIndex: number;
  onSelectChapter: (idx: number) => void;
  onClose: () => void;
}

const FIXED_SPEECH_RATE = 1.1;

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25]; // soft C5 -> E5 harmonic chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.035, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.3);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 500);
  } catch {
    // Ignore audio context blocks
  }
}

function humanizeSpeech(text: string): string {
  return text
    .replace(/\bCI\/CD\b/gi, 'automated pipelines')
    .replace(/\bSNOW\b/g, 'ServiceNow')
    .replace(/\bPRs\b/g, 'pull requests')
    .replace(/\bPR\b/g, 'pull request')
    .replace(/\bCAB\b/g, 'change board')
    .replace(/\bSAST\b/g, 'security scan')
    .replace(/\bKPIs\b/g, 'metrics')
    .replace(/\bKPI\b/g, 'metric')
    .replace(/\bMTTR\b/g, 'recovery time')
    .replace(/\bCFR\b/g, 'change failure rate')
    .replace(/\bLOC\b/g, 'lines of code');
}

function scrollSpotlightIntoFrame() {
  const el = document.querySelector('.demo-spotlight') as HTMLElement | null;
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const safeTop = 82; // below sticky topbar
  const safeBottom = window.innerHeight - 142; // above floating dock
  const safeHeight = Math.max(200, safeBottom - safeTop);

  let targetY: number;
  if (rect.height <= safeHeight) {
    // Center cleanly inside the unoccluded frame
    const idealTop = safeTop + (safeHeight - rect.height) / 2;
    targetY = window.scrollY + (rect.top - idealTop);
  } else {
    // Align top of tall container right below the sticky topbar
    targetY = window.scrollY + (rect.top - safeTop);
  }
  window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
}

export const DemoOverlay: React.FC<DemoOverlayProps> = ({
  chapters,
  currentIndex,
  onSelectChapter,
  onClose,
}) => {
  const chapter = chapters[currentIndex];
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [showCaption, setShowCaption] = useState(true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [activeSentenceIdx, setActiveSentenceIdx] = useState(0);

  const autoAdvanceRef = useRef(autoAdvance);
  autoAdvanceRef.current = autoAdvance;

  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;

  const cancelledRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!speechSupported) return;
    const loadVoices = () => {
      const avail = window.speechSynthesis
        .getVoices()
        .filter((v) => v.lang.toLowerCase().startsWith('en'));
      const sorted = [...avail].sort((a, b) => {
        const score = (v: SpeechSynthesisVoice) => {
          let s = 0;
          if (/natural|neural|online/i.test(v.name)) s += 70;
          if (/aria|jenny|guy|ava|andrew|emma|brian|sonia|ryan/i.test(v.name)) s += 35;
          if (/google us|google uk|samantha/i.test(v.name)) s += 25;
          if (!v.localService) s += 12;
          if (/david|zira|mark|hazel/i.test(v.name)) s -= 25;
          return s;
        };
        return score(b) - score(a);
      });
      setVoices(sorted);
      if (!selectedVoiceUri && sorted.length > 0) {
        setSelectedVoiceUri(sorted[0].voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, [speechSupported, selectedVoiceUri]);

  const stopSpeech = useCallback(() => {
    cancelledRef.current = true;
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [speechSupported]);

  const speakChapter = useCallback(
    (ch: DemoChapter) => {
      stopSpeech();
      if (voiceMuted || !speechSupported) return;

      playGentleChime();
      cancelledRef.current = false;
      const sentences = ch.voiceOverSentences;
      const chosen = voices.find((v) => v.voiceURI === selectedVoiceUri);

      const speakAt = (idx: number) => {
        if (cancelledRef.current) return;
        if (idx >= sentences.length) {
          setIsSpeaking(false);
          if (autoAdvanceRef.current && currentIndexRef.current < chapters.length - 1) {
            timerRef.current = window.setTimeout(() => {
              if (!cancelledRef.current) {
                onSelectChapter(currentIndexRef.current + 1);
              }
            }, 600);
          }
          return;
        }

        setActiveSentenceIdx(idx);
        const utter = new SpeechSynthesisUtterance(humanizeSpeech(sentences[idx]));
        utter.rate = FIXED_SPEECH_RATE;
        utter.pitch = 1.0;
        if (chosen) utter.voice = chosen;

        utter.onend = () => {
          if (cancelledRef.current) return;
          timerRef.current = window.setTimeout(() => speakAt(idx + 1), 130);
        };
        utter.onerror = () => {
          setIsSpeaking(false);
        };

        setIsSpeaking(true);
        window.speechSynthesis.speak(utter);
      };

      // Slight delay after chime before speaking
      timerRef.current = window.setTimeout(() => speakAt(0), 180);
    },
    [
      stopSpeech,
      voiceMuted,
      speechSupported,
      voices,
      selectedVoiceUri,
      chapters.length,
      onSelectChapter,
    ]
  );

  useEffect(() => {
    setActiveSentenceIdx(0);
    const scrollTimer = window.setTimeout(scrollSpotlightIntoFrame, 120);

    if (!voiceMuted && speechSupported) {
      speakChapter(chapter);
    }

    return () => {
      window.clearTimeout(scrollTimer);
      stopSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, voiceMuted, selectedVoiceUri]);

  const handleTogglePlay = () => {
    if (isSpeaking) {
      stopSpeech();
    } else {
      if (voiceMuted) setVoiceMuted(false);
      speakChapter(chapter);
    }
  };

  const handleClose = () => {
    stopSpeech();
    onClose();
  };

  const activeVoice = voices.find((v) => v.voiceURI === selectedVoiceUri);
  const isLegacyVoice = activeVoice ? /david|zira|mark|hazel/i.test(activeVoice.name) : false;
  const progressPct = Math.round(((currentIndex + 1) / chapters.length) * 100);

  return (
    <aside className="demo-dock" aria-label="Compact Guided Demo Controls">
      {showCaption && (
        <div className="demo-caption-popover">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              marginBottom: 4,
            }}
          >
            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#5eead4', textTransform: 'uppercase' }}>
              <Sparkles size={11} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
              {chapter.spotlightBadge}
            </span>
            {isLegacyVoice && (
              <span
                style={{ fontSize: 10, color: '#fde68a' }}
                title="Microsoft Edge includes free Neural Natural voices that sound far more realistic"
              >
                Tip: Edge unlocks Neural Voice
              </span>
            )}
          </div>
          <div style={{ fontSize: 12.5, lineHeight: 1.45, color: '#f1f5f9' }}>
            {isSpeaking
              ? chapter.voiceOverSentences[activeSentenceIdx] ?? chapter.narrative
              : chapter.narrative}
          </div>
        </div>
      )}

      <div className="demo-dock-bar">
        <div className="demo-progress-track">
          <div className="demo-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div className="demo-dock-left">
          <div className="demo-step-pill">
            <span>
              Chapter {chapter.stepNumber}/{chapters.length}
            </span>
            <span style={{ opacity: 0.75 }}>· 1.1x</span>
            {isSpeaking && (
              <span className="voice-eq" aria-label="Speaking">
                <span />
                <span />
                <span />
              </span>
            )}
          </div>
          <div className="demo-dock-title">{chapter.title}</div>
          <div className="demo-dock-sub">{chapter.subtitle}</div>
        </div>

        <div className="demo-controls">
          <button
            type="button"
            className={`demo-btn ${isSpeaking ? 'voice-active' : 'primary'}`}
            onClick={handleTogglePlay}
            title="Play or pause narration"
          >
            {isSpeaking ? <Pause size={13} /> : <Play size={13} />}
            {isSpeaking ? 'Pause' : 'Speak'}
          </button>

          <button
            type="button"
            className="demo-btn"
            onClick={() => {
              if (!voiceMuted) stopSpeech();
              setVoiceMuted((m) => !m);
            }}
            title={voiceMuted ? 'Unmute audio' : 'Mute audio'}
          >
            {voiceMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
          </button>

          <button
            type="button"
            className={`demo-btn ${showCaption ? 'voice-active' : ''}`}
            onClick={() => setShowCaption((s) => !s)}
            title="Toggle callout caption"
          >
            <MessageSquareText size={13} />
          </button>

          {voices.length > 0 && (
            <select
              aria-label="Narrator voice"
              value={selectedVoiceUri}
              onChange={(e) => setSelectedVoiceUri(e.target.value)}
              className="demo-select"
              style={{ maxWidth: 145 }}
            >
              {voices.slice(0, 8).map((v) => (
                <option key={v.voiceURI} value={v.voiceURI} style={{ color: '#111' }}>
                  {v.name.replace(/Microsoft |Google |Online \(Natural\) /g, '')}
                </option>
              ))}
            </select>
          )}

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 11,
              color: '#cbd5e1',
              cursor: 'pointer',
              marginLeft: 2,
            }}
            title="Automatically advance to next chapter when voice finishes"
          >
            <input
              type="checkbox"
              checked={autoAdvance}
              onChange={(e) => setAutoAdvance(e.target.checked)}
            />
            Auto
          </label>

          <button
            type="button"
            className="demo-btn"
            disabled={currentIndex === 0}
            onClick={() => onSelectChapter(Math.max(0, currentIndex - 1))}
            style={{ opacity: currentIndex === 0 ? 0.45 : 1 }}
            aria-label="Previous chapter"
          >
            <ChevronLeft size={14} />
          </button>

          {currentIndex < chapters.length - 1 ? (
            <button
              type="button"
              className="demo-btn primary"
              onClick={() => onSelectChapter(Math.min(chapters.length - 1, currentIndex + 1))}
            >
              Next <ChevronRight size={14} />
            </button>
          ) : (
            <button
              type="button"
              className="demo-btn primary"
              onClick={() => onSelectChapter(0)}
            >
              <RotateCcw size={13} /> Replay
            </button>
          )}

          <button type="button" className="demo-btn" onClick={handleClose} title="Exit Tour">
            <X size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
};
