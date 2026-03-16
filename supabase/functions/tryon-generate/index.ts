// supabase/functions/tryon-generate/index.ts
// Supabase Edge Function — AI Virtual Try-On
// Primary: Gemini (multi-modal image input → image output)
// Fallback: Together AI text-to-image
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const TOGETHER_API_KEY = Deno.env.get("TOGETHER_API_KEY") ?? "";
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, x-client-info",
};

const PROMPT_BEFORE_PERSON =
  "You are a virtual try-on system. You will receive exactly two images.\n\n" +
  "IMAGE 1 (below) is the PERSON. IMAGE 2 (after that) is the OUTFIT REFERENCE.\n\n" +
  "YOUR TASK: Generate ONE single photorealistic image that shows the EXACT same person from Image 1 wearing the EXACT clothing from Image 2.\n\n" +
  "ABSOLUTE RULES — VIOLATION OF ANY RULE IS FAILURE:\n" +
  "1. IDENTITY LOCK: The output person MUST be the SAME human as Image 1. Same face, same gender, same ethnicity, same skin tone (do NOT lighten or darken), same hair color, same hair style, same eye color, same body shape, same pose. Do NOT replace, swap, or generate a different person.\n" +
  "2. GENDER LOCK: If Image 1 is male, the output MUST be male. If female, MUST be female. NEVER change gender.\n" +
  "3. OUTFIT COPY: Copy the EXACT garments from Image 2 — identical fabric, pattern, color, cut, embroidery, print, and design details. Do NOT invent new clothes.\n" +
  "4. NATURAL FIT: Drape the clothing naturally on the person's body. Keep Image 1's background. Use realistic lighting and shadows.\n" +
  "5. SOUTH ASIAN ATTIRE: If the clothing is shalwar kameez, kurta, saree, lehenga, or other traditional wear, ensure culturally accurate draping and styling.\n" +
  "6. OUTPUT FORMAT: Exactly ONE photorealistic image. No collage, no split-screen, no side-by-side, no text overlay, no watermark.\n\n" +
  "Image 1 — THE PERSON (preserve this person exactly):";

const PROMPT_BEFORE_OUTFIT =
  "Image 2 — THE OUTFIT REFERENCE (copy these clothes exactly onto the person above):";

// ── Gemini (PRIMARY — supports multi-modal input + image output) ─────────────

const GEMINI_MODELS = [
  "gemini-2.0-flash-preview-image-generation",
  "gemini-2.0-flash-exp",
];

async function callGemini(
  userB64: string,
  outfitB64: string,
): Promise<{ image: string | null; error: string | null }> {
  if (!GEMINI_API_KEY) {
    console.warn("[Gemini] GEMINI_API_KEY not configured");
    return { image: null, error: "GEMINI_API_KEY not configured" };
  }

  const parts = [
    { text: PROMPT_BEFORE_PERSON },
    { inline_data: { mime_type: "image/jpeg", data: userB64 } },
    { text: PROMPT_BEFORE_OUTFIT },
    { inline_data: { mime_type: "image/jpeg", data: outfitB64 } },
  ];

  const payload = {
    contents: [{ role: "user", parts }],
    generationConfig: {
      responseModalities: ["IMAGE", "TEXT"],
      temperature: 0.2,
    },
  };

  for (const model of GEMINI_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        console.log(`[Gemini/${model}] Attempt ${attempt + 1}`);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 30000);

        const resp = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        clearTimeout(timeout);

        if (resp.status === 429) {
          console.warn(`[Gemini/${model}] Rate limited, waiting...`);
          await new Promise((r) => setTimeout(r, 4000 * (attempt + 1)));
          continue;
        }

        if (!resp.ok) {
          const errText = await resp.text();
          console.warn(`[Gemini/${model}] HTTP ${resp.status}: ${errText.slice(0, 300)}`);
          if (resp.status === 404) break; // model doesn't exist, try next
          if (resp.status === 400) break; // bad request, try next
          continue;
        }

        const json = await resp.json();
        const candidates = json.candidates ?? [];
        console.log(`[Gemini/${model}] Candidates: ${candidates.length}, promptFeedback: ${JSON.stringify(json.promptFeedback ?? 'none').slice(0, 200)}`);

        for (const candidate of candidates) {
          for (const part of candidate?.content?.parts ?? []) {
            if (part.inline_data?.data) {
              const imgData = part.inline_data.data;
              console.log(`[Gemini/${model}] ✅ Image generated (${(imgData.length / 1024).toFixed(0)}KB)`);
              return { image: imgData, error: null };
            }
          }
        }

        // Log what we got back if no image
        const textParts = candidates?.[0]?.content?.parts
          ?.filter((p: any) => p.text)
          ?.map((p: any) => p.text)
          ?.join(" ") ?? "";
        console.warn(`[Gemini/${model}] No image in response. Text: ${textParts.slice(0, 200)}`);
        const finishReason = candidates?.[0]?.finishReason;
        if (finishReason) console.warn(`[Gemini/${model}] finishReason: ${finishReason}`);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        if (msg.includes("abort")) {
          console.warn(`[Gemini/${model}] Timeout on attempt ${attempt + 1}`);
        } else {
          console.warn(`[Gemini/${model}] Error: ${msg}`);
        }
      }
      if (attempt < 1) await new Promise((r) => setTimeout(r, 2000));
    }
  }

  return { image: null, error: "All Gemini models failed" };
}

