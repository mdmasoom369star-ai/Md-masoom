import { LiveSendRealtimeInputParameters } from "@google/genai";
const params: LiveSendRealtimeInputParameters = {
  mediaChunks: [{ data: "base64", mimeType: 'audio/pcm;rate=16000' }]
};
