
import { GoogleGenAI, Type, GenerateContentResponse, Modality } from "@google/genai";
import { Poem } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Get deep analysis for a specific poem
 */
export const analyzePoem = async (poem: Poem): Promise<string> => {
  const prompt = `请作为一名资深的文学教授，深度解析这首古诗词：
  标题：${poem.title}
  作者：${poem.author} (${poem.dynasty})
  正文：${poem.content.join('\n')}
  
  请从文学背景、意境赏析、名句点睛三个维度进行专业且具美感的解析。使用Markdown格式。`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
  });

  return response.text || "解析生成失败，请稍后再试。";
};

/**
 * Chat with a virtual ancient scholar using streaming
 */
export async function* chatWithScholarStream(message: string) {
  const chat = ai.chats.create({
    model: 'gemini-3-flash-preview',
    config: {
      systemInstruction: '你是一位博学多才的古代学者，名为“墨韵居士”。说话温文尔雅，经常引用诗词歌赋。你对中国传统文化有极深的研究。请用半文半白的语气与用户交流。回复要简洁但有韵味。',
    }
  });

  const responseStream = await chat.sendMessageStream({ message });
  for await (const chunk of responseStream) {
    yield (chunk as GenerateContentResponse).text;
  }
}

/**
 * Generate audio for a poem verse using TTS
 */
export const generatePoemSpeech = async (text: string): Promise<string | undefined> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `请用悦耳、缓慢且富有感情的语气朗诵：${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (error) {
    console.error("TTS generation failed", error);
    return undefined;
  }
};

/**
 * Generate a traditional Chinese ink painting style image based on poem verses
 */
export const generatePoemArt = async (verse: string): Promise<string | null> => {
  const prompt = `Create a traditional Chinese ink wash painting (Shui-mo) depicting the imagery of this Chinese verse: "${verse}". 
  The style should be elegant, minimalist, with focus on brush strokes, atmosphere, and meaningful white space (Ma-Xia style). 
  High quality, poetic, artistic.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: {
          aspectRatio: "3:4"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image generation failed", error);
    return null;
  }
};

/**
 * Search for poems based on keywords
 */
export const searchPoemsAI = async (keyword: string): Promise<Poem[]> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `请搜索或推荐与关键词"${keyword}"相关的3首著名古诗词。`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            author: { type: Type.STRING },
            dynasty: { type: Type.STRING },
            content: { type: Type.ARRAY, items: { type: Type.STRING } },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            translation: { type: Type.STRING }
          },
          required: ["title", "author", "content"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text);
  } catch (e) {
    return [];
  }
};
