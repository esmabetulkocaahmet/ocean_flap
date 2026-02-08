
import { GoogleGenAI, Modality } from "@google/genai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const getGameFeedback = async (score: number): Promise<string> => {
  const ai = getAI();
  const prompt = `Oyuncu okyanus temalı çok zor bir oyunda ${score} puan yaptı. 
  30 puandan sonra mercanlar hareket etmeye başlıyor, 50'den sonra dev bir köpekbalığı peşine takılıyor.
  Eğer puan 30'dan düşükse "daha hareketli mercanları bile göremedin" gibi iğnele.
  Eğer 30-50 arasındaysa "dans eden mercanlara takıldın" de.
  Eğer 50 üstündeyse ama öldüyse "dev köpekbalığına yem oldun, yazık" de.
  Yorum 15 kelimeyi geçmesin, iğneleyici ve komik olsun. Dil: Türkçe.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "Okyanus seni yuttu evlat!";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Oyun bitti, sushi tabağına bir adım daha yaklaştın!";
  }
};

export const playFeedbackAudio = async (text: string) => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: { parts: [{ text: `Alaycı bir sesle şunu söyle: ${text}` }] },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return;

    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const audioBuffer = await decodeAudioData(
      decode(base64Audio),
      audioCtx,
      24000,
      1
    );

    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioCtx.destination);
    source.start();
  } catch (error) {
    console.error("TTS Error:", error);
  }
};
