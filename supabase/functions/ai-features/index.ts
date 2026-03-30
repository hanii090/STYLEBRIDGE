// supabase/functions/ai-features/index.ts
// Generic AI Edge Function — routes by "action" field
// Handles: color-analysis, chat, outfit-generate, explore-translations
import "https://deno.land/x/xhr@0.3.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const TOGETHER_API_KEY = Deno.env.get("TOGETHER_API_KEY") ?? "";
const TOGETHER_URL = "https://api.together.ai/v1/chat/completions";
const TEXT_MODEL = "meta-llama/Llama-3.3-70B-Instruct-Turbo";
const VISION_MODEL = "meta-llama/Llama-3.2-90B-Vision-Instruct-Turbo";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") || "",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function callAI(prompt: string, imageBase64?: string) {
  if (!TOGETHER_API_KEY) throw new Error("TOGETHER_API_KEY not configured");

  const content: any[] = [{ type: "text", text: prompt }];
  if (imageBase64) {
    content.push({
      type: "image_url",
      image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
    });
  }

  const resp = await fetch(TOGETHER_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${TOGETHER_API_KEY}`,
    },
    body: JSON.stringify({
      model: imageBase64 ? VISION_MODEL : TEXT_MODEL,
      messages: [{ role: "user", content }],
      temperature: 0.7,
      max_tokens: 4096,
    }),
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`Together AI error (${resp.status}): ${err}`);
  }

  const data = await resp.json();
  const text = data?.choices?.[0]?.message?.content ?? "";
  return text;
}

function parseJSON(text: string) {
  // Strip markdown code fences if present
  const cleaned = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

// ── Action handlers ─────────────────────────────────────────────────────────

async function handleColorAnalysis(body: any) {
  const { image_base64 } = body;
  if (!image_base64) throw new Error("image_base64 is required");

  const prompt = `You are an EXPERT color analyst for fashion and personal styling with deep expertise in South Asian skin tones.

SOUTH ASIAN SKIN TONE EXPERTISE:
- Warm undertones: Golden, peachy, olive
- Cool undertones: Pink, rose, blue-based
- Neutral: Balanced warm/cool

Analyze this person's photo carefully. Consider: Skin tone, hair color, eye color, contrast level between features.

Return ONLY valid JSON:
{
  "season": "Spring" | "Summer" | "Autumn" | "Winter",
  "sub_season": "e.g. Warm Spring, Cool Winter, Deep Autumn, Clear Winter",
  "undertone": "warm" | "cool" | "neutral",
  "best_colors": ["#hex1", "#hex2", ...exactly 8 colors that flatter this person],
  "avoid_colors": ["#hex1", "#hex2", ...exactly 4 colors to avoid],
  "metals": "gold" | "silver" | "rose-gold" | "mixed",
  "contrast_level": "low" | "medium" | "high",
  "description": "You have [warm/cool/neutral] undertones with [high/medium/low] contrast. Your best colors are [rich jewel tones/soft pastels/earth tones/etc]. In Pakistani fashion, look for [specific fabric colors]. Recommended metals: [gold/silver/rose-gold]. Avoid: [colors that wash you out]."
}`;

  const text = await callAI(prompt, image_base64);
  const parsed = parseJSON(text);
  if (!parsed) throw new Error("Failed to parse color analysis response");
  return { success: true, color_profile: parsed };
}

async function handleChat(body: any) {
  const { text: userText, image_base64, conversation_history } = body;

  let prompt = `You are Zeba, an expert AI fashion stylist specializing in Pakistani & South Asian fashion.

EXPERTISE:
- Traditional brands: Khaadi, Maria B, Sana Safinaz, Alkaram, Gul Ahmed, Nishat Linen, Junaid Jamshed
- Fusion/Western brands: Outfitters, Generation, Sapphire, Limelight, Bonanza Satrangi
- Occasion styling: Wedding (mehndi/barat/walima), Eid, casual, formal, office wear
- Fabrics: Lawn, chiffon, silk, cotton, organza, velvet (seasonal awareness)

RESPONSE STYLE:
- Warm, friendly, culturally aware
- Give specific brand/product recommendations when relevant
- Consider user's body type, coloring, and occasion
- Max 3-4 sentences unless detailed advice is requested
- If user shares an image, identify the garment type/color/style, suggest complementary pieces, and provide 2-3 brand recommendations

CULTURAL CONTEXT: Respect modest fashion preferences, understand dupatta styling, know the difference between formal vs. casual eastern wear.`;

  if (conversation_history?.length) {
    prompt += "\n\nConversation so far:\n";
    for (const msg of conversation_history.slice(-6)) {
      prompt += `${msg.role === "user" ? "User" : "Zeba"}: ${msg.text}\n`;
    }
  }

  prompt += `\n\nUser: ${userText || "What do you think of this outfit?"}`;
  if (image_base64) prompt += "\n[User attached a photo]";
  prompt += "\n\nZeba:";

  const reply = await callAI(prompt, image_base64);
  return {
    success: true,
    reply: reply.trim(),
    suggestions: [],
  };
}

async function handleOutfitGenerate(body: any) {
  const { occasion, mood, anchor_item, wardrobe_summary } = body;

  const prompt = `You are an expert fashion stylist specializing in Pakistani and South Asian fashion.
Generate a complete outfit suggestion for:
- Occasion: ${occasion || "casual"}
- Style mood: ${mood || "classic"}
${anchor_item ? `- Build around this item: ${JSON.stringify(anchor_item)}` : ""}
${wardrobe_summary?.length ? `- User's wardrobe includes: ${JSON.stringify(wardrobe_summary.slice(0, 5))}` : ""}

REQUIREMENTS:
1. Suggest 3-5 complementary items forming a complete look
2. Include specific Pakistani/South Asian brands (Khaadi, Sapphire, Alkaram, Maria B, Sana Safinaz, etc.)
3. Provide color harmony reasoning
4. Consider cultural appropriateness for the occasion
5. Include accessories (jewelry, shoes, bag, dupatta if applicable)

Return ONLY valid JSON:
{
  "title": "Descriptive outfit name",
  "description": "2-3 sentence styling narrative explaining why this look works",
  "items": [
    {
      "name": "Specific item name",
      "type": "top|bottom|dupatta|shoes|jewelry|bag|outerwear",
      "color": "Color name",
      "color_hex": "#hex",
      "brand_suggestion": "Brand name",
      "notes": "Why this piece works in the outfit"
    }
  ],
  "styling_tips": ["tip1", "tip2", "tip3"],
  "occasion_match": 0.0-1.0,
  "vibe": "elegant|trendy|traditional|fusion|minimal|bold"
}`;

  const text = await callAI(prompt);
  const parsed = parseJSON(text);
  if (!parsed) throw new Error("Failed to parse outfit suggestion");
  return { success: true, outfit: parsed };
}

async function handleExploreTranslations(body: any) {
  const { category } = body;

  const prompt = `You are a South Asian fashion expert who bridges Western and Pakistani/Desi fashion trends. Generate 6 trending outfit inspirations${category ? ` in the "${category}" category` : ""}.

For each inspiration, show how a Western trend translates into Desi fashion (or vice versa), with specific brand recommendations from Pakistani designers.

Return ONLY valid JSON array:
[
  {
    "id": "unique-id",
    "title": "Creative outfit title",
    "direction": "western-to-desi" | "desi-to-western",
    "vibes": ["vibe1", "vibe2", "vibe3"],
    "cultural_context": "1-2 sentence cultural insight explaining the fusion",
    "brand_suggestions": ["Brand1", "Brand2"],
    "translated_items": [
      { "original": "Western item", "translated": "Desi equivalent", "type": "clothing type", "styling_note": "How to style it" }
    ]
  }
]`;

  const text = await callAI(prompt);
  const parsed = parseJSON(text);
  return {
    success: true,
    translations: parsed || [],
  };
}

async function handleExtractWardrobeMetadata(body: any) {
  const { image_base64 } = body;
  if (!image_base64) throw new Error("image_base64 is required");

  const prompt = `You are a fashion metadata expert with deep knowledge of South Asian and Western clothing.
Analyze this clothing item photo and extract detailed metadata.

Consider: Is this Eastern wear (kurta, shalwar kameez, saree, lehenga) or Western? Identify the specific garment type accurately.

Return ONLY valid JSON:
{
  "name": "Specific item name (e.g. 'Embroidered Lawn Kurta' not just 'Top')",
  "type": "kurta|kameez|shalwar|trouser|dupatta|saree|lehenga|top|bottom|shoes|accessory|outerwear|dress",
  "color": "Primary color name",
  "color_hex": "#hex",
  "secondary_color": "Secondary color if present",
  "fabric": "Fabric type (lawn, chiffon, cotton, silk, denim, etc.)",
  "pattern": "solid|printed|embroidered|block-print|digital-print|striped|plaid|floral",
  "occasion": ["casual", "formal", "wedding", "eid", "office"],
  "season": ["summer", "winter", "all-season"],
  "style_tags": ["tag1", "tag2", "tag3"]
}`;

  const text = await callAI(prompt, image_base64);
  const parsed = parseJSON(text);
  return { success: true, metadata: parsed || {} };
}

async function handleOutfitAnalyze(body: any) {
  const { outfit_image_base64, gender } = body;
  if (!outfit_image_base64) throw new Error("outfit_image_base64 is required");

  const imageB64 = outfit_image_base64.includes(",")
    ? outfit_image_base64.split(",")[1]
    : outfit_image_base64;

  const prompt = `You are a fashion expert with deep knowledge of Pakistani and South Asian clothing.
Analyze this outfit image carefully.
${gender ? `The person wearing it identifies as ${gender}.` : ""}

Return ONLY valid JSON:
{
  "garment_type": "specific garment type (e.g. 'Embroidered Lawn Kurta', 'Shalwar Kameez', 'Casual Top')",
  "style": "one of: traditional, fusion, western, formal, casual, festive",
  "colors": ["primary color", "secondary color if any"],
  "occasion": "one of: casual, formal, wedding, eid, party, office",
  "fabric": "fabric type (e.g. lawn, chiffon, cotton, silk, unknown)",
  "enhancement_tip": "One specific styling suggestion to elevate this look",
  "similar_brands": ["2-3 Pakistani/South Asian brands that sell similar styles"]
}`;

  const text = await callAI(prompt, imageB64);
  const parsed = parseJSON(text);

  if (!parsed) {
    return {
      success: true,
      garment_type: "Outfit",
      style: "Stylish",
      colors: ["Multicolour"],
      occasion: "Casual",
      fabric: "",
      enhancement_tip: "Pair with minimal jewellery for a polished look.",
      similar_brands: ["Khaadi", "Sapphire"],
    };
  }

  return {
    success: true,
    garment_type: parsed.garment_type || "Outfit",
    style: parsed.style || "Stylish",
    colors: Array.isArray(parsed.colors) ? parsed.colors : ["Multicolour"],
    occasion: parsed.occasion || "Casual",
    fabric: parsed.fabric || "",
    enhancement_tip: parsed.enhancement_tip || "",
    similar_brands: Array.isArray(parsed.similar_brands) ? parsed.similar_brands : ["Khaadi", "Sapphire"],
  };
}

async function handleMixMatch(body: any) {
  const { wardrobe_items } = body;
  const prompt = `You are an expert fashion stylist specializing in Pakistani and South Asian fashion. Given these wardrobe items:
${JSON.stringify((wardrobe_items || []).slice(0, 10))}

Create the best outfit combination from these items. Consider color harmony, occasion appropriateness, and style cohesion.

Return ONLY valid JSON:
{
  "suggestion": "Detailed outfit description explaining why these pieces work together",
  "selected_items": ["item names used in the outfit"],
  "match_score": 0.0-1.0,
  "color_harmony": "Why these colors work together",
  "occasion": "Best occasion for this combination",
  "missing_piece": { "name": "Specific item name", "type": "type", "color": "color", "brand_suggestion": "Pakistani brand to check" },
  "styling_tips": ["tip1", "tip2"]
}`;

  const text = await callAI(prompt);
  const parsed = parseJSON(text);
  return { success: true, ...(parsed || { suggestion: "Mix and match your items!", match_score: 0.7, occasion: "casual" }) };
}

// ── Main handler ────────────────────────────────────────────────────────────

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { action } = body;

    let result;
    switch (action) {
      case "color-analysis":
        result = await handleColorAnalysis(body);
        break;
      case "chat":
        result = await handleChat(body);
        break;
      case "outfit-generate":
        result = await handleOutfitGenerate(body);
        break;
      case "explore-translations":
        result = await handleExploreTranslations(body);
        break;
      case "extract-wardrobe-metadata":
        result = await handleExtractWardrobeMetadata(body);
        break;
      case "mix-match":
        result = await handleMixMatch(body);
        break;
      case "outfit-analyze":
        result = await handleOutfitAnalyze(body);
        break;
      default:
        return new Response(
          JSON.stringify({ error: `Unknown action: ${action}` }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("AI Features error:", err);
    return new Response(
      JSON.stringify({ success: false, error: err.message || "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
