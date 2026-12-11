import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  MessageSquare,
  Send,
  X,
  ArrowUpRight,
  RotateCcw,
  Sparkles,
  MapPin,
  ExternalLink,
  AlertCircle,
  Loader2,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Square,
  AudioLines,
} from 'lucide-react';
import {
  AppRole,
  ChatMessage,
  CivicTicket,
  GroundingLink,
  Language,
  PageId,
  SafetyBadge,
  UserProfile,
} from '../types';
import { BOROUGH_DATA } from '../data/nycData';
import { useCityData } from '../context/CityDataContext';
import {
  getUiStrings,
  getWorkspaceShellStrings,
  isRtlLanguage,
  TRANSLATIONS,
} from '../i18n';
import { ChatMarkdown } from './ChatMarkdown';

interface FloatingCopilotDrawerProps {
  language: Language;
  activeRole: AppRole;
  activePage: PageId;
  userProfile: UserProfile;
  tickets: CivicTicket[];
  badges: SafetyBadge[];
  onNavigate: (page: PageId) => void;
}

interface ExtendedChatMessage extends ChatMessage {
  notice?: string;
  isVoiceTranscript?: boolean;
}

type VoiceStatus = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking';

const CITY_PULSE_ANALYTICS_KNOWLEDGE_BASE = `CITY PULSE MUNICIPAL ANALYTICS KNOWLEDGE BASE (3,598,826 VERIFIED NYC 311 RECORDS / 3.60M · 4 SECTORS):
- Corpus Scope: 3,598,826 Verified Records (3.599M / 3.60M) from NYC 311 structured across 4 municipal sectors:
  1) Roads & Traffic (45.2% · ~1.63M records · DOT/NYPD Traffic · Illegal Parking, Blocked Driveway, Potholes, Signals)
  2) Housing & Buildings (32.8% · ~1.18M records · HPD/DOB/FDNY · Heat/Hot Water, Boiler/Plumbing, Structural/Fire Safety)
  3) Public Health & Environment (13.7% · ~0.49M records · DSNY/DOHMH/NYPD/DPR · Noise, Unsanitary Conditions, Illegal Dumping, Rodents)
  4) Water & Sewer (8.4% · ~0.30M records · DEP/ConEd · Flooded Manholes, Catch Basins, Water Mains, Sewer Backups)
- Core 2026 Benchmarks: 93.86% closure rate (3,377,859 closed) · 6.1% open backlog (220,967 open) · 60.5% SLA compliance vs 85.0% target (-24.5% shortfall) · 140.27 hrs avg resolution · 7.32 hrs median resolution · ONLINE intake channel 1.80M (50%).
- Top Agencies: NYPD 1.56M · HPD 0.75M · DSNY 0.48M · DOT 0.34M · DEP 0.30M.
- Five-Borough Hotspots & Backlog (Total = 3,598,826 Verified Records):
  * Brooklyn: 1,122,835 records (1.12M · 31.2%) · 66,247 open backlog (5.9%) · 94.10% closure · 137.8 hrs avg / 7.15 hrs median · 61.4% SLA · Equity 91.4/100
  * Queens: 914,102 records (0.91M · 25.4%) · 58,045 open backlog (6.4%) · 93.65% closure · 145.9 hrs avg / 7.60 hrs median · 59.8% SLA · Equity 90.2/100
  * The Bronx: 712,568 records (0.71M · 19.8%) · 54,328 open backlog (7.4%) · 92.60% closure · 162.4 hrs avg / 8.65 hrs median · 55.4% SLA (LOWEST SLA) · Equity 87.6/100
  * Manhattan: 698,172 records (0.70M · 19.4%) · 35,286 open backlog (5.3%) · 94.70% closure · 118.6 hrs avg / 6.10 hrs median · 64.2% SLA · Equity 94.8/100
  * Staten Island: 151,149 records (0.15M · 4.2%) · 7,061 open backlog (4.4%) · 95.64% closure · 114.4 hrs avg / 5.90 hrs median · 66.1% SLA · Equity 95.2/100
- Peak Reporting Windows: Primary peak 9:00 AM–12:00 PM; secondary evening surge 6:00 PM–9:00 PM; quietest window 4:00 AM–5:00 AM (ideal for proactive crew pre-staging).
- Municipal Cost Reduction & Proactive Maintenance: 200m Haversine duplicate ticket merger cuts redundant dispatches by 88.4% (saving ~18–24% in field dispatch/fuel/overtime costs); pre-winter HPD boiler sweeps in Bronx/Brooklyn, pre-storm DEP catch-basin clearing in Brooklyn/Queens, and What-If crew rebalancing cut critical emergency triage by 38%.`;

