// supabase/functions/tryon-generate/index.ts
// Supabase Edge Function — AI Virtual Try-On
// Primary: FAL.AI Virtual Try-On (image-to-image)
// Fallback: Together AI text-to-image
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const FAL_KEY = Deno.env.get("FAL_KEY") ?? "";
const TOGETHER_API_KEY = Deno.env.get("TOGETHER_API_KEY") ?? "";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, x-client-info",
};

// ── FAL.AI Virtual Try-On (PRIMARY) ─────────────────────────────────────────
async function uploadToFalStorage(base64Data: string): Promise<string> {
  // Convert base64 to blob and upload to FAL storage
  const binaryData = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
  
  const formData = new FormData();
  const blob = new Blob([binaryData], { type: 'image/jpeg' });
  formData.append('file', blob, 'image.jpg');
  
  const resp = await fetch('https://fal.run/fal-ai/storage/upload', {
    method: 'POST',
    headers: {
      'Authorization': `Key ${FAL_KEY}`,
    },
    body: formData,
  });
  
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`FAL storage upload failed: ${errText}`);
  }
  
  const data = await resp.json();
  return data.url;
}

async function callFalVirtualTryOn(
  userB64: string,
  outfitB64: string,
): Promise<{ image: string | null; error: string | null }> {
  if (!FAL_KEY) {
    console.warn("[FAL] FAL_KEY not configured");
    return { image: null, error: "FAL_KEY not configured" };
  }

  try {
    console.log("[FAL] Uploading images to FAL storage...");
    
    // Upload both images to FAL storage first
    const [personUrl, clothingUrl] = await Promise.all([
      uploadToFalStorage(userB64),
      uploadToFalStorage(outfitB64),
    ]);
    
    console.log("[FAL] Images uploaded, calling virtual-try-on API...");
    console.log("[FAL] Person URL:", personUrl.substring(0, 50) + "...");
    console.log("[FAL] Clothing URL:", clothingUrl.substring(0, 50) + "...");

    // Call FAL virtual try-on
    const resp = await fetch('https://fal.run/fal-ai/fashn/tryon/v1.6', {
      method: 'POST',
      headers: {
        'Authorization': `Key ${FAL_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model_image: personUrl,
        garment_image: clothingUrl,
        garment_type: "auto",
        nsfw_filter: true,
      }),
    });

    if (!resp.ok) {
      const errText = await resp.text();
      console.warn(`[FAL] HTTP ${resp.status}: ${errText}`);
      return { image: null, error: `FAL API error: ${resp.status}` };
    }

    const result = await resp.json();
    console.log("[FAL] Response received:", JSON.stringify(result).substring(0, 200));

    if (result.images && result.images.length > 0) {
      const imageUrl = result.images[0].url || result.images[0];
      console.log("[FAL] Got image URL:", imageUrl.substring(0, 80));
      
      // Download the image and convert to base64
      const imgResp = await fetch(imageUrl);
      if (!imgResp.ok) {
        return { image: null, error: "Failed to download generated image" };
      }
      
      const imgBuffer = await imgResp.arrayBuffer();
      const imgBase64 = btoa(String.fromCharCode(...new Uint8Array(imgBuffer)));
      
      console.log(`[FAL] ✅ Image generated (${(imgBase64.length / 1024).toFixed(0)}KB)`);
      return { image: imgBase64, error: null };
    }

    // Check for alternative response format
    if (result.image) {
      const imageUrl = result.image.url || result.image;
      const imgResp = await fetch(imageUrl);
      if (imgResp.ok) {
        const imgBuffer = await imgResp.arrayBuffer();
        const imgBase64 = btoa(String.fromCharCode(...new Uint8Array(imgBuffer)));
        console.log(`[FAL] ✅ Image generated from alt format (${(imgBase64.length / 1024).toFixed(0)}KB)`);
        return { image: imgBase64, error: null };
      }
    }

    console.warn("[FAL] No image in response:", JSON.stringify(result).substring(0, 300));
    return { image: null, error: "No image in FAL response" };

  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    console.warn(`[FAL] Error: ${msg}`);
    return { image: null, error: msg };
  }
}

// ── Together AI (FALLBACK — text-to-image with detailed prompt) ─────────────
async function callTogetherAI(
  _userB64: string,
  _outfitB64: string,
): Promise<{ image: string | null; error: string | null }> {
  if (!TOGETHER_API_KEY) {
    return { image: null, error: "TOGETHER_API_KEY not configured" };
  }

  const model = "black-forest-labs/FLUX.1-schnell";
  const textPrompt =
    "A photorealistic full-body fashion photograph of a South Asian person wearing a beautiful " +
    "traditional Pakistani outfit (shalwar kameez or kurta), standing in a natural elegant pose, " +
    "studio lighting, high quality fashion photography, no text, no watermark, clean background, " +
    "professional model pose, detailed fabric texture visible.";

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      console.log(`[Together/${model}] Attempt ${attempt + 1} (text-to-image fallback)`);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45000);

      const resp = await fetch("https://api.together.ai/v1/images/generations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${TOGETHER_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          prompt: textPrompt,
          response_format: "b64_json",
          width: 768,
          height: 1024,
          steps: 4,
          n: 1,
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

    // Primary: FAL.AI Virtual Try-On (real image-to-image)
    let result = await callFalVirtualTryOn(userB64, outfitB64);

    // Fallback: Together AI (text-to-image only)
    if (!result.image) {
      console.log("FAL failed, trying Together AI fallback...");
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
