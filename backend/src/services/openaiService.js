import { OpenAI } from 'openai';
import { OPENAI_API_KEY, GEMINI_API_KEY, IS_MOCK_MODE } from '../config.js';

let openaiClient = null;
let textModel = 'gpt-4o';

if (!IS_MOCK_MODE) {
  if (GEMINI_API_KEY) {
    console.log('[OpenAI Service] Configuring client for Google Gemini API compatibility layer...');
    openaiClient = new OpenAI({
      apiKey: GEMINI_API_KEY,
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/'
    });
    textModel = 'gemini-2.0-flash';
  } else {
    console.log('[OpenAI Service] Configuring client for standard OpenAI API...');
    openaiClient = new OpenAI({ apiKey: OPENAI_API_KEY });
    textModel = 'gpt-4o';
  }
}

// Curated static fallbacks in case keyless APIs are unreachable
const CURATED_MOCK_TEXTS = {
  sneaker: {
    blogPost: `# The EcoStride Revolution: Walking Towards a Zero-Waste Future\n\nEvery journey starts with a single step, but today, that step can leave a lighter footprint. Introducing the **EcoStride Eco-Runner**, a breakthrough in sustainable athletic wear that refuses to compromise on performance.\n\n### Why EcoStride?\nMade entirely from recycled ocean plastics and organic biodegradable cushioning, EcoStride offers high-impact shock absorption alongside eco-conscious engineering. Our patented *GreenCell* technology gives you the durability of a standard runner but with 60% less carbon emission in the manufacturing process.\n\n### Style Meets Sustainability\nAvailable in four nature-inspired colorways, EcoStride fits seamlessly into your morning jogs, casual office days, or outdoor hikes. It's time to retire the wasteful polymers of the past and step into comfort built for tomorrow.\n\nJoin the movement. Every step counts.`,
    tweets: [
      `👟 Step into the future of sustainability. The new EcoStride Eco-Runner combines elite athletic performance with recycled ocean plastics. Walk the walk. #EcoStride #EcoFriendly #Sustainability`,
      `High-impact cushioning, low environmental impact. 🌍 Discover the science behind our GreenCell biodegradable soles. Activewear rebuilt for the planet. #GoGreen #SustainableFashion`,
      `Ready to lighten your carbon footprint? 🏃‍♂️ The EcoStride collection is live now. Which colorway are you running in? Get yours today! #RunningTips #EcoLuxe`
    ],
    seo: {
      title: "EcoStride Sustainable Running Shoes | High Performance Eco-Runners",
      description: `Shop EcoStride, the leading sustainable athletic running shoes made from ocean plastics and biodegradable cushioning. Comfort built for the planet.`,
      keywords: ["sustainable sneakers", "eco friendly shoes", "recycled running shoes", "green athletic footwear"]
    }
  },
  coffee: {
    blogPost: `# Crafting the Perfect Roast: The Story Behind Our Direct-Trade Beans\n\nThere is coffee, and then there is *craft*. At RoastedOrigins, we believe that the journey of a coffee bean is just as important as the final cup you pour in the morning.\n\n### Directly Sourced, Fairly Traded\nWe work hand-in-hand with smallholder family farms in Colombia, Ethiopia, and Sumatra. By cutting out middlemen, we ensure our farmers earn 45% above the standard fair-trade rate. This enables sustainable cultivation methods that preserve local biodiversity while maintaining premium quality.\n\n### The Roasting Art\nEach micro-batch is roasted under micro-monitored temperatures to bring out the unique origin notes—from Ethiopian jasmine floral highlights to Colombian dark cocoa undertones. \n\nElevate your morning ritual with coffee that cares.`,
    tweets: [
      `☕ Freshly roasted, directly traded. We bypass the middlemen to pay farmers a true premium, bringing you the finest micro-lot beans. #ArtisanalCoffee #FairTrade`,
      `From Colombian valleys directly to your cup. Experience the rich chocolate notes of our single-origin medium roast. Order your bag fresh-ground today! #CoffeeLovers`,
      `Elevate your morning ritual. Clean, sustainable, and crafted with passion. ☀️ Read our sourcing story on the blog. #MorningVibes #RoastedOrigins`
    ],
    seo: {
      title: "Artisanal Direct-Trade Coffee Beans | RoastedOrigins Coffee",
      description: "Discover fresh micro-batch roasted coffee beans directly sourced from small farms. Sustainable, rich, and fairly traded single-origin coffee.",
      keywords: ["direct trade coffee", "organic coffee beans", "micro batch roasted", "single origin coffee"]
    }
  }
};

