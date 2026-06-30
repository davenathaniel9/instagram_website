import React, { useState, useEffect, useRef } from "react";
import { 
  Camera, 
  Heart, 
  Send, 
  MessageCircle, 
  Bookmark, 
  Home, 
  Search, 
  PlusSquare, 
  User, 
  MoreHorizontal, 
  Sparkles, 
  MapPin, 
  X, 
  ChevronLeft, 
  ChevronRight, 
  Image, 
  Loader2, 
  Check, 
  Volume2, 
  VolumeX, 
  CheckCircle,
  Activity,
  Grid,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Comment, Post, Story, Chat, Message, UserProfile } from "./types";

// Base image placeholders for fallback in case unsplash rates limit
const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200";

export default function App() {
  // State variables
  const [posts, setPosts] = useState<Post[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [currentTab, setCurrentTab] = useState<'home' | 'explore' | 'create' | 'profile'>('home');
  const [profileTab, setProfileTab] = useState<'grid' | 'saved' | 'stats'>('grid');
  
  // App Overlays & Sidebar trays
  const [selectedStoryUser, setSelectedStoryUser] = useState<string | null>(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isMessagesOpen, setIsMessagesOpen] = useState(false);
  const [selectedPostDetail, setSelectedPostDetail] = useState<Post | null>(null);
  
  // Live Feed interactions
  const [doubleClickHeartId, setDoubleClickHeartId] = useState<string | null>(null);
  const [sharePost, setSharePost] = useState<Post | null>(null);
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [newCommentText, setNewCommentText] = useState<{ [postId: string]: string }>({});

  // Direct Message simulation state
  const [activeChat, setActiveChat] = useState<Chat | null>(null);
  const [chatInputText, setChatInputText] = useState("");
  const [chats, setChats] = useState<Chat[]>([
    {
      id: "chat_1",
      username: "elara_v",
      userAvatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=200",
      status: "Online",
      unread: true,
      messages: [
        { id: "m1", sender: "them", text: "Hi there! Welcome to Lumina Social.", timestamp: "10:30 AM" },
        { id: "m2", sender: "them", text: "Did you see my Kyoto Zen garden post today?", timestamp: "10:31 AM" }
      ]
    },
    {
      id: "chat_2",
      username: "kai_visuals",
      userAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200",
      status: "Active 5m ago",
      unread: false,
      messages: [
        { id: "m3", sender: "them", text: "What's up! Just graded the cyberpunk grid layout.", timestamp: "Yesterday" }
      ]
    },
    {
      id: "chat_3",
      username: "nova_bloom",
      userAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
      status: "Offline",
      unread: false,
      messages: [
        { id: "m4", sender: "them", text: "The new botanicals Series 01 is finally live!", timestamp: "2 days ago" }
      ]
    }
  ]);

  // Create Post state
  const [createImageInput, setCreateImageInput] = useState<string>("");
  const [createLocation, setCreateLocation] = useState<string>("");
  const [createCaption, setCreateCaption] = useState<string>("");
  const [createFilter, setCreateFilter] = useState<string>("normal");
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [captionPrompt, setCaptionPrompt] = useState<string>("");
  const [captionVibe, setCaptionVibe] = useState<string>("poetic");
  const [isGeneratingCaption, setIsGeneratingCaption] = useState<boolean>(false);
  const [isPublishingPost, setIsPublishingPost] = useState<boolean>(false);
  const [publishStatus, setPublishStatus] = useState<string>("");

  // Search/Explore state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedExploreCategory, setSelectedExploreCategory] = useState("All");

  // Story playback mechanics
  const [storyAudioMuted, setStoryAudioMuted] = useState(true);
  const storyProgressTimer = useRef<NodeJS.Timeout | null>(null);
  const [storyProgressPercent, setStoryProgressPercent] = useState(0);

  // Video element ref for WebCamera
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Preloaded stories images (Unsplash)
  const defaultStoryImages: { [username: string]: string } = {
    "Your Story": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=1000",
    "elara_v": "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&q=80&w=1000",
    "kai_visuals": "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&q=80&w=1000",
    "nova_bloom": "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&q=80&w=1000"
  };

  // User notifications checklist mockup
  const [notifications, setNotifications] = useState([
    { id: "n1", username: "elara_v", avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=100", type: "like", text: "liked your post with Kyoto sand textures.", time: "12m ago" },
    { id: "n2", username: "kai_visuals", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100", type: "follow", text: "started following you.", time: "1h ago" },
    { id: "n3", username: "nova_bloom", avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100", type: "comment", text: "commented: 'Pure structural perfection!'", time: "3h ago" }
  ]);

  // Logged in user detail state
  const currentUser: UserProfile = {
    username: "current_explorer",
    fullName: "Avery Chen",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
    bio: "Visual Artist & Landscape Archivist. Exploring patterns in concrete & nature. Kyoto / SF.",
    website: "averychen.studio",
    postsCount: posts.filter(p => p.username === "current_explorer").length + 4,
    followersCount: 1420,
    followingCount: 382
  };

  // Fetch posts and stories on mount
  useEffect(() => {
    fetchPosts();
    fetchStories();
  }, []);

  const fetchPosts = async () => {
    try {
      const response = await fetch("/api/posts");
      const data = await response.json();
      setPosts(data);
    } catch (err) {
      console.error("Error fetching posts:", err);
    }
  };

  const fetchStories = async () => {
    try {
      const response = await fetch("/api/stories");
      const data = await response.json();
      setStories(data);
    } catch (err) {
      console.error("Error fetching stories:", err);
    }
  };

  // Like Toggle Function
  const handleLike = async (postId: string, event?: React.MouseEvent) => {
    if (event) event.stopPropagation();
    try {
      const response = await fetch(`/api/posts/${postId}/like`, { method: "POST" });
      const updatedPost = await response.json();
      setPosts(posts.map(p => p.id === postId ? updatedPost : p));
      
      // Also update open details modal if applicable
      if (selectedPostDetail && selectedPostDetail.id === postId) {
        setSelectedPostDetail(updatedPost);
      }
    } catch (err) {
      console.error("Error liking post:", err);
    }
  };

  // Double Click Image Heart Blast Animation
  const handleImageDoubleClick = (postId: string) => {
    setDoubleClickHeartId(postId);
    const post = posts.find(p => p.id === postId);
    if (post && !post.isLiked) {
      handleLike(postId);
    }
    setTimeout(() => {
      setDoubleClickHeartId(null);
    }, 800);
  };

  // Bookmark Toggle Function
  const handleBookmark = async (postId: string) => {
    try {
      const response = await fetch(`/api/posts/${postId}/bookmark`, { method: "POST" });
      const updatedPost = await response.json();
      setPosts(posts.map(p => p.id === postId ? updatedPost : p));
      
      if (selectedPostDetail && selectedPostDetail.id === postId) {
        setSelectedPostDetail(updatedPost);
      }
    } catch (err) {
      console.error("Error bookmarking post:", err);
    }
  };

  // Post Comment Function
  const handleAddComment = async (postId: string) => {
    const text = newCommentText[postId];
    if (!text || text.trim() === "") return;

    try {
      const response = await fetch(`/api/posts/${postId}/comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      if (response.ok) {
        // Clear input
        setNewCommentText({ ...newCommentText, [postId]: "" });
        // Refresh posts list
        fetchPosts();
        
        // Update detail overlay if open
        const updatedResponse = await fetch("/api/posts");
        const allPosts = await updatedResponse.json();
        const updatedPost = allPosts.find((p: Post) => p.id === postId);
        if (selectedPostDetail && selectedPostDetail.id === postId) {
          setSelectedPostDetail(updatedPost);
        }
      }
    } catch (err) {
      console.error("Error adding comment:", err);
    }
  };

  // Copy Post Share Link
  const handleCopyLink = (post: Post) => {
    const shareUrl = `${window.location.origin}/post/${post.id}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedPostId(post.id);
    setTimeout(() => {
      setCopiedPostId(null);
    }, 2000);
  };

  // Camera Activation Setup
  const startCamera = async () => {
    setIsCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Failed to acquire camera permission:", err);
      alert("Camera could not be accessed. Please select a premium pre-loaded photo below or configure browser camera permissions.");
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 640;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, 640, 640);
        const dataUrl = canvas.toDataURL("image/jpeg");
        setCreateImageInput(dataUrl);
        stopCamera();
      }
    }
  };

  // AI Caption Generation via Server Proxy
  const generateAICaption = async () => {
    setIsGeneratingCaption(true);
    try {
      const response = await fetch("/api/ai/caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: captionPrompt,
          vibe: captionVibe
        })
      });
      const data = await response.json();
      if (data.caption) {
        setCreateCaption(data.caption);
      } else {
        alert("Unable to generate. Please check Gemini API config.");
      }
    } catch (err) {
      console.error("AI Caption generation error:", err);
      alert("AI Service currently unavailable. Defaulting to manual editing.");
    } finally {
      setIsGeneratingCaption(false);
    }
  };

  // Publish post state
  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createImageInput) {
      alert("Please select or capture an image to publish.");
      return;
    }

    setIsPublishingPost(true);
    setPublishStatus("Publishing architectural composition...");

    try {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caption: createCaption,
          images: [createImageInput],
          location: createLocation || "Studio Canvas",
          filter: createFilter
        })
      });

      if (response.ok) {
        setPublishStatus("Successfully added to your visual feed.");
        setTimeout(() => {
          // Clear states
          setCreateImageInput("");
          setCreateCaption("");
          setCreateLocation("");
          setCaptionPrompt("");
          setCreateFilter("normal");
          fetchPosts();
          setCurrentTab("home");
          setIsPublishingPost(false);
          setPublishStatus("");
        }, 1200);
      } else {
        alert("Publishing failed.");
        setIsPublishingPost(false);
      }
    } catch (err) {
      console.error("Publishing error:", err);
      alert("Publishing error.");
      setIsPublishingPost(false);
    }
  };

  // Trigger quick capture for story creation
  const handlePublishUserStory = async (imgUrl: string) => {
    try {
      const response = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaUrl: imgUrl })
      });
      if (response.ok) {
        fetchStories();
        alert("Your new Lumina Story has been uploaded! Click 'Your Story' to view it.");
      }
    } catch (err) {
      console.error("Story creation error:", err);
    }
  };

  // Simulated Chat Auto-Replier
  const handleSendMessage = () => {
    if (!chatInputText.trim() || !activeChat) return;

    const userMsg: Message = {
      id: "msg_" + Date.now(),
      sender: "me",
      text: chatInputText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedChats = chats.map(c => {
      if (c.id === activeChat.id) {
        return {
          ...c,
          messages: [...c.messages, userMsg]
        };
      }
      return c;
    });

    setChats(updatedChats);
    setActiveChat(updatedChats.find(c => c.id === activeChat.id) || null);
    setChatInputText("");

    // Trigger cool AI / simulated response after delay
    setTimeout(() => {
      let replyText = "Aesthetic perspective. I will write back soon!";
      if (activeChat.username === "elara_v") {
        replyText = "Thank you! I'm currently shooting the morning fog in northern Kyoto. The raked sand garden mist is incredibly inspiring.";
      } else if (activeChat.username === "kai_visuals") {
        replyText = "Dope! I'm prepping the next series in the cyberpunk grid setup. Keep an eye out for the red neon filters.";
      } else if (activeChat.username === "nova_bloom") {
        replyText = "Oh, beautiful! Just curated the wild orchid botanical frames in the studio. They look absolutely pristine.";
      }

      const creativeReply: Message = {
        id: "msg_reply_" + Date.now(),
        sender: "them",
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      const finalChats = chats.map(c => {
        if (c.id === activeChat.id) {
          return {
            ...c,
            messages: [...c.messages, userMsg, creativeReply]
          };
        }
        return c;
      });

      setChats(finalChats);
      // If active chat is still the same, update input stream
      setActiveChat(finalChats.find(c => c.id === activeChat.id) || null);
    }, 1500);
  };

  // Story bar auto-play progress trigger
  const startStoryProgress = (username: string) => {
    setSelectedStoryUser(username);
    setStoryProgressPercent(0);
    if (storyProgressTimer.current) clearInterval(storyProgressTimer.current);

    storyProgressTimer.current = setInterval(() => {
      setStoryProgressPercent(prev => {
        if (prev >= 100) {
          clearInterval(storyProgressTimer.current!);
          // Advance to next story
          advanceStory(username);
          return 100;
        }
        return prev + 2; // Increments over 5 seconds
      });
    }, 100);
  };

  const advanceStory = (currentUsername: string) => {
    const activeStories = stories.filter(s => s.mediaUrl || defaultStoryImages[s.username]);
    const currentIndex = activeStories.findIndex(s => s.username === currentUsername);
    if (currentIndex >= 0 && currentIndex < activeStories.length - 1) {
      const nextStory = activeStories[currentIndex + 1];
      startStoryProgress(nextStory.username);
    } else {
      // End of story feed, close overlay
      setSelectedStoryUser(null);
    }
  };

  const prevStory = (currentUsername: string) => {
    const activeStories = stories.filter(s => s.mediaUrl || defaultStoryImages[s.username]);
    const currentIndex = activeStories.findIndex(s => s.username === currentUsername);
    if (currentIndex > 0) {
      const prevStory = activeStories[currentIndex - 1];
      startStoryProgress(prevStory.username);
    } else {
      setStoryProgressPercent(0);
    }
  };

  // Close story viewer
  const closeStoryViewer = () => {
    setSelectedStoryUser(null);
    if (storyProgressTimer.current) {
      clearInterval(storyProgressTimer.current);
    }
  };

  // CSS Filter map representation for React image rendering
  const getFilterCSSClass = (filterName: string) => {
    switch (filterName) {
      case "noir": return "grayscale contrast-125 brightness-95";
      case "vintage": return "sepia contrast-95 saturate-110 hue-rotate-15 warmth";
      case "cyberpunk": return "hue-rotate-180 contrast-120 saturate-150 brightness-90";
      case "emerald": return "contrast-105 saturate-125 grayscale-[15%] brightness-95 accent-emerald-950";
      case "sun-drenched": return "sepia-[25%] contrast-110 saturate-125 brightness-105";
      default: return "";
    }
  };

  // Unsplash fallback items for quick Explore grid
  const explorePhotos = [
    { id: "e1", url: "https://images.unsplash.com/photo-1508962914676-134849a727f0?auto=format&fit=crop&q=80&w=400", category: "Architecture", title: "Brutalist Concrete Pillars", author: "kai_visuals" },
    { id: "e2", url: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&q=80&w=400", category: "Nature", title: "Dusted Grassland", author: "elara_v" },
    { id: "e3", url: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&q=80&w=400", category: "Minimal", title: "Curved Stairwell Arch", author: "arch_daily" },
    { id: "e4", url: "https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?auto=format&fit=crop&q=80&w=400", category: "Nature", title: "Misty Pine Woodlands", author: "nova_bloom" },
    { id: "e5", url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=400", category: "Architecture", title: "Glass Facade Reflections", author: "arch_daily" },
    { id: "e6", url: "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&q=80&w=400", category: "Minimal", title: "Shadow Play on Sand", author: "elara_v" }
  ];

  // Filter explore grid or posts based on queries
  const filteredExplore = explorePhotos.filter(photo => {
    const matchQuery = photo.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                       photo.author.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory = selectedExploreCategory === "All" || photo.category === selectedExploreCategory;
    return matchQuery && matchCategory;
  });

  const filteredPosts = posts.filter(post => {
    return post.caption.toLowerCase().includes(searchQuery.toLowerCase()) ||
           post.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
           (post.location && post.location.toLowerCase().includes(searchQuery.toLowerCase()));
  });

  return (
    <div id="lumina-social-root" className="min-h-screen bg-[#f9f9f9] text-[#1a1c1c] font-sans antialiased relative">
      
      {/* ================= HEADER ================= */}
      <header id="lumina-header" className="fixed top-0 left-0 right-0 h-14 bg-[#f9f9f9]/85 backdrop-blur-md border-b border-[#cfc4c5]/60 z-30 select-none">
        <div className="max-w-xl mx-auto h-full flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <button 
              id="camera-story-trigger"
              onClick={() => {
                setCurrentTab("create");
                startCamera();
              }}
              className="p-1 hover:opacity-75 transition-opacity"
              title="Camera quick upload"
            >
              <Camera size={22} className="text-[#1a1c1c]" strokeWidth={1.5} />
            </button>
            <h1 
              id="lumina-brand-title" 
              onClick={() => setCurrentTab("home")}
              className="text-2xl font-bold tracking-tight cursor-pointer font-sans select-none"
              style={{ letterSpacing: "-0.03em" }}
            >
              Lumina
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {/* Notification Heart Button */}
            <div className="relative">
              <button 
                id="header-heart-button"
                onClick={() => {
                  setIsNotificationsOpen(!isNotificationsOpen);
                  setIsMessagesOpen(false);
                }} 
                className="p-1 hover:opacity-75 transition-opacity relative"
              >
                <Heart size={22} className={notifications.length > 0 ? "text-[#bb0022] fill-[#bb0022]" : "text-[#1a1c1c]"} strokeWidth={1.5} />
                {notifications.length > 0 && (
                  <span className="absolute top-0 right-0 w-2 h-2 bg-[#bb0022] rounded-full ring-2 ring-[#f9f9f9]" />
                )}
              </button>

              {/* Notifications Popover */}
              <AnimatePresence>
                {isNotificationsOpen && (
                  <motion.div 
                    id="notifications-popover"
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-3 w-80 bg-white border border-[#cfc4c5]/60 rounded-lg shadow-xl z-50 overflow-hidden"
                  >
                    <div className="p-3 border-b border-[#cfc4c5]/40 flex justify-between items-center bg-[#f9f9f9]">
                      <span className="font-semibold text-xs tracking-wider uppercase text-[#4c4546]">Recent Activity</span>
                      <button onClick={() => setIsNotificationsOpen(false)} className="text-[#4c4546] hover:text-[#1a1c1c]">
                        <X size={14} />
                      </button>
                    </div>
                    <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
                      {notifications.map(n => (
                        <div key={n.id} className="p-3 flex items-start gap-3 hover:bg-gray-50 transition-colors">
                          <img src={n.avatar} alt={n.username} className="w-8 h-8 rounded-full object-cover border border-[#cfc4c5]/40" />
                          <div className="flex-1">
                            <p className="text-xs text-[#1a1c1c]">
                              <span className="font-semibold mr-1">{n.username}</span>
                              {n.text}
                            </p>
                            <span className="text-[10px] text-[#4c4546]/80">{n.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Direct Messages Send Button */}
            <button 
              id="header-messages-trigger"
              onClick={() => {
                setIsMessagesOpen(!isMessagesOpen);
                setIsNotificationsOpen(false);
              }}
              className="p-1 hover:opacity-75 transition-opacity relative"
            >
              <Send size={21} className="text-[#1a1c1c] rotate-12" strokeWidth={1.5} />
              <span className="absolute -top-1 -right-1 bg-[#bb0022] text-white text-[9px] font-bold px-1 rounded-full">1</span>
            </button>
          </div>
        </div>
      </header>

      {/* ================= MAIN CONTENT CONTAINER ================= */}
      <main id="lumina-main" className="pt-14 pb-20 max-w-xl mx-auto min-h-screen px-4">
        
        {/* ================= TAB 1: HOME FEED ================= */}
        {currentTab === 'home' && (
          <motion.div 
            id="tab-home-feed"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6 pt-4"
          >
            {/* Story Bar Container */}
            <section id="stories-tray-section" className="py-2 overflow-x-auto no-scrollbar flex items-center gap-4 bg-[#f9f9f9] border-b border-[#cfc4c5]/30">
              {stories.map((story) => {
                const isActiveUser = story.id === "story_user";
                const hasStory = !!story.mediaUrl;
                return (
                  <div key={story.id} className="flex flex-col items-center gap-1.5 flex-shrink-0">
                    <div className="relative">
                      <button 
                        id={`story-button-${story.username}`}
                        onClick={() => {
                          if (isActiveUser && !hasStory) {
                            // Prompt to quick upload a story image
                            const quickUrl = prompt("Enter any premium Unsplash image URL to create your Story, or click OK to use an elegant photography forest snapshot:", defaultStoryImages["Your Story"]);
                            if (quickUrl !== null) {
                              handlePublishUserStory(quickUrl || defaultStoryImages["Your Story"]);
                            }
                          } else {
                            startStoryProgress(story.username);
                          }
                        }}
                        className={`w-16 h-16 rounded-full p-[2.5px] transition-transform active:scale-95 ${
                          isActiveUser && !hasStory 
                            ? "border border-dashed border-[#cfc4c5]" 
                            : "bg-gradient-to-tr from-[#bb0022] to-[#390034]"
                        }`}
                      >
                        <div className="w-full h-full bg-white rounded-full p-[1.5px]">
                          <img 
                            src={isActiveUser && hasStory ? story.mediaUrl : (isActiveUser ? currentUser.avatar : story.userAvatar)} 
                            alt={story.username} 
                            className="w-full h-full rounded-full object-cover"
                          />
                        </div>
                      </button>

                      {/* Add story indicator */}
                      {isActiveUser && !hasStory && (
                        <div className="absolute bottom-0 right-0 bg-black text-white rounded-full p-0.5 border-2 border-white pointer-events-none">
                          <PlusSquare size={12} strokeWidth={2.5} />
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] tracking-wider uppercase font-semibold text-[#4c4546]">
                      {story.username}
                    </span>
                  </div>
                );
              })}
            </section>

            {/* Posts Feed */}
            <section id="posts-feed-section" className="space-y-8">
              {posts.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-lg border border-[#cfc4c5]/40 p-6 shadow-sm">
                  <Sparkles size={36} className="mx-auto text-gray-300 mb-2" />
                  <p className="text-sm text-[#4c4546]">No posts captured yet. Be the first to compose a visual story!</p>
                  <button 
                    onClick={() => setCurrentTab("create")} 
                    className="mt-4 px-4 py-2 bg-black text-white text-xs uppercase tracking-wider rounded font-medium hover:bg-black/90 transition-colors"
                  >
                    Compose post
                  </button>
                </div>
              ) : (
                posts.map((post) => (
                  <article 
                    key={post.id} 
                    id={`post-card-${post.id}`}
                    className="bg-white border border-[#cfc4c5]/60 rounded-lg overflow-hidden transition-all duration-300 hover:shadow-md select-none"
                  >
                    {/* Post Header */}
                    <div className="flex items-center justify-between px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img 
                          src={post.username === currentUser.username ? currentUser.avatar : post.userAvatar} 
                          alt={post.username} 
                          className="w-8 h-8 rounded-full object-cover border border-[#cfc4c5]/30"
                        />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-[#1a1c1c] tracking-tight">{post.username}</span>
                          {post.location && (
                            <span className="text-[10px] text-[#4c4546] flex items-center gap-0.5">
                              <MapPin size={10} /> {post.location}
                            </span>
                          )}
                        </div>
                      </div>
                      <button className="text-[#4c4546] hover:text-[#1a1c1c]">
                        <MoreHorizontal size={18} />
                      </button>
                    </div>

                    {/* Post Media - Support Asymmetric layout if multiple pictures */}
                    <div 
                      id={`post-media-${post.id}`}
                      className="relative overflow-hidden cursor-pointer select-none bg-neutral-50"
                      onDoubleClick={() => handleImageDoubleClick(post.id)}
                    >
                      {post.images.length > 1 ? (
                        <div className="grid grid-cols-2 gap-[2px]">
                          {post.images.map((img, idx) => (
                            <img 
                              key={idx}
                              src={img} 
                              alt={`composition fragment ${idx}`} 
                              className={`w-full aspect-square object-cover transition-transform duration-700 hover:scale-[1.03] ${getFilterCSSClass(post.filter || "normal")}`}
                            />
                          ))}
                        </div>
                      ) : (
                        <img 
                          src={post.images[0]} 
                          alt="composition masterpiece" 
                          className={`w-full h-auto aspect-square object-cover transition-transform duration-700 hover:scale-[1.02] ${getFilterCSSClass(post.filter || "normal")}`}
                        />
                      )}

                      {/* Giant animated double-click heart feedback */}
                      <AnimatePresence>
                        {doubleClickHeartId === post.id && (
                          <motion.div 
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: [0, 1.2, 0.9, 1.4, 0], opacity: [0, 1, 1, 1, 0] }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            className="absolute inset-0 flex items-center justify-center pointer-events-none"
                          >
                            <Heart className="w-24 h-24 text-white fill-white drop-shadow-lg" />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Engagement Actions */}
                    <div className="px-4 py-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <button 
                            id={`post-like-button-${post.id}`}
                            onClick={(e) => handleLike(post.id, e)} 
                            className="transition-transform active:scale-75"
                          >
                            <Heart 
                              size={24} 
                              className={post.isLiked ? "text-[#bb0022] fill-[#bb0022] scale-110" : "text-[#1a1c1c] hover:text-[#bb0022]"} 
                              strokeWidth={1.5} 
                            />
                          </button>
                          <button 
                            onClick={() => setSelectedPostDetail(post)}
                            className="hover:opacity-70 transition-opacity"
                          >
                            <MessageCircle size={24} strokeWidth={1.5} className="text-[#1a1c1c]" />
                          </button>
                          <button 
                            onClick={() => setSharePost(post)}
                            className="hover:opacity-70 transition-opacity"
                          >
                            <Send size={22} strokeWidth={1.5} className="text-[#1a1c1c] rotate-12" />
                          </button>
                        </div>
                        <button 
                          onClick={() => handleBookmark(post.id)}
                          className="transition-transform active:scale-75"
                        >
                          <Bookmark 
                            size={24} 
                            className={post.isBookmarked ? "text-black fill-black" : "text-[#1a1c1c] hover:opacity-75"} 
                            strokeWidth={1.5} 
                          />
                        </button>
                      </div>

                      {/* Likes count & caption text */}
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-[#1a1c1c]">{post.likes.toLocaleString()} likes</p>
                        <p className="text-xs text-[#1a1c1c] leading-relaxed">
                          <span className="font-bold mr-1.5">{post.username}</span>
                          {post.caption}
                        </p>
                      </div>

                      {/* Comments Preview */}
                      {post.commentsList.length > 0 && (
                        <div className="pt-2 border-t border-[#cfc4c5]/20 space-y-1">
                          <button 
                            onClick={() => setSelectedPostDetail(post)}
                            className="text-[10px] font-semibold text-[#4c4546] hover:text-black tracking-wider uppercase block"
                          >
                            View all {post.commentsList.length} comments
                          </button>
                          <div className="space-y-0.5">
                            {post.commentsList.slice(-2).map((comment) => (
                              <p key={comment.id} className="text-[11px] text-[#1a1c1c]">
                                <span className="font-semibold mr-1.5">{comment.username}</span>
                                {comment.text}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Quick Add Comment Box */}
                      <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                        <input 
                          type="text" 
                          placeholder="Add comment..."
                          value={newCommentText[post.id] || ""}
                          onChange={(e) => setNewCommentText({ ...newCommentText, [post.id]: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleAddComment(post.id);
                          }}
                          className="flex-1 text-xs bg-transparent border-none py-1 focus:outline-none placeholder-gray-400"
                        />
                        <button 
                          onClick={() => handleAddComment(post.id)}
                          disabled={!newCommentText[post.id] || newCommentText[post.id].trim() === ""}
                          className="text-[11px] font-semibold uppercase tracking-wider text-[#bb0022] disabled:opacity-30 disabled:pointer-events-none hover:opacity-85"
                        >
                          Post
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </section>
          </motion.div>
        )}

        {/* ================= TAB 2: EXPLORE / SEARCH ================= */}
        {currentTab === 'explore' && (
          <motion.div 
            id="tab-explore"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4 pt-4"
          >
            {/* Search Input Area */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
              <input 
                type="text" 
                placeholder="Search creators, captions, locations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#f3f3f3] text-xs py-2.5 pl-10 pr-4 rounded-lg border border-[#cfc4c5]/40 focus:outline-none focus:border-[#1a1c1c] transition-colors"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery("")} 
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-black"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div id="explore-categories" className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {["All", "Architecture", "Minimal", "Nature"].map(category => (
                <button
                  key={category}
                  onClick={() => setSelectedExploreCategory(category)}
                  className={`px-3.5 py-1.5 rounded-full text-[10px] tracking-wider uppercase font-semibold border transition-all duration-200 flex-shrink-0 ${
                    selectedExploreCategory === category 
                      ? "bg-black text-white border-black" 
                      : "bg-white text-[#4c4546] border-[#cfc4c5]/55 hover:border-black"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {/* Curation Bento Grid */}
            <div>
              {searchQuery ? (
                <div className="space-y-6">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#4c4546] pb-2 border-b border-gray-100">
                    Search Results ({filteredPosts.length + filteredExplore.length})
                  </h3>
                  
                  {filteredPosts.length > 0 && (
                    <div className="grid grid-cols-3 gap-1">
                      {filteredPosts.map(p => (
                        <div 
                          key={p.id}
                          onClick={() => setSelectedPostDetail(p)}
                          className="aspect-square bg-gray-100 overflow-hidden relative group cursor-pointer border border-gray-100"
                        >
                          <img 
                            src={p.images[0]} 
                            alt="result composition" 
                            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${getFilterCSSClass(p.filter || "normal")}`}
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1">
                            <Heart size={14} className="fill-white" /> {p.likes}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {filteredPosts.length === 0 && filteredExplore.length === 0 && (
                    <div className="text-center py-12">
                      <p className="text-xs text-[#4c4546]">No visual compositions matched "{searchQuery}".</p>
                    </div>
                  )}
                </div>
              ) : (
                <div id="explore-curated-grid" className="grid grid-cols-2 md:grid-cols-3 gap-1.5">
                  {filteredExplore.map((item, index) => {
                    // Make some bento grid layouts larger
                    const isSpanned = index === 0 || index === 5;
                    return (
                      <div 
                        key={item.id}
                        onClick={() => {
                          // Open a simulated Post detail
                          const mockPostFromExplore: Post = {
                            id: item.id,
                            username: item.author,
                            userAvatar: currentUser.avatar,
                            location: "Curated Showcase",
                            images: [item.url],
                            caption: `${item.title} - A curated photography piece exploring geometry, shadow, and nature.`,
                            likes: 582,
                            isLiked: false,
                            isBookmarked: false,
                            timestamp: "Curated Gallery",
                            commentsList: []
                          };
                          setSelectedPostDetail(mockPostFromExplore);
                        }}
                        className={`overflow-hidden relative group cursor-pointer border border-gray-200/50 bg-gray-50 rounded-lg aspect-square ${
                          isSpanned ? "col-span-2 aspect-video md:col-span-1 md:aspect-square" : ""
                        }`}
                      >
                        <img 
                          src={item.url} 
                          alt={item.title} 
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3 text-white">
                          <p className="text-[10px] tracking-widest uppercase font-semibold text-gray-300">{item.category}</p>
                          <p className="text-xs font-bold truncate">{item.title}</p>
                          <p className="text-[9px] text-gray-400 mt-1">by @{item.author}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ================= TAB 3: CREATE POST ================= */}
        {currentTab === 'create' && (
          <motion.div 
            id="tab-create-composition"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 pt-4"
          >
            <div className="flex justify-between items-center pb-2 border-b border-gray-200">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#1a1c1c]">Compose Visual Masterpiece</h2>
              <button 
                onClick={() => {
                  stopCamera();
                  setCurrentTab("home");
                }}
                className="text-[#4c4546] hover:text-[#1a1c1c]"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handlePublishPost} className="space-y-6">
              
              {/* Media input Selector */}
              <div id="compose-media-workspace" className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#4c4546] block">Step 1: Capture or Load Photo</label>
                
                {isCameraActive ? (
                  <div className="relative aspect-square bg-black rounded-lg overflow-hidden border border-[#cfc4c5]">
                    <video 
                      ref={videoRef} 
                      autoPlay 
                      playsInline 
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-4 inset-x-0 flex justify-center gap-4">
                      <button 
                        type="button" 
                        onClick={capturePhoto}
                        className="px-4 py-2 bg-[#bb0022] hover:bg-[#bb0022]/90 text-white text-xs font-bold uppercase tracking-wider rounded shadow-md transition-colors"
                      >
                        Capture Composition
                      </button>
                      <button 
                        type="button" 
                        onClick={stopCamera}
                        className="px-4 py-2 bg-gray-800 text-white text-xs uppercase tracking-wider rounded"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : createImageInput ? (
                  <div className="relative aspect-square rounded-lg overflow-hidden border border-[#cfc4c5] bg-neutral-100">
                    <img 
                      src={createImageInput} 
                      alt="composition source" 
                      className={`w-full h-full object-cover ${getFilterCSSClass(createFilter)}`}
                    />
                    <button 
                      type="button" 
                      onClick={() => setCreateImageInput("")}
                      className="absolute top-3 right-3 p-1.5 bg-black/75 hover:bg-black text-white rounded-full transition-colors"
                    >
                      <X size={16} />
                    </button>
                    <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm px-2 py-1 rounded text-white text-[9px] uppercase tracking-wider font-semibold">
                      Filter: {createFilter}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {/* Choice 1: Open live camera */}
                    <button
                      type="button"
                      onClick={startCamera}
                      className="flex flex-col items-center justify-center p-8 bg-white border border-dashed border-[#cfc4c5]/80 hover:border-black rounded-lg transition-colors group"
                    >
                      <Camera size={32} className="text-gray-400 group-hover:text-black mb-2 transition-colors" strokeWidth={1.5} />
                      <span className="text-xs font-bold uppercase tracking-wider text-[#1a1c1c]">Open Web Camera</span>
                      <span className="text-[10px] text-gray-400 mt-1">Take a live snapshot with camera</span>
                    </button>

                    {/* Choice 2: Select a premium default photography mock */}
                    <div className="p-4 bg-white border border-[#cfc4c5]/50 rounded-lg">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#4c4546] block mb-3">Or Select a Curated Gallery Piece:</span>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          "https://images.unsplash.com/photo-1490730141103-6cac27aaab94?auto=format&fit=crop&q=80&w=300",
                          "https://images.unsplash.com/photo-1472214222541-d510753a4707?auto=format&fit=crop&q=80&w=300",
                          "https://images.unsplash.com/photo-1510784722466-f2aa9c52fda6?auto=format&fit=crop&q=80&w=300",
                          "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&q=80&w=300"
                        ].map((imgUrl, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setCreateImageInput(imgUrl)}
                            className="aspect-square rounded overflow-hidden border border-transparent hover:border-black transition-colors"
                          >
                            <img src={imgUrl} alt="preloaded choice" className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                      <div className="mt-3">
                        <input 
                          type="text" 
                          placeholder="Or paste any absolute image URL here..."
                          value={createImageInput}
                          onChange={(e) => setCreateImageInput(e.target.value)}
                          className="w-full bg-[#f3f3f3] text-xs py-2 px-3 border border-[#cfc4c5]/50 rounded focus:outline-none focus:border-black text-[11px]"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Step 2: Custom Filters Selection */}
              {createImageInput && (
                <div id="compose-filters-container" className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#4c4546] block">Step 2: Choose Photography Filter</label>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    {[
                      { name: "normal", label: "Normal" },
                      { name: "noir", label: "Noir" },
                      { name: "vintage", label: "Vintage" },
                      { name: "cyberpunk", label: "Cyberpunk" },
                      { name: "emerald", label: "Emerald" },
                      { name: "sun-drenched", label: "Sun-drenched" }
                    ].map(f => (
                      <button
                        key={f.name}
                        type="button"
                        onClick={() => setCreateFilter(f.name)}
                        className={`px-3 py-1.5 rounded text-[10px] uppercase tracking-wider font-semibold border transition-all ${
                          createFilter === f.name 
                            ? "bg-black text-white border-black" 
                            : "bg-white text-[#4c4546] border-[#cfc4c5]/40 hover:border-black"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 3: Location and Caption details */}
              <div id="compose-details-workspace" className="space-y-4">
                <label className="text-[10px] font-bold uppercase tracking-widest text-[#4c4546] block">Step 3: Capture Location & Metadata</label>
                
                <div className="flex items-center gap-2 bg-white px-3 py-2 border border-[#cfc4c5]/55 rounded-lg">
                  <MapPin size={16} className="text-gray-400" />
                  <input 
                    type="text" 
                    placeholder="Location (e.g. Kyoto, Japan / Northern Cascades)"
                    value={createLocation}
                    onChange={(e) => setCreateLocation(e.target.value)}
                    className="w-full bg-transparent text-xs border-none focus:outline-none placeholder-gray-400"
                  />
                </div>

                {/* Gemini AI Copilot Caption generator */}
                <div className="p-3 bg-white border border-[#cfc4c5]/45 rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-black flex items-center gap-1">
                      <Sparkles size={14} className="text-[#bb0022] fill-[#bb0022]" /> Gemini AI Caption Assistant
                    </span>
                    <span className="text-[9px] font-semibold text-gray-400 uppercase">Powered by Gemini 3.5</span>
                  </div>
                  <p className="text-[10px] text-[#4c4546]">Type a few keywords below, choose a vibe, and let Gemini craft an elegant, moody social media caption.</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <input 
                      type="text"
                      placeholder="Prompt keywords (e.g. wet concrete, mist, forest shadows)"
                      value={captionPrompt}
                      onChange={(e) => setCaptionPrompt(e.target.value)}
                      className="w-full bg-[#f3f3f3] text-xs py-2 px-3 border border-gray-200 rounded focus:outline-none focus:border-black placeholder-gray-400"
                    />
                    <select
                      value={captionVibe}
                      onChange={(e) => setCaptionVibe(e.target.value)}
                      className="bg-[#f3f3f3] text-xs py-2 px-3 border border-gray-200 rounded focus:outline-none focus:border-black text-[#4c4546]"
                    >
                      <option value="poetic">Poetic & Dreamy</option>
                      <option value="minimalist">Minimalist & Structural</option>
                      <option value="noir">Mysterious Noir</option>
                      <option value="cyberpunk">Digital Cyberpunk</option>
                      <option value="vibrant">Vibrant & Golden Hour</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={generateAICaption}
                    disabled={isGeneratingCaption}
                    className="w-full py-2 bg-neutral-900 hover:bg-black text-white text-xs font-bold uppercase tracking-wider rounded flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {isGeneratingCaption ? (
                      <>
                        <Loader2 size={12} className="animate-spin" /> Custom Crafting Caption...
                      </>
                    ) : (
                      <>
                        <Sparkles size={12} /> Craft Caption with AI
                      </>
                    )}
                  </button>
                </div>

                {/* Final Caption editor */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#4c4546] block">Final Post Caption</label>
                  <textarea 
                    rows={3}
                    placeholder="Enter final caption here (or let Gemini generate)..."
                    value={createCaption}
                    onChange={(e) => setCreateCaption(e.target.value)}
                    className="w-full bg-white text-xs p-3 border border-[#cfc4c5]/55 rounded-lg focus:outline-none focus:border-black placeholder-gray-400 leading-relaxed font-sans"
                  />
                </div>
              </div>

              {/* Submit triggers */}
              <div className="pt-4 border-t border-gray-100 flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={isPublishingPost || !createImageInput}
                  className="w-full py-3 bg-black hover:bg-neutral-900 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isPublishingPost ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> {publishStatus}
                    </>
                  ) : (
                    "Publish Visual composition"
                  )}
                </button>
                {publishStatus && (
                  <p className="text-[11px] font-semibold text-[#bb0022] text-center">{publishStatus}</p>
                )}
              </div>

            </form>
          </motion.div>
        )}

        {/* ================= TAB 4: PROFILE TAB ================= */}
        {currentTab === 'profile' && (
          <motion.div 
            id="tab-profile-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6 pt-4"
          >
            {/* User Bio Header */}
            <section id="profile-bio-header" className="space-y-4">
              <div className="flex items-center gap-6">
                <img 
                  src={currentUser.avatar} 
                  alt={currentUser.username} 
                  className="w-20 h-20 rounded-full object-cover border-2 border-white ring-2 ring-[#bb0022]"
                />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#1a1c1c] tracking-tight">@{currentUser.username}</h2>
                    <button 
                      onClick={() => alert("Profile edits saved directly inside the live session.")}
                      className="px-3 py-1 border border-[#cfc4c5]/60 hover:border-black rounded text-[10px] uppercase font-bold tracking-wider text-[#4c4546] transition-colors"
                    >
                      Edit Profile
                    </button>
                  </div>
                  {/* Stats Counter Row */}
                  <div className="flex items-center gap-4 text-xs">
                    <div>
                      <span className="font-bold mr-1">{currentUser.postsCount}</span>
                      <span className="text-gray-400">posts</span>
                    </div>
                    <div>
                      <span className="font-bold mr-1">{currentUser.followersCount.toLocaleString()}</span>
                      <span className="text-gray-400">followers</span>
                    </div>
                    <div>
                      <span className="font-bold mr-1">{currentUser.followingCount.toLocaleString()}</span>
                      <span className="text-gray-400">following</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bio block description */}
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#1a1c1c]">{currentUser.fullName}</p>
                <p className="text-xs text-[#4c4546] leading-relaxed whitespace-pre-line">{currentUser.bio}</p>
                <a 
                  href={`https://${currentUser.website}`} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="text-xs font-semibold text-[#bb0022] hover:underline block pt-1"
                >
                  {currentUser.website}
                </a>
              </div>
            </section>

            {/* Profile Tab Selector bar */}
            <div id="profile-sub-tabs" className="border-t border-b border-[#cfc4c5]/30 py-1 flex justify-around">
              <button
                onClick={() => setProfileTab("grid")}
                className={`flex items-center gap-1 py-1.5 px-3 rounded text-[10px] uppercase tracking-wider font-semibold ${
                  profileTab === "grid" 
                    ? "bg-black text-white" 
                    : "text-[#4c4546] hover:text-black"
                }`}
              >
                <Grid size={14} /> My Posts
              </button>
              <button
                onClick={() => setProfileTab("saved")}
                className={`flex items-center gap-1 py-1.5 px-3 rounded text-[10px] uppercase tracking-wider font-semibold ${
                  profileTab === "saved" 
                    ? "bg-black text-white" 
                    : "text-[#4c4546] hover:text-black"
                }`}
              >
                <Bookmark size={14} /> Saved Compositions
              </button>
              <button
                onClick={() => setProfileTab("stats")}
                className={`flex items-center gap-1 py-1.5 px-3 rounded text-[10px] uppercase tracking-wider font-semibold ${
                  profileTab === "stats" 
                    ? "bg-black text-white" 
                    : "text-[#4c4546] hover:text-black"
                }`}
              >
                <Activity size={14} /> Gallery Insights
              </button>
            </div>

            {/* Sub-tab view area */}
            <div id="profile-sub-tab-content">
              {profileTab === "grid" && (
                <div className="grid grid-cols-3 gap-1">
                  {posts.filter(p => p.username === "current_explorer" || p.username === currentUser.username).map(p => (
                    <div 
                      key={p.id}
                      onClick={() => setSelectedPostDetail(p)}
                      className="aspect-square bg-neutral-100 overflow-hidden relative group cursor-pointer border border-gray-100 rounded"
                    >
                      <img 
                        src={p.images[0]} 
                        alt="my composition" 
                        className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${getFilterCSSClass(p.filter || "normal")}`}
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1">
                        <Heart size={14} className="fill-white" /> {p.likes}
                      </div>
                    </div>
                  ))}
                  {posts.filter(p => p.username === "current_explorer").length === 0 && (
                    <div className="col-span-3 text-center py-12">
                      <p className="text-xs text-gray-400">No composition pieces published yet.</p>
                    </div>
                  )}
                </div>
              )}

              {profileTab === "saved" && (
                <div className="grid grid-cols-3 gap-1">
                  {posts.filter(p => p.isBookmarked).map(p => (
                    <div 
                      key={p.id}
                      onClick={() => setSelectedPostDetail(p)}
                      className="aspect-square bg-neutral-100 overflow-hidden relative group cursor-pointer border border-gray-100 rounded"
                    >
                      <img 
                        src={p.images[0]} 
                        alt="saved composition" 
                        className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${getFilterCSSClass(p.filter || "normal")}`}
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1">
                        <Heart size={14} className="fill-white" /> {p.likes}
                      </div>
                    </div>
                  ))}
                  {posts.filter(p => p.isBookmarked).length === 0 && (
                    <div className="col-span-3 text-center py-12 p-4 border border-dashed border-[#cfc4c5]/50 rounded-lg">
                      <Bookmark size={24} className="mx-auto text-gray-300 mb-2" />
                      <p className="text-xs text-gray-400">Bookmarked photography pieces appear here. Click the bookmark icon on feed posts to save.</p>
                    </div>
                  )}
                </div>
              )}

              {profileTab === "stats" && (
                <div className="bg-white p-4 border border-[#cfc4c5]/60 rounded-lg space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-black">Weekly Engagement Insights</h3>
                  
                  {/* Clean SVG Bar Chart representation */}
                  <div className="h-44 w-full flex items-end justify-between gap-2 pt-6 pb-2 border-b border-gray-100 relative">
                    <span className="absolute top-0 left-0 text-[10px] text-gray-400">Total Views: 5,420</span>
                    <span className="absolute top-0 right-0 text-[10px] text-emerald-600 font-bold">+18.5% this week</span>
                    
                    {[
                      { day: "Mon", val: 40, label: "2.1k" },
                      { day: "Tue", val: 55, label: "3.2k" },
                      { day: "Wed", val: 30, label: "1.8k" },
                      { day: "Thu", val: 85, label: "5.4k" },
                      { day: "Fri", val: 65, label: "4.1k" },
                      { day: "Sat", val: 95, label: "6.8k" },
                      { day: "Sun", val: 75, label: "5.1k" }
                    ].map(d => (
                      <div key={d.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                        <div className="text-[9px] font-semibold text-[#4c4546]">{d.label}</div>
                        <div 
                          className="w-full bg-[#bb0022] hover:bg-neutral-900 transition-colors rounded-t cursor-pointer"
                          style={{ height: `${d.val}%` }}
                          title={`${d.label} views on ${d.day}`}
                        />
                        <div className="text-[10px] font-bold text-gray-400 tracking-wider uppercase">{d.day}</div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-start gap-2 text-xs text-[#4c4546] bg-[#f9f9f9] p-3 rounded-lg">
                    <Info size={16} className="text-[#bb0022] flex-shrink-0 mt-0.5" />
                    <p className="leading-relaxed">Your post showcasing <strong>"Kyoto Zen Sand Geometry"</strong> generated the highest reach this week, representing 42% of total discovery traffic.</p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

      </main>

      {/* ================= BOTTOM NAVIGATION BAR ================= */}
      <nav id="lumina-bottom-nav" className="fixed bottom-0 left-0 right-0 h-16 bg-[#f9f9f9]/90 backdrop-blur-md border-t border-[#cfc4c5]/60 z-30 select-none">
        <div className="max-w-xl mx-auto h-full flex items-center justify-around px-4">
          <button 
            id="nav-btn-home"
            onClick={() => {
              setCurrentTab("home");
              setIsMessagesOpen(false);
              setIsNotificationsOpen(false);
            }} 
            className={`p-2 transition-transform duration-200 active:scale-90 ${currentTab === "home" ? "text-[#bb0022]" : "text-gray-400 hover:text-black"}`}
          >
            <Home size={22} strokeWidth={currentTab === "home" ? 2.5 : 1.5} />
          </button>
          
          <button 
            id="nav-btn-explore"
            onClick={() => {
              setCurrentTab("explore");
              setIsMessagesOpen(false);
              setIsNotificationsOpen(false);
            }} 
            className={`p-2 transition-transform duration-200 active:scale-90 ${currentTab === "explore" ? "text-[#bb0022]" : "text-gray-400 hover:text-black"}`}
          >
            <Search size={22} strokeWidth={currentTab === "explore" ? 2.5 : 1.5} />
          </button>

          <button 
            id="nav-btn-create"
            onClick={() => {
              setCurrentTab("create");
              setIsMessagesOpen(false);
              setIsNotificationsOpen(false);
            }} 
            className={`p-2 transition-transform duration-200 active:scale-90 ${currentTab === "create" ? "text-[#bb0022]" : "text-gray-400 hover:text-black"}`}
          >
            <PlusSquare size={22} strokeWidth={currentTab === "create" ? 2.5 : 1.5} />
          </button>

          <button 
            id="nav-btn-profile"
            onClick={() => {
              setCurrentTab("profile");
              setIsMessagesOpen(false);
              setIsNotificationsOpen(false);
            }} 
            className={`p-2 transition-transform duration-200 active:scale-90 ${currentTab === "profile" ? "text-[#bb0022]" : "text-gray-400 hover:text-black"}`}
          >
            <User size={22} strokeWidth={currentTab === "profile" ? 2.5 : 1.5} />
          </button>
        </div>
      </nav>

      {/* ================= FLOATING ACTION BUTTON (FAB) ================= */}
      <button 
        id="lumina-quick-fab"
        onClick={() => {
          setCurrentTab("create");
          setIsMessagesOpen(false);
          setIsNotificationsOpen(false);
        }}
        className="fixed right-6 bottom-20 w-14 h-14 bg-black hover:bg-neutral-900 text-white rounded-full flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all z-20"
        title="Compose quick post"
      >
        <PlusSquare size={24} strokeWidth={1.5} />
      </button>

      {/* ================= OVERLAY: IMMERSIVE STORY VIEWER ================= */}
      <AnimatePresence>
        {selectedStoryUser && (
          <motion.div 
            id="story-viewer-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-50 flex items-center justify-center"
          >
            {/* Story item representation */}
            {(() => {
              const activeStories = stories.filter(s => s.mediaUrl || defaultStoryImages[s.username]);
              const currentStory = activeStories.find(s => s.username === selectedStoryUser);
              if (!currentStory) return null;

              const mediaImg = currentStory.mediaUrl || defaultStoryImages[currentStory.username];

              return (
                <div className="relative w-full max-w-lg h-full max-h-screen bg-black flex flex-col justify-between">
                  
                  {/* Top Header progress segments */}
                  <div className="absolute top-4 inset-x-0 px-4 z-50 flex flex-col gap-2">
                    <div className="flex gap-1.5 w-full">
                      {activeStories.map(s => {
                        const isCurrent = s.username === selectedStoryUser;
                        const isBefore = activeStories.indexOf(s) < activeStories.indexOf(currentStory);
                        return (
                          <div key={s.id} className="h-1 flex-1 bg-white/20 rounded overflow-hidden">
                            <div 
                              className="h-full bg-white rounded transition-all duration-100 ease-linear"
                              style={{ 
                                width: isBefore ? "100%" : (isCurrent ? `${storyProgressPercent}%` : "0%") 
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* Creator detail row */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <img 
                          src={currentStory.id === "story_user" ? currentUser.avatar : currentStory.userAvatar} 
                          alt={currentStory.username} 
                          className="w-9 h-9 rounded-full object-cover border border-white/20"
                        />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-white tracking-tight">{currentStory.username}</span>
                          <span className="text-[9px] text-white/70">{currentStory.timestamp}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button onClick={() => setStoryAudioMuted(!storyAudioMuted)} className="text-white hover:opacity-80">
                          {storyAudioMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                        </button>
                        <button onClick={closeStoryViewer} className="text-white hover:opacity-80">
                          <X size={20} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Absolute Left & Right tap regions */}
                  <div className="absolute inset-0 z-40 flex">
                    <div 
                      id="story-tap-left"
                      onClick={() => prevStory(currentStory.username)} 
                      className="w-1/3 h-full cursor-w-resize" 
                    />
                    <div 
                      id="story-tap-right"
                      onClick={() => advanceStory(currentStory.username)} 
                      className="w-2/3 h-full cursor-e-resize" 
                    />
                  </div>

                  {/* Story Main Image */}
                  <img 
                    src={mediaImg} 
                    alt="active story composition" 
                    className="w-full h-full object-cover z-30 pointer-events-none select-none"
                  />

                  {/* Bottom reply interactive area */}
                  <div className="absolute bottom-6 inset-x-0 px-4 z-50 flex items-center gap-2">
                    <input 
                      type="text" 
                      placeholder={`Reply to ${currentStory.username}...`}
                      className="flex-1 bg-black/40 backdrop-blur-md border border-white/20 text-white placeholder-white/60 text-xs py-2.5 px-4 rounded-full focus:outline-none focus:border-white transition-colors"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          alert(`Message sent directly to ${currentStory.username}!`);
                          e.currentTarget.value = "";
                        }
                      }}
                    />
                    <button 
                      onClick={() => alert(`Heart reaction sent to ${currentStory.username}!`)}
                      className="p-2.5 bg-black/40 backdrop-blur-md border border-white/20 text-white rounded-full hover:bg-black/60 active:scale-90 transition-all"
                    >
                      <Heart size={16} className="fill-[#bb0022] text-[#bb0022]" />
                    </button>
                  </div>

                </div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= SLIDE-OVER PANEL: DIRECT MESSAGES SIMULATOR ================= */}
      <AnimatePresence>
        {isMessagesOpen && (
          <motion.div 
            id="messages-tray-slideover"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.35 }}
            className="fixed inset-y-0 right-0 w-full max-w-md bg-white border-l border-[#cfc4c5]/60 shadow-2xl z-40 flex flex-col justify-between select-none"
          >
            {/* Header */}
            <div className="p-4 border-b border-[#cfc4c5]/50 flex items-center justify-between bg-[#f9f9f9]">
              <div className="flex items-center gap-2">
                <Send size={18} className="text-black rotate-12" />
                <span className="font-bold text-sm tracking-tight text-black">Direct Messages</span>
              </div>
              <button onClick={() => setIsMessagesOpen(false)} className="text-[#4c4546] hover:text-[#1a1c1c]">
                <X size={20} />
              </button>
            </div>

            {/* Split Tray view: Chats list or Active chat window */}
            {activeChat ? (
              // ACTIVE CHAT SCREEN
              <div className="flex-1 flex flex-col justify-between overflow-hidden">
                <div className="p-3 border-b border-gray-100 flex items-center gap-3 bg-neutral-50">
                  <button onClick={() => setActiveChat(null)} className="text-[#4c4546] hover:text-black mr-1">
                    <ChevronLeft size={20} />
                  </button>
                  <img src={activeChat.userAvatar} alt={activeChat.username} className="w-8 h-8 rounded-full object-cover border border-[#cfc4c5]/30" />
                  <div className="flex-1">
                    <h4 className="text-xs font-bold text-[#1a1c1c]">{activeChat.username}</h4>
                    <span className="text-[9px] text-[#bb0022] font-semibold">{activeChat.status}</span>
                  </div>
                </div>

                {/* Messages stream */}
                <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-neutral-50/50">
                  {activeChat.messages.map(m => {
                    const isMe = m.sender === "me";
                    return (
                      <div key={m.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[75%] rounded-lg px-3.5 py-2 text-xs leading-relaxed ${
                          isMe 
                            ? "bg-black text-white rounded-br-none" 
                            : "bg-white text-[#1a1c1c] border border-[#cfc4c5]/40 rounded-bl-none"
                        }`}>
                          <p>{m.text}</p>
                          <span className={`text-[8px] mt-1 block text-right ${isMe ? "text-gray-300" : "text-gray-400"}`}>
                            {m.timestamp}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Chat Input panel */}
                <div className="p-3 border-t border-gray-100 bg-white flex items-center gap-2">
                  <input 
                    type="text" 
                    placeholder={`Compose message to ${activeChat.username}...`}
                    value={chatInputText}
                    onChange={(e) => setChatInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSendMessage();
                    }}
                    className="flex-1 bg-[#f3f3f3] text-xs py-2.5 px-4 rounded-full border border-[#cfc4c5]/30 focus:outline-none focus:border-black placeholder-gray-400"
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={!chatInputText.trim()}
                    className="p-2.5 bg-black hover:bg-neutral-900 disabled:opacity-30 disabled:pointer-events-none text-white rounded-full transition-colors active:scale-95"
                  >
                    <Send size={14} className="rotate-12" />
                  </button>
                </div>
              </div>
            ) : (
              // CHATS DIRECTORY LIST
              <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
                {chats.map(chat => (
                  <div 
                    key={chat.id} 
                    onClick={() => setActiveChat(chat)}
                    className="p-4 flex items-center gap-3.5 hover:bg-neutral-50 cursor-pointer transition-colors"
                  >
                    <div className="relative">
                      <img src={chat.userAvatar} alt={chat.username} className="w-11 h-11 rounded-full object-cover border border-[#cfc4c5]/30" />
                      {chat.status === "Online" && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold truncate text-[#1a1c1c]">{chat.username}</h4>
                        <span className="text-[9px] text-gray-400">
                          {chat.messages[chat.messages.length - 1]?.timestamp || ""}
                        </span>
                      </div>
                      <p className={`text-[11px] truncate mt-0.5 ${chat.unread ? "font-bold text-black" : "text-[#4c4546]"}`}>
                        {chat.messages[chat.messages.length - 1]?.text || "No messages yet"}
                      </p>
                    </div>
                    {chat.unread && (
                      <span className="w-2 h-2 bg-[#bb0022] rounded-full flex-shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= MODAL: POST DETAIL / COMMENTS DETAIL ================= */}
      <AnimatePresence>
        {selectedPostDetail && (
          <motion.div 
            id="post-detail-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white max-w-xl w-full rounded-lg overflow-hidden shadow-2xl max-h-[90vh] flex flex-col justify-between"
            >
              {/* Header block */}
              <div className="p-3 border-b border-gray-100 flex items-center justify-between bg-neutral-50">
                <div className="flex items-center gap-3">
                  <img src={selectedPostDetail.userAvatar} alt={selectedPostDetail.username} className="w-8 h-8 rounded-full object-cover border border-[#cfc4c5]/30" />
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-black">{selectedPostDetail.username}</span>
                    {selectedPostDetail.location && (
                      <span className="text-[10px] text-[#4c4546] flex items-center gap-0.5">
                        <MapPin size={9} /> {selectedPostDetail.location}
                      </span>
                    )}
                  </div>
                </div>
                <button onClick={() => setSelectedPostDetail(null)} className="text-[#4c4546] hover:text-black">
                  <X size={18} />
                </button>
              </div>

              {/* Main composition image */}
              <div className="relative aspect-square bg-neutral-100 overflow-hidden select-none flex-shrink-0">
                <img 
                  src={selectedPostDetail.images[0]} 
                  alt="detail masterpiece" 
                  className={`w-full h-full object-cover ${getFilterCSSClass(selectedPostDetail.filter || "normal")}`}
                />
              </div>

              {/* Detail list block */}
              <div className="p-4 flex-1 overflow-y-auto space-y-3 divide-y divide-gray-100 min-h-[150px]">
                {/* Author's caption */}
                <div className="pb-3 text-xs text-[#1a1c1c] leading-relaxed">
                  <span className="font-bold mr-1.5">{selectedPostDetail.username}</span>
                  {selectedPostDetail.caption}
                  <p className="text-[9px] text-[#4c4546] tracking-widest uppercase mt-1.5">{selectedPostDetail.timestamp}</p>
                </div>

                {/* Comments collection stream */}
                <div className="pt-3 space-y-2.5">
                  <span className="text-[10px] tracking-wider uppercase font-bold text-[#4c4546] block">Comments ({selectedPostDetail.commentsList.length})</span>
                  {selectedPostDetail.commentsList.length === 0 ? (
                    <p className="text-[11px] text-gray-400">No expressions added yet. Compose a new comment below.</p>
                  ) : (
                    selectedPostDetail.commentsList.map(c => (
                      <div key={c.id} className="text-xs flex items-start gap-2.5">
                        <span className="font-bold text-black">{c.username}</span>
                        <div className="flex-1">
                          <p className="text-gray-800 leading-relaxed">{c.text}</p>
                          <span className="text-[8px] text-gray-400">{c.timestamp}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Engagement trigger block & Input */}
              <div className="p-3 border-t border-gray-100 bg-white">
                <div className="flex items-center gap-2">
                  <input 
                    type="text" 
                    placeholder="Express your aesthetic view..."
                    value={newCommentText[selectedPostDetail.id] || ""}
                    onChange={(e) => setNewCommentText({ ...newCommentText, [selectedPostDetail.id]: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddComment(selectedPostDetail.id);
                    }}
                    className="flex-1 bg-[#f3f3f3] text-xs py-2 px-3.5 border border-[#cfc4c5]/40 rounded-full focus:outline-none focus:border-black placeholder-gray-400"
                  />
                  <button 
                    onClick={() => handleAddComment(selectedPostDetail.id)}
                    disabled={!newCommentText[selectedPostDetail.id] || newCommentText[selectedPostDetail.id].trim() === ""}
                    className="px-3.5 py-2 bg-black text-white disabled:opacity-30 disabled:pointer-events-none text-[11px] font-semibold uppercase tracking-wider rounded-full hover:bg-neutral-900 transition-colors"
                  >
                    Post
                  </button>
                </div>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= MODAL: SHARE COMPOSTION ================= */}
      <AnimatePresence>
        {sharePost && (
          <motion.div 
            id="share-post-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white max-w-sm w-full rounded-lg p-5 shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-black">Share Composition</h3>
                <button onClick={() => setSharePost(null)} className="text-gray-400 hover:text-black">
                  <X size={18} />
                </button>
              </div>

              <div className="flex items-center gap-3 p-2 bg-neutral-50 rounded border border-gray-100">
                <img src={sharePost.images[0]} alt="thumbnail" className="w-12 h-12 rounded object-cover border border-gray-200" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-black truncate">Masterpiece by @{sharePost.username}</p>
                  <p className="text-[10px] text-gray-400 truncate">{sharePost.caption}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">Copy Share URL</span>
                <div className="flex items-center gap-1">
                  <input 
                    type="text" 
                    readOnly 
                    value={`${window.location.origin}/post/${sharePost.id}`}
                    className="flex-1 bg-neutral-100 border border-neutral-200 p-2 text-[10px] rounded focus:outline-none select-all"
                  />
                  <button 
                    onClick={() => handleCopyLink(sharePost)}
                    className="px-3 py-2 bg-black hover:bg-neutral-900 text-white text-[10px] uppercase font-semibold tracking-wider rounded transition-colors"
                  >
                    {copiedPostId === sharePost.id ? <Check size={14} className="text-emerald-400" /> : "Copy"}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">Send to Simulated Friend</span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { name: "elara_v", avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=100" },
                    { name: "kai_visuals", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100" },
                    { name: "nova_bloom", avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100" }
                  ].map(friend => (
                    <button
                      key={friend.name}
                      onClick={() => {
                        alert(`Successfully shared composition to @${friend.name}!`);
                        setSharePost(null);
                      }}
                      className="flex flex-col items-center gap-1 p-2 border border-gray-100 hover:border-black rounded transition-colors"
                    >
                      <img src={friend.avatar} alt={friend.name} className="w-8 h-8 rounded-full object-cover" />
                      <span className="text-[9px] font-bold truncate w-full text-center">@{friend.name}</span>
                    </button>
                  ))}
                </div>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
