import { GoogleGenAI, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function main() {
  try {
    const session = await ai.live.connect({
      model: "gemini-2.5-flash-native-audio-preview-09-2025",
      config: {
        responseModalities: [Modality.AUDIO],
        tools: [{ googleSearch: {} }],
      },
      callbacks: {
        onopen: () => {
          console.log("Connected");
          session.sendRealtimeInput([{ text: "What is the live status of Rajdhani Express?" }]);
        },
        onmessage: (message) => {
          if (message.serverContent?.modelTurn?.parts) {
            console.log("Got parts");
          }
          if (message.toolCall) {
            console.log("Got tool call", message.toolCall);
          }
        },
        onerror: (e) => console.error("Error", e),
        onclose: () => console.log("Closed"),
      }
    });
  } catch (e) {
    console.error("Connection failed", e);
  }
}

main();
