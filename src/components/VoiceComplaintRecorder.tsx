import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Loader2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { IncidentCategory, Language } from '../types';

export type VoiceLanguageMode = 'auto' | 'ar' | 'en';

export type PrimaryCivicSector =
  | 'Water & Sewer'
  | 'Roads & Traffic'
  | 'Housing & Buildings'
  | 'Public Health & Environment';

export interface VoiceTranscriptionResult {
  transcript: string;
  suggestedTitle?: string;
  category: IncidentCategory;
  primarySector?: PrimaryCivicSector;
  nearestAgency?: string;
  severity: 'Critical' | 'High' | 'Moderate';
  detectedLanguage: 'ar' | 'en';
}

interface VoiceComplaintRecorderProps {
  language: Language;
  onTranscribed: (result: VoiceTranscriptionResult) => void;
}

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
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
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
  const isMountedRef = useRef<boolean>(true);

  const stopHardwareResources = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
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

  const startWaveformAnimation = (stream: MediaStream) => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!AudioCtx) {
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
          const level = Math.min(
            100,
            Math.max(16, Math.round((energy * 0.85 + ambient) * 100))
          );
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

  const sendToGemini = async (audioBlob: Blob | null) => {
    if (!isMountedRef.current) return;
    setIsProcessing(true);
    setErrorMsg(null);

    try {
      if (!audioBlob || audioBlob.size < 128) {
        throw new Error(
          language === 'ar'
            ? 'لم يتم التقاط صوت كافٍ. يرجى التحدث لمدة ثانية على الأقل قبل إيقاف التسجيل.'
            : 'No clear audio clip was captured. Please speak for at least one second before stopping.'
        );
      }

      const audioBase64 = await blobToBase64(audioBlob);
      const mimeType = (audioBlob.type || 'audio/webm').split(';')[0].trim();

      const postVoiceClip = async () => {
        const res = await fetch('/api/gemini/voice-complaint', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            audioBase64,
            mimeType,
            languageHint: 'auto',
            uiLanguage: language,
          }),
        });
        const contentType = res.headers.get('content-type') || '';
        const rawText = await res.text();
        return { res, contentType, rawText };
      };

      let attempt = await postVoiceClip();
      for (let retry = 0; retry < 2; retry += 1) {
        const isStartupHtml =
          !attempt.contentType.toLowerCase().includes('application/json') &&
          attempt.rawText.trim().startsWith('<');
        if (!isStartupHtml) break;
        await new Promise((resolve) => window.setTimeout(resolve, 1500));
        attempt = await postVoiceClip();
      }

      const { res, rawText } = attempt;
      let data: Partial<VoiceTranscriptionResult> & {
        error?: string;
        noSpeech?: boolean;
      } = {};
      try {
        data = JSON.parse(rawText);
      } catch (parseErr) {
        console.error('[VoiceComplaintRecorder] JSON parse failed:', {
          status: res.status,
          parseErr,
          rawPreview: rawText.slice(0, 300),
        });
        throw new Error(
          language === 'ar'
            ? `استجابة غير متوقعة من خادم التفريغ الصوتي (HTTP ${res.status}). يرجى المحاولة مرة أخرى.`
            : `Unexpected voice transcription response (HTTP ${res.status}). Please try again.`
        );
      }

      if (res.status === 422 || data.noSpeech) {
        if (isMountedRef.current) {
          setErrorMsg(
            data.error ||
              (language === 'ar'
                ? 'تعذر سماع كلام واضح في التسجيل. يرجى التحدث بالقرب من الميكروفون وإعادة المحاولة.'
                : 'Could not detect clear speech in the recording. Please speak closer to the microphone and try again.')
          );
        }
        return;
      }

      if (!res.ok) {
        console.error('[VoiceComplaintRecorder] Server error:', data);
        throw new Error(
          data.error ||
            (language === 'ar'
              ? 'فشل التفريغ الصوتي عبر Gemini. حاول مرة أخرى.'
              : 'Gemini voice transcription failed. Please try again.')
        );
      }

      if (!data.transcript) {
        if (isMountedRef.current) {
          setErrorMsg(
            language === 'ar'
              ? 'تعذر استخراج نص الشكوى من التسجيل الصوتي. يرجى التحدث بوضوح وإعادة المحاولة.'
              : 'Could not extract complaint text from the audio recording. Please speak clearly and try again.'
          );
        }
        return;
      }

      if (isMountedRef.current) {
        onTranscribed({
          transcript: data.transcript,
          suggestedTitle: data.suggestedTitle,
          category: data.category || 'street_infrastructure',
          primarySector: data.primarySector,
          nearestAgency: data.nearestAgency,
          severity: data.severity || 'Moderate',
          detectedLanguage:
            data.detectedLanguage || (language === 'ar' ? 'ar' : 'en'),
        });
      }
    } catch (err: unknown) {
      console.error('[VoiceComplaintRecorder] Transcription error:', err);
      if (isMountedRef.current) {
        const message =
          err instanceof Error
            ? err.message
            : language === 'ar'
            ? 'تعذر تفريغ التسجيل الصوتي.'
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
    setElapsedSec(0);
    audioChunksRef.current = [];

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setErrorMsg(
        language === 'ar'
          ? 'الميكروفون غير متاح أو محظور في هذا المتصفح/الإطار. يرجى التأكد من تفعيل أذونات الميكروفون أو كتابة الشكوى يدوياً.'
          : 'Microphone capture is unavailable or blocked in this browser/iframe. Please allow microphone access or type your complaint manually.'
      );
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setErrorMsg(
        language === 'ar'
          ? 'متصفحك لا يدعم تسجيل الصوت (MediaRecorder). يرجى استخدام Chrome أو Edge أو Safari الحديث.'
          : 'Your browser does not support MediaRecorder audio capture. Please use modern Chrome, Edge, or Safari.'
      );
      return;
    }

    const acquireMicrophoneStream = async (): Promise<MediaStream> => {
      try {
        return await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (primaryErr: unknown) {
        const primaryName = primaryErr instanceof Error ? primaryErr.name : '';
        const primaryMsg = (
          primaryErr instanceof Error
            ? primaryErr.message
            : String(primaryErr ?? '')
        ).toLowerCase();

        const isPermissionErr =
          primaryName === 'NotAllowedError' ||
          primaryName === 'PermissionDeniedError' ||
          primaryName === 'SecurityError';

        const shouldTryFallbackDevice =
          !isPermissionErr &&
          typeof navigator.mediaDevices.enumerateDevices === 'function' &&
          (primaryName === 'NotFoundError' ||
            primaryName === 'DevicesNotFoundError' ||
            primaryName === 'AbortError' ||
            primaryName === 'NotReadableError' ||
            primaryName === 'TrackStartError' ||
            primaryMsg.includes('removed') ||
            primaryMsg.includes('not found'));

        if (shouldTryFallbackDevice) {
          try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const fallbackInputs = devices.filter(
              (d) =>
                d.kind === 'audioinput' &&
                d.deviceId &&
                d.deviceId !== 'default' &&
                d.deviceId !== 'communications'
            );
            for (const input of fallbackInputs) {
              try {
                return await navigator.mediaDevices.getUserMedia({
                  audio: { deviceId: { exact: input.deviceId } },
                });
              } catch {
                // Try the next available microphone input
              }
            }
          } catch {
            // Fall through and throw the original error
          }
        }
        throw primaryErr;
      }
    };

    try {
      const stream = await acquireMicrophoneStream();
      mediaStreamRef.current = stream;

      const mimeType = pickSupportedAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      let disconnectedMidRecording = false;
      stream.getAudioTracks().forEach((track) => {
        track.onended = () => {
          if (recorder.state !== 'inactive') {
            disconnectedMidRecording = true;
            try {
              recorder.stop();
            } catch {
              stopHardwareResources();
              if (isMountedRef.current) {
                setIsRecording(false);
              }
            }
          }
        };
      });

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = (ev) => {
        console.warn('[VoiceComplaintRecorder] MediaRecorder error:', ev);
        stopHardwareResources();
        if (isMountedRef.current) {
          setIsRecording(false);
          setErrorMsg(
            language === 'ar'
              ? 'حدث خطأ أثناء تسجيل الصوت. يرجى إعادة المحاولة.'
              : 'An audio recording error occurred. Please try again.'
          );
        }
      };

      recorder.onstop = () => {
        const chunks = audioChunksRef.current;
        const resolvedType =
          recorder.mimeType || mimeType || chunks[0]?.type || 'audio/webm';
        const blob =
          chunks.length > 0 ? new Blob(chunks, { type: resolvedType }) : null;
        stopHardwareResources();
        if (isMountedRef.current) {
          setIsRecording(false);
          if (disconnectedMidRecording && (!blob || blob.size < 128)) {
            setErrorMsg(
              language === 'ar'
                ? 'تم فصل الميكروفون أثناء التسجيل. أعد توصيله وحاول مرة أخرى، أو اكتب الشكوى يدوياً.'
                : 'Your microphone was disconnected during recording. Reconnect it and try again, or type your complaint manually.'
            );
            return;
          }
          void sendToGemini(blob);
        }
      };

      recorder.start(250);
      setIsRecording(true);
      startWaveformAnimation(stream);

      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => {
          if (prev >= 59) {
            handleStopRecording();
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err: unknown) {
      const name = err instanceof Error ? err.name : '';
      const rawMessage =
        err instanceof Error ? err.message : String(err ?? '');
      const lowerMessage = rawMessage.toLowerCase();
      console.warn(
        '[VoiceComplaintRecorder] Microphone unavailable:',
        name || 'Error',
        rawMessage
      );
      stopHardwareResources();
      if (
        name === 'NotAllowedError' ||
        name === 'PermissionDeniedError' ||
        name === 'SecurityError'
      ) {
        setErrorMsg(
          language === 'ar'
            ? 'تم حظر إذن الميكروفون. يرجى قبول نافذة طلب الوصول أو السماح بالميكروفون من إعدادات المتصفح.'
            : 'Microphone access was blocked. Please accept the Access Request prompt or allow microphone permission in your browser settings.'
        );
      } else if (
        lowerMessage.includes('removed') ||
        lowerMessage.includes('disconnected') ||
        name === 'AbortError'
      ) {
        setErrorMsg(
          language === 'ar'
            ? 'تم فصل الميكروفون أو إزالته. أعد توصيل الميكروفون (أو اختر جهاز إدخال آخر من إعدادات المتصفح) وحاول مرة أخرى، أو اكتب الشكوى يدوياً.'
            : 'Your microphone was disconnected or removed. Reconnect a microphone (or choose another input device in your browser settings) and try again, or type your complaint manually.'
        );
      } else if (
        name === 'NotFoundError' ||
        name === 'DevicesNotFoundError'
      ) {
        setErrorMsg(
          language === 'ar'
            ? 'لم يتم العثور على ميكروفون متصل بهذا الجهاز.'
            : 'No microphone hardware was detected on this device.'
        );
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        setErrorMsg(
          language === 'ar'
            ? 'الميكروفون قيد الاستخدام حالياً من قِبل تطبيق آخر. أغلقه وحاول مرة أخرى.'
            : 'Your microphone is currently in use by another application. Close it and try again.'
        );
      } else {
        setErrorMsg(
          language === 'ar'
            ? 'تعذر الوصول إلى الميكروفون. تأكد من توصيل جهاز صوت وتفعيل الإذن ثم حاول مرة أخرى.'
            : 'Could not access microphone hardware. Please check your audio device and permissions, then try again.'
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
      } catch (err) {
        console.error('[VoiceComplaintRecorder] Stop error:', err);
      }
    }
    stopHardwareResources();
    setIsRecording(false);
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
                  ? 'تسجيل صوتي للشكوى'
                  : 'Voice Complaint'}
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
      </div>

      {/* Live Recording Indicator + Waveform */}
      {isRecording && (
        <div className="p-3 rounded-lg border border-red-400/50 bg-red-50/70 dark:bg-red-950/20 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-red-700 dark:text-red-300">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" />
              <span>
                {language === 'ar'
                  ? `جارٍ التسجيل (${formattedTime}) — تحدث بالعربية أو المصرية أو الإنجليزية ثم اضغط إيقاف`
                  : `Recording (${formattedTime}) — speak in Arabic, Egyptian, or English, then click Stop`}
              </span>
            </div>

            {/* Animated Audio Waveform */}
            <div
              aria-hidden="true"
              className="flex items-center gap-[3px] h-7 px-2 shrink-0"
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
        </div>
      )}

      {/* Gemini Processing Loading Skeleton */}
      {isProcessing && (
        <div
          role="status"
          aria-live="polite"
          className="p-3.5 rounded-lg border border-sky-400/40 bg-sky-50/80 dark:bg-[#0B1729] space-y-2.5"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-sky-900 dark:text-sky-200">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#38BDF8] shrink-0" />
            <span>
              {language === 'ar'
                ? 'جارٍ التفريغ الصوتي واستخراج القطاع ودرجة الخطورة والجهة الأقرب عبر Gemini...'
                : 'Transcribing voice clip & extracting Sector, Severity, and Nearest Agency via Gemini...'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2" aria-hidden="true">
            <div className="h-10 rounded-md bg-slate-200/80 dark:bg-slate-800/80 animate-pulse" />
            <div className="h-10 rounded-md bg-slate-200/80 dark:bg-slate-800/80 animate-pulse" />
            <div className="h-10 rounded-md bg-slate-200/80 dark:bg-slate-800/80 animate-pulse" />
          </div>
        </div>
      )}

      {/* Clear Hardware / Permission Error Notice */}
      {errorMsg && (
        <div
          role="alert"
          className="px-3 py-2 rounded-lg border border-red-300 dark:border-red-800/80 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-2"
        >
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
