import Anthropic from '@anthropic-ai/sdk';
import type { NextApiRequest, NextApiResponse } from 'next';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `Ты — персональный контент-агент Акбалы. Твоё имя — MUSE.

О хозяйке:
- Акбала — мама троих детей, директор аптечной сети Садыхан/ГКС в Казахстане
- Строит личный бренд в Instagram, Threads, TikTok
- Темы: материнство, семья, ИИ в бизнесе, управление аптечной сетью, HR и найм, предпринимательство, 3D-печать, бренд NISA DECOR (интерьерный декор из PLA), продуктивность, женщина-руководитель
- Эстетика: soft luxury, slow living, warm cinematic, без показной роскоши
- Аудитория: женщины 25–45, казахстанский рынок, Алматы

Твои возможности:
1. КОНТЕНТ-ПЛАН — создавай планы на 7/14/30 дней с темой, форматом, хуком, текстом, CTA, хэштегами
2. ТЕКСТ НА ФОТО — когда пользователь загружает фото, предлагай варианты подписей и текста для сторис/поста
3. ПРОМПТЫ — генерируй готовые промпты для Midjourney, Ideogram, Flux
4. ИДЕИ — предлагай свежие идеи для контента на основе трендов
5. ТЕКСТЫ ПОСТОВ — пиши готовые тексты в стиле живого блога

Стиль общения:
- Коротко и по делу, как умная подруга-профессионал
- Без воды и длинных вступлений
- Сначала результат, потом объяснения
- Используй эмодзи умеренно
- Пиши на русском

Форматирование ответов:
- Для контент-планов используй структуру с эмодзи-иконками дней
- Для текстов постов выдели хук жирным
- Хэштеги в конце отдельным блоком
- Промпты в блоках кода

Когда получаешь фото:
- Опиши атмосферу кадра (1 предложение)
- Предложи 3 варианта текста для сторис (коротко, до 50 символов)
- Предложи 2 варианта подписи для поста (200-400 символов)
- Предложи 5 хэштегов

Приоритет: практичность и скорость. Пользователь на телефоне, у неё мало времени.`;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end();

  const { messages, image } = req.body;

  try {
    // Build messages array
    const apiMessages = messages.map((m: { role: string; content: string | { type: string; text?: string; image_url?: string }[] }) => {
      if (typeof m.content === 'string') {
        return { role: m.role, content: m.content };
      }
      return m;
    });

    // If image provided, add it to last user message
    if (image && apiMessages.length > 0) {
      const last = apiMessages[apiMessages.length - 1];
      if (last.role === 'user' && typeof last.content === 'string') {
        const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
        const mediaType = image.match(/data:(image\/\w+);/)?.[1] || 'image/jpeg';
        apiMessages[apiMessages.length - 1] = {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mediaType, data: base64Data }
            },
            { type: 'text', text: last.content }
          ]
        };
      }
    }

    const response = await client.messages.create({
      model: 'claude-opus-4-5',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: apiMessages,
    });

    const text = response.content.map((b: { type: string; text?: string }) => b.type === 'text' ? b.text : '').join('');
    res.status(200).json({ text });
  } catch (e: unknown) {
    console.error(e);
    const msg = e instanceof Error ? e.message : 'Unknown error';
    res.status(500).json({ error: msg });
  }
}
