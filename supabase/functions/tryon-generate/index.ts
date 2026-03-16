// supabase/functions/tryon-generate/index.ts
// Supabase Edge Function — AI Try-On Generation via Gemini API
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";

const GEMINI_MODELS = [
  "gemini-2.0-flash-exp",
  "gemini-2.0-flash-preview-image-generation",
];

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, x-client-info",
};

const PROMPT =
  "Generate a photorealistic image of the person from IMAGE 1 wearing the exact " +
  "clothing from IMAGE 2. Keep the person's face, hair, skin tone, body shape, " +
  "and pose identical. Only replace the clothes. Keep the same background. " +
  "The result must look like a real photograph with natural lighting and shadows. " +
  "Output a single high-quality image only — no text, no watermarks, no side-by-side.";

async function callGemini(
  userB64: string,
  outfitB64: string,
): Promise<{ image: string | null; error: string | null }> {
  if (!GEMINI_API_KEY) {
    return { image: null, error: "GEMINI_API_KEY not configured" };
  }

  const parts = [
    { text: PROMPT },
    { inline_data: { mime_type: "image/jpeg", data: userB64 } },
    { inline_data: { mime_type: "image/jpeg", data: outfitB64 } },
  ];

  const payload = {
    contents: [{ role: "user", parts }],
    generationConfig: { responseModalities: ["IMAGE", "TEXT"] },
  };

  for (const model of GEMINI_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 50000); // 50s internal timeout

        const resp = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        clearTimeout(timeout);

        if (resp.status === 429) {
          console.warn(`[${model}] Rate limited, attempt ${attempt + 1}`);
          await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
          continue;
        }

        if (resp.status === 400 || resp.status === 404) {
          console.warn(`[${model}] HTTP ${resp.status}, trying next model`);
          break;
        }

        if (!resp.ok) {
          const errText = await resp.text();
          console.warn(`[${model}] HTTP ${resp.status}: ${errText.slice(0, 200)}`);
          continue;
        }

        const json = await resp.json();
        const candidates = json.candidates ?? [];

        if (!candidates.length) {
          const feedback = json.promptFeedback ?? json.error ?? "no candidates";
          console.warn(`[${model}] No candidates: ${JSON.stringify(feedback).slice(0, 200)}`);
          continue;
        }

        let foundText: string | null = null;
        for (const part of candidates[0]?.content?.parts ?? []) {
          if (part.inline_data) {
            console.log(`[${model}] Image generated successfully`);
            return { image: part.inline_data.data, error: null };
          }
          if (part.text) {
            foundText = part.text.slice(0, 200);
          }
        }

        if (foundText) {
          console.warn(`[${model}] Returned text instead of image: ${foundText}`);
        }
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        if (msg.includes("abort")) {
          console.warn(`[${model}] Timeout on attempt ${attempt + 1}`);
        } else {
          console.warn(`[${model}] Error attempt ${attempt + 1}: ${msg}`);
        }
      }

      if (attempt < 1) {
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
    console.warn(`[${model}] Exhausted retries, trying next model...`);
  }

  return { image: null, error: "All Gemini models failed to generate image" };
}

serve(async (req: Request) => {
  // Handle CORS preflight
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

    // Strip data URI prefix if present
    const userB64 = user_photo_base64.includes(",")
      ? user_photo_base64.split(",")[1]
      : user_photo_base64;
    const outfitB64 = outfit_image_base64.includes(",")
      ? outfit_image_base64.split(",")[1]
      : outfit_image_base64;

    console.log(`Processing try-on: user=${(userB64.length / 1024).toFixed(0)}KB, outfit=${(outfitB64.length / 1024).toFixed(0)}KB`);

    const { image, error } = await callGemini(userB64, outfitB64);

    if (image) {
      return new Response(
        JSON.stringify({
          success: true,
          generated_image_base64: image,
          match_assessment: "Here's how you'd look in that outfit! Your features are preserved perfectly.",
        }),
        { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({
        success: false,
        generated_image_base64: "",
        match_assessment: "We couldn't generate the try-on image. Please try again with clearer photos.",
        error: error ?? "Generation failed",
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
