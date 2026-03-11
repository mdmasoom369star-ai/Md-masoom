import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: "test" });
async function test() {
  const session = await ai.live.connect({ model: "gemini-2.5-flash-native-audio-preview-09-2025" });
  session.sendRealtimeInput([{ media: { data: "base64", mimeType: 'audio/pcm;rate=16000' } }]);
  session.sendRealtimeInput({ media: { data: "base64", mimeType: 'audio/pcm;rate=16000' } });
}
