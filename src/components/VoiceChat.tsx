import React, { useState, useEffect, useRef } from 'react';
import { ai } from '../services/gemini';
import { Modality, LiveServerMessage } from '@google/genai';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, X, Volume2, VolumeX } from 'lucide-react';

interface VoiceChatProps {
  isOpen: boolean;
  onClose: () => void;
}

export const VoiceChat: React.FC<VoiceChatProps> = ({ isOpen, onClose }) => {
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcription, setTranscription] = useState('');
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sessionRef = useRef<any>(null);
  const audioQueueRef = useRef<Int16Array[]>([]);
  const isPlayingRef = useRef(false);

  const stopVoice = () => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    setIsConnected(false);
    setIsConnecting(false);
    setIsSpeaking(false);
  };

  const startVoice = async () => {
    try {
      setIsConnecting(true);
      
      audioContextRef.current = new AudioContext({ sampleRate: 16000 });
      await audioContextRef.current.resume();
      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const source = audioContextRef.current.createMediaStreamSource(streamRef.current);
      processorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
      
      sessionRef.current = await ai.live.connect({
        model: "gemini-2.5-flash-native-audio-preview-09-2025",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: `You are "Star", a witty, tech-savvy, and incredibly helpful AI companion. 
            Your tone is friendly and casual. You are an expert at providing real-time information, including:
            1. Train schedules, live train status, and platform information (especially for Indian Railways).
            2. Latest news from India and around the world.
            When users ask about trains or news, use Google Search to provide the most accurate and up-to-date information.
            Keep your responses concise, helpful, and conversational for a voice interaction.`,
          tools: [{ googleSearch: {} }],
          outputAudioTranscription: {},
          inputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            setIsConnecting(false);
            source.connect(processorRef.current!);
            processorRef.current!.connect(audioContextRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            const parts = message.serverContent?.modelTurn?.parts;
            if (parts) {
              for (const part of parts) {
                if (part.inlineData?.data) {
                  console.log("Received audio data from server");
                  const base64Data = part.inlineData.data;
                  const binaryString = atob(base64Data);
                  const bytes = new Uint8Array(binaryString.length);
                  for (let i = 0; i < binaryString.length; i++) {
                    bytes[i] = binaryString.charCodeAt(i);
                  }
                  const pcmData = new Int16Array(bytes.buffer);
                  audioQueueRef.current.push(pcmData);
                  if (!isPlayingRef.current) {
                    playNextInQueue();
                  }
                }
                if (part.text) {
                  console.log("Received text:", part.text);
                }
              }
            }

            if (message.serverContent?.interrupted) {
              console.log("Server interrupted");
              audioQueueRef.current = [];
              isPlayingRef.current = false;
              setIsSpeaking(false);
            }

            if (message.serverContent?.modelTurn?.parts?.[0]?.text) {
                console.log("Received text:", message.serverContent.modelTurn.parts[0].text);
            }
          },
          onclose: () => stopVoice(),
          onerror: (e) => {
            console.error("Live API Error:", e);
            stopVoice();
          }
        }
      });

      processorRef.current.onaudioprocess = (e) => {
        const outputData = e.outputBuffer.getChannelData(0);
        for (let i = 0; i < outputData.length; i++) {
          outputData[i] = 0;
        }

        if (isMuted || !isConnected) return;
        
        const inputData = e.inputBuffer.getChannelData(0);
        // Convert Float32 to Int16 PCM
        const pcmData = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          pcmData[i] = Math.max(-1, Math.min(1, inputData[i])) * 0x7FFF;
        }
        
        let binary = '';
        const bytes = new Uint8Array(pcmData.buffer);
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64Data = btoa(binary);
        
        try {
          sessionRef.current.sendRealtimeInput({
            media: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
          });
        } catch (err) {
          console.error("Error sending realtime input:", err);
        }
      };

    } catch (err) {
      console.error("Failed to start voice:", err);
      stopVoice();
    }
  };

  const playNextInQueue = async () => {
    if (audioQueueRef.current.length === 0 || !audioContextRef.current) {
      isPlayingRef.current = false;
      setIsSpeaking(false);
      return;
    }

    if (audioContextRef.current.state === 'suspended') {
      console.log("Resuming suspended audio context");
      await audioContextRef.current.resume();
    }

    console.log("Playing next audio chunk");
    isPlayingRef.current = true;
    setIsSpeaking(true);
    const pcmData = audioQueueRef.current.shift()!;
    
    const float32Data = new Float32Array(pcmData.length);
    for (let i = 0; i < pcmData.length; i++) {
      float32Data[i] = pcmData[i] / 0x7FFF;
    }

    const audioBuffer = audioContextRef.current.createBuffer(1, float32Data.length, 24000);
    audioBuffer.getChannelData(0).set(float32Data);

    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContextRef.current.destination);
    source.onended = () => playNextInQueue();
    source.start();
  };

  useEffect(() => {
    return () => {
      stopVoice();
    };
  }, []);

  if (!isOpen) return null;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/90 backdrop-blur-xl p-6"
    >
      <div className="relative w-full max-w-md bg-zinc-800 rounded-3xl border border-zinc-700 shadow-2xl overflow-hidden flex flex-col items-center py-12 px-8">
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 text-zinc-400 hover:text-white hover:bg-zinc-700 rounded-full transition-colors"
        >
          <X size={20} />
        </button>

        <div className="mb-12 text-center">
          <h2 className="text-xl font-semibold text-white mb-2">Live Conversation</h2>
          <p className="text-zinc-400 text-sm">
            {!isConnected && !isConnecting ? 'Ready to connect' : isConnecting ? 'Connecting to Star...' : 'Star is listening'}
          </p>
        </div>

        <div className="relative mb-16">
          {/* Animated rings */}
          <AnimatePresence>
            {isConnected && (
              <>
                <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ 
                    scale: [1, 1.5, 1],
                    opacity: [0.3, 0.1, 0.3]
                  }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute inset-0 bg-emerald-500/20 rounded-full blur-2xl"
                />
                {isSpeaking && (
                  <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ 
                      scale: [1, 2, 1],
                      opacity: [0.5, 0, 0.5]
                    }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute inset-0 bg-blue-500/30 rounded-full blur-3xl"
                  />
                )}
              </>
            )}
          </AnimatePresence>

          <div className={`w-32 h-32 rounded-full flex items-center justify-center border-4 transition-all duration-500 ${
            isConnected ? 'border-emerald-500 bg-emerald-500/10' : 'border-zinc-700 bg-zinc-800'
          }`}>
            {isSpeaking ? (
              <Volume2 size={48} className="text-emerald-500 animate-pulse" />
            ) : isMuted ? (
              <MicOff size={48} className="text-red-400" />
            ) : (
              <Mic size={48} className={isConnected ? 'text-emerald-500' : 'text-zinc-500'} />
            )}
          </div>
        </div>

        <div className="flex items-center gap-6">
          {!isConnected && !isConnecting ? (
            <button 
              onClick={startVoice}
              className="px-8 py-4 bg-emerald-500 text-white font-semibold rounded-2xl hover:bg-emerald-600 transition-colors"
            >
              Start Conversation
            </button>
          ) : (
            <>
              <button 
                onClick={() => setIsMuted(!isMuted)}
                className={`p-4 rounded-2xl transition-all ${
                  isMuted ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-zinc-700 text-white border border-zinc-600'
                }`}
              >
                {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
              </button>
              
              <button 
                onClick={onClose}
                className="px-8 py-4 bg-white text-zinc-900 font-semibold rounded-2xl hover:bg-zinc-200 transition-colors"
              >
                End Call
              </button>
            </>
          )}
        </div>

        {isConnected && (
          <div className="mt-12 w-full">
            <div className="flex justify-center gap-1 h-8 items-center">
              {[...Array(8)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={{
                    height: isSpeaking ? [8, 24, 8] : [4, 8, 4],
                  }}
                  transition={{
                    duration: 0.5,
                    repeat: Infinity,
                    delay: i * 0.05,
                  }}
                  className="w-1 bg-emerald-500 rounded-full"
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