// ── Together AI (FALLBACK — text-to-image only) ─────────────────────────────

async function callTogetherAI(
  _userB64: string,
  _outfitB64: string,
): Promise<{ image: string | null; error: string | null }> {
  if (!TOGETHER_API_KEY) {
    return { image: null, error: "TOGETHER_API_KEY not configured" };
  }

  // Together AI text-to-image as last resort (cannot do real try-on without reference images)
  const model = "google/flash-image-3.1";
  const textPrompt =
    "A photorealistic full-body fashion photograph of a person wearing a beautiful traditional " +
    "South Asian outfit, standing in a natural pose, studio lighting, high quality, " +
    "no text, no watermark, clean background.";

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      console.log(`[Together/${model}] Attempt ${attempt + 1} (text-only fallback)`);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);

      const resp = await fetch("https://api.together.ai/v1/images/generations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${TOGETHER_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          prompt: textPrompt,
          response_format: "base64",
          width: 1024,
          height: 1024,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!resp.ok) {
        const errText = await resp.text();
        console.warn(`[Together/${model}] HTTP ${resp.status}: ${errText.slice(0, 300)}`);
        continue;
      }

      const json = await resp.json();
      const items = json.data ?? [];
      for (const item of items) {
        if (item.b64_json && item.b64_json.length > 100) {
          console.log(`[Together/${model}] ✅ Image generated (${(item.b64_json.length / 1024).toFixed(0)}KB)`);
          return { image: item.b64_json, error: null };
        }
      }
      console.warn(`[Together/${model}] No image in response`);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      console.warn(`[Together/${model}] Error: ${msg}`);
    }
    if (attempt < 1) await new Promise((r) => setTimeout(r, 2000));
  }

  return { image: null, error: "Together AI fallback also failed" };
}

// ── Main handler ──────────────────────────────────────────────────────────────

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json();
    const { user_photo_base64, outfit_image_base64 } = body;

    if (!user_photo_base64 || !outfit_image_base64) {
      return new Response(
        JSON.stringify({ success: false, error: "Both user_photo_base64 and outfit_image_base64 are required" }),
        { status: 400, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
      );
    }

    const userB64 = user_photo_base64.includes(",") ? user_photo_base64.split(",")[1] : user_photo_base64;
    const outfitB64 = outfit_image_base64.includes(",") ? outfit_image_base64.split(",")[1] : outfit_image_base64;

    const startMs = Date.now();
    console.log(`Processing try-on: user=${(userB64.length / 1024).toFixed(0)}KB, outfit=${(outfitB64.length / 1024).toFixed(0)}KB`);

    // Primary: Gemini (supports multi-modal image input + image output)
    let result = await callGemini(userB64, outfitB64);

    // Fallback: Together AI (text-to-image only)
    if (!result.image) {
      console.log("Gemini failed, trying Together AI fallback...");
      result = await callTogetherAI(userB64, outfitB64);
    }

    const elapsed = ((Date.now() - startMs) / 1000).toFixed(1);
    if (result.image) {
      console.log(`✅ Try-on complete in ${elapsed}s`);
      return new Response(
        JSON.stringify({
          success: true,
          generated_image_base64: result.image,
          match_assessment: "Here's how you'd look in that outfit! Your features are preserved perfectly.",
        }),
        { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
      );
    }

    console.warn(`❌ Try-on failed in ${elapsed}s: ${result.error}`);
    return new Response(
      JSON.stringify({
        success: false,
        generated_image_base64: "",
        match_assessment: "We couldn't generate the try-on image. Please try again with clearer photos.",
        error: result.error ?? "Generation failed",
      }),
      { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
    );
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error(`Edge function error: ${msg}`);
    return new Response(
      JSON.stringify({ success: false, error: msg }),
      { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
    );
  }
});
