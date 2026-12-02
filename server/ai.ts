import { GoogleGenAI, Type } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('مفتاح GEMINI_API_KEY غير مضبوط في إعدادات البيئة على الخادم.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseDataUrl(imageDataUrl?: string): { mimeType: string; data: string } | null {
  if (!imageDataUrl) return null;
  const match = /^data:(image\/(?:png|jpeg|jpg|webp|avif));base64,([A-Za-z0-9+/=]+)$/i.exec(
    imageDataUrl.trim()
  );
  if (!match) return null;
  return {
    mimeType: match[1] === 'image/jpg' ? 'image/jpeg' : match[1],
    data: match[2],
  };
}

export async function analyzeProductWithGemini(input: {
  notes: string;
  imageDataUrl?: string;
}) {
  const ai = getGeminiClient();
  const parsedImage = parseDataUrl(input.imageDataUrl);

  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (parsedImage) {
    parts.push({ inlineData: parsedImage });
  }

  parts.push({
    text: `أنت خبير تسويق لمستحضرات التجميل المغربية الفاخرة. حلل الملاحظات أو صورة المنتج التالية واملأ الحقول التسويقية بدقة وباللغة العربية المغربية الأنيقة المناسبة لمتجر تجميل بالدرهم المغربي (DH).
ملاحظات المستخدم: ${input.notes || 'مستحضر تجميل طبيعي مغربي'}.
اختر التصنيف من القائمة التالية فقط:
["العناية بالوجه", "تنظيف البشرة", "ترطيب البشرة", "السيرومات", "واقي الشمس", "العناية بالجسم", "العناية بالشعر", "مجموعات العناية"].`,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction:
        'ترد دائماً بصيغة JSON منظمة مطابقة للمخطط فقط دون أي نص إضافي، وبأسلوب تسويقي عربي راقٍ وجذاب.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          brand: { type: Type.STRING },
          category: { type: Type.STRING },
          shortDescription: { type: Type.STRING },
          description: { type: Type.STRING },
          benefits: { type: Type.ARRAY, items: { type: Type.STRING } },
          ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
          howToUse: { type: Type.STRING },
          skinType: { type: Type.STRING },
          sizeLabel: { type: Type.STRING },
          suggestedPrice: { type: Type.NUMBER },
          suggestedCompareAtPrice: { type: Type.NUMBER },
        },
        required: [
          'name',
          'brand',
          'category',
          'shortDescription',
          'description',
          'benefits',
          'ingredients',
          'howToUse',
          'skinType',
          'sizeLabel',
          'suggestedPrice',
          'suggestedCompareAtPrice',
        ],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  return JSON.parse(rawText);
}

export async function generateAdCopyWithGemini(input: {
  brief: string;
  sectionType: string;
  imageDataUrl?: string;
}) {
  const ai = getGeminiClient();
  const parsedImage = parseDataUrl(input.imageDataUrl);

  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (parsedImage) {
    parts.push({ inlineData: parsedImage });
  }

  parts.push({
    text: `أنشئ محتوى تسويقياً احترافياً باللغة العربية لقسم صفحة من نوع "${input.sectionType}" في متجر تجميل مغربي فاخر (العرض بالدرهم المغربي DH والدفع عند الاستلام).
التوجيه أو المنتج: ${input.brief}`,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction: 'أجب بصيغة JSON مطابقة للمخطط فقط بأسلوب تسويقي أنيق ومقنع.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          body: { type: Type.STRING },
          ctaLabel: { type: Type.STRING },
          highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['title', 'subtitle', 'body', 'ctaLabel', 'highlights'],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  return JSON.parse(rawText);
}
