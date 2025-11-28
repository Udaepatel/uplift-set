import type { Request, Response } from "express";
import { generateWithGemini } from "../llm/blogTools/images-tool/images.tool";

export async function testImageGeneration(req: Request, res: Response) {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({
        success: false,
        error: "Prompt is required",
        example: {
          prompt:
            "A clean, modern vector illustration of cloud computing architecture with three layers, using professional blue tones with subtle gradients, geometric shapes with soft shadows on white background, high-quality corporate tech aesthetic",
        },
      });
    }

    console.log(`\n🧪 TEST: Generating image with DALL-E 3 HD`);
    console.log(`📝 Prompt: ${prompt}`);
    console.log(`⏰ Started at: ${new Date().toISOString()}\n`);

    const startTime = Date.now();

    // Generate image using DALL-E 3
    const images = await generateWithGemini({ query: prompt });

    return res.status(200).json({
      success: true,
      message: "Image generated successfully",
      data: {
        image: images[0],
        metadata: {
          generatedAt: new Date().toISOString(),
        },
        prompt: prompt,
      },
    });
  } catch (error: any) {
    console.error(`Error: ${error.message}\n`);

    return res.status(500).json({
      success: false,
      error: error.message,
      details: error.stack,
    });
  }
}

export async function testImageGenerationExamples(req: Request, res: Response) {
  const examples = [
    {
      name: "Technical Illustration",
      prompt:
        "A clean, modern vector illustration of cloud computing architecture with three distinct layers arranged vertically. The top layer shows frontend components with user interface icons, the middle layer displays API connections with flowing data streams, and the bottom layer shows database cylinders. Use professional blue tones throughout with subtle gradients. Connecting arrows flow smoothly between layers. Geometric shapes with soft shadows. White background. High-quality, corporate tech aesthetic.",
    },
    {
      name: "Professional Photo",
      prompt:
        "Professional photograph of a diverse team of 4 people collaborating around a laptop in a bright, modern office with large windows. Natural window lighting from the left creating soft highlights. Casual business attire. Genuine smiles and engaged expressions. Shot from slightly above at 45-degree angle. Shallow depth of field with the team in sharp focus and blurred background. High resolution, magazine-quality photography.",
    },
    {
      name: "Data Visualization",
      prompt:
        "A vertical infographic showing a 5-stage customer onboarding funnel. Each stage is a rounded rectangle with clear icons inside, using vibrant blues and teals. Stages are connected by flowing curved arrows pointing downward. Each stage labeled with descriptive text and percentage metrics. Clean, modern data visualization style with good visual hierarchy. White background with subtle grid lines. Professional business graphics aesthetic.",
    },
    {
      name: "Abstract Concept",
      prompt:
        "An abstract illustration representing digital transformation in business. Geometric shapes transitioning from traditional gray boxes on the left to vibrant, interconnected networks on the right. Use a gradient from cool grays to warm blues and purples. Dynamic diagonal composition suggesting movement and progress. Modern, minimalist style with clean lines. Subtle glow effects. White background. Corporate innovation aesthetic.",
    },
  ];

  return res.status(200).json({
    success: true,
    message:
      "Use these example prompts to test DALL-E 3 image generation. Send any prompt to POST /api/v1/test/generate-image",
    examples: examples,
    usage: {
      endpoint: "POST /api/v1/test/generate-image",
      body: {
        prompt: "Your detailed image description here...",
      },
    },
  });
}