const CURATED_MOCK_IMAGES = {
  sneaker: [
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?q=80&w=600&auto=format&fit=crop'
  ],
  coffee: [
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=600&auto=format&fit=crop'
  ],
  default: [
    'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=600&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?q=80&w=600&auto=format&fit=crop'
  ]
};

function detectCategory(prompt) {
  const text = prompt.toLowerCase();
  if (text.includes('sneaker') || text.includes('shoe') || text.includes('footwear')) return 'sneaker';
  if (text.includes('coffee') || text.includes('cafe') || text.includes('barista')) return 'coffee';
  if (text.includes('tech') || text.includes('software') || text.includes('app') || text.includes('computer') || text.includes('ai')) return 'tech';
  if (text.includes('fit') || text.includes('gym') || text.includes('workout') || text.includes('health') || text.includes('sport')) return 'fitness';
  if (text.includes('beauty') || text.includes('cosmetic') || text.includes('makeup') || text.includes('skin') || text.includes('hair')) return 'beauty';
  if (text.includes('food') || text.includes('restaurant') || text.includes('eat') || text.includes('cooking') || text.includes('chef')) return 'food';
  return 'default';
}

const SYSTEM_PROMPT_TEMPLATE = (tone) => `You are an expert digital marketing content copywriter. Generate a cohesive, platform-optimized marketing campaign based on the product description or campaign brief provided.
The brand tone requested is: "${tone}".

You MUST return a JSON object with EXACTLY the following structure, containing no extra wrapper text:
{
  "blogPost": "A beautifully formatted markdown blog post, roughly 250-400 words, including a title (using H1 #), subheadings (using H3 ###), and styled lists or bold accents.",
  "tweets": [
    "Tweet variant 1: Engaging hook, platform-optimized, with 1-3 hashtags, strictly under 280 characters.",
    "Tweet variant 2: Focuses on a specific feature or benefit, includes hashtags, strictly under 280 characters.",
    "Tweet variant 3: Direct call to action, includes hashtags, strictly under 280 characters."
  ],
  "seo": {
    "title": "A compelling, keyword-rich SEO meta title (under 60 characters).",
    "description": "An optimized meta description (under 160 characters) with a clear call-to-action.",
    "keywords": ["array", "of", "4-6", "relevant", "seo", "keyword", "phrases"]
  }
}`;

/**
 * Keyless AI / Dynamic Fallback Generator
 */
async function generateFallbackText(prompt, tone) {
  const systemPrompt = SYSTEM_PROMPT_TEMPLATE(tone);
  try {
    console.log('[OpenAI Service] Attempting keyless AI generation via Pollinations.ai...');
    const response = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Campaign brief: "${prompt}"` }
        ]
      }),
      signal: AbortSignal.timeout(12000)
    });

    if (response.ok) {
      const text = await response.text();
      let cleanedText = text.trim();
      if (cleanedText.startsWith('```json')) {
        cleanedText = cleanedText.substring(7, cleanedText.length - 3).trim();
      } else if (cleanedText.startsWith('```')) {
        cleanedText = cleanedText.substring(3, cleanedText.length - 3).trim();
      }
      return JSON.parse(cleanedText);
    }
  } catch (err) {
    console.warn('[OpenAI Service] Pollinations.ai text generation failed or timed out:', err.message);
  }

  // Dynamic curated fallback template
  console.log('[OpenAI Service] Using curated dynamic fallback campaign text...');
  const category = detectCategory(prompt);
  if (CURATED_MOCK_TEXTS[category]) {
    return CURATED_MOCK_TEXTS[category];
  }

  const title = prompt.length > 35 ? prompt.substring(0, 35) + '...' : prompt;
  return {
    blogPost: `# Launching: ${title}\n\nWe are excited to introduce our newest campaign initiative: **${prompt}**. Engineered with a "${tone}" tone, this project represents our commitment to innovation and customer excellence.\n\n### Key Highlights & Features\n- **Targeted Impact**: Specifically designed around user needs and market demand.\n- **Quality Engineering**: Built with modern standards for exceptional performance.\n- **Seamless Integration**: Solves key pain points with a streamlined experience.\n\n### Why Choose This Launch?\nOur team has crafted every detail of **${prompt}** to deliver measurable value and an unmatched user experience. Get ready to elevate your results.`,
    tweets: [
      `🚀 The wait is over! Announcing our official launch inspired by: "${prompt}". Learn more on our blog today! #LaunchDay #Innovation`,
      `Designed with precision and built for impact. Discover how "${prompt}" is changing the game. 💡 #ProductUpdate #NextGen`,
      `Ready to experience the future? Check out the full breakdown of our new project now! #BrandExcellence #NewRelease`
    ],
    seo: {
      title: `${title} | Campaign Launch`,
      description: `Discover our latest campaign for ${prompt}. Explore key features, insights, and how to get started today.`,
      keywords: ["product launch", "campaign brief", "innovation", "brand update"]
    }
  };
}