function createWelcomeMessage(
  language: Language,
  resolutionRatePct: number,
  avgWaitTimeHrs: number
): ExtendedChatMessage {
  const ui = getUiStrings(language);
  const text = ui.copilotWelcomeTemplate
    .replace('{resRate}', resolutionRatePct.toFixed(2))
    .replace('{avgHrs}', avgWaitTimeHrs.toFixed(2));
  return {
    id: 'welcome-msg',
    sender: 'assistant',
    text,
    timestamp: ui.live,
    source: 'gemini-4-hydrogen',
    mapsGrounded: false,
  };
}

/** Downsample Float32 mono audio from actual AudioContext rate to 16kHz Int16 LE PCM base64 */
function encodeFloat32To16kPcmBase64(
  input: Float32Array,
  inputSampleRate: number
): string {
  const targetRate = 16000;
  let samples: Float32Array;
  if (inputSampleRate === targetRate) {
    samples = input;
  } else {
    const ratio = inputSampleRate / targetRate;
    const outLength = Math.max(1, Math.floor(input.length / ratio));
    samples = new Float32Array(outLength);
    for (let i = 0; i < outLength; i++) {
      const idx = i * ratio;
      const i0 = Math.floor(idx);
      const i1 = Math.min(i0 + 1, input.length - 1);
      const frac = idx - i0;
      samples[i] = input[i0] * (1 - frac) + input[i1] * frac;
    }
  }

  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    pcm[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }

  const bytes = new Uint8Array(pcm.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/** Decode 24kHz Int16 LE PCM base64 audio into Float32 samples for AudioBuffer playback */
function decode24kPcmBase64ToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const floats = new Float32Array(new ArrayBuffer(sampleCount * 4));
  for (let i = 0; i < sampleCount; i++) {
    floats[i] = view.getInt16(i * 2, true) / 32768;
  }
  return floats;
}

export const FloatingCopilotDrawer: React.FC<FloatingCopilotDrawerProps> = ({
  language,
  activeRole,
  activePage,
  userProfile,
  tickets,
  badges,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];
  const ui = getUiStrings(language);
  const shell = getWorkspaceShellStrings(language);
  const { metrics, buildLiveAiSnapshot } = useCityData();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [useMapsGrounding, setUseMapsGrounding] = useState(false);
  const [messages, setMessages] = useState<ExtendedChatMessage[]>(() => [
    createWelcomeMessage(
      language,
      metrics.resolutionRatePct,
      metrics.avgWaitTimeHrs
    ),
  ]);

  // Gemini Live Voice state
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const [micMuted, setMicMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState<number>(0);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Refs for WebSocket & WebAudio (avoids stale closures and prevents browser GC of audio graph nodes)
  const wsRef = useRef<WebSocket | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const silentGainRef = useRef<GainNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  const micMutedRef = useRef<boolean>(false);
  const speakerMutedRef = useRef<boolean>(false);
  const voiceStatusRef = useRef<VoiceStatus>('idle');
  const sessionSeqRef = useRef<number>(0);
  const lastLevelTickRef = useRef<number>(0);
  const liveUserMsgIdRef = useRef<string | null>(null);
  const liveAssistantMsgIdRef = useRef<string | null>(null);

  const updateVoiceStatus = useCallback((next: VoiceStatus) => {
    voiceStatusRef.current = next;
    setVoiceStatus(next);
  }, []);

  const clearScheduledAudio = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current.clear();
    if (outputAudioCtxRef.current) {
      nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, []);

  const stopVoiceSession = useCallback(() => {
    sessionSeqRef.current += 1;
    clearScheduledAudio();

    if (processorRef.current) {
      try {
        processorRef.current.onaudioprocess = null;
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceNodeRef.current = null;
    }

    if (silentGainRef.current) {
      try {
        silentGainRef.current.disconnect();
      } catch {
        // ignore
      }
      silentGainRef.current = null;
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((tr) => tr.stop());
      micStreamRef.current = null;
    }

    if (inputAudioCtxRef.current) {
      void inputAudioCtxRef.current.close().catch(() => undefined);
      inputAudioCtxRef.current = null;
    }

    if (outputAudioCtxRef.current) {
      void outputAudioCtxRef.current.close().catch(() => undefined);
      outputAudioCtxRef.current = null;
    }

    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      try {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'stop' }));
        }
        ws.close();
      } catch {
        // ignore
      }
    }

    liveUserMsgIdRef.current = null;
    liveAssistantMsgIdRef.current = null;
    micMutedRef.current = false;
    setMicMuted(false);
    setMicLevel(0);
    updateVoiceStatus('idle');
  }, [clearScheduledAudio, updateVoiceStatus]);

  // Clean up voice session on unmount or when closing drawer
  useEffect(() => {
    return () => {
      stopVoiceSession();
    };
  }, [stopVoiceSession]);

  useEffect(() => {
    if (!open && voiceStatusRef.current !== 'idle') {
      stopVoiceSession();
    }
  }, [open, stopVoiceSession]);

  // Keep welcome message language and live SLA totals in sync
  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome-msg'
          ? createWelcomeMessage(
              language,
              metrics.resolutionRatePct,
              metrics.avgWaitTimeHrs
            )
          : m
      )
    );
  }, [language, metrics.resolutionRatePct, metrics.avgWaitTimeHrs]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, sending, voiceStatus]);

  const usingWebhook =
    userProfile.copilotMode === 'n8n' &&
    /^https?:\/\//i.test(userProfile.n8nWebhookUrl.trim());

  const buildContextStrings = useCallback(() => {
    const homeBorough =
      BOROUGH_DATA.find((b) => b.id === userProfile.borough) ?? BOROUGH_DATA[2];
    const earnedBadges = badges.filter((b) => b.earned);
    const criticalCount = tickets.filter((tk) => tk.severity === 'Critical').length;
    const contextSummary = `Active Role: ${activeRole}; Active Page: ${activePage}; User Home Borough: ${homeBorough.name} (${homeBorough.centerLat}, ${homeBorough.centerLng}); Live Tracked 311 Tickets: ${tickets.length} (${criticalCount} Critical); Earned 3D Safety Badges: ${earnedBadges.length}/${badges.length}.`;
    const liveDataContext = `${CITY_PULSE_ANALYTICS_KNOWLEDGE_BASE}\n\n${buildLiveAiSnapshot()}`;
    return { homeBorough, earnedBadges, contextSummary, liveDataContext };
  }, [activePage, activeRole, badges, buildLiveAiSnapshot, tickets, userProfile.borough]);

  const play24kAudioChunk = useCallback(
    (base64Pcm: string) => {
      if (speakerMutedRef.current) return;
      const ctx = outputAudioCtxRef.current;
      if (!ctx) return;

      try {
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const floatSamples = decode24kPcmBase64ToFloat32(base64Pcm);
        if (floatSamples.length === 0) return;

        const audioBuffer = ctx.createBuffer(1, floatSamples.length, 24000);
        audioBuffer.copyToChannel(floatSamples, 0);

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);

        const startAt = Math.max(ctx.currentTime + 0.01, nextStartTimeRef.current);
        nextStartTimeRef.current = startAt + audioBuffer.duration;

        activeSourcesRef.current.add(source);
        updateVoiceStatus('speaking');

        source.onended = () => {
          activeSourcesRef.current.delete(source);
          if (
            activeSourcesRef.current.size === 0 &&
            voiceStatusRef.current === 'speaking'
          ) {
            updateVoiceStatus('listening');
          }
        };

        source.start(startAt);
      } catch {
        // ignore audio decode edge cases
      }
    },
    [updateVoiceStatus]
  );

  const appendLiveTranscript = useCallback(
    (sender: 'user' | 'assistant', delta: string) => {
      const cleaned = delta;
      if (!cleaned) return;
      const nowLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      if (sender === 'user') {
        liveAssistantMsgIdRef.current = null;
        if (!liveUserMsgIdRef.current) {
          const id = `voice-u-${Date.now()}`;
          liveUserMsgIdRef.current = id;
          setMessages((prev) => [
            ...prev,
            {
              id,
              sender: 'user',
              text: cleaned.trimStart(),
              timestamp: nowLabel,
              source: 'gemini-4-hydrogen',
              isVoiceTranscript: true,
            },
          ]);
        } else {
          const targetId = liveUserMsgIdRef.current;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === targetId ? { ...m, text: `${m.text}${cleaned}` } : m
            )
          );
        }
      } else {
        liveUserMsgIdRef.current = null;
        if (!liveAssistantMsgIdRef.current) {
          const id = `voice-a-${Date.now()}`;
          liveAssistantMsgIdRef.current = id;
          setMessages((prev) => [
            ...prev,
            {
              id,
              sender: 'assistant',
              text: cleaned.trimStart(),
              timestamp: nowLabel,
              source: 'gemini-4-hydrogen',
              isVoiceTranscript: true,
            },
          ]);
        } else {
          const targetId = liveAssistantMsgIdRef.current;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === targetId ? { ...m, text: `${m.text}${cleaned}` } : m
            )
          );
        }
      }
    },
    []
  );

  // Seamlessly sync active role or language into an active Gemini Live session without reconnecting
  useEffect(() => {
    if (
      voiceStatusRef.current === 'idle' ||
      voiceStatusRef.current === 'connecting' ||
      !wsRef.current ||
      wsRef.current.readyState !== WebSocket.OPEN
    ) {
      return;
    }
    const { contextSummary, liveDataContext } = buildContextStrings();
    wsRef.current.send(
      JSON.stringify({
        type: 'context_update',
        language,
        activeRole,
        contextSummary,
        liveDataContext,
      })
    );
  }, [activeRole, language, buildContextStrings]);

  const startVoiceSession = useCallback(async () => {
    if (voiceStatusRef.current !== 'idle') {
      stopVoiceSession();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setVoiceError(shell.voiceUnsupportedError);
      return;
    }

    const currentSeq = sessionSeqRef.current + 1;
    sessionSeqRef.current = currentSeq;

    setVoiceError(null);
    setMicLevel(0);
    updateVoiceStatus('connecting');

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;

      // Create & resume AudioContexts inside user gesture so Safari/Chrome never stay suspended
      const inputCtx = new AudioCtx({ sampleRate: 16000 });
      const outputCtx = new AudioCtx({ sampleRate: 24000 });
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;
      await Promise.all([
        inputCtx.state === 'suspended' ? inputCtx.resume() : Promise.resolve(),
        outputCtx.state === 'suspended' ? outputCtx.resume() : Promise.resolve(),
      ]);
      nextStartTimeRef.current = outputCtx.currentTime;

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      if (sessionSeqRef.current !== currentSeq) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }
      micStreamRef.current = stream;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/gemini/live`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      const { contextSummary, liveDataContext } = buildContextStrings();

      ws.onopen = () => {
        if (sessionSeqRef.current !== currentSeq) return;
        ws.send(
          JSON.stringify({
            type: 'init',
            language,
            activeRole,
            contextSummary,
            liveDataContext,
          })
        );
      };

      ws.onmessage = (event) => {
        if (sessionSeqRef.current !== currentSeq) return;
        let data: {
          type?: string;
          data?: string;
          text?: string;
          message?: string;
        };
        try {
          data = JSON.parse(event.data);
        } catch {
          return;
        }

        if (data.type === 'ready') {
          updateVoiceStatus('listening');

          // Start streaming 16kHz PCM audio from microphone (keep nodes in refs to avoid GC)
          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          const silentGain = inputCtx.createGain();
          silentGain.gain.value = 0;

          sourceNodeRef.current = source;
          processorRef.current = processor;
          silentGainRef.current = silentGain;

          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(inputCtx.destination);

          processor.onaudioprocess = (ev) => {
            if (
              sessionSeqRef.current !== currentSeq ||
              !wsRef.current ||
              wsRef.current.readyState !== WebSocket.OPEN
            ) {
              return;
            }
            if (micMutedRef.current) {
              const now = performance.now();
              if (now - lastLevelTickRef.current > 120) {
                lastLevelTickRef.current = now;
                setMicLevel(0);
              }
              return;
            }
            const channelData = ev.inputBuffer.getChannelData(0);

            // Compute live RMS energy for reactive audio bars (~15fps)
            const now = performance.now();
            if (now - lastLevelTickRef.current > 70) {
              lastLevelTickRef.current = now;
              let sumSq = 0;
              for (let i = 0; i < channelData.length; i += 4) {
                const v = channelData[i];
                sumSq += v * v;
              }
              const rms = Math.sqrt(sumSq / Math.max(1, channelData.length / 4));
              setMicLevel(Math.min(1, rms * 6.5));
            }

            const base64Pcm = encodeFloat32To16kPcmBase64(
              channelData,
              inputCtx.sampleRate
            );
            wsRef.current.send(
              JSON.stringify({ type: 'audio', data: base64Pcm })
            );
          };
          return;
        }

        if (data.type === 'input_transcript' && data.text) {
          appendLiveTranscript('user', data.text);
          if (voiceStatusRef.current === 'listening') {
            updateVoiceStatus('thinking');
          }
          return;
        }

        if (data.type === 'output_transcript' && data.text) {
          appendLiveTranscript('assistant', data.text);
          return;
        }

        if (data.type === 'audio' && data.data) {
          play24kAudioChunk(data.data);
          return;
        }

        if (data.type === 'interrupted') {
          clearScheduledAudio();
          liveAssistantMsgIdRef.current = null;
          updateVoiceStatus('listening');
          return;
        }

        if (data.type === 'turn_complete') {
          liveUserMsgIdRef.current = null;
          liveAssistantMsgIdRef.current = null;
          if (activeSourcesRef.current.size === 0) {
            updateVoiceStatus('listening');
          }
          return;
        }

        if (data.type === 'error') {
          setVoiceError(data.message || shell.voiceConnectionError);
          stopVoiceSession();
          return;
        }

        if (data.type === 'closed') {
          stopVoiceSession();
        }
      };

      ws.onerror = () => {
        if (sessionSeqRef.current !== currentSeq) return;
        setVoiceError(shell.voiceConnectionError);
        stopVoiceSession();
      };

      ws.onclose = () => {
        if (sessionSeqRef.current !== currentSeq) return;
        if (voiceStatusRef.current !== 'idle') {
          stopVoiceSession();
        }
      };
    } catch (err: unknown) {
      const isDenied =
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      setVoiceError(
        isDenied ? shell.voiceMicDeniedError : shell.voiceConnectionError
      );
      stopVoiceSession();
    }
  }, [
    activeRole,
    appendLiveTranscript,
    buildContextStrings,
    clearScheduledAudio,
    language,
    play24kAudioChunk,
    shell.voiceConnectionError,
    shell.voiceMicDeniedError,
    shell.voiceUnsupportedError,
    stopVoiceSession,
    updateVoiceStatus,
  ]);

  const handleToggleMicMute = () => {
    const next = !micMuted;
    micMutedRef.current = next;
    setMicMuted(next);
    if (next) {
      setMicLevel(0);
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'audio_stream_end' }));
      }
    }
  };

  const handleToggleSpeakerMute = () => {
    const next = !speakerMuted;
    speakerMutedRef.current = next;
    setSpeakerMuted(next);
    if (next) {
      clearScheduledAudio();
      if (voiceStatusRef.current === 'speaking') {
        updateVoiceStatus('listening');
      }
    }
  };

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || sending) return;

    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    // If Gemini Live voice session is active, send text directly into the live session so Gemini replies aloud
    if (
      voiceStatusRef.current !== 'idle' &&
      voiceStatusRef.current !== 'connecting' &&
      wsRef.current &&
      wsRef.current.readyState === WebSocket.OPEN
    ) {
      liveUserMsgIdRef.current = null;
      liveAssistantMsgIdRef.current = null;
      setMessages((prev) => [
        ...prev,
        {
          id: `voice-u-${Date.now()}`,
          sender: 'user',
          text,
          timestamp: nowLabel,
          source: 'gemini-4-hydrogen',
          isVoiceTranscript: true,
        },
      ]);
      if (!customText) setInput('');
      updateVoiceStatus('thinking');
      wsRef.current.send(JSON.stringify({ type: 'text', text }));
      return;
    }

    const userMsg: ExtendedChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: nowLabel,
      source: usingWebhook ? 'n8n-webhook' : 'gemini-4-hydrogen',
    };

    const nextHistory = messages.filter(
      (m) => m.id !== 'welcome-msg' && m.source !== 'system-error'
    );

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput('');
    setSending(true);

    const { homeBorough, earnedBadges, contextSummary, liveDataContext } =
      buildContextStrings();

    try {
      if (usingWebhook) {
        const webhook = userProfile.n8nWebhookUrl.trim();
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (userProfile.n8nApiHeader.trim()) {
          headers['X-CityPulse-Token'] = userProfile.n8nApiHeader.trim();
        }

        const res = await fetch(webhook, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            query: text,
            activePage,
            language,
            userProfile: {
              fullName: userProfile.fullName,
              roleTitle: userProfile.roleTitle,
              borough: userProfile.borough,
            },
            earnedBadges: earnedBadges.map((b) => b.id),
            openTicketsCount: tickets.length,
          }),
        });

        const raw = await res.text();
        if (!res.ok) {
          throw new Error(`n8n Webhook returned HTTP ${res.status}.`);
        }

        let parsedText = raw;
        try {
          const json = JSON.parse(raw);
          parsedText =
            json.reply ||
            json.output ||
            json.message ||
            json.text ||
            JSON.stringify(json);
        } catch {
          // plain text response
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: 'assistant',
            text: parsedText || 'Webhook responded with an empty payload.',
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            source: 'n8n-webhook',
          },
        ]);
      } else {
        const res = await fetch('/api/gemini/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            history: nextHistory.map((m) => ({
              sender: m.sender,
              text: m.text,
            })),
            message: text,
            language,
            useMapsGrounding,
            location: {
              lat: homeBorough.centerLat,
              lng: homeBorough.centerLng,
            },
            contextSummary,
            liveDataContext,
          }),
        });

        const rawBody = await res.text();
        let data: {
          reply?: string;
          mapsGrounded?: boolean;
          mapsNotice?: string;
          groundingLinks?: GroundingLink[];
          error?: string;
        } = {};
        try {
          data = JSON.parse(rawBody);
        } catch {
          throw new Error(`Unexpected server response (HTTP ${res.status}).`);
        }

        if (!res.ok || !data.reply) {
          throw new Error(
            data.error || `Gemini API request failed (HTTP ${res.status}).`
          );
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: 'assistant',
            text: data.reply!,
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            source: 'gemini-4-hydrogen',
            mapsGrounded: Boolean(data.mapsGrounded),
            groundingLinks: data.groundingLinks ?? [],
            notice: data.mapsNotice,
          },
        ]);
      }
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Unable to reach City Pulse AI service.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: errMsg,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          source: 'system-error',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const isRtl = isRtlLanguage(language);
  const voiceActive = voiceStatus !== 'idle';

  const voiceStatusLabel =
    voiceStatus === 'connecting'
      ? shell.voiceConnecting
      : voiceStatus === 'thinking'
      ? shell.voiceThinking
      : voiceStatus === 'speaking'
      ? shell.voiceSpeaking
      : micMuted
      ? shell.voiceMuted
      : shell.voiceListening;

  return (
    <>
      {/* Floating Trigger Button */}
      <div className="fixed bottom-5 end-5 z-40">
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            style={{ backgroundColor: 'var(--cp-accent)' }}
            className="inline-flex items-center gap-2.5 px-4 py-3 rounded-lg text-white text-sm font-semibold shadow-lg hover:opacity-95 transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">{t.askCopilot || ui.copilotFabLabel}</span>
          </button>
        )}
      </div>

      {/* Chat & Voice Drawer */}
      {open && (
        <aside
          dir={isRtl ? 'rtl' : 'ltr'}
          aria-label={ui.copilotTitle}
          className="fixed bottom-5 end-5 z-50 w-[min(440px,calc(100vw-2rem))] h-[600px] max-h-[calc(100vh-3rem)] flex flex-col rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-[#0F172A] text-white flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>{t.askCopilot || ui.copilotTitle}</span>
              </div>
              <div className="text-[11px] text-slate-300 truncate">
                {usingWebhook ? 'n8n Webhook' : ui.copilotSubtitle}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => void startVoiceSession()}
                title={voiceActive ? shell.voiceStopBtn : shell.voiceStartBtn}
                aria-label={voiceActive ? shell.voiceStopBtn : shell.voiceStartBtn}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  voiceActive
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
                }`}
              >
                {voiceActive ? (
                  <Square className="w-3 h-3 fill-current shrink-0" />
                ) : (
                  <AudioLines className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                )}
                <span className="hidden sm:inline">
                  {voiceActive ? shell.voiceStopBtn : shell.voiceStartBtn}
                </span>
              </button>

              {activeRole !== 'researcher' && (
                <button
                  type="button"
                  onClick={() => {
                    stopVoiceSession();
                    setOpen(false);
                    onNavigate(
                      activeRole === 'official' ? 'official_settings' : 'account'
                    );
                  }}
                  title={
                    activeRole === 'official'
                      ? ui.copilotSettingsOfficial
                      : ui.copilotSettingsCitizen
                  }
                  className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                >
                  <ArrowUpRight className="w-4 h-4 rtl:-scale-x-100" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setVoiceError(null);
                  setMessages([
                    createWelcomeMessage(
                      language,
                      metrics.resolutionRatePct,
                      metrics.avgWaitTimeHrs
                    ),
                  ]);
                }}
                title={ui.copilotReset}
                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  stopVoiceSession();
                  setOpen(false);
                }}
                aria-label={ui.copilotClose}
                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Grounding Toggle */}
          {!usingWebhook && (
            <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 shrink-0">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5 truncate">
                  <MapPin className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="truncate">{ui.copilotMapsGrounding}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setUseMapsGrounding((v) => !v)}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer border shrink-0 ${
                    useMapsGrounding
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700'
                      : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {useMapsGrounding ? ui.copilotOn : ui.copilotOff}
                </button>
              </div>
            </div>
          )}

          {/* Live Voice Session Control Bar (Distinct Listening / Thinking / Speaking + Reactive Meter + Mute/Stop) */}
          {voiceActive && (
            <div
              role="status"
              aria-live="polite"
              className={`px-3.5 py-3 border-b shrink-0 space-y-2 transition-colors ${
                voiceStatus === 'speaking'
                  ? 'border-sky-500/35 bg-sky-50/90 dark:bg-sky-950/35'
                  : voiceStatus === 'thinking'
                  ? 'border-indigo-500/35 bg-indigo-50/90 dark:bg-indigo-950/35'
                  : micMuted
                  ? 'border-amber-500/35 bg-amber-50/90 dark:bg-amber-950/30'
                  : 'border-emerald-500/35 bg-emerald-50/90 dark:bg-emerald-950/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {voiceStatus === 'connecting' || voiceStatus === 'thinking' ? (
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 shrink-0">
                      <Loader2 className="w-4 h-4 animate-spin" />
                    </span>
                  ) : voiceStatus === 'speaking' ? (
                    <span className="inline-flex items-end justify-center gap-0.5 w-7 h-7 pb-1.5 rounded-full bg-sky-500/15 shrink-0" aria-hidden="true">
                      <span className="w-0.5 h-2 rounded-full bg-sky-600 dark:bg-sky-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-0.5 h-3.5 rounded-full bg-sky-600 dark:bg-sky-400 animate-bounce" style={{ animationDelay: '120ms' }} />
                      <span className="w-0.5 h-2.5 rounded-full bg-sky-600 dark:bg-sky-400 animate-bounce" style={{ animationDelay: '240ms' }} />
                    </span>
                  ) : micMuted ? (
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
                      <MicOff className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <span className="inline-flex items-end justify-center gap-0.5 w-7 h-7 pb-1.5 rounded-full bg-emerald-500/15 shrink-0" aria-hidden="true">
                      {[0.45, 0.85, 1, 0.75, 0.45].map((weight, idx) => {
                        const barPx = Math.max(3, Math.round(3 + micLevel * weight * 13));
                        return (
                          <span
                            key={idx}
                            className="w-0.5 rounded-full bg-[#059669] dark:bg-[#10B981] transition-[height] duration-75"
                            style={{ height: `${barPx}px` }}
                          />
                        );
                      })}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                      {voiceStatusLabel}
                    </div>
                    <div className="text-[10px] font-mono-tabular text-slate-600 dark:text-slate-300 truncate">
                      {(activeRole === 'official'
                        ? t.roleOfficial
                        : activeRole === 'researcher'
                        ? t.roleResearcher
                        : t.roleCitizen)}{' '}
                      · 3.60M · 60.5% SLA · 93.86%
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleMicMute}
                    aria-label={
                      micMuted ? shell.voiceUnmuteMicAria : shell.voiceMuteMicAria
                    }
                    title={
                      micMuted ? shell.voiceUnmuteMicAria : shell.voiceMuteMicAria
                    }
                    className={`p-1.5 rounded-md border text-xs transition-colors cursor-pointer ${
                      micMuted
                        ? 'border-amber-400 bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {micMuted ? (
                      <MicOff className="w-3.5 h-3.5" />
                    ) : (
                      <Mic className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleSpeakerMute}
                    aria-label={
                      speakerMuted
                        ? shell.voiceUnmuteSpeakerAria
                        : shell.voiceMuteSpeakerAria
                    }
                    title={
                      speakerMuted
                        ? shell.voiceUnmuteSpeakerAria
                        : shell.voiceMuteSpeakerAria
                    }
                    className={`p-1.5 rounded-md border text-xs transition-colors cursor-pointer ${
                      speakerMuted
                        ? 'border-amber-400 bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                        : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {speakerMuted ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={stopVoiceSession}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>{shell.voiceStopBtn}</span>
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                {shell.voiceBannerHint}
              </p>
            </div>
          )}

          {/* Voice Error Notice */}
          {voiceError && (
            <div className="px-3.5 py-2 border-b border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 flex items-start justify-between gap-2 shrink-0">
              <div className="flex items-start gap-1.5 min-w-0">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span className="leading-snug">{voiceError}</span>
              </div>
              <button
                type="button"
                onClick={() => setVoiceError(null)}
                aria-label={ui.close}
                className="p-0.5 text-rose-500 hover:text-rose-800 dark:hover:text-rose-200 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Message Feed + Live Voice Transcript */}
          <div ref={scrollRef} className="flex-1 p-4 overflow-y-auto space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] px-3.5 py-2.5 rounded-lg text-xs leading-relaxed text-start ${
                    m.sender === 'user'
                      ? 'bg-[#0F172A] text-white dark:bg-blue-700 whitespace-pre-line'
                      : m.source === 'system-error'
                      ? 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 border border-red-300 dark:border-red-800'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {m.source === 'system-error' && (
                    <div className="flex items-center gap-1 font-semibold mb-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{ui.copilotServiceNotice}</span>
                    </div>
                  )}

                  {m.sender === 'user' || m.source === 'system-error' ? (
                    m.text
                  ) : (
                    <ChatMarkdown text={m.text} />
                  )}

                  {m.notice && (
                    <div className="mt-2 pt-1.5 border-t border-slate-200 dark:border-slate-700 text-[10px] text-slate-500 dark:text-slate-400">
                      {m.notice}
                    </div>
                  )}

                  {/* Clickable Google Maps Grounding Sources */}
                  {m.groundingLinks && m.groundingLinks.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {ui.copilotMapsSources}
                      </div>
                      <div className="flex flex-col gap-1">
                        {m.groundingLinks.map((link) => (
                          <a
                            key={link.uri}
                            href={link.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span className="truncate">{link.title}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-1 text-[10px] text-slate-400">
                  {m.timestamp} ·{' '}
                  {m.isVoiceTranscript
                    ? shell.voiceTranscriptTag
                    : m.source === 'n8n-webhook'
                    ? 'n8n Webhook'
                    : m.source === 'system-error'
                    ? ui.copilotErrorTag
                    : m.mapsGrounded
                    ? ui.copilotMapsGroundedTag
                    : 'Gemini · NYC 311'}
                </div>
              </div>
            ))}
            {sending && (
              <div
                role="status"
                aria-live="polite"
                className="max-w-[90%] p-3.5 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 space-y-2"
              >
                <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0D9488] dark:text-[#38BDF8]" />
                  <span>{ui.copilotThinking}</span>
                </div>
                <div className="space-y-1.5" aria-hidden="true">
                  <div className="h-2.5 w-full rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                  <div className="h-2.5 w-5/6 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                  <div className="h-2.5 w-2/3 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                </div>
              </div>
            )}
          </div>

          {/* 3 Clickable Quick-Prompt Chips Above Chat Input */}
          <div className="px-3 pt-2.5 pb-1.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/80 shrink-0">
            <div className="flex flex-wrap gap-1.5">
              {ui.copilotQuickChips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  disabled={sending}
                  onClick={() => void handleSend(chip.query)}
                  className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#0284C7] dark:hover:border-[#38BDF8] hover:text-[#0284C7] dark:hover:text-[#38BDF8] hover:bg-sky-50/70 dark:hover:bg-slate-800/90 disabled:opacity-50 cursor-pointer transition-colors text-start"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Input Bar + Microphone Toggle */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="px-3 pb-3 pt-2 bg-white dark:bg-slate-900 flex items-center gap-2 shrink-0"
          >
            <button
              type="button"
              onClick={() => void startVoiceSession()}
              aria-label={voiceActive ? shell.voiceStopBtn : shell.voiceStartBtn}
              title={voiceActive ? shell.voiceStopBtn : shell.voiceStartBtn}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-md border transition-colors cursor-pointer shrink-0 ${
                voiceActive
                  ? 'border-rose-500 bg-rose-600 text-white hover:bg-rose-700'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500 hover:text-[#059669] dark:hover:text-[#10B981]'
              }`}
            >
              {voiceActive ? (
                <Square className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={ui.copilotInputPlaceholder}
              className="flex-1 min-w-0 px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              style={{ backgroundColor: 'var(--cp-accent)' }}
              className="px-3 py-2 rounded-md text-white text-xs font-semibold disabled:opacity-50 cursor-pointer shrink-0"
              aria-label={ui.copilotSendAria}
            >
              <Send className="w-4 h-4 rtl:-scale-x-100" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
};
