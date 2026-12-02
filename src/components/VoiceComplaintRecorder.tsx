import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Loader2,
  AlertCircle,
  Globe,
  RotateCcw,
} from 'lucide-react';
import { IncidentCategory, Language } from '../types';

export type VoiceLanguageMode = 'auto' | 'ar' | 'en';

export interface VoiceTranscriptionResult {
  transcript: string;
  suggestedTitle?: string;
  category: IncidentCategory;
  severity: 'Critical' | 'High' | 'Moderate';
  detectedLanguage: 'ar' | 'en';
}

interface VoiceComplaintRecorderProps {
  language: Language;
  onTranscribed: (result: VoiceTranscriptionResult) => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

const WAVEFORM_BARS = 16;

function pickSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export const VoiceComplaintRecorder: React.FC<VoiceComplaintRecorderProps> = ({
  language,
  onTranscribed,
}) => {
  const [voiceLang, setVoiceLang] = useState<VoiceLanguageMode>('auto');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [livePreview, setLivePreview] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [waveBars, setWaveBars] = useState<number[]>(() =>
    Array.from({ length: WAVEFORM_BARS }, () => 18)
  );

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const speechRecRef = useRef<SpeechRecognitionInstance | null>(null);
  const liveTranscriptRef = useRef<string>('');
  const isMountedRef = useRef<boolean>(true);
  const voiceLangRef = useRef<VoiceLanguageMode>(voiceLang);

  useEffect(() => {
    voiceLangRef.current = voiceLang;
  }, [voiceLang]);

  const stopHardwareResources = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.onresult = null;
        speechRecRef.current.onerror = null;
        speechRecRef.current.onend = null;
        speechRecRef.current.stop();
      } catch {
        // ignore speech stop errors
      }
      speechRecRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        void audioContextRef.current.close();
      } catch {
        // ignore close errors
      }
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopHardwareResources();
    };
  }, []);

  const startLiveSpeechPreview = (langMode: VoiceLanguageMode) => {
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang =
        langMode === 'ar'
          ? 'ar-EG'
          : langMode === 'en'
          ? 'en-US'
          : language === 'ar'
          ? 'ar-EG'
          : 'en-US';

      let finalized = '';
      rec.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i]?.[0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalized += `${piece} `;
          } else {
            interim += piece;
          }
        }
        const combined = `${finalized}${interim}`.trim();
        liveTranscriptRef.current = combined;
        if (isMountedRef.current) {
          setLivePreview(combined);
        }
      };

      rec.onerror = () => {
        // Live preview is purely optional; MediaRecorder + Gemini handles primary transcription
      };

      rec.start();
      speechRecRef.current = rec;
    } catch {
      // Ignore if browser blocks concurrent SpeechRecognition
    }
  };

  const startWaveformAnimation = (stream: MediaStream) => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioCtx) {
      // Fallback smooth synthetic waveform
      let phase = 0;
      const tickFallback = () => {
        phase += 0.18;
        if (isMountedRef.current) {
          setWaveBars(
            Array.from({ length: WAVEFORM_BARS }, (_, i) =>
              Math.round(28 + Math.abs(Math.sin(phase + i * 0.55)) * 62)
            )
          );
        }
        rafRef.current = requestAnimationFrame(tickFallback);
      };
      rafRef.current = requestAnimationFrame(tickFallback);
      return;
    }

    try {
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.75;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      let phase = 0;

      const tick = () => {
        analyser.getByteFrequencyData(data);
        phase += 0.14;
        const nextBars: number[] = [];
        for (let i = 0; i < WAVEFORM_BARS; i += 1) {
          const binIndex = Math.min(data.length - 1, Math.floor(i * 1.4));
          const energy = (data[binIndex] || 0) / 255;
          const ambient = 0.16 + Math.abs(Math.sin(phase + i * 0.45)) * 0.14;
          const level = Math.min(100, Math.max(16, Math.round((energy * 0.85 + ambient) * 100)));
          nextBars.push(level);
        }
        if (isMountedRef.current) {
          setWaveBars(nextBars);
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Safe fallback if AudioContext fails
    }
  };

  const sendToGemini = async (audioBlob: Blob | null, fallbackText: string) => {
    if (!isMountedRef.current) return;
    setIsProcessing(true);
    setErrorMsg(null);

    try {
      let audioBase64: string | undefined;
      let mimeType = 'audio/webm';

      if (audioBlob && audioBlob.size > 0) {
        audioBase64 = await blobToBase64(audioBlob);
        mimeType = audioBlob.type || 'audio/webm';
      }

      if (!audioBase64 && !fallbackText.trim()) {
        throw new Error(
          language === 'ar'
            ? 'لم يتم التقاط صوت كافٍ. يرجى التحدث لمدة ثانية على الأقل.'
            : 'No clear audio was captured. Please speak for at least one second and try again.'
        );
      }

      const res = await fetch('/api/gemini/voice-complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType,
          fallbackTranscript: fallbackText.trim(),
          languageHint: voiceLangRef.current,
          uiLanguage: language,
        }),
      });

      const data = (await res.json()) as Partial<VoiceTranscriptionResult> & {
        error?: string;
      };

      if (!res.ok) {
        throw new Error(
          data.error ||
            (language === 'ar'
              ? 'فشل التفريغ الصوتي عبر Gemini. حاول مرة أخرى.'
              : 'Gemini voice transcription failed. Please try again.')
        );
      }

      if (!data.transcript) {
        throw new Error(
          language === 'ar'
            ? 'تعذر استخراج نص الشكوى من التسجيل الصوتي.'
            : 'Could not extract complaint text from the audio recording.'
        );
      }

      if (isMountedRef.current) {
        onTranscribed({
          transcript: data.transcript,
          suggestedTitle: data.suggestedTitle,
          category: data.category || 'street_infrastructure',
          severity: data.severity || 'Moderate',
          detectedLanguage: data.detectedLanguage || (language === 'ar' ? 'ar' : 'en'),
        });
        setLivePreview('');
      }
    } catch (err: unknown) {
      if (isMountedRef.current) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to transcribe voice complaint.';
        setErrorMsg(message);
      }
    } finally {
      if (isMountedRef.current) {
        setIsProcessing(false);
      }
    }
  };

  const handleStartRecording = async () => {
    setErrorMsg(null);
    setLivePreview('');
    liveTranscriptRef.current = '';
    setElapsedSec(0);
    audioChunksRef.current = [];

    const hasMediaDevices =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia);

    if (!hasMediaDevices || typeof MediaRecorder === 'undefined') {
      // Fallback strictly to Web Speech API if MediaRecorder is unavailable
      const win = window as unknown as {
        SpeechRecognition?: SpeechRecognitionCtor;
        webkitSpeechRecognition?: SpeechRecognitionCtor;
      };
      if (win.SpeechRecognition || win.webkitSpeechRecognition) {
        setIsRecording(true);
        startLiveSpeechPreview(voiceLang);
        timerRef.current = window.setInterval(() => {
          setElapsedSec((prev) => prev + 1);
        }, 1000);
        return;
      }

      setErrorMsg(
        language === 'ar'
          ? 'المتصفح لا يدعم تسجيل الميكروفون. يرجى كتابة الشكوى يدوياً أو استخدام Chrome/Edge.'
          : 'Your browser does not support microphone recording. Please type your complaint or use Chrome/Edge.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = pickSupportedAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const chunks = audioChunksRef.current;
        const resolvedType =
          recorder.mimeType || mimeType || chunks[0]?.type || 'audio/webm';
        const blob =
          chunks.length > 0 ? new Blob(chunks, { type: resolvedType }) : null;
        const capturedLiveText = liveTranscriptRef.current;
        stopHardwareResources();
        if (isMountedRef.current) {
          setIsRecording(false);
          void sendToGemini(blob, capturedLiveText);
        }
      };

      recorder.start(250);
      setIsRecording(true);
      startWaveformAnimation(stream);
      startLiveSpeechPreview(voiceLang);

      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => {
          if (prev >= 59) {
            // Auto-stop at 60s to keep payload lean
            handleStopRecording();
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err: unknown) {
      stopHardwareResources();
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setErrorMsg(
          language === 'ar'
            ? 'تم رفض إذن الميكروفون. يرجى السماح بالوصول للميكروفون من شريط المتصفح.'
            : 'Microphone permission was denied. Please allow microphone access in your browser address bar.'
        );
      } else {
        setErrorMsg(
          language === 'ar'
            ? 'تعذر الوصول إلى الميكروفون. تأكد من توصيل جهاز صوت والمحاولة مرة أخرى.'
            : 'Could not access the microphone. Check your audio input device and try again.'
        );
      }
    }
  };

  const handleStopRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
        return;
      } catch {
        // fall through to manual cleanup
      }
    }

    // Speech-only fallback stop path
    const capturedLiveText = liveTranscriptRef.current;
    stopHardwareResources();
    setIsRecording(false);
    void sendToGemini(null, capturedLiveText);
  };

  const formattedTime = `${String(Math.floor(elapsedSec / 60)).padStart(
    2,
    '0'
  )}:${String(elapsedSec % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50/90 dark:bg-[#090D16]">
        {/* Record / Stop Action Button */}
        <div className="flex items-center gap-2.5">
          {!isRecording ? (
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleStartRecording()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold bg-[#10B981] hover:bg-[#059669] text-[#090D16] transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shadow-sm"
            >
              {isProcessing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Mic className="w-3.5 h-3.5" />
              )}
              <span>
                {isProcessing
                  ? language === 'ar'
                    ? 'جارٍ التفريغ والتصنيف...'
                    : 'Transcribing with Gemini...'
                  : language === 'ar'
                  ? 'تسجيل صوتي للشكوى (Voice Complaint)'
                  : 'Voice Complaint (تسجيل صوتي للشكوى)'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopRecording}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>
                {language === 'ar'
                  ? `إيقاف وتفريغ (${formattedTime})`
                  : `Stop & Transcribe (${formattedTime})`}
              </span>
            </button>
          )}
        </div>

        {/* Language Selector: Auto / العربية / English */}
        <div className="inline-flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-slate-400 hidden sm:inline shrink-0" />
          <div
            role="group"
            aria-label="Voice transcription language"
            className="inline-flex items-center p-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 border border-slate-300/70 dark:border-slate-700"
          >
            {(
              [
                { id: 'auto', label: 'Auto' },
                { id: 'ar', label: 'العربية' },
                { id: 'en', label: 'English' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={isRecording || isProcessing}
                onClick={() => setVoiceLang(opt.id)}
                className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer disabled:opacity-60 ${
                  voiceLang === opt.id
                    ? 'bg-white dark:bg-[#0F1624] text-[#0F172A] dark:text-[#38BDF8] shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Recording Waveform + Real-Time Speech Preview */}
      {isRecording && (
        <div className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-950/10 dark:bg-emerald-950/25 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-[#10B981]">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span>
                {language === 'ar'
                  ? 'جاري الاستماع — تحدث بالعربية أو الإنجليزية...'
                  : 'Listening — speak in Arabic or English...'}
              </span>
            </div>

            {/* Animated Audio Waveform */}
            <div
              aria-hidden="true"
              className="flex items-center gap-[3px] h-7 px-2"
            >
              {waveBars.map((heightPct, idx) => (
                <span
                  key={idx}
                  className="w-[3px] rounded-full bg-gradient-to-t from-[#10B981] to-[#38BDF8] transition-[height] duration-75"
                  style={{ height: `${Math.max(16, heightPct)}%` }}
                />
              ))}
            </div>
          </div>

          {livePreview && (
            <div className="text-xs text-slate-700 dark:text-slate-200 bg-white/70 dark:bg-[#090D16]/70 px-2.5 py-1.5 rounded border border-slate-200/80 dark:border-slate-800 italic">
              “{livePreview}”
            </div>
          )}
        </div>
      )}

      {/* Gemini Processing Bar */}
      {isProcessing && (
        <div className="px-3 py-2 rounded-lg border border-sky-400/40 bg-sky-50 dark:bg-sky-950/25 text-xs text-sky-900 dark:text-sky-200 flex items-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#38BDF8] shrink-0" />
          <span>
            {language === 'ar'
              ? 'جارٍ التفريغ الصوتي وتحديد الفئة ودرجة الخطورة تلقائياً عبر Gemini...'
              : 'Gemini is transcribing your audio and inferring the matching 311 hazard category & severity...'}
          </span>
        </div>
      )}

      {/* Error Notice */}
      {errorMsg && (
        <div className="px-3 py-2 rounded-lg border border-red-300 dark:border-red-800/80 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold underline shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{language === 'ar' ? 'إغلاق' : 'Dismiss'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