/**
 * Generate Campaign copy text with graceful fallback pipeline.
 */
export async function generateCampaignText(prompt, tone = 'Professional') {
  const systemPrompt = SYSTEM_PROMPT_TEMPLATE(tone);

  // 1. Sandbox Mode: Free keyless AI generation
  if (IS_MOCK_MODE) {
    return await generateFallbackText(prompt, tone);
  }

  // 2. Real API Mode: Try primary model
  try {
    const completion = await openaiClient.chat.completions.create({
      model: textModel,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Campaign brief: "${prompt}"` }
      ],
      response_format: { type: 'json_object' }
    });

    const content = JSON.parse(completion.choices[0].message.content);
    return content;
  } catch (error) {
    console.error(`[OpenAI Service] Primary API Content Generation (${textModel}) failed:`, error.message);

    // If Gemini model 2.0 failed, retry with secondary Gemini model
    if (GEMINI_API_KEY && textModel !== 'gemini-1.5-flash') {
      try {
        console.log('[OpenAI Service] Retrying with secondary Gemini model: gemini-1.5-flash...');
        const completion = await openaiClient.chat.completions.create({
          model: 'gemini-1.5-flash',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `Campaign brief: "${prompt}"` }
          ],
          response_format: { type: 'json_object' }
        });
        return JSON.parse(completion.choices[0].message.content);
      } catch (retryError) {
        console.error('[OpenAI Service] Secondary Gemini model attempt failed:', retryError.message);
      }
    }

    // Ultimate Graceful Fallback: Never fail, fallback to keyless generator / template
    console.log('[OpenAI Service] Executing fallback generation pipeline...');
    return await generateFallbackText(prompt, tone);
  }
}

/**
 * Generate complementary promotional images.
 */
export async function generateCampaignImage(prompt, index) {
  const imagePrompt = `A premium, professionally-shot commercial promotional photograph for: "${prompt}". Clean studio product lighting, modern product layout, extremely detailed graphic, 4k. Image #${index + 1}`;

  if (IS_MOCK_MODE || GEMINI_API_KEY) {
    console.log(`[OpenAI Service] Generating free image #${index + 1} via Pollinations.ai...`);
    const seed = Math.floor(Math.random() * 1000000) + index;
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(imagePrompt)}?width=1024&height=1024&nologo=true&private=true&seed=${seed}`;
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return url;
  }

  try {
    const response = await openaiClient.images.generate({
      model: 'dall-e-3',
      prompt: imagePrompt,
      n: 1,
      size: '1024x1024',
      response_format: 'url'
    });

    return response.data[0].url;
  } catch (error) {
    console.error(`[OpenAI Service] DALL-E 3 Generation failed:`, error);
    const category = detectCategory(prompt);
    const images = CURATED_MOCK_IMAGES[category] || CURATED_MOCK_IMAGES.default;
    return images[index % images.length];
  }
}
