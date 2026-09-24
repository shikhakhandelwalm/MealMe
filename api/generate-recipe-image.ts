export default async function handler(req: any, res: any) {
  const origin = typeof req.headers?.origin === "string" ? req.headers.origin : "";
  const localOriginAllowed =
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

  if (localOriginAllowed) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return res.status(503).json({
      error: "Image generation is not configured yet. Add OPENAI_API_KEY to the deployment environment.",
    });
  }

  const recipeName =
    typeof req.body?.recipeName === "string" ? req.body.recipeName.trim() : "";
  const ingredients = Array.isArray(req.body?.ingredients)
    ? req.body.ingredients
        .filter((item: unknown) => typeof item === "string")
        .map((item: string) => item.trim())
        .filter(Boolean)
        .slice(0, 30)
    : [];

  if (!recipeName) {
    return res.status(400).json({ error: "Recipe name is required." });
  }

  if (recipeName.length > 120) {
    return res.status(400).json({ error: "Recipe name is too long." });
  }

  const ingredientText =
    ingredients.length > 0
      ? ingredients.join(", ")
      : "Use the dish name as the primary visual reference.";

  const prompt = [
    "Create a realistic, appetizing food photograph for a personal recipe library.",
    `Dish name: ${recipeName}.`,
    `Ingredients: ${ingredientText}.`,
    "The final dish should visually match the dish name and ingredients.",
    "Show one finished serving as the hero subject.",
    "Natural food styling, realistic textures, soft daylight, clean neutral table setting, editorial cookbook photography.",
    "No text, labels, logos, packaging, watermarks, people, hands, utensils blocking the dish, or unrelated ingredients.",
    "Square composition suitable for a mobile recipe-card cover.",
  ].join(" ");

  try {
    const response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-image-2.5-sunburst",
        prompt,
        size: "1024x1024",
        quality: "medium",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const upstreamMessage =
        data?.error?.message || "The image service couldn't generate this recipe image.";
      return res.status(response.status).json({ error: upstreamMessage });
    }

    const base64Image = data?.data?.[0]?.b64_json;

    if (!base64Image) {
      return res.status(502).json({ error: "The image service returned no image." });
    }

    return res.status(200).json({
      imageDataUrl: `data:image/png;base64,${base64Image}`,
    });
  } catch {
    return res.status(500).json({
      error: "MealMe couldn't reach the image-generation service. Please try again.",
    });
  }
}
