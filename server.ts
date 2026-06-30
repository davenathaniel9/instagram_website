import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Lazy-initialize Gemini SDK to prevent crash if key is initially absent
let aiClient: GoogleGenAI | null = null;

function getAI(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Pre-populate with high-quality mock data conforming to Lumina Social aesthetic
let posts = [
  {
    id: "post_1",
    username: "elara_v",
    userAvatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200",
    location: "Kyoto, Japan",
    images: [
      "https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&q=80&w=1000"
    ],
    caption: "Finding stillness in the patterns of time. The architecture of peace is often written in the sand.",
    likes: 1248,
    isLiked: false,
    isBookmarked: false,
    timestamp: "2 hours ago",
    commentsList: [
      { id: "c1", username: "kai_visuals", text: "Stunning geometry and contrast.", timestamp: "1h ago" },
      { id: "c2", username: "nova_bloom", text: "Reminds me of raked sands after summer rain.", timestamp: "45m ago" }
    ],
    filter: "vintage"
  },
  {
    id: "post_2",
    username: "kai_visuals",
    userAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200",
    location: "Metropolis Central",
    images: [
      "https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&q=80&w=1000"
    ],
    caption: "The city never sleeps, it only evolves. 02:00 AM in the heart of the grid.",
    likes: 4892,
    isLiked: true,
    isBookmarked: false,
    timestamp: "5 hours ago",
    commentsList: [
      { id: "c3", username: "arch_daily", text: "The neon glow is hypnotic.", timestamp: "4h ago" },
      { id: "c4", username: "elara_v", text: "An absolute cyberpunk masterclass.", timestamp: "3h ago" }
    ],
    filter: "cyberpunk"
  },
  {
    id: "post_3",
    username: "nova_bloom",
    userAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
    location: "Studio Botanical",
    images: [
      "https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&q=80&w=600",
      "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&q=80&w=600"
    ],
    caption: "Series 01: Botanical fragments. Celebrating nature's raw form and intricate design.",
    likes: 312,
    isLiked: false,
    isBookmarked: false,
    timestamp: "1 day ago",
    commentsList: [
      { id: "c5", username: "elara_v", text: "The split view composition is so refreshing.", timestamp: "18h ago" }
    ],
    filter: "emerald"
  }
];

// Active mock stories state
let stories = [
  {
    id: "story_user",
    username: "Your Story",
    userAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
    mediaUrl: "",
    timestamp: "Just now",
    viewed: false
  },
  {
    id: "story_1",
    username: "elara_v",
    userAvatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200",
    mediaUrl: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&q=80&w=1000",
    timestamp: "1 hour ago",
    viewed: false
  },
  {
    id: "story_2",
    username: "kai_visuals",
    userAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200",
    mediaUrl: "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&q=80&w=1000",
    timestamp: "3 hours ago",
    viewed: false
  },
  {
    id: "story_3",
    username: "nova_bloom",
    userAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
    mediaUrl: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&q=80&w=1000",
    timestamp: "4 hours ago",
    viewed: false
  }
];

// POSTS API ROUTES
app.get("/api/posts", (req, res) => {
  res.json(posts);
});

app.post("/api/posts", (req, res) => {
  const { caption, images, location, filter } = req.body;
  if (!images || images.length === 0) {
    return res.status(400).json({ error: "At least one image is required." });
  }

  const newPost = {
    id: "post_" + Date.now(),
    username: "current_explorer",
    userAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
    location: location || "Studio Canvas",
    images,
    caption: caption || "",
    likes: 0,
    isLiked: false,
    isBookmarked: false,
    timestamp: "Just now",
    commentsList: [],
    filter: filter || "normal"
  };

  posts = [newPost, ...posts];
  res.status(201).json(newPost);
});

app.post("/api/posts/:id/like", (req, res) => {
  const { id } = req.params;
  posts = posts.map((p) => {
    if (p.id === id) {
      const isLiked = !p.isLiked;
      return {
        ...p,
        isLiked,
        likes: isLiked ? p.likes + 1 : p.likes - 1,
      };
    }
    return p;
  });
  res.json(posts.find((p) => p.id === id));
});

app.post("/api/posts/:id/bookmark", (req, res) => {
  const { id } = req.params;
  posts = posts.map((p) => {
    if (p.id === id) {
      return {
        ...p,
        isBookmarked: !p.isBookmarked,
      };
    }
    return p;
  });
  res.json(posts.find((p) => p.id === id));
});

app.post("/api/posts/:id/comment", (req, res) => {
  const { id } = req.params;
  const { text } = req.body;
  if (!text || text.trim() === "") {
    return res.status(400).json({ error: "Comment text cannot be empty." });
  }

  const newComment = {
    id: "comment_" + Date.now(),
    username: "current_explorer",
    text: text.trim(),
    timestamp: "Just now"
  };

  posts = posts.map((p) => {
    if (p.id === id) {
      return {
        ...p,
        commentsList: [...p.commentsList, newComment]
      };
    }
    return p;
  });

  res.status(201).json(newComment);
});

// STORIES API ROUTES
app.get("/api/stories", (req, res) => {
  res.json(stories);
});

app.post("/api/stories", (req, res) => {
  const { mediaUrl } = req.body;
  if (!mediaUrl) {
    return res.status(400).json({ error: "Media URL is required." });
  }

  // Update the user's active story
  stories = stories.map(s => {
    if (s.id === "story_user") {
      return {
        ...s,
        mediaUrl,
        timestamp: "Just now",
        viewed: false
      };
    }
    return s;
  });

  res.status(201).json(stories.find(s => s.id === "story_user"));
});

// GEMINI API ENDPOINT: AI Caption and Hashtag Assistant
app.post("/api/ai/caption", async (req, res) => {
  const { prompt, vibe } = req.body;
  try {
    const ai = getAI();
    const model = "gemini-3.5-flash";

    const systemInstruction = `You are a professional social media photographer and creative copywriter for Lumina Social, a minimalist, high-end social app like VSCO or Instagram.
Generate a moody, poetic, and beautifully worded caption in 1 or 2 elegant lines, accompanied by 3 carefully selected aesthetic hashtags.
Keep it sophisticated, avoiding generic clichés or corporate sales pitch wording. Do not write introductory statements; output only the caption and hashtags.`;

    const contents = prompt 
      ? `Generate a social media caption about: "${prompt}". Vibe: ${vibe || 'minimalist'}` 
      : `Generate a moody, editorial caption for an artistic photo that has a "${vibe || 'ambient minimalist'}" vibe.`;

    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        temperature: 0.85,
      },
    });

    const text = response.text || "Chasing morning shadows. #minimal #ambient #light";
    res.json({ caption: text });
  } catch (err: any) {
    console.error("Gemini API Error in caption generation:", err.message);
    res.status(500).json({ 
      error: "Could not generate caption with AI.",
      details: err.message 
    });
  }
});

// Vite Integration Middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Lumina Social backend running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
