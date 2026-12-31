
import { Fragment, Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PointerEvent as ReactPointerEvent, TouchEvent as ReactTouchEvent } from "react";
import { supabase, supabaseUrl, supabasePublishableKey, activatePiAccount, getPiAccountClient, getSavedPiAccounts, rememberPiAccount, forgetPiAccount, registerActivePiAccount, subscribeToActiveSupabaseClient } from "./lib/supabase";
// The resumable uploader is loaded only when media is actually published.
const VideoEditor = lazy(() => import("./VideoEditor"));
import MentionComposer from "./MentionComposer";
import MentionText from "./MentionText";
const ChatGroups = lazy(() => import("./ChatGroups"));
const StoryHighlights = lazy(() => import("./StoryHighlights"));
const LiveHub = lazy(() => import("./LiveHub"));
const LIVORA_TUS_UPLOAD_ENDPOINT = `${supabaseUrl.replace(/\/+$/, "").replace(".supabase.co", ".storage.supabase.co")}/storage/v1/upload/resumable`;

import {
  ArrowRight, Bell, Bookmark, Eye, Copy, ChevronDown, ChevronLeft, ChevronRight, Clock3, Film, Clapperboard, FileText, Flame, Globe, Heart, House, ImagePlus, MapPin, Link2, RotateCw, QrCode, Pencil, Pin, Hash, Menu, Flag, Paperclip, Mic, Archive, Phone, Video, CheckCircle2, Radio, Coins, Award, LockKeyhole, ReceiptText, ShieldAlert, Wallet,
  MessageCircle, Plus, Search, Send, Repeat2, Play, Settings, ShieldCheck, Sparkles, TrendingUp, UserRound, Volume2, VolumeX, X, Gift, AtSign,
  CheckCheck, Trash2, Check, MoreHorizontal, Crop, Type, Music2, Download, Maximize, Pause, FileClock, ChartNoAxesColumnIncreasing,
} from "lucide-react";



declare global {
  interface Window {
    Pi?: {
      init: (options: { version: string; sandbox?: boolean }) => void;
      authenticate: (
        scopes: string[],
        onIncompletePaymentFound: (payment: unknown) => void
      ) => Promise<PiAuthResult>;
      createPayment: (
        paymentData: { amount: number; memo: string; metadata: Record<string, unknown> },
        callbacks: {
          onReadyForServerApproval: (paymentId: string) => void | Promise<void>;
          onReadyForServerCompletion: (paymentId: string, txid: string) => void | Promise<void>;
          onCancel: (paymentId: string) => void | Promise<void>;
          onError: (error: Error, payment?: unknown) => void;
        }
      ) => void;
      SmartContract?: {
        Subscription?: any;
        pollTransaction?: (hash: string) => Promise<{ status: string; [key: string]: unknown }>;
      };
    };
    __piSdkReadyState?: "loading" | "ready" | "error";
    __piSdkInitError?: string;
  }
}

type PiAuthResult = {
  accessToken: string;
  user: { uid: string; username: string };
};


type VerifiedPiUser = {
  id: string;
  uid: string;
  username: string;
  accountType?: "primary" | "sub";
};

type Language = "ar" | "en" | "es" | "fr" | "zh" | "ja" | "pt" | "ko" | "tr";

type Post = {
  id: string | number;
  name: string;
  handle: string;
  avatar: string;
  avatarUrl?: string | null;
  time: string;
  text: string;
  likes: number;
  comments: number;
  liked: boolean;
  saved: boolean;
  ownerId?: string;
  mediaUrl?: string | null;
  reposted?: boolean;
  reposts?: number;
  shares?: number;
  likerAvatars?: Array<{ id: string; url: string | null; initial: string }>;
  coauthorName?: string | null;
  coauthorId?: string | null;
  coauthorAvatarUrl?: string | null;
  coauthors?: Array<{ id: string; name: string; username: string; avatarUrl: string | null }>;
};

function ProfileReelThumbnail({ src, views, pinned, durationLabel }: { src: string; views: number; pinned: boolean; durationLabel: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [duration, setDuration] = useState("");
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let loaded = false;
    const load = () => {
      if (loaded || !video.isConnected) return;
      loaded = true;
      video.preload = "metadata";
      video.src = src;
      video.load();
    };
    if (typeof IntersectionObserver === "undefined") { load(); return; }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { load(); observer.disconnect(); }
    }, { rootMargin: "220px" });
    observer.observe(video);
    return () => observer.disconnect();
  }, [src]);
  return <><video ref={videoRef} muted playsInline preload="none" onLoadedMetadata={(event) => {
    const video = event.currentTarget;
    if (Number.isFinite(video.duration) && video.duration > 0) {
      try { video.currentTime = Math.min(0.12, video.duration / 2); } catch { /* Browser will seek when ready. */ }
      const seconds = Math.floor(video.duration);
      setDuration(`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`);
      setReady(true);
    }
  }} onSeeked={() => setReady(true)} />{!ready && <span className="profile-reel-thumbnail-placeholder"><Clapperboard size={24}/></span>}<span className="profile-reel-duration">{duration || durationLabel || "••:••"}</span><span className="profile-reel-view-count"><Eye size={13}/>{views.toLocaleString()}</span>{pinned && <span className="profile-reel-pinned"><Pin size={13}/></span>}</>;
}

type LivoraStory = { id: string; user_id: string; media_url: string; audio_url?: string | null; mute_original_audio?: boolean; media_type: "image" | "video"; caption: string | null; created_at: string; expires_at: string; username: string; display_name: string | null; avatar_url: string | null };

type PostComment = {
  id: string | number;
  text: string;
  author: string;
  time: string;
  likes: number;
  liked: boolean;
  creatorLiked?: boolean;
  userId?: string;
  avatarUrl?: string | null;
  authorUsername?: string;
  isPinned?: boolean;
  parentCommentId?: string | null;
  replies?: PostComment[];
  gifts?: Array<{ giftKey: string; count: number }>;
};

type ChatProfile = { id: string; username: string; display_name: string | null; avatar_url?: string | null; bio?: string | null; location?: string | null; website?: string | null; cover_url?: string | null; is_private?: boolean; is_premium_verified?: boolean };
type ChatConversation = { id: string; participant_1: string; participant_2: string; updated_at: string; other: ChatProfile };
type ChatMessage = { id: string; conversation_id: string; sender_id: string; content: string; created_at: string; read_at: string | null; edited_at?: string | null; reply_to_message_id?: string | null };
type ChatConversationSettings = { is_pinned: boolean; is_muted: boolean; is_archived: boolean };
type ChatMediaPayload = { kind: "image" | "file" | "audio" | "video"; path: string; poster_path?: string; name: string; mime: string; size: number };


async function createChatVideoPoster(file: File): Promise<Blob | null> {
  if (typeof document === "undefined" || !file.type.startsWith("video/")) return null;
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = objectUrl;
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error("Video thumbnail timed out")), 12000);
      video.onloadeddata = () => { window.clearTimeout(timeout); resolve(); };
      video.onerror = () => { window.clearTimeout(timeout); reject(new Error("Video thumbnail could not be decoded")); };
      video.load();
    });
    if (Number.isFinite(video.duration) && video.duration > 0.5) {
      await new Promise<void>((resolve) => {
        const timeout = window.setTimeout(resolve, 2500);
        video.onseeked = () => { window.clearTimeout(timeout); resolve(); };
        try { video.currentTime = Math.min(0.5, video.duration / 4); } catch { window.clearTimeout(timeout); resolve(); }
      });
    }
    const width = video.videoWidth, height = video.videoHeight;
    if (!width || !height) return null;
    const scale = Math.min(1, 640 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.78));
  } catch (error) {
    console.warn("LIVORA chat video poster generation skipped:", error);
    return null;
  } finally {
    video.pause();
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

async function createChatVideoPosterFromUrl(sourceUrl: string): Promise<Blob | null> {
  if (typeof document === "undefined" || !sourceUrl) return null;
  const video = document.createElement("video");
  video.crossOrigin = "anonymous";
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = sourceUrl;
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error("Remote video preview timed out")), 15000);
      video.onloadeddata = () => { window.clearTimeout(timeout); resolve(); };
      video.onerror = () => { window.clearTimeout(timeout); reject(new Error("Remote video preview could not be decoded")); };
      video.load();
    });
    if (Number.isFinite(video.duration) && video.duration > 0.25) {
      await new Promise<void>((resolve) => {
        const timeout = window.setTimeout(resolve, 5000);
        video.onseeked = () => { window.clearTimeout(timeout); resolve(); };
        try { video.currentTime = Math.min(0.8, Math.max(0.15, video.duration / 5)); }
        catch { window.clearTimeout(timeout); resolve(); }
      });
    }
    const width = video.videoWidth, height = video.videoHeight;
    if (!width || !height) return null;
    const scale = Math.min(1, 640 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.82));
  } catch (error) {
    console.warn("LIVORA legacy chat video preview generation failed:", error);
    return null;
  } finally {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
}

async function downloadChatMediaFile(path: string, filename: string) {
  const safeName = (filename || "LIVORA-video").replace(/[\\\\/:*?"<>|]+/g, "_");
  // Ask Supabase to return the private object with Content-Disposition: attachment.
  // This lets the mobile browser use its native download manager instead of a Blob URL.
  const { data, error } = await supabase.storage
    .from("livora-chat-media")
    .createSignedUrl(path, 300, { download: safeName });
  if (error || !data?.signedUrl) throw error || new Error("Could not create a download URL");

  const link = document.createElement("a");
  link.href = data.signedUrl;
  link.download = safeName;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();

}

function formatVoiceTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function ChatVoicePlayer({ src, language }: { src: string; language: Language }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [bufferedSrc, setBufferedSrc] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const bars = [13, 21, 16, 28, 19, 33, 23, 15, 27, 18, 31, 22, 14, 26, 17, 30, 20, 12, 24, 18, 29, 15, 23, 13];

  useEffect(() => () => {
    if (bufferedSrc) URL.revokeObjectURL(bufferedSrc);
  }, [bufferedSrc]);

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio || loading) return;
    if (!audio.paused) {
      audio.pause();
      setPlaying(false);
      return;
    }
    setLoadError(false);
    setLoading(true);
    try {
      // Download the complete short voice note before playback so a temporary
      // network slowdown cannot interrupt audio in the middle of the message.
      let readySrc = bufferedSrc;
      if (!readySrc) {
        const response = await fetch(src, { cache: "force-cache" });
        if (!response.ok) throw new Error(`Voice download failed: ${response.status}`);
        const blob = await response.blob();
        if (!blob.size) throw new Error("Voice message is empty");
        readySrc = URL.createObjectURL(blob);
        setBufferedSrc(readySrc);
      }
      audio.src = readySrc;
      audio.load();
      await audio.play();
      setPlaying(true);
    } catch (error) {
      console.error("LIVORA voice playback failed:", error);
      setLoadError(true);
      setPlaying(false);
    } finally {
      setLoading(false);
    }
  };

  const seekTo = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(event.target.value);
    if (audioRef.current && Number.isFinite(next)) {
      audioRef.current.currentTime = next;
      setCurrentTime(next);
    }
  };

  return (
    <div className="chat-voice-player" dir="ltr">
      <audio
        ref={audioRef}
        src={bufferedSrc || undefined}
        preload="none"
        onLoadedMetadata={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
        onDurationChange={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
        onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setCurrentTime(0); if (audioRef.current) audioRef.current.currentTime = 0; }}
        onError={() => setPlaying(false)}
      />
      <button type="button" className="chat-voice-play" disabled={loading} onClick={() => void togglePlayback()} aria-label={loading ? translateAppMessage(language, "جارٍ تجهيز الصوت", "Preparing audio") : playing ? translateAppMessage(language, "إيقاف مؤقت", "Pause voice message") : translateAppMessage(language, "تشغيل الرسالة الصوتية", "Play voice message")}>
        {playing ? <Pause size={19} fill="currentColor"/> : <Play size={19} fill="currentColor"/>}
      </button>
      <div className="chat-voice-track">
        <div className="chat-voice-wave" aria-hidden="true">
          {bars.map((height, index) => (
            <span key={index} style={{ height: `${height}px`, opacity: index / bars.length <= progress ? 1 : .42 }} />
          ))}
        </div>
        <div className="chat-voice-time">
          <span>{formatVoiceTime(currentTime)}</span>
          <span>{loading ? translateAppMessage(language, "جارٍ تجهيز الصوت...", "Preparing audio...") : loadError ? translateAppMessage(language, "تعذر تحميل الصوت", "Could not load audio") : formatVoiceTime(duration)}</span>
        </div>
        <input
          className="chat-voice-seek"
          type="range"
          min="0"
          max={duration || 0}
          step="0.1"
          value={Math.min(currentTime, duration || 0)}
          onChange={seekTo}
          aria-label={translateAppMessage(language, "تقدم الرسالة الصوتية", "Voice message progress")}
          disabled={!duration}
        />
      </div>
    </div>
  );
}


function getLivoraMediaPath(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const pathname = /^https?:\/\//i.test(value) ? new URL(value).pathname : value.split(/[?#]/, 1)[0];
    const bucketMarker = "/livora-post-media/";
    const markerIndex = pathname.indexOf(bucketMarker);
    const rawPath = markerIndex >= 0
      ? pathname.slice(markerIndex + bucketMarker.length)
      : pathname.replace(/^\/+/, "");
    if (!rawPath) return null;
    try {
      return decodeURIComponent(rawPath);
    } catch {
      return rawPath;
    }
  } catch {
    return null;
  }
}

const LIVORA_POST_MEDIA_URL_TTL_SECONDS = 3600;
const LIVORA_POST_MEDIA_URL_CACHE_MARGIN_MS = 2 * 60 * 1000;
const livoraPostMediaUrlCache = new Map<string, { url: string; expiresAt: number }>();

async function getLivoraMediaUrls(paths: string[]): Promise<Map<string, string>> {
  const now = Date.now();
  const uniquePaths = [...new Set(paths.filter(Boolean))];
  const result = new Map<string, string>();
  const missingPaths: string[] = [];
  uniquePaths.forEach((path) => {
    const cached = livoraPostMediaUrlCache.get(path);
    if (cached && cached.expiresAt - LIVORA_POST_MEDIA_URL_CACHE_MARGIN_MS > now) result.set(path, cached.url);
    else missingPaths.push(path);
  });
  if (missingPaths.length) {
    const { data, error } = await supabase.storage.from("livora-post-media").createSignedUrls(missingPaths, LIVORA_POST_MEDIA_URL_TTL_SECONDS);
    if (error) console.error("Could not authorize LIVORA media URLs:", error);
    (data || []).forEach((item: { path: string | null; signedUrl: string | null }) => {
      if (!item.path || !item.signedUrl) return;
      livoraPostMediaUrlCache.set(item.path, {
        url: item.signedUrl,
        expiresAt: now + (LIVORA_POST_MEDIA_URL_TTL_SECONDS * 1000),
      });
      result.set(item.path, item.signedUrl);
    });
  }
  return result;
}

async function createLivoraMediaUrl(value: string | null | undefined): Promise<string | null> {
  const path = getLivoraMediaPath(value);
  if (!path) return null;
  const urls = await getLivoraMediaUrls([path]);
  return urls.get(path) || null;
}

type NotificationItem = {
  id: string | number;
  type: "like" | "comment" | "commentLike" | "message" | "story_reaction" | "follow" | "system" | "mention" | "gift" | "live";
  title: string;
  message: string;
  postId: string | number;
  commentId?: string | number | null;
  actorId?: string | null;
  actorName?: string;
  actorUsername?: string;
  actorAvatar?: string | null;
  actorIsPrivate?: boolean;
  postPreview?: string;
  conversationId?: string | null;
  storyId?: string | null;
  createdAt: string;
  createdAtISO?: string;
  read: boolean;
};
type NotificationPreferenceKey = "likes" | "comments" | "follows" | "stories" | "system";

const languages: { code: Language; name: string }[] = [
  { code: "ar", name: "العربية" },
  { code: "en", name: "English" },
  { code: "es", name: "Español" },
  { code: "fr", name: "Français" },
  { code: "zh", name: "简体中文" },
  { code: "ja", name: "日本語" },
  { code: "pt", name: "Português" },
  { code: "ko", name: "한국어" },
  { code: "tr", name: "Türkçe" },
];

const translations: Record<Language, string[]> = {
  ar: [
    "الرئيسية", "استكشاف", "الرسائل", "الإشعارات", "الملف الشخصي",
    "إنشاء منشور", "آخر المنشورات", "اكتب شيئاً يستحق المشاركة...",
    "نشر الآن", "إعجاب", "تعليق", "مشاركة", "قصص المجتمع",
    "بحث في LIVORA", "مجتمع LIVORA", "عالمك، مجتمعك، مساحتك.",
    "تواصل وشارك لحظاتك مع العالم.", "المواضيع الرائجة", "عن LIVORA",
    "لا توجد منشورات مطابقة للبحث.", "الإعدادات", "حفظ المنشور",
    "اكتب أول منشور لك!", "مرحباً بك في مجتمع LIVORA",
  ],
  en: [
    "Home", "Explore", "Messages", "Notifications", "Profile",
    "Create post", "Latest posts", "Write something worth sharing...",
    "Publish now", "Like", "Comment", "Share", "Community stories",
    "Search LIVORA", "LIVORA Community", "Your world. Your community. Your space.",
    "Connect and share your moments with the world.", "Trending topics",
    "About LIVORA", "No matching posts.", "Settings", "Save post",
    "Write your first post!", "Welcome to LIVORA",
  ],
  es: [
    "Inicio", "Explorar", "Mensajes", "Notificaciones", "Perfil",
    "Crear publicación", "Últimas publicaciones", "Escribe algo para compartir...",
    "Publicar", "Me gusta", "Comentar", "Compartir", "Historias",
    "Buscar LIVORA", "Comunidad LIVORA", "Tu mundo. Tu comunidad. Tu espacio.",
    "Conecta y comparte con el mundo.", "Tendencias", "Acerca de LIVORA",
    "No hay publicaciones.", "Configuración", "Guardar",
    "¡Escribe tu primera publicación!", "Bienvenido a LIVORA",
  ],
  fr: [
    "Accueil", "Explorer", "Messages", "Notifications", "Profil",
    "Créer un post", "Publications récentes", "Écrivez quelque chose...",
    "Publier", "J'aime", "Commenter", "Partager", "Stories",
    "Rechercher", "Communauté LIVORA", "Votre monde. Votre communauté.",
    "Connectez-vous avec le monde.", "Tendances", "À propos",
    "Aucun résultat.", "Paramètres", "Enregistrer",
    "Écrivez votre premier post !", "Bienvenue sur LIVORA",
  ],
  zh: [
    "首页", "发现", "消息", "通知", "个人资料", "创建帖子",
    "最新动态", "分享你的想法...", "发布", "点赞", "评论",
    "分享", "社区故事", "搜索 LIVORA", "LIVORA 社区",
    "你的世界，你的社区。", "与世界分享你的时刻。", "热门话题",
    "关于", "没有相关帖子。", "设置", "收藏",
    "发布你的第一篇帖子！", "欢迎来到 LIVORA",
  ],
  ja: [
    "ホーム", "探す", "メッセージ", "通知", "プロフィール",
    "投稿を作成", "最新の投稿", "何か共有しましょう...",
    "投稿する", "いいね", "コメント", "共有", "ストーリー",
    "検索", "LIVORAコミュニティ", "あなたの世界、あなたのコミュニティ。",
    "世界とつながり、共有しましょう。", "トレンド", "について",
    "投稿がありません。", "設定", "保存",
    "最初の投稿を作成しましょう！", "LIVORAへようこそ",
  ],
  pt: [
    "Início", "Explorar", "Mensagens", "Notificações", "Perfil",
    "Criar publicação", "Publicações recentes", "Escreva algo...",
    "Publicar", "Curtir", "Comentar", "Compartilhar", "Stories",
    "Pesquisar", "Comunidade LIVORA", "Seu mundo, sua comunidade.",
    "Conecte-se e compartilhe.", "Tendências", "Sobre",
    "Nenhuma publicação.", "Configurações", "Salvar",
    "Crie sua primeira publicação!", "Bem-vindo ao LIVORA",
  ],
  ko: [
    "홈", "탐색", "메시지", "알림", "프로필", "게시물 작성",
    "최신 게시물", "무엇이든 공유하세요...", "게시하기", "좋아요",
    "댓글", "공유", "스토리", "검색", "LIVORA 커뮤니티",
    "당신의 세계, 당신의 커뮤니티.", "세상과 연결하고 공유하세요.",
    "인기 주제", "소개", "게시물이 없습니다.", "설정", "저장",
    "첫 게시물을 작성하세요!", "LIVORA에 오신 것을 환영합니다",
  ],
  tr: [
    "Ana Sayfa", "Keşfet", "Mesajlar", "Bildirimler", "Profil",
    "Gönderi oluştur", "Son gönderiler", "Bir şeyler paylaş...",
    "Yayınla", "Beğen", "Yorum", "Paylaş", "Hikayeler",
    "Ara", "LIVORA Topluluğu", "Dünyan, topluluğun, alanın.",
    "Dünya ile bağlantı kur ve paylaş.", "Trendler", "Hakkında",
    "Gönderi bulunamadı.", "Ayarlar", "Kaydet",
    "İlk gönderini oluştur!", "LIVORA'ya hoş geldin",
  ],

};

const appMessageTranslations: Record<string, Partial<Record<Language, string>>> = {
  "You were mentioned": {es:"Te mencionaron",fr:"Vous avez été mentionné",zh:"有人提到了你",ja:"あなたがメンションされました",pt:"Você foi mencionado",ko:"회원님이 언급되었습니다",tr:"Senden bahsedildi"},
  "New gift": {es:"Nuevo regalo",fr:"Nouveau cadeau",zh:"新礼物",ja:"新しいギフト",pt:"Novo presente",ko:"새 선물",tr:"Yeni hediye"},
  "Live notification": {es:"Notificación en directo",fr:"Notification en direct",zh:"直播通知",ja:"ライブ通知",pt:"Notificação ao vivo",ko:"라이브 알림",tr:"Canlı yayın bildirimi"},
  "mentioned you in a post or comment": {es:"te mencionó en una publicación o comentario",fr:"vous a mentionné dans une publication ou un commentaire",zh:"在帖子或评论中提到了你",ja:"投稿またはコメントであなたをメンションしました",pt:"mencionou você em uma publicação ou comentário",ko:"게시물이나 댓글에서 회원님을 언급했습니다",tr:"bir gönderide veya yorumda senden bahsetti"},
  "sent you a gift": {es:"te envió un regalo",fr:"vous a envoyé un cadeau",zh:"向你发送了礼物",ja:"あなたにギフトを送りました",pt:"enviou um presente para você",ko:"회원님에게 선물을 보냈습니다",tr:"sana bir hediye gönderdi"},
  "There is new activity in a live stream": {es:"Hay nueva actividad en una transmisión en directo",fr:"Nouvelle activité dans un direct",zh:"直播中有新动态",ja:"ライブ配信に新しいアクティビティがあります",pt:"Há novas atividades em uma transmissão ao vivo",ko:"라이브 방송에 새로운 활동이 있습니다",tr:"Canlı yayında yeni etkinlik var"},
  "{count} people liked your post": {es:"A {count} personas les gustó tu publicación",fr:"{count} personnes aiment votre publication",zh:"{count} 人赞了你的帖子",ja:"{count} 人があなたの投稿に「いいね」しました",pt:"{count} pessoas curtiram sua publicação",ko:"{count}명이 회원님의 게시물을 좋아합니다",tr:"{count} kişi gönderini beğendi"},
  "Select notification": {es:"Seleccionar notificación",fr:"Sélectionner la notification",zh:"选择通知",ja:"通知を選択",pt:"Selecionar notificação",ko:"알림 선택",tr:"Bildirimi seç"},
  "Select all": {es:"Seleccionar todo",fr:"Tout sélectionner",zh:"全选",ja:"すべて選択",pt:"Selecionar tudo",ko:"모두 선택",tr:"Tümünü seç"},
  "Clear selection": {es:"Borrar selección",fr:"Effacer la sélection",zh:"清除选择",ja:"選択を解除",pt:"Limpar seleção",ko:"선택 해제",tr:"Seçimi temizle"},
  "{count} notifications selected": {es:"{count} notificaciones seleccionadas",fr:"{count} notifications sélectionnées",zh:"已选择 {count} 条通知",ja:"{count} 件の通知を選択",pt:"{count} notificações selecionadas",ko:"알림 {count}개 선택됨",tr:"{count} bildirim seçildi"},
  "Mark read": {es:"Marcar como leído",fr:"Marquer comme lu",zh:"标记为已读",ja:"既読にする",pt:"Marcar como lido",ko:"읽음으로 표시",tr:"Okundu olarak işaretle"},
  "Notification preferences saved.": {es:"Preferencias de notificaciones guardadas.",fr:"Préférences de notification enregistrées.",zh:"通知偏好设置已保存。",ja:"通知設定を保存しました。",pt:"Preferências de notificação salvas.",ko:"알림 설정이 저장되었습니다.",tr:"Bildirim tercihleri kaydedildi."},
  "Could not save notification preference.": {es:"No se pudo guardar la preferencia de notificación.",fr:"Impossible d’enregistrer la préférence de notification.",zh:"无法保存通知偏好设置。",ja:"通知設定を保存できませんでした。",pt:"Não foi possível salvar a preferência de notificação.",ko:"알림 설정을 저장하지 못했습니다.",tr:"Bildirim tercihi kaydedilemedi."},
  "LIVORA update": {es:"Novedad de LIVORA",fr:"Actualité LIVORA",zh:"LIVORA 更新",ja:"LIVORA からのお知らせ",pt:"Novidade do LIVORA",ko:"LIVORA 소식",tr:"LIVORA güncellemesi"},
  "Notification settings": {es:"Ajustes de notificaciones",fr:"Paramètres des notifications",zh:"通知设置",ja:"通知設定",pt:"Configurações de notificações",ko:"알림 설정",tr:"Bildirim ayarları"},
  "Choose which activity appears in your notification center.": {es:"Elige qué actividad aparece en tu centro de notificaciones.",fr:"Choisissez les activités affichées dans votre centre de notifications.",zh:"选择要在通知中心显示的活动。",ja:"通知センターに表示するアクティビティを選択します。",pt:"Escolha quais atividades aparecem na central de notificações.",ko:"알림 센터에 표시할 활동을 선택하세요.",tr:"Bildirim merkezinde hangi etkinliklerin görüneceğini seçin."},
  "Activity notifications": {es:"Notificaciones de actividad",fr:"Notifications d’activité",zh:"活动通知",ja:"アクティビティ通知",pt:"Notificações de atividade",ko:"활동 알림",tr:"Etkinlik bildirimleri"},
  "When someone likes your posts or comments.": {es:"Cuando alguien indique que le gustan tus publicaciones o comentarios.",fr:"Lorsqu’une personne aime vos publications ou commentaires.",zh:"有人点赞你的帖子或评论时。",ja:"投稿やコメントに「いいね」が付いたとき。",pt:"Quando alguém curtir suas publicações ou comentários.",ko:"누군가 게시물이나 댓글에 좋아요를 누르면 알림을 받습니다.",tr:"Birisi gönderilerini veya yorumlarını beğendiğinde."},
  "When someone comments on your posts.": {es:"Cuando alguien comenta tus publicaciones.",fr:"Lorsqu’une personne commente vos publications.",zh:"有人评论你的帖子时。",ja:"投稿にコメントが付いたとき。",pt:"Quando alguém comentar suas publicações.",ko:"누군가 게시물에 댓글을 남기면 알림을 받습니다.",tr:"Birisi gönderilerine yorum yaptığında."},
  "New followers": {es:"Nuevos seguidores",fr:"Nouveaux abonnés",zh:"新关注者",ja:"新しいフォロワー",pt:"Novos seguidores",ko:"새 팔로워",tr:"Yeni takipçiler"},
  "When someone starts following you.": {es:"Cuando alguien empieza a seguirte.",fr:"Lorsqu’une personne commence à vous suivre.",zh:"有人开始关注你时。",ja:"誰かがあなたをフォローしたとき。",pt:"Quando alguém começar a seguir você.",ko:"누군가 나를 팔로우하기 시작하면 알림을 받습니다.",tr:"Birisi seni takip etmeye başladığında."},
  "Story reactions": {es:"Reacciones a historias",fr:"Réactions aux stories",zh:"快拍互动",ja:"ストーリーへのリアクション",pt:"Reações aos stories",ko:"스토리 반응",tr:"Hikâye tepkileri"},
  "When someone reacts to your stories.": {es:"Cuando alguien reacciona a tus historias.",fr:"Lorsqu’une personne réagit à vos stories.",zh:"有人回应你的快拍时。",ja:"ストーリーにリアクションがあったとき。",pt:"Quando alguém reagir aos seus stories.",ko:"누군가 스토리에 반응하면 알림을 받습니다.",tr:"Birisi hikâyelerine tepki verdiğinde."},
  "LIVORA updates": {es:"Novedades de LIVORA",fr:"Actualités de LIVORA",zh:"LIVORA 更新",ja:"LIVORA からのお知らせ",pt:"Atualizações do LIVORA",ko:"LIVORA 업데이트",tr:"LIVORA güncellemeleri"},
  "General notices and updates from the app.": {es:"Avisos y novedades generales de la aplicación.",fr:"Annonces et mises à jour générales de l’application.",zh:"应用发出的常规通知和更新。",ja:"アプリからの一般的なお知らせや更新。",pt:"Avisos e atualizações gerais do aplicativo.",ko:"앱의 일반 공지 및 업데이트입니다.",tr:"Uygulamadan genel duyurular ve güncellemeler."},
  "Turning off a category hides it from the notification center without deleting its saved records.": {es:"Al desactivar una categoría, se oculta del centro de notificaciones sin eliminar sus registros guardados.",fr:"Désactiver une catégorie la masque du centre de notifications sans supprimer les éléments enregistrés.",zh:"关闭某个类别会将其从通知中心隐藏，但不会删除已保存的记录。",ja:"カテゴリをオフにすると通知センターから非表示になりますが、保存済みの記録は削除されません。",pt:"Desativar uma categoria a oculta da central de notificações sem excluir os registros salvos.",ko:"카테고리를 끄면 저장된 기록은 삭제되지 않고 알림 센터에서만 숨겨집니다.",tr:"Bir kategoriyi kapatmak, kayıtlarını silmeden bildirim merkezinde gizler."},
  "Control which alerts appear for you": {es:"Controla qué alertas aparecen para ti",fr:"Contrôlez les alertes qui s’affichent",zh:"控制向你显示哪些提醒",ja:"表示する通知を管理",pt:"Controle quais alertas aparecem para você",ko:"표시할 알림을 관리하세요",tr:"Görüntülenecek uyarıları kontrol et"},
  "Manage linked accounts": {es:"Administrar cuentas vinculadas",fr:"Gérer les comptes associés",zh:"管理关联账户",ja:"連携アカウントを管理",pt:"Gerenciar contas vinculadas",ko:"연결된 계정 관리",tr:"Bağlı hesapları yönet"},
  "Switch between and manage your LIVORA accounts": {es:"Cambia y administra tus cuentas de LIVORA",fr:"Basculez entre vos comptes LIVORA et gérez-les",zh:"切换和管理你的 LIVORA 账户",ja:"LIVORA アカウントを切り替えて管理",pt:"Alterne e gerencie suas contas LIVORA",ko:"LIVORA 계정을 전환하고 관리하세요",tr:"LIVORA hesapların arasında geçiş yap ve onları yönet"},
  "New follower": {es:"Nuevo seguidor",fr:"Nouvel abonné",zh:"新关注者",ja:"新しいフォロワー",pt:"Novo seguidor",ko:"새 팔로워",tr:"Yeni takipçi"},
  "started following you": {es:"comenzó a seguirte",fr:"a commencé à vous suivre",zh:"开始关注你",ja:"あなたをフォローし始めました",pt:"começou a seguir você",ko:"님이 회원님을 팔로우하기 시작했습니다",tr:"seni takip etmeye başladı"},
  "Story highlights": {"es":"Historias destacadas","fr":"Stories à la une","zh":"精选快拍","ja":"ハイライト","pt":"Destaques","ko":"하이라이트","tr":"Öne çıkan hikâyeler"},
  "Highlights": {"es":"Destacadas","fr":"À la une","zh":"精选","ja":"ハイライト","pt":"Destaques","ko":"하이라이트","tr":"Öne çıkanlar"},
  "Your favorite moments stay on your profile": {"es":"Tus momentos favoritos permanecen en tu perfil","fr":"Vos moments préférés restent sur votre profil","zh":"你最喜欢的时刻会保留在个人主页","ja":"お気に入りの瞬間をプロフィールに残せます","pt":"Seus momentos favoritos ficam no perfil","ko":"좋아하는 순간을 프로필에 남겨 보세요","tr":"Favori anların profilinde kalır"},
  "Create highlight": {"es":"Crear destacada","fr":"Créer une story à la une","zh":"创建精选","ja":"ハイライトを作成","pt":"Criar destaque","ko":"하이라이트 만들기","tr":"Öne çıkan oluştur"},
  "New": {"es":"Nuevo","fr":"Nouveau","zh":"新建","ja":"新規","pt":"Novo","ko":"새로 만들기","tr":"Yeni"},
  "Edit highlight": {"es":"Editar destacada","fr":"Modifier la story à la une","zh":"编辑精选","ja":"ハイライトを編集","pt":"Editar destaque","ko":"하이라이트 수정","tr":"Öne çıkanı düzenle"},
  "Delete highlight": {"es":"Eliminar destacada","fr":"Supprimer la story à la une","zh":"删除精选","ja":"ハイライトを削除","pt":"Excluir destaque","ko":"하이라이트 삭제","tr":"Öne çıkanı sil"},
  "Delete": {"es":"Eliminar","fr":"Supprimer","zh":"删除","ja":"削除","pt":"Excluir","ko":"삭제","tr":"Sil"},
  "Title": {"es":"Título","fr":"Titre","zh":"标题","ja":"タイトル","pt":"Título","ko":"제목","tr":"Başlık"},
  "Available stories": {"es":"Historias disponibles","fr":"Stories disponibles","zh":"可用快拍","ja":"利用可能なストーリー","pt":"Stories disponíveis","ko":"사용 가능한 스토리","tr":"Mevcut hikâyeler"},
  "Choose stories to keep on your profile": {"es":"Elige las historias que quieres conservar en tu perfil","fr":"Choisissez les stories à conserver sur votre profil","zh":"选择要保留在个人主页的快拍","ja":"プロフィールに残すストーリーを選択","pt":"Escolha os stories que deseja manter no perfil","ko":"프로필에 보관할 스토리를 선택하세요","tr":"Profilinde tutmak istediğin hikâyeleri seç"},
  "No active stories to add. Publish a story first, then save it here.": {"es":"No hay historias activas. Publica una primero y guárdala aquí.","fr":"Aucune story active. Publiez-en une puis enregistrez-la ici.","zh":"目前没有可添加的快拍。请先发布快拍，再保存到这里。","ja":"追加できるストーリーがありません。先に投稿して保存してください。","pt":"Não há stories ativos. Publique um primeiro e salve aqui.","ko":"추가할 활성 스토리가 없습니다. 먼저 스토리를 게시한 뒤 저장하세요.","tr":"Eklenecek aktif hikâye yok. Önce bir hikâye paylaş, sonra buraya kaydet."},
  "Could not save this highlight. Please try again.": {"es":"No se pudo guardar. Inténtalo de nuevo.","fr":"Impossible d’enregistrer. Réessayez.","zh":"无法保存精选，请重试。","ja":"ハイライトを保存できませんでした。もう一度お試しください。","pt":"Não foi possível salvar. Tente novamente.","ko":"하이라이트를 저장할 수 없습니다. 다시 시도하세요.","tr":"Öne çıkan kaydedilemedi. Tekrar deneyin."},
  "Could not delete highlight.": {"es":"No se pudo eliminar.","fr":"Impossible de supprimer.","zh":"无法删除精选。","ja":"ハイライトを削除できませんでした。","pt":"Não foi possível excluir.","ko":"하이라이트를 삭제할 수 없습니다.","tr":"Öne çıkan silinemedi."},
  "Could not load saved stories.": {"es":"No se pudieron cargar las historias guardadas.","fr":"Impossible de charger les stories enregistrées.","zh":"无法加载已保存的快拍。","ja":"保存したストーリーを読み込めませんでした。","pt":"Não foi possível carregar os stories salvos.","ko":"저장된 스토리를 불러올 수 없습니다.","tr":"Kaydedilen hikâyeler yüklenemedi."},
  "Delete this highlight?": {"es":"¿Eliminar esta destacada?","fr":"Supprimer cette story à la une ?","zh":"删除此精选？","ja":"このハイライトを削除しますか？","pt":"Excluir este destaque?","ko":"이 하이라이트를 삭제할까요?","tr":"Bu öne çıkan silinsin mi?"},
  "Add stories": {"es":"Añadir historias","fr":"Ajouter des stories","zh":"添加快拍","ja":"ストーリーを追加","pt":"Adicionar stories","ko":"스토리 추가","tr":"Hikâye ekle"},
  "No highlights yet.": {"es":"Aún no hay destacadas.","fr":"Aucune story à la une pour le moment.","zh":"暂无精选快拍。","ja":"ハイライトはまだありません。","pt":"Ainda não há destaques.","ko":"아직 하이라이트가 없습니다.","tr":"Henüz öne çıkan hikâye yok."},
  "Saving…": {"es":"Guardando…","fr":"Enregistrement…","zh":"正在保存…","ja":"保存中…","pt":"Salvando…","ko":"저장 중…","tr":"Kaydediliyor…"},
  "Report content": {"ar":"الإبلاغ عن المحتوى","es":"Denunciar contenido","fr":"Signaler un contenu","zh":"举报内容","ja":"コンテンツを報告","pt":"Denunciar conteúdo","ko":"콘텐츠 신고","tr":"İçeriği bildir"},
  "Report user": {"ar":"الإبلاغ عن المستخدم","es":"Denunciar usuario","fr":"Signaler un utilisateur","zh":"举报用户","ja":"ユーザーを報告","pt":"Denunciar usuário","ko":"사용자 신고","tr":"Kullanıcıyı bildir"},
  "Your report will be sent privately to the moderation team.": {"ar":"سيتم إرسال بلاغك بسرية إلى فريق المراجعة.","es":"Tu denuncia se enviará de forma privada al equipo de moderación.","fr":"Votre signalement sera envoyé en privé à l’équipe de modération.","zh":"你的举报将私下发送给审核团队。","ja":"報告はモデレーションチームに非公開で送信されます。","pt":"Sua denúncia será enviada em particular à equipe de moderação.","ko":"신고 내용은 검토팀에 비공개로 전달됩니다.","tr":"Bildiriminiz moderasyon ekibine gizlice gönderilecektir."},
  "Reason": {"ar":"سبب البلاغ","es":"Motivo","fr":"Motif","zh":"原因","ja":"理由","pt":"Motivo","ko":"신고 사유","tr":"Neden"},
  "Spam": {"ar":"رسائل أو محتوى مزعج","es":"Spam","fr":"Spam","zh":"垃圾信息","ja":"スパム","pt":"Spam","ko":"스팸","tr":"Spam"},
  "Harassment or bullying": {"ar":"مضايقة أو تنمر","es":"Acoso o intimidación","fr":"Harcèlement ou intimidation","zh":"骚扰或霸凌","ja":"嫌がらせやいじめ","pt":"Assédio ou bullying","ko":"괴롭힘 또는 따돌림","tr":"Taciz veya zorbalık"},
  "Hate speech": {"ar":"خطاب كراهية","es":"Discurso de odio","fr":"Discours haineux","zh":"仇恨言论","ja":"ヘイトスピーチ","pt":"Discurso de ódio","ko":"혐오 발언","tr":"Nefret söylemi"},
  "Threats or violence": {"ar":"تهديد أو عنف","es":"Amenazas o violencia","fr":"Menaces ou violence","zh":"威胁或暴力","ja":"脅迫や暴力","pt":"Ameaças ou violência","ko":"위협 또는 폭력","tr":"Tehdit veya şiddet"},
  "Inappropriate sexual content": {"ar":"محتوى جنسي غير مناسب","es":"Contenido sexual inapropiado","fr":"Contenu sexuel inapproprié","zh":"不当性内容","ja":"不適切な性的コンテンツ","pt":"Conteúdo sexual impróprio","ko":"부적절한 성적 콘텐츠","tr":"Uygunsuz cinsel içerik"},
  "Scam or fraud": {"ar":"احتيال أو انتحال مالي","es":"Estafa o fraude","fr":"Arnaque ou fraude","zh":"诈骗或欺诈","ja":"詐欺","pt":"Golpe ou fraude","ko":"사기 또는 금융 사기","tr":"Dolandırıcılık veya sahtekârlık"},
  "Impersonation": {"ar":"انتحال شخصية","es":"Suplantación de identidad","fr":"Usurpation d’identité","zh":"冒充他人","ja":"なりすまし","pt":"Falsidade ideológica","ko":"사칭","tr":"Kimliğe bürünme"},
  "Other": {"ar":"سبب آخر","es":"Otro","fr":"Autre","zh":"其他","ja":"その他","pt":"Outro","ko":"기타","tr":"Diğer"},
  "Additional details (optional)": {"ar":"تفاصيل إضافية (اختياري)","es":"Detalles adicionales (opcional)","fr":"Détails supplémentaires (facultatif)","zh":"补充详情（选填）","ja":"追加情報（任意）","pt":"Detalhes adicionais (opcional)","ko":"추가 세부정보(선택 사항)","tr":"Ek ayrıntılar (isteğe bağlı)"},
  "Briefly describe the issue...": {"ar":"اشرح المشكلة باختصار...","es":"Describe brevemente el problema...","fr":"Décrivez brièvement le problème...","zh":"请简要描述问题……","ja":"問題を簡潔に説明してください...","pt":"Descreva brevemente o problema...","ko":"문제를 간단히 설명하세요...","tr":"Sorunu kısaca açıklayın..."},
  "Please submit accurate reports.": {"ar":"البلاغات الكيدية قد تؤثر على المجتمع.","es":"Envía denuncias precisas.","fr":"Veuillez envoyer des signalements exacts.","zh":"请提交准确的举报。","ja":"正確な報告を送信してください。","pt":"Envie denúncias precisas.","ko":"정확한 신고를 제출해 주세요.","tr":"Lütfen doğru bildirimlerde bulunun."},
  "Submitting...": {"ar":"جارٍ الإرسال...","es":"Enviando...","fr":"Envoi...","zh":"正在提交...","ja":"送信中...","pt":"Enviando...","ko":"제출 중...","tr":"Gönderiliyor..."},
  "Submit report": {"ar":"إرسال البلاغ","es":"Enviar denuncia","fr":"Envoyer le signalement","zh":"提交举报","ja":"報告を送信","pt":"Enviar denúncia","ko":"신고 제출","tr":"Bildirimi gönder"},

  "Publish a new reel": {"ar":"نشر ريلز جديد","es":"Publicar un nuevo reel","fr":"Publier un nouveau reel","zh":"发布新 Reels","ja":"新しいリールを投稿","pt":"Publicar um novo reel","ko":"새 릴스 게시","tr":"Yeni bir Reels paylaş"},
  "Write a caption": {"ar":"اكتب وصفاً للريلز","es":"Escribe un texto para el reel","fr":"Rédigez une légende","zh":"为 Reels 添加说明","ja":"リールのキャプションを書く","pt":"Escreva uma legenda","ko":"릴스 설명 작성","tr":"Reels açıklaması yaz"},
  "Share your video... add hashtags like #fun #jordan": {"ar":"شارك فيديوك... وأضف وسوماً مثل #ضحك #الأردن","es":"Comparte tu vídeo... añade hashtags como #diversión #jordania","fr":"Partagez votre vidéo... ajoutez des hashtags comme #fun #jordanie","zh":"分享视频……添加 #有趣 #约旦 等标签","ja":"動画をシェア... #楽しい #ヨルダン などのハッシュタグを追加","pt":"Compartilhe seu vídeo... adicione hashtags como #diversão #jordania","ko":"동영상을 공유하고 #재미 #요르단 같은 해시태그를 추가하세요","tr":"Videonu paylaş... #eğlence #ürdün gibi etiketler ekle"},
  "Add # before a word to create a hashtag. Example: #fun #cars #jordan": {"ar":"أضف # قبل الكلمة لإنشاء وسم. مثال: #ضحك #سيارات #الأردن","es":"Añade # antes de una palabra para crear un hashtag. Ejemplo: #diversión #coches #jordania","fr":"Ajoutez # avant un mot pour créer un hashtag. Exemple : #fun #voitures #jordanie","zh":"在单词前添加 # 即可创建标签。例如：#有趣 #汽车 #约旦","ja":"単語の前に # を付けるとハッシュタグになります。例：#楽しい #車 #ヨルダン","pt":"Adicione # antes de uma palavra para criar uma hashtag. Exemplo: #diversão #carros #jordania","ko":"단어 앞에 #를 붙여 해시태그를 만드세요. 예: #재미 #자동차 #요르단","tr":"Hashtag oluşturmak için kelimenin önüne # ekle. Örnek: #eğlence #arabalar #ürdün"},
  "Uploading and publishing video": {"ar":"جارٍ رفع الفيديو ونشره","es":"Subiendo y publicando el vídeo","fr":"Envoi et publication de la vidéo","zh":"正在上传并发布视频","ja":"動画をアップロードして投稿中","pt":"Enviando e publicando o vídeo","ko":"동영상 업로드 및 게시 중","tr":"Video yükleniyor ve paylaşılıyor"},
  "Your video will appear in Reels and posts.": {"ar":"سيظهر الفيديو في صفحة الريلز والمنشورات.","es":"Tu vídeo aparecerá en Reels y publicaciones.","fr":"Votre vidéo apparaîtra dans Reels et les publications.","zh":"你的视频将显示在 Reels 和帖子中。","ja":"動画はリールと投稿に表示されます。","pt":"Seu vídeo aparecerá em Reels e nas publicações.","ko":"동영상이 릴스와 게시물에 표시됩니다.","tr":"Videon Reels ve gönderilerde görünecek."},
  "Publishing...": {"ar":"جارٍ النشر...","es":"Publicando...","fr":"Publication...","zh":"正在发布...","ja":"投稿中...","pt":"Publicando...","ko":"게시 중...","tr":"Paylaşılıyor..."},
  "Publish reel": {"ar":"نشر الريلز","es":"Publicar reel","fr":"Publier le reel","zh":"发布 Reels","ja":"リールを投稿","pt":"Publicar reel","ko":"릴스 게시","tr":"Reels paylaş"},

  "Video preview failed. Try an MP4 encoded with H.264.": {"ar":"تعذر تشغيل معاينة الفيديو. جرّب فيديو MP4 بترميز H.264.","es":"No se pudo reproducir la vista previa. Prueba un MP4 codificado con H.264.","fr":"Impossible de lire l’aperçu vidéo. Essayez un MP4 encodé en H.264.","zh":"视频预览播放失败。请尝试使用 H.264 编码的 MP4。","ja":"動画プレビューを再生できません。H.264でエンコードされたMP4をお試しください。","pt":"Não foi possível reproduzir a prévia. Tente um MP4 codificado em H.264.","ko":"동영상 미리보기를 재생할 수 없습니다. H.264로 인코딩된 MP4를 사용해 보세요.","tr":"Video önizlemesi oynatılamadı. H.264 kodlamalı bir MP4 deneyin."},
  "Supported audio: MP3, WAV, AAC and OGG · up to 20MB": {"ar":"الصيغ المدعومة: MP3 وWAV وAAC وOGG · حتى 20MB","es":"Audio compatible: MP3, WAV, AAC y OGG · hasta 20MB","fr":"Formats audio : MP3, WAV, AAC et OGG · jusqu’à 20 Mo","zh":"支持的音频格式：MP3、WAV、AAC 和 OGG · 最大 20MB","ja":"対応音声形式：MP3、WAV、AAC、OGG · 最大20MB","pt":"Áudio compatível: MP3, WAV, AAC e OGG · até 20MB","ko":"지원 오디오 형식: MP3, WAV, AAC, OGG · 최대 20MB","tr":"Desteklenen ses: MP3, WAV, AAC ve OGG · en fazla 20MB"},
  "Caption": {"ar":"الوصف","es":"Descripción","fr":"Légende","zh":"说明","ja":"キャプション","pt":"Legenda","ko":"캡션","tr":"Açıklama"},

  "Story progress": {"ar":"تقدم القصص","es":"Progreso de historias","fr":"Progression des stories","zh":"快拍进度","ja":"ストーリーの進行状況","pt":"Progresso dos stories","ko":"스토리 진행률","tr":"Hikâye ilerlemesi"},
  "Story options": {"ar":"خيارات القصة","es":"Opciones de historia","fr":"Options de la story","zh":"快拍选项","ja":"ストーリーのオプション","pt":"Opções do story","ko":"스토리 옵션","tr":"Hikâye seçenekleri"},
  "Delete story": {"ar":"حذف القصة","es":"Eliminar historia","fr":"Supprimer la story","zh":"删除快拍","ja":"ストーリーを削除","pt":"Excluir story","ko":"스토리 삭제","tr":"Hikâyeyi sil"},
  "Close story": {"ar":"إغلاق القصة","es":"Cerrar historia","fr":"Fermer la story","zh":"关闭快拍","ja":"ストーリーを閉じる","pt":"Fechar story","ko":"스토리 닫기","tr":"Hikâyeyi kapat"},
  "views": {"ar":"مشاهدة","es":"vistas","fr":"vues","zh":"次观看","ja":"回の閲覧","pt":"visualizações","ko":"조회","tr":"görüntüleme"},
  "Refresh viewers": {"ar":"تحديث المشاهدات","es":"Actualizar espectadores","fr":"Actualiser les spectateurs","zh":"刷新观看者","ja":"閲覧者を更新","pt":"Atualizar visualizadores","ko":"시청자 새로고침","tr":"İzleyicileri yenile"},
  "Refresh": {"ar":"تحديث","es":"Actualizar","fr":"Actualiser","zh":"刷新","ja":"更新","pt":"Atualizar","ko":"새로고침","tr":"Yenile"},
  "Previous story": {"ar":"القصة السابقة","es":"Historia anterior","fr":"Story précédente","zh":"上一条快拍","ja":"前のストーリー","pt":"Story anterior","ko":"이전 스토리","tr":"Önceki hikâye"},
  "Next story": {"ar":"القصة التالية","es":"Historia siguiente","fr":"Story suivante","zh":"下一条快拍","ja":"次のストーリー","pt":"Próximo story","ko":"다음 스토리","tr":"Sonraki hikâye"},
  "Send heart": {"ar":"إرسال قلب","es":"Enviar corazón","fr":"Envoyer un cœur","zh":"发送爱心","ja":"ハートを送信","pt":"Enviar coração","ko":"하트 보내기","tr":"Kalp gönder"},
  "Send reply": {"ar":"إرسال الرد","es":"Enviar respuesta","fr":"Envoyer la réponse","zh":"发送回复","ja":"返信を送信","pt":"Enviar resposta","ko":"답장 보내기","tr":"Yanıt gönder"},
  "Reply to story...": {"ar":"الرد على القصة...","es":"Responder a la historia...","fr":"Répondre à la story...","zh":"回复快拍...","ja":"ストーリーに返信...","pt":"Responder ao story...","ko":"스토리에 답장...","tr":"Hikâyeye yanıt ver..."},

  "Share a moment": {"ar":"شارك لحظتك","es":"Comparte un momento","fr":"Partagez un instant","zh":"分享此刻","ja":"今この瞬間をシェア","pt":"Compartilhe um momento","ko":"순간을 공유하세요","tr":"Bir anını paylaş"},
  "A photo or video that lasts 24 hours": {"ar":"صورة أو فيديو يبقى لمدة 24 ساعة","es":"Una foto o vídeo que dura 24 horas","fr":"Une photo ou vidéo visible pendant 24 heures","zh":"照片或视频将保留 24 小时","ja":"写真や動画は24時間表示されます","pt":"Uma foto ou vídeo que dura 24 horas","ko":"24시간 동안 표시되는 사진 또는 동영상","tr":"24 saat boyunca kalan fotoğraf veya video"},
  "JPG · PNG · WebP": {"ar":"JPG · PNG · WebP","es":"JPG · PNG · WebP","fr":"JPG · PNG · WebP","zh":"JPG · PNG · WebP","ja":"JPG · PNG · WebP","pt":"JPG · PNG · WebP","ko":"JPG · PNG · WebP","tr":"JPG · PNG · WebP"},
  "MP4 · WebM · MOV · up to 50MB": {"ar":"MP4 · WebM · MOV · حتى 50MB","es":"MP4 · WebM · MOV · hasta 50MB","fr":"MP4 · WebM · MOV · jusqu’à 50 Mo","zh":"MP4 · WebM · MOV · 最大 50MB","ja":"MP4 · WebM · MOV · 最大50MB","pt":"MP4 · WebM · MOV · até 50MB","ko":"MP4 · WebM · MOV · 최대 50MB","tr":"MP4 · WebM · MOV · en fazla 50MB"},
  "Drag on the image to select the crop area. Reset to start again.": {"ar":"اسحب على الصورة لتحديد الجزء الذي تريد قصّه. أعد التحديد للبدء من جديد.","es":"Arrastra sobre la imagen para seleccionar el área de recorte. Restablece para empezar de nuevo.","fr":"Faites glisser sur l’image pour sélectionner la zone à recadrer. Réinitialisez pour recommencer.","zh":"在图片上拖动以选择裁剪区域。重置即可重新开始。","ja":"画像上をドラッグして切り抜く範囲を選択します。リセットするとやり直せます。","pt":"Arraste sobre a imagem para selecionar a área de corte. Redefina para começar novamente.","ko":"이미지를 드래그해 자를 영역을 선택하세요. 재설정하면 다시 시작합니다.","tr":"Kırpma alanını seçmek için görsel üzerinde sürükleyin. Yeniden başlamak için sıfırlayın."},
  "Change photo": {"ar":"تغيير الصورة","es":"Cambiar foto","fr":"Changer la photo","zh":"更换照片","ja":"写真を変更","pt":"Alterar foto","ko":"사진 변경","tr":"Fotoğrafı değiştir"},

  "Could not load viewers.": {
    "ar": "تعذر تحميل قائمة المشاهدين.",
    "es": "No se pudieron cargar los espectadores.",
    "fr": "Impossible de charger la liste des spectateurs.",
    "zh": "无法加载观看者列表。",
    "ja": "視聴者リストを読み込めませんでした。",
    "pt": "Não foi possível carregar a lista de visualizadores.",
    "ko": "시청자 목록을 불러오지 못했습니다.",
    "tr": "İzleyici listesi yüklenemedi."
  },
  "Could not load your following list.": {
    "ar": "تعذر تحميل قائمة الأصدقاء.",
    "es": "No se pudo cargar tu lista de seguidos.",
    "fr": "Impossible de charger votre liste d’abonnements.",
    "zh": "无法加载关注列表。",
    "ja": "フォローリストを読み込めませんでした。",
    "pt": "Não foi possível carregar sua lista de seguindo.",
    "ko": "팔로잉 목록을 불러오지 못했습니다.",
    "tr": "Takip listen yüklenemedi."
  },
  "Could not load friend profiles.": {
    "ar": "تعذر تحميل بيانات الأصدقاء.",
    "es": "No se pudieron cargar los perfiles de amigos.",
    "fr": "Impossible de charger les profils des amis.",
    "zh": "无法加载好友资料。",
    "ja": "友達のプロフィールを読み込めませんでした。",
    "pt": "Não foi possível carregar os perfis dos amigos.",
    "ko": "친구 프로필을 불러오지 못했습니다.",
    "tr": "Arkadaş profilleri yüklenemedi."
  },
  "Could not load suggestions.": {
    "ar": "تعذر تحميل الاقتراحات.",
    "es": "No se pudieron cargar las sugerencias.",
    "fr": "Impossible de charger les suggestions.",
    "zh": "无法加载推荐内容。",
    "ja": "おすすめを読み込めませんでした。",
    "pt": "Não foi possível carregar as sugestões.",
    "ko": "추천 항목을 불러오지 못했습니다.",
    "tr": "Öneriler yüklenemedi."
  },
  "Could not load follow list.": {
    "ar": "تعذر تحميل قائمة المتابعة.",
    "es": "No se pudo cargar la lista de seguidos.",
    "fr": "Impossible de charger la liste des abonnements.",
    "zh": "无法加载关注名单。",
    "ja": "フォロー一覧を読み込めませんでした。",
    "pt": "Não foi possível carregar a lista de seguindo.",
    "ko": "팔로잉 목록을 불러오지 못했습니다.",
    "tr": "Takip listesi yüklenemedi."
  },
  "Could not load profiles.": {
    "ar": "تعذر تحميل الحسابات.",
    "es": "No se pudieron cargar los perfiles.",
    "fr": "Impossible de charger les profils.",
    "zh": "无法加载用户资料。",
    "ja": "プロフィールを読み込めませんでした。",
    "pt": "Não foi possível carregar os perfis.",
    "ko": "프로필을 불러오지 못했습니다.",
    "tr": "Profiller yüklenemedi."
  },
  "Could not update your blocked users.": {
    "ar": "تعذر تحديث قائمة الحظر. حاول مرة أخرى.",
    "es": "No se pudo actualizar tu lista de bloqueados. Inténtalo de nuevo.",
    "fr": "Impossible de mettre à jour vos utilisateurs bloqués. Réessayez.",
    "zh": "无法更新屏蔽用户列表，请重试。",
    "ja": "ブロックリストを更新できませんでした。もう一度お試しください。",
    "pt": "Não foi possível atualizar sua lista de bloqueados. Tente novamente.",
    "ko": "차단 사용자 목록을 업데이트하지 못했습니다. 다시 시도하세요.",
    "tr": "Engellenen kullanıcılar listen güncellenemedi. Tekrar deneyin."
  },
  "User unblocked.": {
    "ar": "تم إلغاء حظر المستخدم.",
    "es": "Se desbloqueó al usuario.",
    "fr": "Utilisateur débloqué.",
    "zh": "已取消屏蔽该用户。",
    "ja": "ユーザーのブロックを解除しました。",
    "pt": "Usuário desbloqueado.",
    "ko": "사용자 차단이 해제되었습니다.",
    "tr": "Kullanıcının engeli kaldırıldı."
  },
  "Could not update report status.": {
    "ar": "تعذر تحديث حالة البلاغ.",
    "es": "No se pudo actualizar el estado del informe.",
    "fr": "Impossible de mettre à jour le statut du signalement.",
    "zh": "无法更新举报状态。",
    "ja": "報告の状態を更新できませんでした。",
    "pt": "Não foi possível atualizar o status da denúncia.",
    "ko": "신고 상태를 업데이트하지 못했습니다.",
    "tr": "Rapor durumu güncellenemedi."
  },
  "Report status updated.": {
    "ar": "تم تحديث حالة البلاغ.",
    "es": "Estado del informe actualizado.",
    "fr": "Statut du signalement mis à jour.",
    "zh": "举报状态已更新。",
    "ja": "報告の状態を更新しました。",
    "pt": "Status da denúncia atualizado.",
    "ko": "신고 상태가 업데이트되었습니다.",
    "tr": "Rapor durumu güncellendi."
  },
  "Could not submit the report. Please try again.": {
    "ar": "تعذر إرسال البلاغ. حاول مرة أخرى.",
    "es": "No se pudo enviar el informe. Inténtalo de nuevo.",
    "fr": "Impossible d’envoyer le signalement. Réessayez.",
    "zh": "无法提交举报，请重试。",
    "ja": "報告を送信できませんでした。もう一度お試しください。",
    "pt": "Não foi possível enviar a denúncia. Tente novamente.",
    "ko": "신고를 제출하지 못했습니다. 다시 시도하세요.",
    "tr": "Rapor gönderilemedi. Tekrar deneyin."
  },
  "Your report has been submitted for review.": {
    "ar": "تم استلام بلاغك وسيتم مراجعته.",
    "es": "Hemos recibido tu informe y lo revisaremos.",
    "fr": "Votre signalement a été reçu et sera examiné.",
    "zh": "已收到你的举报，我们将进行审核。",
    "ja": "報告を受け付けました。確認いたします。",
    "pt": "Sua denúncia foi recebida e será analisada.",
    "ko": "신고가 접수되었으며 검토될 예정입니다.",
    "tr": "Raporunuz alındı ve incelenecek."
  },
  "Could not open profile.": {
    "ar": "تعذر فتح الملف الشخصي.",
    "es": "No se pudo abrir el perfil.",
    "fr": "Impossible d’ouvrir le profil.",
    "zh": "无法打开个人资料。",
    "ja": "プロフィールを開けませんでした。",
    "pt": "Não foi possível abrir o perfil.",
    "ko": "프로필을 열지 못했습니다.",
    "tr": "Profil açılamadı."
  },
  "This profile could not be found.": {
    "ar": "تعذر العثور على هذا الملف الشخصي.",
    "es": "No se encontró este perfil.",
    "fr": "Ce profil est introuvable.",
    "zh": "找不到此个人资料。",
    "ja": "このプロフィールは見つかりませんでした。",
    "pt": "Este perfil não foi encontrado.",
    "ko": "이 프로필을 찾을 수 없습니다.",
    "tr": "Bu profil bulunamadı."
  },
  "Could not update follow.": {
    "ar": "تعذر تحديث المتابعة.",
    "es": "No se pudo actualizar el seguimiento.",
    "fr": "Impossible de mettre à jour l’abonnement.",
    "zh": "无法更新关注状态。",
    "ja": "フォロー状態を更新できませんでした。",
    "pt": "Não foi possível atualizar o seguimento.",
    "ko": "팔로우 상태를 업데이트하지 못했습니다.",
    "tr": "Takip durumu güncellenemedi."
  },
  "Follow request canceled.": {
    "ar": "تم إلغاء طلب المتابعة.",
    "es": "Solicitud de seguimiento cancelada.",
    "fr": "Demande d’abonnement annulée.",
    "zh": "关注请求已取消。",
    "ja": "フォローリクエストを取り消しました。",
    "pt": "Solicitação para seguir cancelada.",
    "ko": "팔로우 요청이 취소되었습니다.",
    "tr": "Takip isteği iptal edildi."
  },
  "Follow request sent.": {
    "ar": "تم إرسال طلب المتابعة.",
    "es": "Solicitud de seguimiento enviada.",
    "fr": "Demande d’abonnement envoyée.",
    "zh": "关注请求已发送。",
    "ja": "フォローリクエストを送信しました。",
    "pt": "Solicitação para seguir enviada.",
    "ko": "팔로우 요청이 전송되었습니다.",
    "tr": "Takip isteği gönderildi."
  },
  "Could not update repost.": {
    "ar": "تعذر تحديث إعادة النشر.",
    "es": "No se pudo actualizar la republicación.",
    "fr": "Impossible de mettre à jour le repartage.",
    "zh": "无法更新转发。",
    "ja": "再投稿を更新できませんでした。",
    "pt": "Não foi possível atualizar a republicação.",
    "ko": "게시물 재공유를 업데이트하지 못했습니다.",
    "tr": "Yeniden paylaşım güncellenemedi."
  },
  "Repost removed": {
    "ar": "تم إلغاء إعادة النشر",
    "es": "Se eliminó la republicación",
    "fr": "Repartage supprimé",
    "zh": "已取消转发",
    "ja": "再投稿を取り消しました",
    "pt": "Republicação removida",
    "ko": "재공유가 취소되었습니다",
    "tr": "Yeniden paylaşım kaldırıldı"
  },
  "Post reposted": {
    "ar": "تمت إعادة النشر",
    "es": "Publicación republicada",
    "fr": "Publication repartagée",
    "zh": "帖子已转发",
    "ja": "投稿を再投稿しました",
    "pt": "Publicação republicada",
    "ko": "게시물이 재공유되었습니다",
    "tr": "Gönderi yeniden paylaşıldı"
  },
  "Switch to the primary account to revoke a linked account.": {"ar":"يجب استخدام الحساب الأساسي لإلغاء حساب فرعي.","es":"Usa la cuenta principal para revocar una cuenta vinculada.","fr":"Utilisez le compte principal pour révoquer un compte associé.","zh":"请使用主账户撤销关联账户。","ja":"連携アカウントを解除するにはメインアカウントに切り替えてください。","pt":"Use a conta principal para revogar uma conta vinculada.","ko":"연결된 계정을 해제하려면 기본 계정을 사용하세요.","tr":"Bağlı hesabı kaldırmak için ana hesabı kullanın."},
  "Linked account was not found.": {"ar":"لم يتم العثور على الحساب الفرعي.","es":"No se encontró la cuenta vinculada.","fr":"Compte associé introuvable.","zh":"未找到关联账户。","ja":"連携アカウントが見つかりません。","pt":"Conta vinculada não encontrada.","ko":"연결된 계정을 찾을 수 없습니다.","tr":"Bağlı hesap bulunamadı."},
  "Linked account revoked.": {"ar":"تم إلغاء الحساب الفرعي.","es":"Se revocó la cuenta vinculada.","fr":"Compte associé révoqué.","zh":"关联账户已解除。","ja":"連携アカウントを解除しました。","pt":"Conta vinculada revogada.","ko":"연결된 계정이 해제되었습니다.","tr":"Bağlı hesap kaldırıldı."},
  "Could not revoke the linked account.": {"ar":"تعذر إلغاء الحساب الفرعي.","es":"No se pudo revocar la cuenta vinculada.","fr":"Impossible de révoquer le compte associé.","zh":"无法解除关联账户。","ja":"連携アカウントを解除できませんでした。","pt":"Não foi possível revogar a conta vinculada.","ko":"연결된 계정을 해제하지 못했습니다.","tr":"Bağlı hesap kaldırılamadı."},
  "Switch to your primary account to add a linked account.": {"ar":"ارجع إلى الحساب الأساسي لإضافة حساب فرعي.","es":"Cambia a tu cuenta principal para añadir una cuenta vinculada.","fr":"Revenez à votre compte principal pour ajouter un compte associé.","zh":"请切换到主账户以添加关联账户。","ja":"連携アカウントを追加するにはメインアカウントに切り替えてください。","pt":"Mude para sua conta principal para adicionar uma conta vinculada.","ko":"연결된 계정을 추가하려면 기본 계정으로 전환하세요.","tr":"Bağlı hesap eklemek için ana hesabınıza geçin."},
  "Username must be 3–24 characters using letters, numbers or underscores.": {"ar":"اسم المستخدم يجب أن يكون من 3 إلى 24 حرفاً أو رقماً أو _.","es":"El nombre de usuario debe tener entre 3 y 24 caracteres y usar letras, números o guiones bajos.","fr":"Le nom d’utilisateur doit contenir de 3 à 24 caractères : lettres, chiffres ou traits de soulignement.","zh":"用户名必须为 3 至 24 个字符，只能包含字母、数字或下划线。","ja":"ユーザー名は3～24文字で、英字、数字、アンダースコアのみ使用できます。","pt":"O nome de usuário deve ter de 3 a 24 caracteres, usando letras, números ou sublinhados.","ko":"사용자 이름은 영문자, 숫자 또는 밑줄을 사용해 3~24자로 입력해야 합니다.","tr":"Kullanıcı adı harf, rakam veya alt çizgi kullanılarak 3–24 karakter olmalıdır."},
  "Display name must be 1–40 characters.": {"ar":"الاسم الظاهر يجب ألا يتجاوز 40 حرفاً.","es":"El nombre visible debe tener entre 1 y 40 caracteres.","fr":"Le nom affiché doit comporter de 1 à 40 caractères.","zh":"显示名称必须为 1 至 40 个字符。","ja":"表示名は1～40文字で入力してください。","pt":"O nome de exibição deve ter de 1 a 40 caracteres.","ko":"표시 이름은 1~40자여야 합니다.","tr":"Görünen ad 1–40 karakter olmalıdır."},
  "Open LIVORA in Pi Browser to verify ownership.": {"ar":"افتح LIVORA من متصفح Pi للتحقق من الملكية.","es":"Abre LIVORA en Pi Browser para verificar la titularidad.","fr":"Ouvrez LIVORA dans Pi Browser pour vérifier la propriété.","zh":"请在 Pi Browser 中打开 LIVORA 以验证所有权。","ja":"所有権を確認するには、Pi BrowserでLIVORAを開いてください。","pt":"Abra o LIVORA no Pi Browser para verificar a titularidade.","ko":"소유권을 확인하려면 Pi Browser에서 LIVORA를 여세요.","tr":"Sahipliği doğrulamak için LIVORA'yı Pi Browser'da açın."},
  "Account created, but the avatar could not be uploaded. You can add it later.": {"ar":"تم إنشاء الحساب، لكن تعذر رفع الصورة. يمكنك إضافتها لاحقاً.","es":"La cuenta se creó, pero no se pudo subir la foto. Puedes añadirla más tarde.","fr":"Le compte a été créé, mais la photo n’a pas pu être téléversée. Vous pourrez l’ajouter plus tard.","zh":"账户已创建，但头像上传失败。你可以稍后添加。","ja":"アカウントを作成しましたが、プロフィール画像をアップロードできませんでした。後で追加できます。","pt":"A conta foi criada, mas não foi possível enviar a foto. Você pode adicioná-la depois.","ko":"계정이 생성되었지만 프로필 사진을 업로드하지 못했습니다. 나중에 추가할 수 있습니다.","tr":"Hesap oluşturuldu ancak profil fotoğrafı yüklenemedi. Daha sonra ekleyebilirsiniz."},
  "Linked account created and signed in.": {"ar":"تم إنشاء الحساب الفرعي وتسجيل الدخول إليه.","es":"La cuenta vinculada se creó y se inició sesión.","fr":"Compte associé créé et connecté.","zh":"关联账户已创建并登录。","ja":"連携アカウントを作成し、ログインしました。","pt":"Conta vinculada criada e conectada.","ko":"연결된 계정이 생성되고 로그인되었습니다.","tr":"Bağlı hesap oluşturuldu ve oturum açıldı."},
  "Could not create the linked account.": {"ar":"تعذر إنشاء الحساب الفرعي.","es":"No se pudo crear la cuenta vinculada.","fr":"Impossible de créer le compte associé.","zh":"无法创建关联账户。","ja":"連携アカウントを作成できませんでした。","pt":"Não foi possível criar a conta vinculada.","ko":"연결된 계정을 만들지 못했습니다.","tr":"Bağlı hesap oluşturulamadı."},
  "This account has a pending deletion request. Cancel it to restore access.": {"ar":"هذا الحساب لديه طلب حذف معلّق. يمكنك إلغاء الطلب لاستعادته.","es":"Esta cuenta tiene una solicitud de eliminación pendiente. Cancélala para recuperar el acceso.","fr":"Ce compte fait l’objet d’une demande de suppression en attente. Annulez-la pour rétablir l’accès.","zh":"此账户有待处理的删除请求。取消该请求即可恢复访问。","ja":"このアカウントには削除リクエストが保留中です。アクセスを復元するにはリクエストをキャンセルしてください。","pt":"Esta conta tem uma solicitação de exclusão pendente. Cancele-a para restaurar o acesso.","ko":"이 계정에는 삭제 요청이 대기 중입니다. 액세스를 복원하려면 요청을 취소하세요.","tr":"Bu hesap için bekleyen bir silme isteği var. Erişimi geri yüklemek için isteği iptal edin."},
  "Sign in first to add a story.": {"ar":"سجّل الدخول أولاً لإضافة قصة.","es":"Inicia sesión para añadir una historia.","fr":"Connectez-vous pour ajouter une story.","zh":"请先登录以添加快拍。","ja":"ストーリーを追加するにはログインしてください。","pt":"Entre para adicionar um story.","ko":"스토리를 추가하려면 먼저 로그인하세요.","tr":"Hikâye eklemek için önce giriş yapın."},
  "This video is unavailable.": {"ar":"ملف الفيديو غير متاح حالياً.","es":"Este vídeo no está disponible.","fr":"Cette vidéo est indisponible.","zh":"此视频目前不可用。","ja":"この動画は現在利用できません。","pt":"Este vídeo não está disponível no momento.","ko":"이 동영상은 현재 사용할 수 없습니다.","tr":"Bu video şu anda kullanılamıyor."},
  "Preparing video for your story...": {"ar":"جارٍ تجهيز الفيديو للقصة...","es":"Preparando el vídeo para tu historia...","fr":"Préparation de la vidéo pour votre story...","zh":"正在为快拍准备视频...","ja":"ストーリー用の動画を準備しています...","pt":"Preparando o vídeo para seu story...","ko":"스토리에 사용할 동영상을 준비하는 중...","tr":"Hikâyeniz için video hazırlanıyor..."},
  "Video exceeds the 50MB story limit.": {"ar":"حجم الفيديو يتجاوز الحد المسموح للقصة (50MB).","es":"El vídeo supera el límite de 50 MB para historias.","fr":"La vidéo dépasse la limite de 50 Mo pour les stories.","zh":"视频超过快拍的 50MB 大小限制。","ja":"動画がストーリーの50MB制限を超えています。","pt":"O vídeo excede o limite de 50 MB para stories.","ko":"동영상이 스토리 용량 제한(50MB)을 초과합니다.","tr":"Video, hikâye için 50 MB sınırını aşıyor."},
  "Could not prepare this video for your story. Check your connection and try again.": {"ar":"تعذر تجهيز الفيديو للقصة. تحقق من اتصالك وحاول مجدداً.","es":"No se pudo preparar el vídeo para tu historia. Comprueba tu conexión e inténtalo de nuevo.","fr":"Impossible de préparer cette vidéo pour votre story. Vérifiez votre connexion et réessayez.","zh":"无法为快拍准备此视频。请检查网络连接后重试。","ja":"ストーリー用の動画を準備できませんでした。接続を確認して再試行してください。","pt":"Não foi possível preparar este vídeo para seu story. Verifique a conexão e tente novamente.","ko":"스토리용 동영상을 준비하지 못했습니다. 연결을 확인하고 다시 시도하세요.","tr":"Bu video hikâyeniz için hazırlanamadı. Bağlantınızı kontrol edip tekrar deneyin."},
  "Sign in with Pi to add a story.": {"ar":"سجّل الدخول عبر Pi لإضافة قصة.","es":"Inicia sesión con Pi para añadir una historia.","fr":"Connectez-vous avec Pi pour ajouter une story.","zh":"请使用 Pi 登录以添加快拍。","ja":"ストーリーを追加するにはPiでログインしてください。","pt":"Entre com Pi para adicionar um story.","ko":"스토리를 추가하려면 Pi로 로그인하세요.","tr":"Hikâye eklemek için Pi ile giriş yapın."},
  "Your story is live for 24 hours.": {"ar":"تم نشر قصتك لمدة 24 ساعة.","es":"Tu historia estará disponible durante 24 horas.","fr":"Votre story est publiée pendant 24 heures.","zh":"你的快拍已发布，将保留 24 小时。","ja":"ストーリーを公開しました。24時間表示されます。","pt":"Seu story ficará disponível por 24 horas.","ko":"스토리가 24시간 동안 게시됩니다.","tr":"Hikâyeniz 24 saat boyunca yayında."},
  "Delete story?": {"ar":"حذف القصة؟","es":"¿Eliminar historia?","fr":"Supprimer la story ?","zh":"删除快拍？","ja":"ストーリーを削除しますか？","pt":"Excluir story?","ko":"스토리를 삭제할까요?","tr":"Hikâye silinsin mi?"},
  "This story will be permanently deleted and can no longer be viewed. This action cannot be undone.": {"ar":"سيتم حذف هذه القصة نهائياً، ولن يتمكن متابعوك من مشاهدتها بعد ذلك. لا يمكن التراجع عن هذا الإجراء.","es":"Esta historia se eliminará permanentemente y tus seguidores ya no podrán verla. Esta acción no se puede deshacer.","fr":"Cette story sera définitivement supprimée et ne pourra plus être vue. Cette action est irréversible.","zh":"此快拍将被永久删除，关注者将无法再查看。此操作无法撤销。","ja":"このストーリーは完全に削除され、フォロワーは閲覧できなくなります。この操作は取り消せません。","pt":"Este story será excluído permanentemente e não poderá mais ser visto. Esta ação não pode ser desfeita.","ko":"이 스토리는 영구 삭제되며 팔로워가 더 이상 볼 수 없습니다. 이 작업은 되돌릴 수 없습니다.","tr":"Bu hikâye kalıcı olarak silinecek ve takipçileriniz artık görüntüleyemeyecek. Bu işlem geri alınamaz."},
  "Story deleted successfully.": {"ar":"تم حذف القصة بنجاح.","es":"Historia eliminada correctamente.","fr":"Story supprimée avec succès.","zh":"快拍已成功删除。","ja":"ストーリーを削除しました。","pt":"Story excluído com sucesso.","ko":"스토리가 삭제되었습니다.","tr":"Hikâye başarıyla silindi."},
  "Could not delete story. Check delete permissions and try again.": {"ar":"تعذر حذف القصة. تحقق من صلاحيات الحذف وحاول مرة أخرى.","es":"No se pudo eliminar la historia. Comprueba los permisos e inténtalo de nuevo.","fr":"Impossible de supprimer la story. Vérifiez les autorisations et réessayez.","zh":"无法删除快拍。请检查删除权限后重试。","ja":"ストーリーを削除できませんでした。削除権限を確認して再試行してください。","pt":"Não foi possível excluir o story. Verifique as permissões e tente novamente.","ko":"스토리를 삭제하지 못했습니다. 삭제 권한을 확인하고 다시 시도하세요.","tr":"Hikâye silinemedi. Silme izinlerini kontrol edip tekrar deneyin."},
  "Reel size must be 50MB or less.": {"ar":"حجم الريلز يجب ألا يتجاوز 50MB.","es":"El reel no debe superar los 50 MB.","fr":"La taille du Reel ne doit pas dépasser 50 Mo.","zh":"Reel 大小不得超过 50MB。","ja":"リールのサイズは50MB以下にしてください。","pt":"O Reel deve ter no máximo 50 MB.","ko":"릴스 크기는 50MB 이하여야 합니다.","tr":"Reel boyutu 50 MB veya daha az olmalıdır."},
  "Your reel is live! 💚": {"ar":"تم نشر الريلز بنجاح! 💚","es":"¡Tu reel ya está publicado! 💚","fr":"Votre Reel est en ligne ! 💚","zh":"你的 Reel 已成功发布！💚","ja":"リールを公開しました！💚","pt":"Seu Reel já está no ar! 💚","ko":"릴스가 게시되었습니다! 💚","tr":"Reel'iniz yayında! 💚"},
  "Could not update collaboration invitation.": {"ar":"تعذر تحديث دعوة المنشور.","es":"No se pudo actualizar la invitación de colaboración.","fr":"Impossible de mettre à jour l’invitation de collaboration.","zh":"无法更新协作邀请。","ja":"コラボレーションへの招待を更新できませんでした。","pt":"Não foi possível atualizar o convite de colaboração.","ko":"공동 작업 초대를 업데이트하지 못했습니다.","tr":"İş birliği daveti güncellenemedi."},
  "Accepted! The post will appear on your profile.": {"ar":"وافقت! سيظهر المنشور في ملفك الشخصي.","es":"¡Aceptaste! La publicación aparecerá en tu perfil.","fr":"Accepté ! La publication apparaîtra sur votre profil.","zh":"已接受！帖子将显示在你的个人资料中。","ja":"承認しました！投稿がプロフィールに表示されます。","pt":"Aceito! A publicação aparecerá no seu perfil.","ko":"수락했습니다! 게시물이 프로필에 표시됩니다.","tr":"Kabul edildi! Gönderi profilinizde görünecek."},
  "Invitation declined.": {"ar":"تم رفض الدعوة.","es":"Invitación rechazada.","fr":"Invitation refusée.","zh":"邀请已拒绝。","ja":"招待を辞退しました。","pt":"Convite recusado.","ko":"초대를 거절했습니다.","tr":"Davet reddedildi."},
  "Comments are available for saved posts only.": {"ar":"التعليقات متاحة للمنشورات المحفوظة فقط.","es":"Los comentarios solo están disponibles para publicaciones guardadas.","fr":"Les commentaires sont disponibles uniquement pour les publications enregistrées.","zh":"只有已保存的帖子可以评论。","ja":"コメントできるのは保存済みの投稿のみです。","pt":"Os comentários estão disponíveis apenas para publicações salvas.","ko":"저장된 게시물에만 댓글을 작성할 수 있습니다.","tr":"Yorumlar yalnızca kaydedilmiş gönderilerde kullanılabilir."},
  "Could not load comment likes.": {"ar":"تعذر تحميل إعجابات التعليقات.","es":"No se pudieron cargar los Me gusta de los comentarios.","fr":"Impossible de charger les mentions J’aime des commentaires.","zh":"无法加载评论点赞。","ja":"コメントへの「いいね」を読み込めませんでした。","pt":"Não foi possível carregar as curtidas dos comentários.","ko":"댓글 좋아요를 불러오지 못했습니다.","tr":"Yorum beğenileri yüklenemedi."},
  "Sign in to comment on posts.": {"ar":"سجّل الدخول للتعليق على المنشورات.","es":"Inicia sesión para comentar las publicaciones.","fr":"Connectez-vous pour commenter les publications.","zh":"请登录后评论帖子。","ja":"投稿にコメントするにはログインしてください。","pt":"Entre para comentar publicações.","ko":"게시물에 댓글을 달려면 로그인하세요.","tr":"Gönderilere yorum yapmak için giriş yapın."},
  "Could not add comment.": {"ar":"تعذر إضافة التعليق.","es":"No se pudo añadir el comentario.","fr":"Impossible d’ajouter le commentaire.","zh":"无法添加评论。","ja":"コメントを追加できませんでした。","pt":"Não foi possível adicionar o comentário.","ko":"댓글을 추가하지 못했습니다.","tr":"Yorum eklenemedi."},
  "Comment added": {"ar":"تم إضافة تعليقك","es":"Se añadió tu comentario","fr":"Commentaire ajouté","zh":"评论已添加","ja":"コメントを追加しました","pt":"Comentário adicionado","ko":"댓글이 추가되었습니다","tr":"Yorum eklendi"},
  "Sign in to reply to comments.": {"ar":"سجّل الدخول للرد على التعليقات.","es":"Inicia sesión para responder a los comentarios.","fr":"Connectez-vous pour répondre aux commentaires.","zh":"请登录后回复评论。","ja":"コメントに返信するにはログインしてください。","pt":"Entre para responder aos comentários.","ko":"댓글에 답글을 달려면 로그인하세요.","tr":"Yorumlara yanıt vermek için giriş yapın."},
  "Could not send reply. Please try again.": {"ar":"تعذر إرسال الرد. حاول مرة أخرى.","es":"No se pudo enviar la respuesta. Inténtalo de nuevo.","fr":"Impossible d’envoyer la réponse. Réessayez.","zh":"无法发送回复，请重试。","ja":"返信を送信できませんでした。もう一度お試しください。","pt":"Não foi possível enviar a resposta. Tente novamente.","ko":"답글을 보내지 못했습니다. 다시 시도하세요.","tr":"Yanıt gönderilemedi. Tekrar deneyin."},
  "Your reply was sent.": {"ar":"تم إرسال ردك.","es":"Tu respuesta se envió.","fr":"Votre réponse a été envoyée.","zh":"你的回复已发送。","ja":"返信を送信しました。","pt":"Sua resposta foi enviada.","ko":"답글이 전송되었습니다.","tr":"Yanıtınız gönderildi."},
  "This comment cannot be liked yet.": {"ar":"لا يمكن حفظ إعجاب هذا التعليق.","es":"Este comentario aún no se puede marcar con Me gusta.","fr":"Ce commentaire ne peut pas encore recevoir de mention J’aime.","zh":"暂时无法点赞此评论。","ja":"このコメントにはまだ「いいね」できません。","pt":"Ainda não é possível curtir este comentário.","ko":"이 댓글에는 아직 좋아요를 누를 수 없습니다.","tr":"Bu yorum henüz beğenilemiyor."},
  "Could not save comment like. Please try again.": {"ar":"تعذر حفظ إعجاب التعليق. حاول مرة أخرى.","es":"No se pudo guardar el Me gusta del comentario. Inténtalo de nuevo.","fr":"Impossible d’enregistrer le J’aime du commentaire. Réessayez.","zh":"无法保存评论点赞，请重试。","ja":"コメントへの「いいね」を保存できませんでした。もう一度お試しください。","pt":"Não foi possível salvar a curtida do comentário. Tente novamente.","ko":"댓글 좋아요를 저장하지 못했습니다. 다시 시도하세요.","tr":"Yorum beğenisi kaydedilemedi. Tekrar deneyin."},

  "Could not load conversations.": {
    "es": "No se pudieron cargar las conversaciones.",
    "fr": "Impossible de charger les conversations.",
    "zh": "无法加载对话。",
    "ja": "会話を読み込めませんでした。",
    "pt": "Não foi possível carregar as conversas.",
    "ko": "대화를 불러오지 못했습니다.",
    "tr": "Sohbetler yüklenemedi."
  },
  "Could not save chat setting.": {
    "es": "No se pudo guardar la configuración del chat.",
    "fr": "Impossible d’enregistrer les paramètres de discussion.",
    "zh": "无法保存聊天设置。",
    "ja": "チャット設定を保存できませんでした。",
    "pt": "Não foi possível salvar a configuração do chat.",
    "ko": "채팅 설정을 저장하지 못했습니다.",
    "tr": "Sohbet ayarı kaydedilemedi."
  },
  "Could not delete the conversation. Please try again.": {
    "es": "No se pudo eliminar la conversación. Inténtalo de nuevo.",
    "fr": "Impossible de supprimer la conversation. Réessayez.",
    "zh": "无法删除对话，请重试。",
    "ja": "会話を削除できませんでした。もう一度お試しください。",
    "pt": "Não foi possível excluir a conversa. Tente novamente.",
    "ko": "대화를 삭제하지 못했습니다. 다시 시도하세요.",
    "tr": "Sohbet silinemedi. Tekrar deneyin."
  },
  "Maximum file size is 25 MB.": {
    "es": "El tamaño máximo del archivo es de 25 MB.",
    "fr": "La taille maximale du fichier est de 25 Mo.",
    "zh": "文件最大为 25 MB。",
    "ja": "ファイルの最大サイズは25 MBです。",
    "pt": "O tamanho máximo do arquivo é 25 MB.",
    "ko": "파일 크기는 최대 25MB입니다.",
    "tr": "Maksimum dosya boyutu 25 MB."
  },
  "Attachment sent.": {
    "es": "Adjunto enviado.",
    "fr": "Pièce jointe envoyée.",
    "zh": "附件已发送。",
    "ja": "添付ファイルを送信しました。",
    "pt": "Anexo enviado.",
    "ko": "첨부 파일을 보냈습니다.",
    "tr": "Ek gönderildi."
  },
  "Could not send attachment. Your file is still selected; please try again.": {
    "es": "No se pudo enviar el archivo adjunto. El archivo sigue seleccionado; inténtalo de nuevo.",
    "fr": "Impossible d’envoyer la pièce jointe. Votre fichier est toujours sélectionné ; réessayez.",
    "zh": "无法发送附件。文件仍处于选中状态，请重试。",
    "ja": "添付ファイルを送信できませんでした。ファイルは選択されたままです。もう一度お試しください。",
    "pt": "Não foi possível enviar o anexo. Seu arquivo continua selecionado; tente novamente.",
    "ko": "첨부 파일을 보내지 못했습니다. 파일은 선택된 상태입니다. 다시 시도하세요.",
    "tr": "Ek gönderilemedi. Dosyanız hâlâ seçili; tekrar deneyin."
  },
  "Audio recording is not supported in this browser.": {
    "es": "Este navegador no admite la grabación de audio.",
    "fr": "L’enregistrement audio n’est pas pris en charge dans ce navigateur.",
    "zh": "此浏览器不支持录音。",
    "ja": "このブラウザーは音声録音に対応していません。",
    "pt": "Este navegador não oferece suporte à gravação de áudio.",
    "ko": "이 브라우저는 오디오 녹음을 지원하지 않습니다.",
    "tr": "Bu tarayıcı ses kaydını desteklemiyor."
  },
  "Allow microphone access to record a voice message.": {
    "es": "Permite el acceso al micrófono para grabar un mensaje de voz.",
    "fr": "Autorisez l’accès au microphone pour enregistrer un message vocal.",
    "zh": "请允许使用麦克风以录制语音消息。",
    "ja": "音声メッセージを録音するには、マイクへのアクセスを許可してください。",
    "pt": "Permita o acesso ao microfone para gravar uma mensagem de voz.",
    "ko": "음성 메시지를 녹음하려면 마이크 액세스를 허용하세요.",
    "tr": "Sesli mesaj kaydetmek için mikrofon erişimine izin verin."
  },
  "Message edited.": {
    "es": "Mensaje editado.",
    "fr": "Message modifié.",
    "zh": "消息已编辑。",
    "ja": "メッセージを編集しました。",
    "pt": "Mensagem editada.",
    "ko": "메시지가 수정되었습니다.",
    "tr": "Mesaj düzenlendi."
  },
  "Could not edit the message. Please try again.": {
    "es": "No se pudo editar el mensaje. Inténtalo de nuevo.",
    "fr": "Impossible de modifier le message. Réessayez.",
    "zh": "无法编辑消息，请重试。",
    "ja": "メッセージを編集できませんでした。もう一度お試しください。",
    "pt": "Não foi possível editar a mensagem. Tente novamente.",
    "ko": "메시지를 수정하지 못했습니다. 다시 시도하세요.",
    "tr": "Mesaj düzenlenemedi. Tekrar deneyin."
  },
  "Could not delete the message. Please try again.": {
    "es": "No se pudo eliminar el mensaje. Inténtalo de nuevo.",
    "fr": "Impossible de supprimer le message. Réessayez.",
    "zh": "无法删除消息，请重试。",
    "ja": "メッセージを削除できませんでした。もう一度お試しください。",
    "pt": "Não foi possível excluir a mensagem. Tente novamente.",
    "ko": "메시지를 삭제하지 못했습니다. 다시 시도하세요.",
    "tr": "Mesaj silinemedi. Tekrar deneyin."
  },
  "You can only delete your own messages for everyone.": {
    "es": "Solo puedes eliminar para todos tus propios mensajes.",
    "fr": "Vous ne pouvez supprimer pour tout le monde que vos propres messages.",
    "zh": "你只能为所有人删除自己发送的消息。",
    "ja": "全員に対して削除できるのは自分のメッセージのみです。",
    "pt": "Você só pode excluir para todos as suas próprias mensagens.",
    "ko": "모두에게 삭제할 수 있는 것은 본인이 보낸 메시지뿐입니다.",
    "tr": "Herkes için yalnızca kendi mesajlarınızı silebilirsiniz."
  },
  "Could not delete selected messages. Please try again.": {
    "es": "No se pudieron eliminar los mensajes seleccionados. Inténtalo de nuevo.",
    "fr": "Impossible de supprimer les messages sélectionnés. Réessayez.",
    "zh": "无法删除所选消息，请重试。",
    "ja": "選択したメッセージを削除できませんでした。もう一度お試しください。",
    "pt": "Não foi possível excluir as mensagens selecionadas. Tente novamente.",
    "ko": "선택한 메시지를 삭제하지 못했습니다. 다시 시도하세요.",
    "tr": "Seçili mesajlar silinemedi. Tekrar deneyin."
  },
  "Could not search users.": {
    "es": "No se pudo buscar usuarios.",
    "fr": "Impossible de rechercher des utilisateurs.",
    "zh": "无法搜索用户。",
    "ja": "ユーザーを検索できませんでした。",
    "pt": "Não foi possível pesquisar usuários.",
    "ko": "사용자를 검색하지 못했습니다.",
    "tr": "Kullanıcılar aranamadı."
  },
  "Could not open conversation.": {
    "es": "No se pudo abrir la conversación.",
    "fr": "Impossible d’ouvrir la conversation.",
    "zh": "无法打开对话。",
    "ja": "会話を開けませんでした。",
    "pt": "Não foi possível abrir a conversa.",
    "ko": "대화를 열지 못했습니다.",
    "tr": "Sohbet açılamadı."
  },
  "A new conversation cannot be started because of blocking settings.": {
    "es": "No se puede iniciar una nueva conversación debido a la configuración de bloqueo.",
    "fr": "Impossible de démarrer une nouvelle conversation en raison des paramètres de blocage.",
    "zh": "由于屏蔽设置，无法开始新对话。",
    "ja": "ブロック設定により、新しい会話を開始できません。",
    "pt": "Não é possível iniciar uma nova conversa devido às configurações de bloqueio.",
    "ko": "차단 설정으로 인해 새 대화를 시작할 수 없습니다.",
    "tr": "Engelleme ayarları nedeniyle yeni bir sohbet başlatılamaz."
  },
  "Could not create conversation.": {
    "es": "No se pudo crear la conversación.",
    "fr": "Impossible de créer la conversation.",
    "zh": "无法创建对话。",
    "ja": "会話を作成できませんでした。",
    "pt": "Não foi possível criar a conversa.",
    "ko": "대화를 만들지 못했습니다.",
    "tr": "Sohbet oluşturulamadı."
  },

  "Story like": {
    "es": "Me gusta en tu historia",
    "fr": "J’aime sur votre story",
    "zh": "赞了你的快拍",
    "ja": "ストーリーに「いいね」しました",
    "pt": "Curtiu seu story",
    "ko": "스토리에 좋아요를 눌렀습니다",
    "tr": "Hikâyeni beğendi"
  },
  "New message": {
    "es": "Mensaje nuevo",
    "fr": "Nouveau message",
    "zh": "新消息",
    "ja": "新しいメッセージ",
    "pt": "Nova mensagem",
    "ko": "새 메시지",
    "tr": "Yeni mesaj"
  },
  "Comment liked": {
    "es": "Le gustó tu comentario",
    "fr": "A aimé votre commentaire",
    "zh": "赞了你的评论",
    "ja": "コメントに「いいね」しました",
    "pt": "Curtiu seu comentário",
    "ko": "댓글을 좋아합니다",
    "tr": "Yorumunu beğendi"
  },
  "New comment": {
    "es": "Comentario nuevo",
    "fr": "Nouveau commentaire",
    "zh": "新评论",
    "ja": "新しいコメント",
    "pt": "Novo comentário",
    "ko": "새 댓글",
    "tr": "Yeni yorum"
  },
  "Post liked": {
    "es": "Le gustó tu publicación",
    "fr": "A aimé votre publication",
    "zh": "赞了你的帖子",
    "ja": "投稿に「いいね」しました",
    "pt": "Curtiu sua publicação",
    "ko": "게시물을 좋아합니다",
    "tr": "Gönderini beğendi"
  },
  "liked your story ❤️": {
    "es": "le gustó tu historia ❤️",
    "fr": "a aimé votre story ❤️",
    "zh": "赞了你的快拍 ❤️",
    "ja": "あなたのストーリーに「いいね」しました ❤️",
    "pt": "curtiu seu story ❤️",
    "ko": "회원님의 스토리를 좋아합니다 ❤️",
    "tr": "hikâyeni beğendi ❤️"
  },
  "commented on one of your posts": {
    "es": "comentó una de tus publicaciones",
    "fr": "a commenté l’une de vos publications",
    "zh": "评论了你的一个帖子",
    "ja": "あなたの投稿にコメントしました",
    "pt": "comentou uma de suas publicações",
    "ko": "회원님의 게시물에 댓글을 남겼습니다",
    "tr": "gönderilerinden birine yorum yaptı"
  },
  "liked your comment": {
    "es": "le gustó tu comentario",
    "fr": "a aimé votre commentaire",
    "zh": "赞了你的评论",
    "ja": "あなたのコメントに「いいね」しました",
    "pt": "curtiu seu comentário",
    "ko": "회원님의 댓글을 좋아합니다",
    "tr": "yorumunu beğendi"
  },
  "liked one of your posts": {
    "es": "le gustó una de tus publicaciones",
    "fr": "a aimé l’une de vos publications",
    "zh": "赞了你的一个帖子",
    "ja": "あなたの投稿に「いいね」しました",
    "pt": "curtiu uma de suas publicações",
    "ko": "회원님의 게시물을 좋아합니다",
    "tr": "gönderilerinden birini beğendi"
  },
  "sent you a new message": {
    "es": "te envió un mensaje nuevo",
    "fr": "vous a envoyé un nouveau message",
    "zh": "给你发送了一条新消息",
    "ja": "新しいメッセージを送信しました",
    "pt": "enviou uma nova mensagem para você",
    "ko": "새 메시지를 보냈습니다",
    "tr": "sana yeni bir mesaj gönderdi"
  },

  "Could not save your reaction.": {
    "es": "No se pudo guardar tu reacción. Inténtalo de nuevo.",
    "fr": "Impossible d’enregistrer votre réaction. Réessayez.",
    "zh": "无法保存你的互动，请重试。",
    "ja": "リアクションを保存できませんでした。もう一度お試しください。",
    "pt": "Não foi possível salvar sua reação. Tente novamente.",
    "ko": "반응을 저장하지 못했습니다. 다시 시도하세요.",
    "tr": "Tepkiniz kaydedilemedi. Tekrar deneyin."
  },
  "Could not repost. Please try again.": {
    "es": "No se pudo republicar. Inténtalo de nuevo.",
    "fr": "Impossible de repartager. Réessayez.",
    "zh": "无法转发，请重试。",
    "ja": "再投稿できませんでした。もう一度お試しください。",
    "pt": "Não foi possível republicar. Tente novamente.",
    "ko": "게시물을 다시 공유하지 못했습니다. 다시 시도하세요.",
    "tr": "Yeniden paylaşılamadı. Tekrar deneyin."
  },
  "Could not delete the post. Please try again.": {
    "es": "No se pudo eliminar la publicación. Inténtalo de nuevo.",
    "fr": "Impossible de supprimer la publication. Réessayez.",
    "zh": "无法删除帖子，请重试。",
    "ja": "投稿を削除できませんでした。もう一度お試しください。",
    "pt": "Não foi possível excluir a publicação. Tente novamente.",
    "ko": "게시물을 삭제하지 못했습니다. 다시 시도하세요.",
    "tr": "Gönderi silinemedi. Tekrar deneyin."
  },
  "Post deleted successfully.": {
    "es": "Publicación eliminada correctamente.",
    "fr": "Publication supprimée avec succès.",
    "zh": "帖子已成功删除。",
    "ja": "投稿を削除しました。",
    "pt": "Publicação excluída com sucesso.",
    "ko": "게시물이 삭제되었습니다.",
    "tr": "Gönderi başarıyla silindi."
  },
  "Could not edit the comment.": {
    "es": "No se pudo editar el comentario.",
    "fr": "Impossible de modifier le commentaire.",
    "zh": "无法编辑评论。",
    "ja": "コメントを編集できませんでした。",
    "pt": "Não foi possível editar o comentário.",
    "ko": "댓글을 수정하지 못했습니다.",
    "tr": "Yorum düzenlenemedi."
  },
  "Comment updated.": {
    "es": "Comentario actualizado.",
    "fr": "Commentaire mis à jour.",
    "zh": "评论已更新。",
    "ja": "コメントを更新しました。",
    "pt": "Comentário atualizado.",
    "ko": "댓글이 수정되었습니다.",
    "tr": "Yorum güncellendi."
  },
  "Could not delete the comment. Please try again.": {
    "es": "No se pudo eliminar el comentario. Inténtalo de nuevo.",
    "fr": "Impossible de supprimer le commentaire. Réessayez.",
    "zh": "无法删除评论，请重试。",
    "ja": "コメントを削除できませんでした。もう一度お試しください。",
    "pt": "Não foi possível excluir o comentário. Tente novamente.",
    "ko": "댓글을 삭제하지 못했습니다. 다시 시도하세요.",
    "tr": "Yorum silinemedi. Tekrar deneyin."
  },
  "Comment deleted successfully.": {
    "es": "Comentario eliminado correctamente.",
    "fr": "Commentaire supprimé avec succès.",
    "zh": "评论已成功删除。",
    "ja": "コメントを削除しました。",
    "pt": "Comentário excluído com sucesso.",
    "ko": "댓글이 삭제되었습니다.",
    "tr": "Yorum başarıyla silindi."
  },
  "Could not pin the comment. Please try again.": {
    "es": "No se pudo fijar el comentario. Inténtalo de nuevo.",
    "fr": "Impossible d’épingler le commentaire. Réessayez.",
    "zh": "无法置顶评论，请重试。",
    "ja": "コメントを固定できませんでした。もう一度お試しください。",
    "pt": "Não foi possível fixar o comentário. Tente novamente.",
    "ko": "댓글을 고정하지 못했습니다. 다시 시도하세요.",
    "tr": "Yorum sabitlenemedi. Tekrar deneyin."
  },
  "Comment pinned.": {
    "es": "Comentario fijado.",
    "fr": "Commentaire épinglé.",
    "zh": "评论已置顶。",
    "ja": "コメントを固定しました。",
    "pt": "Comentário fixado.",
    "ko": "댓글이 고정되었습니다.",
    "tr": "Yorum sabitlendi."
  },
  "Comment unpinned.": {
    "es": "Comentario desfijado.",
    "fr": "Commentaire désépinglé.",
    "zh": "已取消置顶评论。",
    "ja": "コメントの固定を解除しました。",
    "pt": "Comentário desafixado.",
    "ko": "댓글 고정이 해제되었습니다.",
    "tr": "Yorumun sabitlemesi kaldırıldı."
  },
  "Could not download this Reel. Please refresh and try again.": {
    "es": "No se pudo descargar este Reel. Actualiza la página e inténtalo de nuevo.",
    "fr": "Impossible de télécharger ce Reel. Actualisez la page et réessayez.",
    "zh": "无法下载此短视频，请刷新页面后重试。",
    "ja": "このリールをダウンロードできませんでした。ページを更新して再試行してください。",
    "pt": "Não foi possível baixar este Reel. Atualize a página e tente novamente.",
    "ko": "이 릴스를 다운로드하지 못했습니다. 페이지를 새로고침한 후 다시 시도하세요.",
    "tr": "Bu Reels videosu indirilemedi. Sayfayı yenileyip tekrar deneyin."
  },

  "Could not save profile.": {
    "es": "No se pudo guardar el perfil.",
    "fr": "Impossible d’enregistrer le profil.",
    "zh": "无法保存个人资料。",
    "ja": "プロフィールを保存できませんでした。",
    "pt": "Não foi possível salvar o perfil.",
    "ko": "프로필을 저장하지 못했습니다.",
    "tr": "Profil kaydedilemedi."
  },
  "Profile saved successfully.": {
    "es": "Perfil guardado correctamente.",
    "fr": "Profil enregistré avec succès.",
    "zh": "个人资料已成功保存。",
    "ja": "プロフィールを保存しました。",
    "pt": "Perfil salvo com sucesso.",
    "ko": "프로필이 저장되었습니다.",
    "tr": "Profil başarıyla kaydedildi."
  },
  "Could not save the image. Please try again.": {
    "es": "No se pudo guardar la imagen. Inténtalo de nuevo.",
    "fr": "Impossible d’enregistrer l’image. Réessayez.",
    "zh": "无法保存图片，请重试。",
    "ja": "画像を保存できませんでした。もう一度お試しください。",
    "pt": "Não foi possível salvar a imagem. Tente novamente.",
    "ko": "이미지를 저장하지 못했습니다. 다시 시도하세요.",
    "tr": "Görsel kaydedilemedi. Tekrar deneyin."
  },
  "Image updated.": {
    "es": "Imagen actualizada.",
    "fr": "Image mise à jour.",
    "zh": "图片已更新。",
    "ja": "画像を更新しました。",
    "pt": "Imagem atualizada.",
    "ko": "이미지가 업데이트되었습니다.",
    "tr": "Görsel güncellendi."
  },
  "Could not submit the deletion request. Please try again.": {
    "es": "No se pudo enviar la solicitud de eliminación. Inténtalo de nuevo.",
    "fr": "Impossible d’envoyer la demande de suppression. Réessayez.",
    "zh": "无法提交删除申请，请重试。",
    "ja": "削除リクエストを送信できませんでした。もう一度お試しください。",
    "pt": "Não foi possível enviar a solicitação de exclusão. Tente novamente.",
    "ko": "삭제 요청을 제출하지 못했습니다. 다시 시도하세요.",
    "tr": "Silme isteği gönderilemedi. Tekrar deneyin."
  },
  "Deletion canceled. Your account has been restored.": {
    "es": "Solicitud de eliminación cancelada. Tu cuenta ha sido restaurada.",
    "fr": "Demande de suppression annulée. Votre compte a été restauré.",
    "zh": "删除申请已取消，你的账户已恢复。",
    "ja": "削除リクエストを取り消し、アカウントを復元しました。",
    "pt": "Solicitação de exclusão cancelada. Sua conta foi restaurada.",
    "ko": "삭제 요청이 취소되고 계정이 복원되었습니다.",
    "tr": "Silme isteği iptal edildi. Hesabınız geri yüklendi."
  },
  "Could not cancel the deletion request. Please try again.": {
    "es": "No se pudo cancelar la solicitud de eliminación. Inténtalo de nuevo.",
    "fr": "Impossible d’annuler la demande de suppression. Réessayez.",
    "zh": "无法取消删除申请，请重试。",
    "ja": "削除リクエストを取り消せませんでした。もう一度お試しください。",
    "pt": "Não foi possível cancelar a solicitação de exclusão. Tente novamente.",
    "ko": "삭제 요청을 취소하지 못했습니다. 다시 시도하세요.",
    "tr": "Silme isteği iptal edilemedi. Tekrar deneyin."
  },
  "Could not update account privacy.": {
    "es": "No se pudo actualizar la privacidad de la cuenta.",
    "fr": "Impossible de mettre à jour la confidentialité du compte.",
    "zh": "无法更新账户隐私设置。",
    "ja": "アカウントのプライバシー設定を更新できませんでした。",
    "pt": "Não foi possível atualizar a privacidade da conta.",
    "ko": "계정 개인정보 보호 설정을 업데이트하지 못했습니다.",
    "tr": "Hesap gizliliği güncellenemedi."
  },
  "Could not save privacy setting.": {
    "es": "No se pudo guardar la configuración de privacidad.",
    "fr": "Impossible d’enregistrer le paramètre de confidentialité.",
    "zh": "无法保存隐私设置。",
    "ja": "プライバシー設定を保存できませんでした。",
    "pt": "Não foi possível salvar a configuração de privacidade.",
    "ko": "개인정보 보호 설정을 저장하지 못했습니다.",
    "tr": "Gizlilik ayarı kaydedilemedi."
  },
  "Could not switch account.": {
    "es": "No se pudo cambiar de cuenta.",
    "fr": "Impossible de changer de compte.",
    "zh": "无法切换账户。",
    "ja": "アカウントを切り替えられませんでした。",
    "pt": "Não foi possível trocar de conta.",
    "ko": "계정을 전환하지 못했습니다.",
    "tr": "Hesap değiştirilemedi."
  },
  "Could not copy link": {
    "es": "No se pudo copiar el enlace.",
    "fr": "Impossible de copier le lien.",
    "zh": "无法复制链接。",
    "ja": "リンクをコピーできませんでした。",
    "pt": "Não foi possível copiar o link.",
    "ko": "링크를 복사하지 못했습니다.",
    "tr": "Bağlantı kopyalanamadı."
  },
  "Could not copy message": {
    "es": "No se pudo copiar el mensaje.",
    "fr": "Impossible de copier le message.",
    "zh": "无法复制消息。",
    "ja": "メッセージをコピーできませんでした。",
    "pt": "Não foi possível copiar a mensagem.",
    "ko": "메시지를 복사하지 못했습니다.",
    "tr": "Mesaj kopyalanamadı."
  },


  "User blocked. The conversation and message history remain, but neither of you can send new messages.": {"ar":"تم حظر المستخدم. ستظل المحادثة وسجل الرسائل محفوظين، لكن لن يتمكن أي منكما من إرسال رسائل جديدة.","es":"Usuario bloqueado. La conversación y el historial permanecen, pero ninguno podrá enviar mensajes nuevos.","fr":"Utilisateur bloqué. La conversation et l’historique restent conservés, mais aucun de vous ne pourra envoyer de nouveaux messages.","zh":"用户已被屏蔽。对话和消息记录仍会保留，但双方都无法发送新消息。","ja":"ユーザーをブロックしました。会話とメッセージ履歴は保持されますが、双方とも新しいメッセージを送信できません。","pt":"Usuário bloqueado. A conversa e o histórico permanecem, mas nenhum dos dois poderá enviar novas mensagens.","ko":"사용자를 차단했습니다. 대화와 메시지 기록은 유지되지만 서로 새 메시지를 보낼 수 없습니다.","tr":"Kullanıcı engellendi. Sohbet ve mesaj geçmişi korunur ancak ikiniz de yeni mesaj gönderemezsiniz."},
  "Blocked accounts": {"ar":"الحسابات المحظورة","es":"Cuentas bloqueadas","fr":"Comptes bloqués","zh":"已屏蔽的账户","ja":"ブロックしたアカウント","pt":"Contas bloqueadas","ko":"차단된 계정","tr":"Engellenen hesaplar"},
  "Manage the people you've blocked. You can unblock an account at any time.": {"ar":"يمكنك إدارة الحسابات التي حظرتها وإلغاء حظر أي حساب في أي وقت.","es":"Administra las personas que has bloqueado. Puedes desbloquear una cuenta cuando quieras.","fr":"Gérez les personnes que vous avez bloquées. Vous pouvez débloquer un compte à tout moment.","zh":"管理你屏蔽的用户。你可以随时取消屏蔽账户。","ja":"ブロックしたユーザーを管理できます。いつでもブロックを解除できます。","pt":"Gerencie as pessoas que você bloqueou. Você pode desbloquear uma conta a qualquer momento.","ko":"차단한 사용자를 관리하세요. 언제든지 차단을 해제할 수 있습니다.","tr":"Engellediğiniz kişileri yönetin. Bir hesabın engelini istediğiniz zaman kaldırabilirsiniz."},
  "Your block list": {"ar":"قائمة الحظر","es":"Tu lista de bloqueados","fr":"Votre liste de blocage","zh":"你的屏蔽名单","ja":"ブロックリスト","pt":"Sua lista de bloqueados","ko":"차단 목록","tr":"Engelleme listeniz"},
  "Accounts that cannot message or interact with you while blocked": {"ar":"الحسابات التي لا يمكنها مراسلتك أو التفاعل معك أثناء الحظر","es":"Cuentas que no pueden enviarte mensajes ni interactuar contigo mientras estén bloqueadas","fr":"Comptes qui ne peuvent ni vous envoyer de messages ni interagir avec vous pendant le blocage","zh":"屏蔽期间无法向你发送消息或与你互动的账户","ja":"ブロック中にあなたへメッセージを送信したり、交流したりできないアカウント","pt":"Contas que não podem enviar mensagens nem interagir com você enquanto estiverem bloqueadas","ko":"차단된 동안 회원님에게 메시지를 보내거나 상호작용할 수 없는 계정","tr":"Engelliyken size mesaj gönderemeyen veya sizinle etkileşim kuramayan hesaplar"},
  "Loading blocked accounts...": {"ar":"جارٍ تحميل الحسابات المحظورة...","es":"Cargando cuentas bloqueadas...","fr":"Chargement des comptes bloqués...","zh":"正在加载已屏蔽的账户...","ja":"ブロックしたアカウントを読み込んでいます...","pt":"Carregando contas bloqueadas...","ko":"차단된 계정을 불러오는 중...","tr":"Engellenen hesaplar yükleniyor..."},
  "Your list is empty": {"ar":"قائمة الحظر فارغة","es":"Tu lista está vacía","fr":"Votre liste est vide","zh":"你的列表为空","ja":"リストは空です","pt":"Sua lista está vazia","ko":"목록이 비어 있습니다","tr":"Listeniz boş"},
  "You haven't blocked anyone yet. Accounts you block will appear here, where you can unblock them.": {"ar":"لم تحظر أي حساب حتى الآن. ستظهر الحسابات التي تحظرها هنا، ويمكنك إلغاء حظرها من هذه الصفحة.","es":"Aún no has bloqueado a nadie. Las cuentas que bloquees aparecerán aquí y podrás desbloquearlas desde esta página.","fr":"Vous n’avez encore bloqué personne. Les comptes bloqués apparaîtront ici et vous pourrez les débloquer depuis cette page.","zh":"你尚未屏蔽任何人。你屏蔽的账户会显示在这里，你可以在此页面取消屏蔽。","ja":"まだ誰もブロックしていません。ブロックしたアカウントはここに表示され、このページから解除できます。","pt":"Você ainda não bloqueou ninguém. As contas bloqueadas aparecerão aqui e poderão ser desbloqueadas nesta página.","ko":"아직 차단한 사용자가 없습니다. 차단한 계정이 여기에 표시되며 이 페이지에서 차단을 해제할 수 있습니다.","tr":"Henüz kimseyi engellemediniz. Engellediğiniz hesaplar burada görünür ve bu sayfadan engellerini kaldırabilirsiniz."},
  "Blocked": {"ar":"محظور","es":"Bloqueado","fr":"Bloqué","zh":"已屏蔽","ja":"ブロック中","pt":"Bloqueado","ko":"차단됨","tr":"Engellendi"},
  "Please wait...": {"ar":"يرجى الانتظار...","es":"Espera, por favor...","fr":"Veuillez patienter...","zh":"请稍候...","ja":"お待ちください...","pt":"Aguarde...","ko":"잠시 기다려 주세요...","tr":"Lütfen bekleyin..."},
  "Unblock": {"ar":"إلغاء الحظر","es":"Desbloquear","fr":"Débloquer","zh":"取消屏蔽","ja":"ブロック解除","pt":"Desbloquear","ko":"차단 해제","tr":"Engeli kaldır"},
  "Unblock user": {"ar":"إلغاء حظر المستخدم","es":"Desbloquear usuario","fr":"Débloquer l’utilisateur","zh":"取消屏蔽用户","ja":"ユーザーのブロックを解除","pt":"Desbloquear usuário","ko":"사용자 차단 해제","tr":"Kullanıcının engelini kaldır"},
  "Block user": {"ar":"حظر المستخدم","es":"Bloquear usuario","fr":"Bloquer l’utilisateur","zh":"屏蔽用户","ja":"ユーザーをブロック","pt":"Bloquear usuário","ko":"사용자 차단","tr":"Kullanıcıyı engelle"},
  "Block account": {"ar":"حظر الحساب","es":"Bloquear cuenta","fr":"Bloquer le compte","zh":"屏蔽账户","ja":"アカウントをブロック","pt":"Bloquear conta","ko":"계정 차단","tr":"Hesabı engelle"},
  "This conversation is kept, but messaging is disabled because of a block.": {"ar":"ستظل هذه المحادثة محفوظة، لكن إرسال الرسائل متوقف بسبب الحظر.","es":"Esta conversación se conserva, pero el envío de mensajes está desactivado debido a un bloqueo.","fr":"Cette conversation est conservée, mais l’envoi de messages est désactivé en raison d’un blocage.","zh":"此对话仍会保留，但由于屏蔽设置，消息发送功能已停用。","ja":"この会話は保持されますが、ブロックによりメッセージの送信は無効になっています。","pt":"Esta conversa será mantida, mas o envio de mensagens está desativado devido a um bloqueio.","ko":"이 대화는 유지되지만 차단으로 인해 메시지를 보낼 수 없습니다.","tr":"Bu sohbet korunur ancak engelleme nedeniyle mesaj gönderimi devre dışıdır."},
  "Account & privacy": {"ar":"الحساب والخصوصية","es":"Cuenta y privacidad","fr":"Compte et confidentialité","zh":"账户与隐私","ja":"アカウントとプライバシー","pt":"Conta e privacidade","ko":"계정 및 개인정보 보호","tr":"Hesap ve gizlilik"},
  "Manage your account information, privacy and activity.": {"ar":"إدارة معلومات حسابك وخصوصيتك ونشاطك.","es":"Administra la información, privacidad y actividad de tu cuenta.","fr":"Gérez les informations, la confidentialité et l’activité de votre compte.","zh":"管理账户信息、隐私和活动。","ja":"アカウント情報、プライバシー、アクティビティを管理します。","pt":"Gerencie as informações, a privacidade e a atividade da sua conta.","ko":"계정 정보, 개인정보 보호 및 활동을 관리하세요.","tr":"Hesap bilgilerinizi, gizliliğinizi ve etkinliğinizi yönetin."},
  "Account information": {"ar":"معلومات الحساب","es":"Información de la cuenta","fr":"Informations du compte","zh":"账户信息","ja":"アカウント情報","pt":"Informações da conta","ko":"계정 정보","tr":"Hesap bilgileri"},
  "View and edit your profile information": {"ar":"عرض معلومات ملفك الشخصي وتعديلها","es":"Consulta y edita la información de tu perfil","fr":"Consultez et modifiez les informations de votre profil","zh":"查看并编辑个人资料信息","ja":"プロフィール情報を表示・編集します","pt":"Veja e edite as informações do seu perfil","ko":"프로필 정보를 확인하고 수정하세요","tr":"Profil bilgilerinizi görüntüleyin ve düzenleyin"},
  "Private account": {"ar":"حساب خاص","es":"Cuenta privada","fr":"Compte privé","zh":"私人账户","ja":"非公開アカウント","pt":"Conta privada","ko":"비공개 계정","tr":"Gizli hesap"},
  "Only approved followers can see your posts and stories": {"ar":"لا يمكن رؤية منشوراتك وقصصك إلا للمتابعين الذين توافق عليهم","es":"Solo los seguidores aprobados pueden ver tus publicaciones e historias","fr":"Seuls les abonnés approuvés peuvent voir vos publications et stories","zh":"只有获准的关注者才能查看你的帖子和快拍","ja":"承認したフォロワーのみが投稿とストーリーを閲覧できます","pt":"Somente seguidores aprovados podem ver suas publicações e stories","ko":"승인된 팔로워만 게시물과 스토리를 볼 수 있습니다","tr":"Gönderilerinizi yalnızca onayladığınız takipçiler görebilir"},
  "Follow requests": {"ar":"طلبات المتابعة","es":"Solicitudes de seguimiento","fr":"Demandes d’abonnement","zh":"关注请求","ja":"フォローリクエスト","pt":"Solicitações para seguir","ko":"팔로우 요청","tr":"Takip istekleri"},
  "User": {"ar":"مستخدم","es":"Usuario","fr":"Utilisateur","zh":"用户","ja":"ユーザー","pt":"Usuário","ko":"사용자","tr":"Kullanıcı"},
  "Accept": {"ar":"قبول","es":"Aceptar","fr":"Accepter","zh":"接受","ja":"承認","pt":"Aceitar","ko":"수락","tr":"Kabul et"},
  "Decline": {"ar":"رفض","es":"Rechazar","fr":"Refuser","zh":"拒绝","ja":"拒否","pt":"Recusar","ko":"거절","tr":"Reddet"},
  "Activity status": {"ar":"حالة النشاط","es":"Estado de actividad","fr":"Statut d’activité","zh":"活动状态","ja":"アクティビティステータス","pt":"Status de atividade","ko":"활동 상태","tr":"Hareket durumu"},
  "Privacy policy": {"ar":"سياسة الخصوصية","es":"Política de privacidad","fr":"Politique de confidentialité","zh":"隐私政策","ja":"プライバシーポリシー","pt":"Política de privacidade","ko":"개인정보 처리방침","tr":"Gizlilik politikası"},
  "How we handle your information and data": {"ar":"كيفية تعاملنا مع معلوماتك وبياناتك","es":"Cómo tratamos tu información y tus datos","fr":"Comment nous traitons vos informations et vos données","zh":"了解我们如何处理你的信息和数据","ja":"お客様の情報とデータの取り扱いについて","pt":"Como tratamos suas informações e seus dados","ko":"정보와 데이터를 처리하는 방법","tr":"Bilgilerinizi ve verilerinizi nasıl işlediğimiz"},
  "Request account deletion": {"ar":"طلب حذف الحساب","es":"Solicitar la eliminación de la cuenta","fr":"Demander la suppression du compte","zh":"申请删除账户","ja":"アカウント削除を申請","pt":"Solicitar a exclusão da conta","ko":"계정 삭제 요청","tr":"Hesap silme talebi"},
  "30-day suspension before permanent deletion": {"ar":"تعليق الحساب لمدة 30 يوماً قبل الحذف النهائي","es":"Suspensión de 30 días antes de la eliminación permanente","fr":"Suspension de 30 jours avant la suppression définitive","zh":"永久删除前暂停账户 30 天","ja":"完全削除の前に30日間アカウントを停止します","pt":"Suspensão de 30 dias antes da exclusão permanente","ko":"영구 삭제 전 30일간 계정이 정지됩니다","tr":"Kalıcı silme öncesinde 30 günlük hesap askıya alma süresi"},
  "Settings": {"ar":"الإعدادات","es":"Configuración","fr":"Paramètres","zh":"设置","ja":"設定","pt":"Configurações","ko":"설정","tr":"Ayarlar"},
  "Manage your account and preferences in one place.": {"ar":"إدارة حسابك وتفضيلاتك من مكان واحد.","es":"Administra tu cuenta y tus preferencias desde un solo lugar.","fr":"Gérez votre compte et vos préférences au même endroit.","zh":"在同一处管理账户和偏好设置。","ja":"アカウントと各種設定をまとめて管理できます。","pt":"Gerencie sua conta e suas preferências em um só lugar.","ko":"한곳에서 계정과 환경설정을 관리하세요.","tr":"Hesabınızı ve tercihlerinizi tek bir yerden yönetin."},
  "Profile": {"ar":"الملف الشخصي","es":"Perfil","fr":"Profil","zh":"个人资料","ja":"プロフィール","pt":"Perfil","ko":"프로필","tr":"Profil"},
  "Account information and privacy controls": {"ar":"معلومات الحساب وعناصر التحكم في الخصوصية","es":"Información de la cuenta y controles de privacidad","fr":"Informations du compte et paramètres de confidentialité","zh":"账户信息和隐私控制","ja":"アカウント情報とプライバシー設定","pt":"Informações da conta e controles de privacidade","ko":"계정 정보 및 개인정보 보호 설정","tr":"Hesap bilgileri ve gizlilik denetimleri"},
  "App language": {"ar":"لغة التطبيق","es":"Idioma de la aplicación","fr":"Langue de l’application","zh":"应用语言","ja":"アプリの言語","pt":"Idioma do aplicativo","ko":"앱 언어","tr":"Uygulama dili"},
  "Change the LIVORA interface language": {"ar":"تغيير لغة واجهة LIVORA","es":"Cambia el idioma de la interfaz de LIVORA","fr":"Modifiez la langue de l’interface de LIVORA","zh":"更改 LIVORA 界面语言","ja":"LIVORAの表示言語を変更します","pt":"Altere o idioma da interface do LIVORA","ko":"LIVORA 인터페이스 언어 변경","tr":"LIVORA arayüz dilini değiştirin"},
  "Likes": {"ar":"الإعجابات","es":"Me gusta","fr":"J’aime","zh":"赞","ja":"いいね","pt":"Curtidas","ko":"좋아요","tr":"Beğenmeler"},
  "Posts you liked": {"ar":"المنشورات التي أعجبتك","es":"Publicaciones que te gustaron","fr":"Publications que vous avez aimées","zh":"你点赞过的帖子","ja":"「いいね」した投稿","pt":"Publicações que você curtiu","ko":"좋아요를 누른 게시물","tr":"Beğendiğiniz gönderiler"},
  "Saved posts": {"ar":"المنشورات المحفوظة","es":"Publicaciones guardadas","fr":"Publications enregistrées","zh":"已保存的帖子","ja":"保存した投稿","pt":"Publicações salvas","ko":"저장된 게시물","tr":"Kaydedilen gönderiler"},
  "Posts you saved": {"ar":"المنشورات التي حفظتها","es":"Publicaciones que guardaste","fr":"Publications que vous avez enregistrées","zh":"你保存的帖子","ja":"保存した投稿","pt":"Publicações que você salvou","ko":"저장한 게시물","tr":"Kaydettiğiniz gönderiler"},
  "Notifications": {"ar":"الإشعارات","es":"Notificaciones","fr":"Notifications","zh":"通知","ja":"通知","pt":"Notificações","ko":"알림","tr":"Bildirimler"},
  "View and manage your alerts": {"ar":"عرض تنبيهاتك وإدارتها","es":"Consulta y administra tus notificaciones","fr":"Consultez et gérez vos notifications","zh":"查看并管理通知","ja":"通知を表示・管理します","pt":"Veja e gerencie seus alertas","ko":"알림을 확인하고 관리하세요","tr":"Bildirimlerinizi görüntüleyin ve yönetin"},
  "Account security": {"ar":"أمان الحساب","es":"Seguridad de la cuenta","fr":"Sécurité du compte","zh":"账户安全","ja":"アカウントのセキュリティ","pt":"Segurança da conta","ko":"계정 보안","tr":"Hesap güvenliği"},
  "Confirm account deletion": {"ar":"تأكيد طلب حذف الحساب","es":"Confirmar la eliminación de la cuenta","fr":"Confirmer la suppression du compte","zh":"确认删除账户","ja":"アカウント削除を確認","pt":"Confirmar a exclusão da conta","ko":"계정 삭제 확인","tr":"Hesap silme işlemini onayla"},
  "Your account will be suspended for 30 days before permanent deletion. During this period, you can sign in and cancel the request to restore your account.": {"ar":"سيُعلّق حسابك لمدة 30 يوماً قبل حذفه نهائياً. خلال هذه المدة، يمكنك تسجيل الدخول وإلغاء الطلب لاستعادة حسابك.","es":"Tu cuenta se suspenderá durante 30 días antes de eliminarse permanentemente. Durante este periodo, puedes iniciar sesión y cancelar la solicitud para restaurarla.","fr":"Votre compte sera suspendu pendant 30 jours avant sa suppression définitive. Pendant cette période, vous pouvez vous connecter et annuler la demande pour restaurer votre compte.","zh":"账户将在永久删除前暂停 30 天。在此期间，你可以登录并取消申请以恢复账户。","ja":"アカウントは完全に削除される前に30日間停止されます。この期間中にログインして申請を取り消すと、アカウントを復元できます。","pt":"Sua conta ficará suspensa por 30 dias antes da exclusão permanente. Durante esse período, você poderá entrar e cancelar a solicitação para restaurar sua conta.","ko":"계정은 영구 삭제 전에 30일 동안 정지됩니다. 이 기간에 로그인하여 요청을 취소하면 계정을 복원할 수 있습니다.","tr":"Hesabınız kalıcı olarak silinmeden önce 30 gün süreyle askıya alınır. Bu süre içinde giriş yapıp talebi iptal ederek hesabınızı geri yükleyebilirsiniz."},
  "Your account will not be deleted immediately; you have 30 days to change your mind.": {"ar":"لن يُحذف حسابك فوراً؛ لديك 30 يوماً للتراجع عن الطلب.","es":"Tu cuenta no se eliminará de inmediato; tienes 30 días para cambiar de opinión.","fr":"Votre compte ne sera pas supprimé immédiatement ; vous disposez de 30 jours pour changer d’avis.","zh":"账户不会立即删除；你有 30 天时间可以撤回申请。","ja":"アカウントは直ちに削除されません。取り消すための猶予期間は30日間です。","pt":"Sua conta não será excluída imediatamente; você terá 30 dias para mudar de ideia.","ko":"계정은 즉시 삭제되지 않습니다. 30일 동안 요청을 철회할 수 있습니다.","tr":"Hesabınız hemen silinmez; fikrinizi değiştirmek için 30 gününüz vardır."},
  "Cancel": {"ar":"إلغاء","es":"Cancelar","fr":"Annuler","zh":"取消","ja":"キャンセル","pt":"Cancelar","ko":"취소","tr":"İptal"},
  "Confirm deletion request": {"ar":"تأكيد طلب الحذف","es":"Confirmar solicitud de eliminación","fr":"Confirmer la demande de suppression","zh":"确认删除申请","ja":"削除リクエストを確認","pt":"Confirmar solicitação de exclusão","ko":"삭제 요청 확인","tr":"Silme talebini onayla"},
  "Your account is pending deletion": {"ar":"حسابك بانتظار الحذف","es":"Tu cuenta está pendiente de eliminación","fr":"Votre compte est en attente de suppression","zh":"你的账户正在等待删除","ja":"アカウントは削除待ちです","pt":"Sua conta está aguardando a exclusão","ko":"계정 삭제가 대기 중입니다","tr":"Hesabınız silinmeyi bekliyor"},
  "Scheduled deletion date:": {"ar":"موعد الحذف النهائي المتوقع:","es":"Fecha prevista de eliminación:","fr":"Date de suppression prévue :","zh":"计划删除日期：","ja":"削除予定日：","pt":"Data prevista para exclusão:","ko":"예정된 삭제 날짜:","tr":"Planlanan silinme tarihi:"},
  "Cancel deletion and restore my account": {"ar":"إلغاء طلب الحذف واستعادة حسابي","es":"Cancelar la eliminación y restaurar mi cuenta","fr":"Annuler la suppression et restaurer mon compte","zh":"取消删除并恢复我的账户","ja":"削除を取り消してアカウントを復元","pt":"Cancelar a exclusão e restaurar minha conta","ko":"삭제를 취소하고 계정 복원","tr":"Silme işlemini iptal et ve hesabımı geri yükle"},
  "Restoring...": {"ar":"جارٍ استعادة الحساب...","es":"Restaurando...","fr":"Restauration...","zh":"正在恢复...","ja":"復元中...","pt":"Restaurando...","ko":"복원 중...","tr":"Geri yükleniyor..."},
  "Sign out": {"ar":"تسجيل الخروج","es":"Cerrar sesión","fr":"Se déconnecter","zh":"退出登录","ja":"ログアウト","pt":"Sair","ko":"로그아웃","tr":"Çıkış yap"},
  "Report moderation": {"ar":"مراجعة البلاغات","es":"Moderación de denuncias","fr":"Modération des signalements","zh":"举报审核","ja":"通報の管理","pt":"Moderação de denúncias","ko":"신고 검토","tr":"Şikâyet moderasyonu"},
  "Review incoming reports and update each case after a decision.": {"ar":"راجع البلاغات الواردة وحدّث حالة كل بلاغ بعد اتخاذ القرار.","es":"Revisa las denuncias recibidas y actualiza cada caso después de tomar una decisión.","fr":"Examinez les signalements reçus et mettez chaque dossier à jour après décision.","zh":"查看收到的举报，并在作出决定后更新每个案件。","ja":"受信した通報を確認し、判断後に各案件の状態を更新します。","pt":"Revise as denúncias recebidas e atualize cada caso após uma decisão.","ko":"접수된 신고를 검토하고 결정 후 각 사례의 상태를 업데이트하세요.","tr":"Gelen şikâyetleri inceleyin ve karar verdikten sonra her dosyanın durumunu güncelleyin."},
  "Pending": {"ar":"جديد","es":"Pendiente","fr":"En attente","zh":"待处理","ja":"保留中","pt":"Pendente","ko":"대기 중","tr":"Beklemede"},
  "Reviewing": {"ar":"قيد المراجعة","es":"En revisión","fr":"En cours d’examen","zh":"审核中","ja":"確認中","pt":"Em análise","ko":"검토 중","tr":"İnceleniyor"},
  "Closed": {"ar":"مغلق","es":"Cerrado","fr":"Clôturé","zh":"已关闭","ja":"終了","pt":"Encerrado","ko":"종료됨","tr":"Kapalı"},
  "Loading reports...": {"ar":"جارٍ تحميل البلاغات...","es":"Cargando denuncias...","fr":"Chargement des signalements...","zh":"正在加载举报...","ja":"通報を読み込んでいます...","pt":"Carregando denúncias...","ko":"신고를 불러오는 중...","tr":"Şikâyetler yükleniyor..."},
  "No reports yet": {"ar":"لا توجد بلاغات","es":"Aún no hay denuncias","fr":"Aucun signalement pour le moment","zh":"暂无举报","ja":"通報はまだありません","pt":"Ainda não há denúncias","ko":"아직 신고가 없습니다","tr":"Henüz şikâyet yok"},
  "New reports will appear here when submitted.": {"ar":"ستظهر البلاغات الجديدة هنا عند إرسالها.","es":"Las nuevas denuncias aparecerán aquí cuando se envíen.","fr":"Les nouveaux signalements apparaîtront ici lorsqu’ils seront envoyés.","zh":"提交新举报后，它们会显示在这里。","ja":"新しい通報が送信されると、ここに表示されます。","pt":"As novas denúncias aparecerão aqui quando forem enviadas.","ko":"새 신고가 접수되면 여기에 표시됩니다.","tr":"Yeni şikâyetler gönderildiğinde burada görünür."},
  "Report": {"ar":"بلاغ","es":"Denuncia","fr":"Signalement","zh":"举报","ja":"通報","pt":"Denúncia","ko":"신고","tr":"Şikâyet"},
  "Resolved": {"ar":"تمت المعالجة","es":"Resuelta","fr":"Traité","zh":"已处理","ja":"解決済み","pt":"Resolvida","ko":"해결됨","tr":"Çözüldü"},
  "Dismissed": {"ar":"مرفوض","es":"Descartada","fr":"Rejeté","zh":"已驳回","ja":"却下","pt":"Descartada","ko":"기각됨","tr":"Reddedildi"},
  "Reporter: ": {"ar":"المُبلّغ: ","es":"Denunciante: ","fr":"Signalé par : ","zh":"举报人：","ja":"通報者：","pt":"Denunciante: ","ko":"신고자: ","tr":"Şikâyet eden: "},
  "Reported account: ": {"ar":"الحساب المُبلّغ عنه: ","es":"Cuenta denunciada: ","fr":"Compte signalé : ","zh":"被举报账户：","ja":"通報対象アカウント：","pt":"Conta denunciada: ","ko":"신고된 계정: ","tr":"Şikâyet edilen hesap: "},
  "Reason: ": {"ar":"السبب: ","es":"Motivo: ","fr":"Motif : ","zh":"原因：","ja":"理由：","pt":"Motivo: ","ko":"사유: ","tr":"Neden: "},
  "Harassment": {"ar":"مضايقة أو تنمر","es":"Acoso","fr":"Harcèlement","zh":"骚扰","ja":"嫌がらせ","pt":"Assédio","ko":"괴롭힘","tr":"Taciz"},
  "Sexual content": {"ar":"محتوى جنسي غير مناسب","es":"Contenido sexual","fr":"Contenu sexuel","zh":"色情内容","ja":"性的コンテンツ","pt":"Conteúdo sexual","ko":"성적 콘텐츠","tr":"Cinsel içerik"},
  "Scam": {"ar":"احتيال","es":"Estafa","fr":"Escroquerie","zh":"诈骗","ja":"詐欺","pt":"Golpe","ko":"사기","tr":"Dolandırıcılık"},
  "Hide details": {"ar":"إخفاء التفاصيل","es":"Ocultar detalles","fr":"Masquer les détails","zh":"隐藏详情","ja":"詳細を非表示","pt":"Ocultar detalhes","ko":"세부정보 숨기기","tr":"Ayrıntıları gizle"},
  "View content details": {"ar":"عرض تفاصيل المحتوى","es":"Ver detalles del contenido","fr":"Voir les détails du contenu","zh":"查看内容详情","ja":"コンテンツの詳細を表示","pt":"Ver detalhes do conteúdo","ko":"콘텐츠 세부정보 보기","tr":"İçerik ayrıntılarını görüntüle"},
  "Start review": {"ar":"بدء المراجعة","es":"Iniciar revisión","fr":"Commencer l’examen","zh":"开始审核","ja":"審査を開始","pt":"Iniciar análise","ko":"검토 시작","tr":"İncelemeyi başlat"},
  "Resolve": {"ar":"معالجة البلاغ","es":"Resolver","fr":"Traiter","zh":"处理","ja":"解決","pt":"Resolver","ko":"해결","tr":"Çözüldü"},
  "Dismiss": {"ar":"رفض البلاغ","es":"Descartar","fr":"Rejeter","zh":"驳回","ja":"却下","pt":"Rejeitar","ko":"기각","tr":"Reddet"},
  "Content linked to this report": {"ar":"المحتوى المرتبط بهذا البلاغ","es":"Contenido relacionado con esta denuncia","fr":"Contenu associé à ce signalement","zh":"与此举报相关的内容","ja":"この通報に関連するコンテンツ","pt":"Conteúdo relacionado a esta denúncia","ko":"이 신고와 연결된 콘텐츠","tr":"Bu şikâyetle bağlantılı içerik"},
  "Reported comment": {"ar":"التعليق المُبلّغ عنه","es":"Comentario denunciado","fr":"Commentaire signalé","zh":"被举报的评论","ja":"通報されたコメント","pt":"Comentário denunciado","ko":"신고된 댓글","tr":"Şikâyet edilen yorum"},
  "Linked post": {"ar":"المنشور المرتبط","es":"Publicación relacionada","fr":"Publication associée","zh":"关联帖子","ja":"関連する投稿","pt":"Publicação vinculada","ko":"연결된 게시물","tr":"Bağlantılı gönderi"},
  "This report concerns the account itself; no post or comment was attached.": {"ar":"يتعلق هذا البلاغ بالحساب نفسه، ولم يُرفق به منشور أو تعليق.","es":"Esta denuncia se refiere a la cuenta; no se adjuntó ninguna publicación ni comentario.","fr":"Ce signalement concerne le compte lui-même ; aucune publication ni aucun commentaire n’a été joint.","zh":"此举报针对账户本身，未附带帖子或评论。","ja":"この通報はアカウント自体に関するもので、投稿やコメントは添付されていません。","pt":"Esta denúncia diz respeito à própria conta; nenhuma publicação ou comentário foi anexado.","ko":"이 신고는 계정 자체에 관한 것이며 게시물이나 댓글은 첨부되지 않았습니다.","tr":"Bu şikâyet doğrudan hesapla ilgilidir; herhangi bir gönderi veya yorum eklenmemiştir."},
  "Manage accounts you have blocked": {"ar":"إدارة الحسابات التي حظرتها","es":"Administrar las cuentas que has bloqueado","fr":"Gérer les comptes que vous avez bloqués","zh":"管理你已屏蔽的账户","ja":"ブロックしたアカウントを管理","pt":"Gerenciar as contas que você bloqueou","ko":"차단한 계정 관리","tr":"Engellediğiniz hesapları yönetin"},
  "Read all": {"ar":"تحديد الكل كمقروء","es":"Marcar todo como leído","fr":"Tout marquer comme lu","zh":"全部标为已读","ja":"すべて既読にする","pt":"Marcar tudo como lido","ko":"모두 읽음으로 표시","tr":"Tümünü okundu olarak işaretle"},
  "Clear all": {"ar":"مسح الكل","es":"Borrar todo","fr":"Tout effacer","zh":"全部清除","ja":"すべて削除","pt":"Limpar tudo","ko":"모두 지우기","tr":"Tümünü temizle"},
  "No notifications yet": {"ar":"لا توجد إشعارات حتى الآن","es":"Aún no hay notificaciones","fr":"Aucune notification pour le moment","zh":"暂无通知","ja":"通知はまだありません","pt":"Ainda não há notificações","ko":"아직 알림이 없습니다","tr":"Henüz bildirim yok"},
  "Your LIVORA activity updates will appear here.": {"ar":"ستظهر هنا تحديثات نشاطك وتفاعلاتك في LIVORA.","es":"Aquí aparecerán las novedades de tu actividad en LIVORA.","fr":"Les mises à jour de votre activité sur LIVORA apparaîtront ici.","zh":"你在 LIVORA 的动态更新将显示在这里。","ja":"LIVORAでのアクティビティ更新がここに表示されます。","pt":"As atualizações da sua atividade no LIVORA aparecerão aqui.","ko":"LIVORA 활동 업데이트가 여기에 표시됩니다.","tr":"LIVORA etkinlik güncellemeleriniz burada görünecek."},
  "ACTIVITY FILTER": {"ar":"تصفية النشاط","es":"FILTRO DE ACTIVIDAD","fr":"FILTRE D’ACTIVITÉ","zh":"动态筛选","ja":"アクティビティの絞り込み","pt":"FILTRO DE ATIVIDADE","ko":"활동 필터","tr":"ETKİNLİK FİLTRESİ"},
  "All": {"ar":"الكل","es":"Todo","fr":"Tout","zh":"全部","ja":"すべて","pt":"Tudo","ko":"전체","tr":"Tümü"},
  "Unread": {"ar":"غير المقروء","es":"No leídas","fr":"Non lues","zh":"未读","ja":"未読","pt":"Não lidas","ko":"읽지 않음","tr":"Okunmamış"},
  "LIVORA member": {"ar":"عضو في LIVORA","es":"Miembro de LIVORA","fr":"Membre de LIVORA","zh":"LIVORA 成员","ja":"LIVORAメンバー","pt":"Membro do LIVORA","ko":"LIVORA 회원","tr":"LIVORA üyesi"},
  "Delete notification": {"ar":"حذف الإشعار","es":"Eliminar notificación","fr":"Supprimer la notification","zh":"删除通知","ja":"通知を削除","pt":"Excluir notificação","ko":"알림 삭제","tr":"Bildirimi sil"},
  "Manage whether others can see when you are online": {"ar":"التحكم في إمكانية رؤية الآخرين لحالة اتصالك.","es":"Controla si otras personas pueden ver cuándo estás conectado.","fr":"Contrôlez si les autres peuvent voir quand vous êtes en ligne.","zh":"控制其他人是否可以看到你的在线状态。","ja":"他のユーザーにオンライン状態を表示するかどうかを設定します。","pt":"Controle se outras pessoas podem ver quando você está online.","ko":"다른 사람이 회원님의 온라인 상태를 볼 수 있는지 설정합니다.","tr":"Diğer kişilerin çevrimiçi olduğunuzu görüp göremeyeceğini kontrol edin."},
  "Review reports and manage their status": {"ar":"مراجعة البلاغات وإدارة حالاتها.","es":"Revisa los informes y administra sus estados.","fr":"Consultez les signalements et gérez leur statut.","zh":"查看举报并管理其状态。","ja":"報告を確認し、ステータスを管理します。","pt":"Revise as denúncias e gerencie seus status.","ko":"신고를 검토하고 상태를 관리합니다.","tr":"Raporları inceleyin ve durumlarını yönetin."},
  "unread notifications": {"ar":"إشعار غير مقروء","es":"notificaciones sin leer","fr":"notifications non lues","zh":"条未读通知","ja":"件の未読通知","pt":"notificações não lidas","ko":"개의 읽지 않은 알림","tr":"okunmamış bildirim"},
  "Moments that disappear after 24 hours": {"ar":"لحظات تختفي بعد 24 ساعة","es":"Momentos que desaparecen después de 24 horas","fr":"Des moments qui disparaissent après 24 heures","zh":"24 小时后消失的瞬间","ja":"24時間後に消えるモーメント","pt":"Momentos que desaparecem após 24 horas","ko":"24시간 후 사라지는 순간","tr":"24 saat sonra kaybolan anlar"},
  "LIVE": {"ar":"مباشر","es":"EN DIRECTO","fr":"EN DIRECT","zh":"直播","ja":"ライブ","pt":"AO VIVO","ko":"라이브","tr":"CANLI"},
  "Add story": {"ar":"إضافة قصة","es":"Añadir historia","fr":"Ajouter une story","zh":"添加快拍","ja":"ストーリーズを追加","pt":"Adicionar story","ko":"스토리 추가","tr":"Hikâye ekle"},
  "Post collaboration invitations": {"ar":"دعوات التعاون على المنشورات","es":"Invitaciones para colaborar en publicaciones","fr":"Invitations à collaborer sur des publications","zh":"帖子协作邀请","ja":"投稿へのコラボレーション招待","pt":"Convites para colaborar em publicações","ko":"게시물 공동 작업 초대","tr":"Gönderi iş birliği davetleri"},

  "Search content...": {"ar":"ابحث عن محتوى...","es":"Buscar contenido...","fr":"Rechercher du contenu...","zh":"搜索内容...","ja":"コンテンツを検索...","pt":"Pesquisar conteúdo...","ko":"콘텐츠 검색...","tr":"İçerik ara..."},
  "Search categories": {"ar":"فئات البحث","es":"Categorías de búsqueda","fr":"Catégories de recherche","zh":"搜索类别","ja":"検索カテゴリー","pt":"Categorias de pesquisa","ko":"검색 카테고리","tr":"Arama kategorileri"},
  "Hashtags": {"ar":"الوسوم","es":"Hashtags","fr":"Hashtags","zh":"话题标签","ja":"ハッシュタグ","pt":"Hashtags","ko":"해시태그","tr":"Etiketler"},
  "Music": {"ar":"الموسيقى","es":"Música","fr":"Musique","zh":"音乐","ja":"音楽","pt":"Música","ko":"음악","tr":"Müzik"},
  "People": {"ar":"الأشخاص","es":"Personas","fr":"Personnes","zh":"用户","ja":"ユーザー","pt":"Pessoas","ko":"사람","tr":"Kişiler"},
  "More": {"ar":"المزيد","es":"Más","fr":"Plus","zh":"更多","ja":"もっと見る","pt":"Mais","ko":"더보기","tr":"Daha fazla"},
  "Explore": {"ar":"استكشف","es":"Explorar","fr":"Explorer","zh":"探索","ja":"見る","pt":"Explorar","ko":"탐색","tr":"Keşfet"},
  "Latest": {"ar":"الأحدث","es":"Más recientes","fr":"Les plus récents","zh":"最新","ja":"最新","pt":"Mais recentes","ko":"최신","tr":"En yeni"},
  "Most viewed": {"ar":"الأكثر مشاهدة","es":"Más vistos","fr":"Les plus vus","zh":"最多观看","ja":"最も視聴された","pt":"Mais vistos","ko":"가장 많이 본","tr":"En çok izlenen"},
  "Community hashtags": {"ar":"وسوم المجتمع","es":"Hashtags de la comunidad","fr":"Hashtags de la communauté","zh":"社区话题标签","ja":"コミュニティのハッシュタグ","pt":"Hashtags da comunidade","ko":"커뮤니티 해시태그","tr":"Topluluk etiketleri"},
  "Recent searches": {"ar":"عمليات البحث الأخيرة","es":"Búsquedas recientes","fr":"Recherches récentes","zh":"最近搜索","ja":"最近の検索","pt":"Pesquisas recentes","ko":"최근 검색","tr":"Son aramalar"},
  "Remove search": {"ar":"حذف عملية البحث","es":"Eliminar búsqueda","fr":"Supprimer la recherche","zh":"删除搜索记录","ja":"検索履歴を削除","pt":"Remover pesquisa","ko":"검색 삭제","tr":"Aramayı kaldır"},
  "Searching...": {"ar":"جارٍ البحث...","es":"Buscando...","fr":"Recherche en cours...","zh":"正在搜索...","ja":"検索中...","pt":"Pesquisando...","ko":"검색 중...","tr":"Aranıyor..."},
  "Enter a name or username, then search.": {"ar":"أدخل الاسم أو اسم المستخدم، ثم ابدأ البحث.","es":"Introduce un nombre o usuario y busca.","fr":"Saisissez un nom ou un identifiant, puis lancez la recherche.","zh":"输入姓名或用户名，然后搜索。","ja":"名前またはユーザー名を入力して検索してください。","pt":"Digite um nome ou nome de usuário e pesquise.","ko":"이름 또는 사용자 이름을 입력한 후 검색하세요.","tr":"Bir ad veya kullanıcı adı girip arayın."},
  "No results found": {"ar":"لم نعثر على نتائج","es":"No se encontraron resultados","fr":"Aucun résultat trouvé","zh":"未找到结果","ja":"結果が見つかりません","pt":"Nenhum resultado encontrado","ko":"검색 결과가 없습니다","tr":"Sonuç bulunamadı"},
  "Try another keyword or hashtag.": {"ar":"جرّب كلمة مفتاحية أو وسماً آخر.","es":"Prueba con otra palabra clave o hashtag.","fr":"Essayez un autre mot-clé ou hashtag.","zh":"请尝试其他关键词或话题标签。","ja":"別のキーワードまたはハッシュタグをお試しください。","pt":"Tente outra palavra-chave ou hashtag.","ko":"다른 키워드나 해시태그를 시도해 보세요.","tr":"Başka bir anahtar kelime veya etiket deneyin."},
  "No music-tagged videos found yet.": {"ar":"لا توجد مقاطع موسومة بالموسيقى حالياً.","es":"Aún no hay videos etiquetados con música.","fr":"Aucune vidéo associée à la musique pour le moment.","zh":"目前还没有带音乐标签的视频。","ja":"音楽タグ付きの動画はまだありません。","pt":"Ainda não há vídeos marcados com música.","ko":"아직 음악 태그가 있는 동영상이 없습니다.","tr":"Henüz müzik etiketli video yok."},
  "Reels navigation": {"ar":"التنقل بين مقاطع الريلز","es":"Navegación de Reels","fr":"Navigation dans les Reels","zh":"短视频导航","ja":"リールのナビゲーション","pt":"Navegação dos Reels","ko":"릴스 탐색","tr":"Reels gezinme"},
  "Create Reel": {"ar":"إنشاء ريلز","es":"Crear Reel","fr":"Créer un Reel","zh":"创建短视频","ja":"リールを作成","pt":"Criar Reel","ko":"릴스 만들기","tr":"Reel oluştur"},
  "Search Reels": {"ar":"البحث في الريلز","es":"Buscar Reels","fr":"Rechercher des Reels","zh":"搜索短视频","ja":"リールを検索","pt":"Pesquisar Reels","ko":"릴스 검색","tr":"Reels ara"},
  "Mute audio": {"ar":"كتم الصوت","es":"Silenciar audio","fr":"Couper le son","zh":"静音","ja":"音声をミュート","pt":"Silenciar áudio","ko":"음소거","tr":"Sesi kapat"},
  "Enable audio": {"ar":"تشغيل الصوت","es":"Activar audio","fr":"Activer le son","zh":"开启声音","ja":"音声を有効にする","pt":"Ativar áudio","ko":"오디오 켜기","tr":"Sesi aç"},
  "Play video": {"ar":"تشغيل الفيديو","es":"Reproducir video","fr":"Lire la vidéo","zh":"播放视频","ja":"動画を再生","pt":"Reproduzir vídeo","ko":"동영상 재생","tr":"Videoyu oynat"},
  "Search hashtag": {"ar":"البحث عن الوسم","es":"Buscar hashtag","fr":"Rechercher le hashtag","zh":"搜索话题标签","ja":"ハッシュタグを検索","pt":"Pesquisar hashtag","ko":"해시태그 검색","tr":"Etiketi ara"},
"Sign in with Pi first.": {"ar":"يرجى تسجيل الدخول عبر Pi أولاً.","es":"Inicia sesión con Pi primero.","fr":"Connectez-vous d’abord avec Pi.","zh":"请先使用 Pi 登录。","ja":"まずPiでログインしてください。","pt":"Entre primeiro com o Pi.","ko":"먼저 Pi로 로그인하세요.","tr":"Önce Pi ile giriş yapın."},
  "Your story": {"ar":"قصتك","es":"Tu historia","fr":"Votre story","zh":"你的快拍","ja":"あなたのストーリーズ","pt":"Seu story","ko":"내 스토리","tr":"Hikâyen"},
  "No stories yet — share the first moment!": {"ar":"لا توجد قصص حتى الآن. شارك اللحظة الأولى!","es":"Aún no hay historias. ¡Comparte el primer momento!","fr":"Aucune story pour le moment. Partagez le premier instant !","zh":"还没有快拍，来分享第一个瞬间吧！","ja":"ストーリーズはまだありません。最初の瞬間をシェアしましょう！","pt":"Ainda não há stories. Compartilhe o primeiro momento!","ko":"아직 스토리가 없습니다. 첫 순간을 공유해 보세요!","tr":"Henüz hikâye yok. İlk anı paylaş!"},
"Reels": {"ar":"ريلز","es":"Reels","fr":"Reels","zh":"短视频","ja":"リール","pt":"Reels","ko":"릴스","tr":"Reels"},
  "Exit full screen": {"ar":"الخروج من وضع ملء الشاشة","es":"Salir de pantalla completa","fr":"Quitter le plein écran","zh":"退出全屏","ja":"全画面表示を終了","pt":"Sair da tela cheia","ko":"전체 화면 종료","tr":"Tam ekrandan çık"},
  "Video seek bar": {"ar":"شريط تمرير الفيديو","es":"Barra de búsqueda del video","fr":"Barre de lecture vidéo","zh":"视频进度条","ja":"動画シークバー","pt":"Barra de busca do vídeo","ko":"동영상 탐색 막대","tr":"Video ilerleme çubuğu"},
  "Open profile": {"ar":"فتح الملف الشخصي","es":"Abrir perfil","fr":"Ouvrir le profil","zh":"打开个人资料","ja":"プロフィールを開く","pt":"Abrir perfil","ko":"프로필 열기","tr":"Profili aç"},
  "See more": {"ar":"عرض المزيد","es":"Ver más","fr":"Voir plus","zh":"查看更多","ja":"もっと見る","pt":"Ver mais","ko":"더 보기","tr":"Daha fazla"},
  "Like": {"ar":"إعجاب","es":"Me gusta","fr":"J’aime","zh":"点赞","ja":"いいね","pt":"Curtir","ko":"좋아요","tr":"Beğen"},
  "Comments": {"ar":"التعليقات","es":"Comentarios","fr":"Commentaires","zh":"评论","ja":"コメント","pt":"Comentários","ko":"댓글","tr":"Yorumlar"},
  "Repost": {"ar":"إعادة النشر","es":"Republicar","fr":"Republier","zh":"转发","ja":"再投稿","pt":"Republicar","ko":"재게시","tr":"Yeniden paylaş"},
  "Friends": {"ar":"الأصدقاء","es":"Amigos","fr":"Amis","zh":"好友","ja":"友達","pt":"Amigos","ko":"친구","tr":"Arkadaşlar"},
  "Video options": {"ar":"خيارات الفيديو","es":"Opciones de video","fr":"Options vidéo","zh":"视频选项","ja":"動画オプション","pt":"Opções de vídeo","ko":"동영상 옵션","tr":"Video seçenekleri"},
  "Copy link": {"ar":"نسخ الرابط","es":"Copiar enlace","fr":"Copier le lien","zh":"复制链接","ja":"リンクをコピー","pt":"Copiar link","ko":"링크 복사","tr":"Bağlantıyı kopyala"},
  "Add to my story": {"ar":"إضافة إلى قصتي","es":"Añadir a mi historia","fr":"Ajouter à ma story","zh":"添加到我的快拍","ja":"ストーリーズに追加","pt":"Adicionar ao meu story","ko":"내 스토리에 추가","tr":"Hikâyeme ekle"},
  "Full screen": {"ar":"ملء الشاشة","es":"Pantalla completa","fr":"Plein écran","zh":"全屏","ja":"全画面表示","pt":"Tela cheia","ko":"전체 화면","tr":"Tam ekran"},
  "Report reel": {"ar":"الإبلاغ عن الريلز","es":"Denunciar reel","fr":"Signaler le reel","zh":"举报短视频","ja":"リールを報告","pt":"Denunciar reel","ko":"릴스 신고","tr":"Reels'i bildir"},
  "Downloading...": {"ar":"جارٍ التنزيل...","es":"Descargando...","fr":"Téléchargement...","zh":"正在下载…","ja":"ダウンロード中…","pt":"Baixando...","ko":"다운로드 중...","tr":"İndiriliyor..."},
  "Download video": {"ar":"تنزيل الفيديو","es":"Descargar video","fr":"Télécharger la vidéo","zh":"下载视频","ja":"動画をダウンロード","pt":"Baixar vídeo","ko":"동영상 다운로드","tr":"Videoyu indir"},
  "Unsave video": {"ar":"إزالة الفيديو من المحفوظات","es":"Quitar de guardados","fr":"Retirer des éléments enregistrés","zh":"取消收藏视频","ja":"保存を解除","pt":"Remover vídeo dos salvos","ko":"저장 취소","tr":"Kaydedilenlerden kaldır"},
  "Save video": {"ar":"حفظ الفيديو","es":"Guardar video","fr":"Enregistrer la vidéo","zh":"收藏视频","ja":"動画を保存","pt":"Salvar vídeo","ko":"동영상 저장","tr":"Videoyu kaydet"},
  "Delete video": {"ar":"حذف الفيديو","es":"Eliminar video","fr":"Supprimer la vidéo","zh":"删除视频","ja":"動画を削除","pt":"Excluir vídeo","ko":"동영상 삭제","tr":"Videoyu sil"},
  "No matching reels found": {"ar":"لم نعثر على مقاطع ريلز مطابقة","es":"No se encontraron reels coincidentes","fr":"Aucun reel correspondant trouvé","zh":"未找到匹配的短视频","ja":"一致するリールは見つかりませんでした","pt":"Nenhum reel correspondente encontrado","ko":"일치하는 릴스를 찾을 수 없습니다","tr":"Eşleşen Reels bulunamadı"},
  "No reels yet": {"ar":"لا توجد مقاطع ريلز حتى الآن","es":"Aún no hay reels","fr":"Aucun reel pour le moment","zh":"暂无短视频","ja":"リールはまだありません","pt":"Ainda não há reels","ko":"아직 릴스가 없습니다","tr":"Henüz Reels yok"},
  "Be the first to share a short video on LIVORA.": {"ar":"كن أول من يشارك مقطع فيديو قصيراً على LIVORA.","es":"Sé el primero en compartir un video corto en LIVORA.","fr":"Soyez le premier à partager une courte vidéo sur LIVORA.","zh":"成为第一个在 LIVORA 分享短视频的人。","ja":"LIVORAで最初のショート動画をシェアしましょう。","pt":"Seja a primeira pessoa a compartilhar um vídeo curto no LIVORA.","ko":"LIVORA에서 가장 먼저 짧은 동영상을 공유해 보세요.","tr":"LIVORA'da kısa video paylaşan ilk kişi olun."},
  "Create the first reel": {"ar":"أنشئ أول مقطع ريلز","es":"Crear el primer reel","fr":"Créer le premier reel","zh":"创建第一个短视频","ja":"最初のリールを作成","pt":"Criar o primeiro reel","ko":"첫 릴스 만들기","tr":"İlk Reels videosunu oluştur"},
  "Preparing audio": {"ar":"جارٍ تجهيز الصوت","es":"Preparando el audio","fr":"Préparation de l’audio","zh":"正在准备音频","ja":"音声を準備しています","pt":"Preparando o áudio","ko":"오디오 준비 중","tr":"Ses hazırlanıyor"},
  "Preparing audio...": {"ar":"جارٍ تجهيز الصوت...","es":"Preparando el audio...","fr":"Préparation de l’audio...","zh":"正在准备音频...","ja":"音声を準備しています...","pt":"Preparando o áudio...","ko":"오디오 준비 중...","tr":"Ses hazırlanıyor..."},
  "Pause voice message": {"ar":"إيقاف الرسالة الصوتية مؤقتاً","es":"Pausar mensaje de voz","fr":"Mettre le message vocal en pause","zh":"暂停语音消息","ja":"音声メッセージを一時停止","pt":"Pausar mensagem de voz","ko":"음성 메시지 일시 정지","tr":"Sesli mesajı duraklat"},
  "Play voice message": {"ar":"تشغيل الرسالة الصوتية","es":"Reproducir mensaje de voz","fr":"Lire le message vocal","zh":"播放语音消息","ja":"音声メッセージを再生","pt":"Reproduzir mensagem de voz","ko":"음성 메시지 재생","tr":"Sesli mesajı oynat"},
  "Could not load audio": {"ar":"تعذر تحميل الصوت","es":"No se pudo cargar el audio","fr":"Impossible de charger l’audio","zh":"无法加载音频","ja":"音声を読み込めませんでした","pt":"Não foi possível carregar o áudio","ko":"오디오를 불러오지 못했습니다","tr":"Ses yüklenemedi"},
  "Voice message progress": {"ar":"تقدم الرسالة الصوتية","es":"Progreso del mensaje de voz","fr":"Progression du message vocal","zh":"语音消息进度","ja":"音声メッセージの再生位置","pt":"Progresso da mensagem de voz","ko":"음성 메시지 진행률","tr":"Sesli mesaj ilerlemesi"},
  // Chat and shared-media interface
  "Sign in first": {"ar":"سجّل الدخول أولاً","es":"Inicia sesión primero","fr":"Connectez-vous d’abord","zh":"请先登录","ja":"まずログインしてください","pt":"Entre primeiro","ko":"먼저 로그인하세요","tr":"Önce giriş yapın"},
  "Sign in with Pi to start messaging.": {"ar":"سجّل الدخول بحساب Pi لبدء المحادثات.","es":"Inicia sesión con Pi para empezar a chatear.","fr":"Connectez-vous avec Pi pour commencer à discuter.","zh":"使用 Pi 登录以开始聊天。","ja":"Piでログインしてチャットを始めましょう。","pt":"Entre com o Pi para começar a conversar.","ko":"Pi로 로그인하여 채팅을 시작하세요.","tr":"Mesajlaşmaya başlamak için Pi ile giriş yapın."},
  "Back to conversations": {"ar":"الرجوع إلى المحادثات","es":"Volver a las conversaciones","fr":"Retour aux conversations","zh":"返回对话列表","ja":"会話一覧に戻る","pt":"Voltar às conversas","ko":"대화로 돌아가기","tr":"Sohbetlere dön"},
  "Typing": {"ar":"يكتب الآن","es":"Escribiendo","fr":"Écrit","zh":"正在输入","ja":"入力中","pt":"Digitando","ko":"입력 중","tr":"Yazıyor"},
  "Active now": {"ar":"نشط الآن","es":"Activo ahora","fr":"Actif maintenant","zh":"当前活跃","ja":"オンライン","pt":"Ativo agora","ko":"현재 활동 중","tr":"Şu anda aktif"},
  "Offline": {"ar":"غير نشط","es":"Desconectado","fr":"Hors ligne","zh":"离线","ja":"オフライン","pt":"Offline","ko":"오프라인","tr":"Çevrimdışı"},
  "Voice call": {"ar":"اتصال صوتي","es":"Llamada de voz","fr":"Appel vocal","zh":"语音通话","ja":"音声通話","pt":"Chamada de voz","ko":"음성 통화","tr":"Sesli arama"},
  "Video call": {"ar":"اتصال فيديو","es":"Videollamada","fr":"Appel vidéo","zh":"视频通话","ja":"ビデオ通話","pt":"Chamada de vídeo","ko":"영상 통화","tr":"Görüntülü arama"},
  "Coming soon": {"ar":"قريباً","es":"Próximamente","fr":"Bientôt disponible","zh":"即将推出","ja":"近日公開","pt":"Em breve","ko":"곧 출시","tr":"Yakında"},
  "Conversation information": {"ar":"معلومات المحادثة","es":"Información de la conversación","fr":"Informations sur la conversation","zh":"对话信息","ja":"会話情報","pt":"Informações da conversa","ko":"대화 정보","tr":"Sohbet bilgileri"},
  "Shared media": {"ar":"الوسائط المتبادلة","es":"Archivos compartidos","fr":"Médias partagés","zh":"共享媒体","ja":"共有メディア","pt":"Mídia compartilhada","ko":"공유 미디어","tr":"Paylaşılan medya"},
  "View shared media, files and links": {"ar":"عرض الصور والفيديوهات والملفات والروابط","es":"Ver fotos, videos, archivos y enlaces compartidos","fr":"Voir les photos, vidéos, fichiers et liens partagés","zh":"查看共享的照片、视频、文件和链接","ja":"共有した写真、動画、ファイル、リンクを表示","pt":"Ver fotos, vídeos, arquivos e links compartilhados","ko":"공유된 사진, 동영상, 파일 및 링크 보기","tr":"Paylaşılan fotoğrafları, videoları, dosyaları ve bağlantıları görüntüle"},
  "Photos": {"ar":"الصور","es":"Fotos","fr":"Photos","zh":"照片","ja":"写真","pt":"Fotos","ko":"사진","tr":"Fotoğraflar"},
  "Videos": {"ar":"الفيديو","es":"Vídeos","fr":"Vidéos","zh":"视频","ja":"動画","pt":"Vídeos","ko":"동영상","tr":"Videolar"},
  "Files": {"ar":"الملفات","es":"Archivos","fr":"Fichiers","zh":"文件","ja":"ファイル","pt":"Arquivos","ko":"파일","tr":"Dosyalar"},
  "Links": {"ar":"الروابط","es":"Enlaces","fr":"Liens","zh":"链接","ja":"リンク","pt":"Links","ko":"링크","tr":"Bağlantılar"},
  "Shared link": {"ar":"رابط مشترك","es":"Enlace compartido","fr":"Lien partagé","zh":"共享链接","ja":"共有リンク","pt":"Link compartilhado","ko":"공유 링크","tr":"Paylaşılan bağlantı"},
  "Shared file": {"ar":"ملف مشترك","es":"Archivo compartido","fr":"Fichier partagé","zh":"共享文件","ja":"共有ファイル","pt":"Arquivo compartilhado","ko":"공유 파일","tr":"Paylaşılan dosya"},
  "Download": {"ar":"تنزيل","es":"Descargar","fr":"Télécharger","zh":"下载","ja":"ダウンロード","pt":"Baixar","ko":"다운로드","tr":"İndir"},
  "Open": {"ar":"فتح","es":"Abrir","fr":"Ouvrir","zh":"打开","ja":"開く","pt":"Abrir","ko":"열기","tr":"Aç"},
  "No shared media or links yet.": {"ar":"لا توجد وسائط أو روابط بعد.","es":"Aún no hay archivos ni enlaces compartidos.","fr":"Aucun média ni lien partagé pour le moment.","zh":"暂无共享媒体或链接。","ja":"共有メディアやリンクはまだありません。","pt":"Ainda não há mídia ou links compartilhados.","ko":"아직 공유된 미디어나 링크가 없습니다.","tr":"Henüz paylaşılan medya veya bağlantı yok."},
  "Back to shared media": {"ar":"الرجوع إلى الوسائط المتبادلة","es":"Volver a los archivos compartidos","fr":"Retour aux médias partagés","zh":"返回共享媒体","ja":"共有メディアに戻る","pt":"Voltar à mídia compartilhada","ko":"공유 미디어로 돌아가기","tr":"Paylaşılan medyaya dön"},
  "Video player": {"ar":"مشغل الفيديو","es":"Reproductor de vídeo","fr":"Lecteur vidéo","zh":"视频播放器","ja":"動画プレーヤー","pt":"Reprodutor de vídeo","ko":"동영상 플레이어","tr":"Video oynatıcı"},

  // Chat message actions and shared content
  "Back to your message": {"ar":"العودة إلى رسالتك","es":"Volver a tu mensaje","fr":"Revenir à votre message","zh":"返回你的消息","ja":"自分のメッセージに戻る","pt":"Voltar à sua mensagem","ko":"내 메시지로 돌아가기","tr":"Mesajınıza dön"},
  "Loading messages...": {"ar":"جارٍ تحميل الرسائل...","es":"Cargando mensajes...","fr":"Chargement des messages...","zh":"正在加载消息...","ja":"メッセージを読み込み中...","pt":"Carregando mensagens...","ko":"메시지 불러오는 중...","tr":"Mesajlar yükleniyor..."},
  "Start the conversation with a friendly message 💚": {"ar":"ابدأ المحادثة برسالة لطيفة 💚","es":"Inicia la conversación con un mensaje amable 💚","fr":"Commencez la conversation avec un message amical 💚","zh":"发送一条友好的消息，开始对话 💚","ja":"心温まるメッセージで会話を始めましょう 💚","pt":"Comece a conversa com uma mensagem gentil 💚","ko":"다정한 메시지로 대화를 시작해 보세요 💚","tr":"Sohbete hoş bir mesajla başlayın 💚"},
  "new messages": {"ar":"رسائل جديدة","es":"mensajes nuevos","fr":"nouveaux messages","zh":"条新消息","ja":"件の新着メッセージ","pt":"novas mensagens","ko":"개의 새 메시지","tr":"yeni mesaj"},
  "Message copied": {"ar":"تم نسخ الرسالة","es":"Mensaje copiado","fr":"Message copié","zh":"消息已复制","ja":"メッセージをコピーしました","pt":"Mensagem copiada","ko":"메시지가 복사되었습니다","tr":"Mesaj kopyalandı"},
  "Select messages": {"ar":"تحديد الرسائل","es":"Seleccionar mensajes","fr":"Sélectionner les messages","zh":"选择消息","ja":"メッセージを選択","pt":"Selecionar mensagens","ko":"메시지 선택","tr":"Mesajları seç"},
  "Edit message": {"ar":"تعديل الرسالة","es":"Editar mensaje","fr":"Modifier le message","zh":"编辑消息","ja":"メッセージを編集","pt":"Editar mensagem","ko":"메시지 수정","tr":"Mesajı düzenle"},
  "Delete message": {"ar":"حذف الرسالة","es":"Eliminar mensaje","fr":"Supprimer le message","zh":"删除消息","ja":"メッセージを削除","pt":"Excluir mensagem","ko":"메시지 삭제","tr":"Mesajı sil"},
  "Close": {"ar":"إغلاق","es":"Cerrar","fr":"Fermer","zh":"关闭","ja":"閉じる","pt":"Fechar","ko":"닫기","tr":"Kapat"},
  "Jump to original message": {"ar":"الانتقال إلى الرسالة الأصلية","es":"Ir al mensaje original","fr":"Accéder au message d’origine","zh":"跳转到原始消息","ja":"元のメッセージへ移動","pt":"Ir para a mensagem original","ko":"원본 메시지로 이동","tr":"Orijinal mesaja git"},
  "Tap to view original message": {"ar":"اضغط للانتقال إلى الرسالة","es":"Toca para ver el mensaje original","fr":"Appuyez pour voir le message d’origine","zh":"点击查看原始消息","ja":"タップして元のメッセージを表示","pt":"Toque para ver a mensagem original","ko":"원본 메시지를 보려면 누르세요","tr":"Orijinal mesajı görmek için dokunun"},
  "Reply to an earlier message": {"ar":"تم الرد على رسالة سابقة","es":"Respuesta a un mensaje anterior","fr":"Réponse à un message précédent","zh":"回复了较早的消息","ja":"以前のメッセージへの返信","pt":"Resposta a uma mensagem anterior","ko":"이전 메시지에 답장","tr":"Önceki bir mesaja yanıt"},
  "You": {"ar":"أنت","es":"Tú","fr":"Vous","zh":"你","ja":"あなた","pt":"Você","ko":"나","tr":"Sen"},
  "Post from LIVORA": {"ar":"منشور من LIVORA","es":"Publicación de LIVORA","fr":"Publication de LIVORA","zh":"来自 LIVORA 的帖子","ja":"LIVORAからの投稿","pt":"Publicação do LIVORA","ko":"LIVORA 게시물","tr":"LIVORA gönderisi"},
  "A message for you": {"ar":"رسالة من صديقك","es":"Un mensaje para ti","fr":"Un message pour vous","zh":"给你的一条消息","ja":"あなたへのメッセージ","pt":"Uma mensagem para você","ko":"회원님을 위한 메시지","tr":"Size bir mesaj"},
  "Open original post": {"ar":"الانتقال إلى المنشور","es":"Abrir publicación original","fr":"Ouvrir la publication d’origine","zh":"打开原帖","ja":"元の投稿を開く","pt":"Abrir publicação original","ko":"원본 게시물 열기","tr":"Orijinal gönderiyi aç"},
  "Text post": {"ar":"منشور نصي","es":"Publicación de texto","fr":"Publication textuelle","zh":"文字帖子","ja":"テキスト投稿","pt":"Publicação de texto","ko":"텍스트 게시물","tr":"Metin gönderisi"},
  "Open Reel": {"ar":"افتح الريلز","es":"Abrir Reel","fr":"Ouvrir le Reel","zh":"打开短视频","ja":"リールを開く","pt":"Abrir Reel","ko":"릴스 열기","tr":"Reels'i aç"},
  "Tap to watch": {"ar":"اضغط لمشاهدة المقطع","es":"Toca para ver el video","fr":"Appuyez pour regarder","zh":"点击观看","ja":"タップして視聴","pt":"Toque para assistir","ko":"시청하려면 누르세요","tr":"İzlemek için dokunun"},
  "Open original story": {"ar":"فتح القصة الأصلية","es":"Abrir historia original","fr":"Ouvrir la story d’origine","zh":"打开原始快拍","ja":"元のストーリーを開く","pt":"Abrir story original","ko":"원본 스토리 열기","tr":"Orijinal hikâyeyi aç"},
  "VIEW STORY": {"ar":"عرض القصة","es":"VER HISTORIA","fr":"VOIR LA STORY","zh":"查看快拍","ja":"ストーリーを見る","pt":"VER STORY","ko":"스토리 보기","tr":"HİKÂYEYİ GÖRÜNTÜLE"},
  "Story unavailable": {"ar":"القصة غير متوفرة","es":"Historia no disponible","fr":"Story indisponible","zh":"快拍不可用","ja":"ストーリーを利用できません","pt":"Story indisponível","ko":"스토리를 사용할 수 없음","tr":"Hikâye kullanılamıyor"},
  "This story expired or was deleted": {"ar":"انتهت صلاحية القصة أو تم حذفها","es":"Esta historia ha caducado o se ha eliminado","fr":"Cette story a expiré ou a été supprimée","zh":"此快拍已过期或被删除","ja":"このストーリーは期限切れか削除されました","pt":"Este story expirou ou foi excluído","ko":"이 스토리는 만료되었거나 삭제되었습니다","tr":"Bu hikâyenin süresi doldu veya silindi"},
  "Reacted to story": {"ar":"تفاعل مع القصة","es":"Reaccionó a la historia","fr":"A réagi à la story","zh":"回应了快拍","ja":"ストーリーにリアクション","pt":"Reagiu ao story","ko":"스토리에 반응함","tr":"Hikâyeye tepki verdi"},
  "Replied to story": {"ar":"رد على القصة","es":"Respondió a la historia","fr":"A répondu à la story","zh":"回复了快拍","ja":"ストーリーに返信","pt":"Respondeu ao story","ko":"스토리에 답장함","tr":"Hikâyeye yanıt verdi"},
  "View image full size": {"ar":"عرض الصورة بالحجم الكامل","es":"Ver imagen a tamaño completo","fr":"Voir l’image en taille réelle","zh":"查看原图","ja":"画像を原寸大で表示","pt":"Ver imagem em tamanho real","ko":"이미지 전체 크기로 보기","tr":"Görseli tam boyutta görüntüle"},
  "Preparing video download...": {"ar":"جارٍ تجهيز الفيديو للحفظ...","es":"Preparando la descarga del video...","fr":"Préparation du téléchargement de la vidéo...","zh":"正在准备下载视频...","ja":"動画のダウンロードを準備中...","pt":"Preparando o download do vídeo...","ko":"동영상 다운로드 준비 중...","tr":"Video indirme hazırlanıyor..."},
  "Video download prepared. Check your downloads.": {"ar":"تم تجهيز الفيديو. تحقق من التنزيلات.","es":"Descarga del video preparada. Revisa tus descargas.","fr":"Téléchargement de la vidéo prêt. Vérifiez vos téléchargements.","zh":"视频已准备好下载。请查看下载内容。","ja":"動画のダウンロードを準備しました。ダウンロードを確認してください。","pt":"Download do vídeo preparado. Verifique seus downloads.","ko":"동영상 다운로드가 준비되었습니다. 다운로드를 확인하세요.","tr":"Video indirme hazır. İndirilenleri kontrol edin."},
  "Could not save video. Please try again.": {"ar":"تعذر حفظ الفيديو. حاول مرة أخرى.","es":"No se pudo guardar el video. Inténtalo de nuevo.","fr":"Impossible d’enregistrer la vidéo. Réessayez.","zh":"无法保存视频，请重试。","ja":"動画を保存できませんでした。もう一度お試しください。","pt":"Não foi possível salvar o vídeo. Tente novamente.","ko":"동영상을 저장할 수 없습니다. 다시 시도하세요.","tr":"Video kaydedilemedi. Lütfen tekrar deneyin."},
  "Loading attachment...": {"ar":"جارٍ تحميل المرفق...","es":"Cargando archivo adjunto...","fr":"Chargement de la pièce jointe...","zh":"正在加载附件...","ja":"添付ファイルを読み込み中...","pt":"Carregando anexo...","ko":"첨부 파일 불러오는 중...","tr":"Ek yükleniyor..."},
  "Edit message text": {"ar":"تعديل نص الرسالة","es":"Editar texto del mensaje","fr":"Modifier le texte du message","zh":"编辑消息文本","ja":"メッセージ本文を編集","pt":"Editar o texto da mensagem","ko":"메시지 텍스트 수정","tr":"Mesaj metnini düzenle"},
  "Saving...": {"ar":"جارٍ الحفظ...","es":"Guardando...","fr":"Enregistrement...","zh":"正在保存...","ja":"保存中...","pt":"Salvando...","ko":"저장 중...","tr":"Kaydediliyor..."},
  "Save": {"ar":"حفظ","es":"Guardar","fr":"Enregistrer","zh":"保存","ja":"保存","pt":"Salvar","ko":"저장","tr":"Kaydet"},
  "edited": {"ar":"تم التعديل","es":"editado","fr":"modifié","zh":"已编辑","ja":"編集済み","pt":"editado","ko":"수정됨","tr":"düzenlendi"},
  "More reactions": {"ar":"إيموجيات إضافية","es":"Más reacciones","fr":"Plus de réactions","zh":"更多表情","ja":"その他のリアクション","pt":"Mais reações","ko":"추가 반응","tr":"Daha fazla tepki"},
  "Cancel reply": {"ar":"إلغاء الرد","es":"Cancelar respuesta","fr":"Annuler la réponse","zh":"取消回复","ja":"返信をキャンセル","pt":"Cancelar resposta","ko":"답장 취소","tr":"Yanıtı iptal et"},
  "Attachment ready": {"ar":"المرفق جاهز للإرسال","es":"Archivo adjunto listo","fr":"Pièce jointe prête","zh":"附件已准备好","ja":"添付ファイルの準備完了","pt":"Anexo pronto","ko":"첨부 파일 준비 완료","tr":"Ek hazır"},
  "Remove attachment": {"ar":"إزالة المرفق","es":"Quitar archivo adjunto","fr":"Supprimer la pièce jointe","zh":"移除附件","ja":"添付ファイルを削除","pt":"Remover anexo","ko":"첨부 파일 제거","tr":"Eki kaldır"},
  "Attach image or file": {"ar":"إرفاق صورة أو ملف","es":"Adjuntar imagen o archivo","fr":"Joindre une image ou un fichier","zh":"附加图片或文件","ja":"画像またはファイルを添付","pt":"Anexar imagem ou arquivo","ko":"이미지 또는 파일 첨부","tr":"Görsel veya dosya ekle"},
  "Stop recording": {"ar":"إيقاف التسجيل","es":"Detener grabación","fr":"Arrêter l’enregistrement","zh":"停止录音","ja":"録音を停止","pt":"Parar gravação","ko":"녹음 중지","tr":"Kaydı durdur"},
  "Record voice message": {"ar":"تسجيل رسالة صوتية","es":"Grabar mensaje de voz","fr":"Enregistrer un message vocal","zh":"录制语音消息","ja":"音声メッセージを録音","pt":"Gravar mensagem de voz","ko":"음성 메시지 녹음","tr":"Sesli mesaj kaydet"},
  "Recording voice message...": {"ar":"جارٍ تسجيل رسالة صوتية...","es":"Grabando mensaje de voz...","fr":"Enregistrement du message vocal...","zh":"正在录制语音消息...","ja":"音声メッセージを録音中...","pt":"Gravando mensagem de voz...","ko":"음성 메시지 녹음 중...","tr":"Sesli mesaj kaydediliyor..."},
  "Write a message...": {"ar":"اكتب رسالتك...","es":"Escribe un mensaje...","fr":"Écrivez un message...","zh":"输入消息...","ja":"メッセージを入力...","pt":"Escreva uma mensagem...","ko":"메시지를 입력하세요...","tr":"Mesaj yaz..."},
  "Message text": {"ar":"نص الرسالة","es":"Texto del mensaje","fr":"Texte du message","zh":"消息文本","ja":"メッセージ本文","pt":"Texto da mensagem","ko":"메시지 텍스트","tr":"Mesaj metni"},
  "Search users by username...": {"ar":"ابحث عن مستخدم بالاسم...","es":"Buscar usuarios por nombre de usuario...","fr":"Rechercher des utilisateurs par nom d’utilisateur...","zh":"按用户名搜索用户...","ja":"ユーザー名で検索...","pt":"Pesquisar usuários pelo nome de usuário...","ko":"사용자 이름으로 검색...","tr":"Kullanıcı adına göre ara..."},
  "Your conversations": {"ar":"محادثاتك","es":"Tus conversaciones","fr":"Vos conversations","zh":"你的对话","ja":"あなたの会話","pt":"Suas conversas","ko":"내 대화","tr":"Sohbetlerin"},
  "Filter conversations": {"ar":"تصفية المحادثات","es":"Filtrar conversaciones","fr":"Filtrer les conversations","zh":"筛选对话","ja":"会話を絞り込む","pt":"Filtrar conversas","ko":"대화 필터","tr":"Sohbetleri filtrele"},
  "Requests": {"ar":"الطلبات","es":"Solicitudes","fr":"Demandes","zh":"请求","ja":"リクエスト","pt":"Solicitações","ko":"요청","tr":"İstekler"},
  "Archived": {"ar":"الأرشيف","es":"Archivados","fr":"Archivées","zh":"已归档","ja":"アーカイブ済み","pt":"Arquivadas","ko":"보관됨","tr":"Arşivlendi"},
  "Loading conversations...": {"ar":"جارٍ تحميل المحادثات...","es":"Cargando conversaciones...","fr":"Chargement des conversations...","zh":"正在加载对话...","ja":"会話を読み込み中...","pt":"Carregando conversas...","ko":"대화 불러오는 중...","tr":"Sohbetler yükleniyor..."},
  "Shared a reel": {"ar":"🎬 تمت مشاركة مقطع","es":"🎬 Compartió un Reel","fr":"🎬 A partagé un Reel","zh":"🎬 分享了短视频","ja":"🎬 リールを共有しました","pt":"🎬 Compartilhou um Reel","ko":"🎬 릴스를 공유함","tr":"🎬 Bir Reel paylaştı"},
  "Attachment": {"ar":"مرفق","es":"Archivo adjunto","fr":"Pièce jointe","zh":"附件","ja":"添付ファイル","pt":"Anexo","ko":"첨부 파일","tr":"Ek"},
  "Replied to your story": {"ar":"↩ رد على قصتك","es":"↩ Respondió a tu historia","fr":"↩ A répondu à votre story","zh":"↩ 回复了你的快拍","ja":"↩ あなたのストーリーに返信","pt":"↩ Respondeu ao seu story","ko":"↩ 회원님의 스토리에 답장함","tr":"↩ Hikâyene yanıt verdi"},
  "Start chatting": {"ar":"ابدأ المحادثة الآن","es":"Empieza a chatear","fr":"Commencez à discuter","zh":"开始聊天","ja":"チャットを始める","pt":"Comece a conversar","ko":"채팅 시작","tr":"Sohbete başla"},
  "You:": {"ar":"أنت: ","es":"Tú: ","fr":"Vous : ","zh":"你：","ja":"あなた：","pt":"Você: ","ko":"나: ","tr":"Sen: "},
  "Conversation options": {"ar":"خيارات المحادثة","es":"Opciones de conversación","fr":"Options de conversation","zh":"对话选项","ja":"会話のオプション","pt":"Opções da conversa","ko":"대화 옵션","tr":"Sohbet seçenekleri"},
  "Unpin": {"ar":"إلغاء التثبيت","es":"Desfijar","fr":"Désépingler","zh":"取消置顶","ja":"ピン留めを解除","pt":"Desafixar","ko":"고정 해제","tr":"Sabitlemeyi kaldır"},
  "Pin": {"ar":"تثبيت","es":"Fijar","fr":"Épingler","zh":"置顶","ja":"ピン留め","pt":"Fixar","ko":"고정","tr":"Sabitle"},
  "Unmute": {"ar":"إلغاء الكتم","es":"Activar sonido","fr":"Réactiver le son","zh":"取消静音","ja":"ミュート解除","pt":"Ativar som","ko":"음소거 해제","tr":"Sesi aç"},
  "Mute": {"ar":"كتم","es":"Silenciar","fr":"Mettre en sourdine","zh":"静音","ja":"ミュート","pt":"Silenciar","ko":"음소거","tr":"Sessize al"},
  "Unarchive": {"ar":"إلغاء الأرشفة","es":"Desarchivar","fr":"Désarchiver","zh":"取消归档","ja":"アーカイブ解除","pt":"Desarquivar","ko":"보관 해제","tr":"Arşivden çıkar"},
  "Archive": {"ar":"أرشفة","es":"Archivar","fr":"Archiver","zh":"归档","ja":"アーカイブ","pt":"Arquivar","ko":"보관","tr":"Arşivle"},
  "Delete conversation": {"ar":"حذف المحادثة","es":"Eliminar conversación","fr":"Supprimer la conversation","zh":"删除对话","ja":"会話を削除","pt":"Excluir conversa","ko":"대화 삭제","tr":"Sohbeti sil"},
  "No unread messages": {"ar":"لا توجد رسائل غير مقروءة","es":"No hay mensajes sin leer","fr":"Aucun message non lu","zh":"没有未读消息","ja":"未読メッセージはありません","pt":"Não há mensagens não lidas","ko":"읽지 않은 메시지가 없습니다","tr":"Okunmamış mesaj yok"},
  "No message requests": {"ar":"لا توجد طلبات مراسلة","es":"No hay solicitudes de mensajes","fr":"Aucune demande de message","zh":"没有消息请求","ja":"メッセージリクエストはありません","pt":"Não há solicitações de mensagem","ko":"메시지 요청이 없습니다","tr":"Mesaj isteği yok"},
  "Archive is empty": {"ar":"الأرشيف فارغ","es":"El archivo está vacío","fr":"L’archive est vide","zh":"存档为空","ja":"アーカイブは空です","pt":"O arquivo está vazio","ko":"보관함이 비어 있습니다","tr":"Arşiv boş"},
  "No conversations yet": {"ar":"لا توجد لديك محادثات حتى الآن","es":"Aún no tienes conversaciones","fr":"Vous n’avez pas encore de conversations","zh":"你还没有对话","ja":"まだ会話はありません","pt":"Você ainda não tem conversas","ko":"아직 대화가 없습니다","tr":"Henüz sohbetin yok"},
  "Search for a username above to start a conversation.": {"ar":"ابحث عن اسم مستخدم بالأعلى لبدء محادثة.","es":"Busca un nombre de usuario arriba para iniciar una conversación.","fr":"Recherchez un nom d’utilisateur ci-dessus pour commencer une conversation.","zh":"在上方搜索用户名以开始对话。","ja":"上の検索欄でユーザー名を検索して会話を始めましょう。","pt":"Pesquise um nome de usuário acima para iniciar uma conversa.","ko":"위에서 사용자 이름을 검색해 대화를 시작하세요.","tr":"Sohbet başlatmak için yukarıdan bir kullanıcı adı arayın."},
  "Back": {"ar":"رجوع","es":"Volver","fr":"Retour","zh":"返回","ja":"戻る","pt":"Voltar","ko":"뒤로","tr":"Geri"},
  "Draft account preview": {"ar":"معاينة حساب تجريبي","es":"Vista previa de cuenta borrador","fr":"Aperçu du compte brouillon","zh":"草稿账户预览","ja":"下書きアカウントのプレビュー","pt":"Prévia da conta de rascunho","ko":"임시 계정 미리보기","tr":"Taslak hesap önizlemesi"},
  "Nothing is saved until you create the account.": {"ar":"لن يتم حفظ أي تغييرات حتى إنشاء الحساب.","es":"No se guardará nada hasta que crees la cuenta.","fr":"Rien ne sera enregistré avant la création du compte.","zh":"创建账户前不会保存任何更改。","ja":"アカウントを作成するまで変更は保存されません。","pt":"Nada será salvo até você criar a conta.","ko":"계정을 만들기 전까지 변경 사항은 저장되지 않습니다.","tr":"Hesabı oluşturmadan hiçbir şey kaydedilmez."},
  "Back to edit": {"ar":"رجوع للتعديل","es":"Volver a editar","fr":"Retour à la modification","zh":"返回编辑","ja":"編集に戻る","pt":"Voltar a editar","ko":"편집으로 돌아가기","tr":"Düzenlemeye dön"},
  "Profile picture": {"ar":"صورة الملف الشخصي","es":"Foto de perfil","fr":"Photo de profil","zh":"头像","ja":"プロフィール写真","pt":"Foto do perfil","ko":"프로필 사진","tr":"Profil fotoğrafı"},
  "Edit profile picture": {"ar":"تعديل صورة الملف الشخصي","es":"Editar foto de perfil","fr":"Modifier la photo de profil","zh":"编辑头像","ja":"プロフィール写真を編集","pt":"Editar foto do perfil","ko":"프로필 사진 수정","tr":"Profil fotoğrafını düzenle"},
  "Add to story": {"ar":"إضافة قصة","es":"Añadir a la historia","fr":"Ajouter à la story","zh":"添加到快拍","ja":"ストーリーに追加","pt":"Adicionar ao story","ko":"스토리에 추가","tr":"Hikâyeye ekle"},
  "QR code": {"ar":"رمز QR","es":"Código QR","fr":"Code QR","zh":"二维码","ja":"QRコード","pt":"Código QR","ko":"QR 코드","tr":"QR kodu"},
  "Scan to open this profile": {"ar":"امسح الرمز لفتح الملف الشخصي","es":"Escanea para abrir este perfil","fr":"Scannez pour ouvrir ce profil","zh":"扫描以打开此个人资料","ja":"スキャンしてプロフィールを開く","pt":"Digitalize para abrir este perfil","ko":"스캔하여 프로필 열기","tr":"Bu profili açmak için tarayın"},
  "Posts": {"ar":"منشور","es":"Publicaciones","fr":"Publications","zh":"帖子","ja":"投稿","pt":"Publicações","ko":"게시물","tr":"Gönderiler"},
  "Followers": {"ar":"متابع","es":"Seguidores","fr":"Abonnés","zh":"粉丝","ja":"フォロワー","pt":"Seguidores","ko":"팔로워","tr":"Takipçiler"},
  "Following": {"ar":"يتابع","es":"Siguiendo","fr":"Abonnements","zh":"关注","ja":"フォロー中","pt":"Seguindo","ko":"팔로잉","tr":"Takip edilenler"},
  "Your display name": {"ar":"اسمك الظاهر","es":"Tu nombre visible","fr":"Votre nom affiché","zh":"你的显示名称","ja":"表示名","pt":"Seu nome de exibição","ko":"표시 이름","tr":"Görünen adın"},
  "LIVORA Member": {"ar":"عضو LIVORA","es":"Miembro de LIVORA","fr":"Membre LIVORA","zh":"LIVORA 成员","ja":"LIVORAメンバー","pt":"Membro LIVORA","ko":"LIVORA 회원","tr":"LIVORA üyesi"},
  "Add a bio about yourself 💚": {"ar":"أضف نبذة تعريفية عن نفسك 💚","es":"Añade una biografía sobre ti 💚","fr":"Ajoutez une biographie à votre sujet 💚","zh":"添加个人简介 💚","ja":"自己紹介を追加しましょう 💚","pt":"Adicione uma biografia sobre você 💚","ko":"자기소개를 추가하세요 💚","tr":"Kendin hakkında bir biyografi ekle 💚"},
  "No bio yet.": {"ar":"لا توجد نبذة تعريفية.","es":"Aún no hay biografía.","fr":"Aucune biographie pour le moment.","zh":"暂无简介。","ja":"自己紹介はまだありません。","pt":"Ainda não há biografia.","ko":"아직 소개가 없습니다.","tr":"Henüz biyografi yok."},
  "Requested": {"ar":"تم إرسال الطلب","es":"Solicitado","fr":"Demandé","zh":"已请求","ja":"リクエスト済み","pt":"Solicitado","ko":"요청됨","tr":"İstek gönderildi"},
  "Follow request": {"ar":"طلب متابعة","es":"Solicitar seguimiento","fr":"Demander à suivre","zh":"请求关注","ja":"フォローリクエスト","pt":"Solicitar para seguir","ko":"팔로우 요청","tr":"Takip isteği"},
  "Follow": {"ar":"متابعة","es":"Seguir","fr":"Suivre","zh":"关注","ja":"フォロー","pt":"Seguir","ko":"팔로우","tr":"Takip et"},
  "Message": {"ar":"مراسلة","es":"Mensaje","fr":"Message","zh":"发消息","ja":"メッセージ","pt":"Mensagem","ko":"메시지","tr":"Mesaj"},
  "Edit profile": {"ar":"تعديل الملف الشخصي","es":"Editar perfil","fr":"Modifier le profil","zh":"编辑个人资料","ja":"プロフィールを編集","pt":"Editar perfil","ko":"프로필 편집","tr":"Profili düzenle"},
  "More options": {"ar":"المزيد من الخيارات","es":"Más opciones","fr":"Plus d’options","zh":"更多选项","ja":"その他のオプション","pt":"Mais opções","ko":"더 보기","tr":"Daha fazla seçenek"},
  "Close menu": {"ar":"إغلاق القائمة","es":"Cerrar menú","fr":"Fermer le menu","zh":"关闭菜单","ja":"メニューを閉じる","pt":"Fechar menu","ko":"메뉴 닫기","tr":"Menüyü kapat"},
  "Profile link copied": {"ar":"تم نسخ رابط الملف الشخصي","es":"Enlace del perfil copiado","fr":"Lien du profil copié","zh":"个人资料链接已复制","ja":"プロフィールリンクをコピーしました","pt":"Link do perfil copiado","ko":"프로필 링크 복사됨","tr":"Profil bağlantısı kopyalandı"},
  "Sharing is unavailable right now": {"ar":"تعذرت المشاركة حالياً","es":"Compartir no está disponible ahora","fr":"Le partage est indisponible pour le moment","zh":"暂时无法分享","ja":"現在共有できません","pt":"O compartilhamento não está disponível agora","ko":"현재 공유할 수 없습니다","tr":"Paylaşım şu anda kullanılamıyor"},
  "Share profile": {"ar":"مشاركة الملف الشخصي","es":"Compartir perfil","fr":"Partager le profil","zh":"分享个人资料","ja":"プロフィールを共有","pt":"Compartilhar perfil","ko":"프로필 공유","tr":"Profili paylaş"},
  "Copy profile link": {"ar":"نسخ رابط الملف الشخصي","es":"Copiar enlace del perfil","fr":"Copier le lien du profil","zh":"复制个人资料链接","ja":"プロフィールリンクをコピー","pt":"Copiar link do perfil","ko":"프로필 링크 복사","tr":"Profil bağlantısını kopyala"},
  "Report account": {"ar":"إبلاغ عن الحساب","es":"Denunciar cuenta","fr":"Signaler le compte","zh":"举报账户","ja":"アカウントを報告","pt":"Denunciar conta","ko":"계정 신고","tr":"Hesabı bildir"},
  "Posts tab": {"ar":"المنشورات","es":"Publicaciones","fr":"Publications","zh":"帖子","ja":"投稿","pt":"Publicações","ko":"게시물","tr":"Gönderiler"},
  "Media": {"ar":"الوسائط","es":"Contenido multimedia","fr":"Médias","zh":"媒体","ja":"メディア","pt":"Mídia","ko":"미디어","tr":"Medya"},
  "Reposts": {"ar":"إعادة النشر","es":"Republicaciones","fr":"Republications","zh":"转发","ja":"リポスト","pt":"Republicações","ko":"리포스트","tr":"Yeniden paylaşımlar"},
  "No posts yet": {"ar":"لم تنشر أي محتوى حتى الآن","es":"Aún no hay publicaciones","fr":"Aucune publication pour le moment","zh":"暂无帖子","ja":"投稿はまだありません","pt":"Ainda não há publicações","ko":"아직 게시물이 없습니다","tr":"Henüz gönderi yok"},
  "No liked posts yet": {"ar":"لا توجد إعجابات حتى الآن","es":"Aún no hay publicaciones que te gusten","fr":"Aucune publication aimée pour le moment","zh":"暂无点赞的帖子","ja":"いいねした投稿はまだありません","pt":"Ainda não há publicações curtidas","ko":"좋아요한 게시물이 없습니다","tr":"Henüz beğenilen gönderi yok"},
  "No saved posts": {"ar":"لا توجد منشورات محفوظة","es":"No hay publicaciones guardadas","fr":"Aucune publication enregistrée","zh":"没有已保存的帖子","ja":"保存した投稿はありません","pt":"Não há publicações salvas","ko":"저장된 게시물이 없습니다","tr":"Kaydedilmiş gönderi yok"},
  "No reposts yet": {"ar":"لا توجد منشورات معاد نشرها حتى الآن","es":"Aún no hay republicaciones","fr":"Aucune republication pour le moment","zh":"暂无转发","ja":"リポストはまだありません","pt":"Ainda não há republicações","ko":"아직 리포스트가 없습니다","tr":"Henüz yeniden paylaşım yok"},
  "Posts will appear here as you interact with them.": {"ar":"ستظهر منشوراتك هنا عند التفاعل معها.","es":"Las publicaciones aparecerán aquí cuando interactúes con ellas.","fr":"Les publications apparaîtront ici lorsque vous interagirez avec elles.","zh":"互动过的帖子会显示在这里。","ja":"投稿に反応すると、ここに表示されます。","pt":"As publicações aparecerão aqui conforme você interagir com elas.","ko":"게시물과 상호작용하면 여기에 표시됩니다.","tr":"Etkileşim kurduğun gönderiler burada görünecek."},
  "No photos or videos yet": {"ar":"لا توجد صور أو مقاطع فيديو حتى الآن","es":"Aún no hay fotos ni videos","fr":"Aucune photo ni vidéo pour le moment","zh":"暂无照片或视频","ja":"写真や動画はまだありません","pt":"Ainda não há fotos ou vídeos","ko":"아직 사진이나 동영상이 없습니다","tr":"Henüz fotoğraf veya video yok"},
  "Photos and videos you publish will appear here.": {"ar":"ستظهر هنا الصور التي تنشرها.","es":"Las fotos y videos que publiques aparecerán aquí.","fr":"Les photos et vidéos que vous publiez apparaîtront ici.","zh":"你发布的照片和视频会显示在这里。","ja":"投稿した写真や動画がここに表示されます。","pt":"As fotos e vídeos que você publicar aparecerão aqui.","ko":"게시한 사진과 동영상이 여기에 표시됩니다.","tr":"Paylaştığın fotoğraf ve videolar burada görünür."},
  "Collaborative post": {"ar":"منشور مشترك","es":"Publicación colaborativa","fr":"Publication collaborative","zh":"协作帖子","ja":"共同投稿","pt":"Publicação colaborativa","ko":"공동 게시물","tr":"Ortak gönderi"},
  "Video": {"ar":"فيديو","es":"Video","fr":"Vidéo","zh":"视频","ja":"動画","pt":"Vídeo","ko":"동영상","tr":"Video"},
  "Photo": {"ar":"صورة","es":"Foto","fr":"Photo","zh":"照片","ja":"写真","pt":"Foto","ko":"사진","tr":"Fotoğraf"},
  "Undo repost": {"ar":"إلغاء إعادة النشر","es":"Deshacer republicación","fr":"Annuler la republication","zh":"取消转发","ja":"リポストを取り消す","pt":"Desfazer republicação","ko":"리포스트 취소","tr":"Yeniden paylaşımı geri al"},
  "Close dialog": {"ar":"إغلاق","es":"Cerrar","fr":"Fermer","zh":"关闭","ja":"閉じる","pt":"Fechar","ko":"닫기","tr":"Kapat"},
  "Following count": {"ar":"يتابع","es":"Siguiendo","fr":"Abonnements","zh":"关注","ja":"フォロー中","pt":"Seguindo","ko":"팔로잉","tr":"Takip edilenler"},
  "Follow action": {"ar":"متابعة","es":"Seguir","fr":"Suivre","zh":"关注","ja":"フォロー","pt":"Seguir","ko":"팔로우","tr":"Takip et"},
  "Share profile action": {"ar":"مشاركة الملف الشخصي","es":"Compartir perfil","fr":"Partager le profil","zh":"分享个人资料","ja":"プロフィールを共有","pt":"Compartilhar perfil","ko":"프로필 공유","tr":"Profili paylaş"},
  "Profile QR code": {"ar":"رمز QR للملف الشخصي","es":"Código QR del perfil","fr":"Code QR du profil","zh":"个人资料二维码","ja":"プロフィールのQRコード","pt":"Código QR do perfil","ko":"프로필 QR 코드","tr":"Profil QR kodu"},
  "Profile sharing message": {"ar":"شاهد الملف الشخصي على LIVORA","es":"Mira este perfil en LIVORA","fr":"Découvrez ce profil sur LIVORA","zh":"在 LIVORA 查看此个人资料","ja":"LIVORAでこのプロフィールを見てください","pt":"Veja este perfil no LIVORA","ko":"LIVORA에서 이 프로필을 확인하세요","tr":"Bu profili LIVORA'da görüntüle"},

  "You already have an open report for this content.": {"ar":"سبق وأرسلت بلاغاً عن هذا المحتوى، وبلاغك الحالي ما زال قيد المراجعة.","es":"Ya tienes un informe abierto sobre este contenido.","fr":"Vous avez déjà un signalement en cours pour ce contenu.","zh":"你已举报过此内容，当前举报仍在审核中。","ja":"このコンテンツに関する報告はすでに審査中です。","pt":"Você já tem uma denúncia aberta sobre este conteúdo.","ko":"이 콘텐츠에 대한 신고가 이미 검토 중입니다.","tr":"Bu içerik için zaten açık bir bildiriminiz var."},
  "Use a JPG, PNG, or WebP image under 5 MB.": {"ar":"استخدم صورة JPG أو PNG أو WebP بحجم أقل من 5 ميغابايت.","es":"Usa una imagen JPG, PNG o WebP de menos de 5 MB.","fr":"Utilisez une image JPG, PNG ou WebP de moins de 5 Mo.","zh":"请使用小于 5 MB 的 JPG、PNG 或 WebP 图片。","ja":"5 MB未満のJPG、PNG、WebP画像を使用してください。","pt":"Use uma imagem JPG, PNG ou WebP com menos de 5 MB.","ko":"5MB 미만의 JPG, PNG 또는 WebP 이미지를 사용하세요.","tr":"5 MB'tan küçük JPG, PNG veya WebP görseli kullanın."},
  "Image upload failed: ": {"ar":"فشل رفع الصورة: ","es":"Error al subir la imagen: ","fr":"Échec du téléversement de l’image : ","zh":"图片上传失败：","ja":"画像のアップロードに失敗しました：","pt":"Falha ao enviar a imagem: ","ko":"이미지 업로드 실패: ","tr":"Görsel yüklenemedi: "},
  "Deletion request received. Your account is pending for 30 days and can be restored during that period.": {"ar":"تم استلام طلب الحذف. حسابك معلّق لمدة 30 يوماً ويمكنك استعادته خلال المهلة.","es":"Hemos recibido tu solicitud. Tu cuenta quedará pendiente durante 30 días y podrás restaurarla en ese plazo.","fr":"Votre demande a été reçue. Votre compte sera en attente pendant 30 jours et pourra être restauré durant cette période.","zh":"已收到删除申请。你的账户将暂停 30 天，在此期间可以恢复。","ja":"削除リクエストを受け付けました。アカウントは30日間保留され、その期間中に復元できます。","pt":"Recebemos sua solicitação. Sua conta ficará pendente por 30 dias e poderá ser restaurada nesse período.","ko":"계정 삭제 요청이 접수되었습니다. 계정은 30일 동안 보류되며 이 기간에 복원할 수 있습니다.","tr":"Silme talebiniz alındı. Hesabınız 30 gün beklemede kalacak ve bu süre içinde geri yüklenebilecek."},
  "Your account is now private. Existing followers were kept.": {"ar":"أصبح حسابك خاصاً. المتابعون الحاليون احتُفظ بهم.","es":"Tu cuenta ahora es privada. Se conservaron tus seguidores actuales.","fr":"Votre compte est désormais privé. Vos abonnés actuels ont été conservés.","zh":"你的账户现已设为私密，现有粉丝不会受到影响。","ja":"アカウントが非公開になりました。既存のフォロワーはそのままです。","pt":"Sua conta agora é privada. Os seguidores atuais foram mantidos.","ko":"계정이 비공개로 전환되었습니다. 기존 팔로워는 유지됩니다.","tr":"Hesabınız artık gizli. Mevcut takipçileriniz korundu."},
  "Your account is now public.": {"ar":"أصبح حسابك عاماً.","es":"Tu cuenta ahora es pública.","fr":"Votre compte est désormais public.","zh":"你的账户现已公开。","ja":"アカウントが公開になりました。","pt":"Sua conta agora é pública.","ko":"계정이 공개로 전환되었습니다.","tr":"Hesabınız artık herkese açık."},
  "Your activity is visible.": {"ar":"سيظهر نشاطك للآخرين.","es":"Tu actividad es visible para los demás.","fr":"Votre activité est visible par les autres.","zh":"其他人可以看到你的活动状态。","ja":"あなたのアクティビティが他の人に表示されます。","pt":"Sua atividade está visível para outras pessoas.","ko":"다른 사람에게 내 활동 상태가 표시됩니다.","tr":"Etkinliğiniz diğer kişilere görünür."},
  "Your activity is hidden.": {"ar":"أخفيت حالة نشاطك عن الآخرين.","es":"Tu actividad está oculta para los demás.","fr":"Votre activité est masquée aux autres.","zh":"你的活动状态已对其他人隐藏。","ja":"あなたのアクティビティは他の人に表示されません。","pt":"Sua atividade está oculta para outras pessoas.","ko":"다른 사람에게 내 활동 상태가 숨겨집니다.","tr":"Etkinliğiniz diğer kişilerden gizlendi."},
  "A LIVORA member": {"ar":"أحد أعضاء LIVORA","es":"Un miembro de LIVORA","fr":"Un membre de LIVORA","zh":"一位 LIVORA 成员","ja":"LIVORAのメンバー","pt":"Um membro do LIVORA","ko":"LIVORA 회원","tr":"Bir LIVORA üyesi"},
  "Download link is ready. Check your Downloads folder.": {"ar":"تم تجهيز رابط التنزيل. تحقق من مجلد التنزيلات.","es":"El enlace de descarga está listo. Revisa tu carpeta de descargas.","fr":"Le lien de téléchargement est prêt. Consultez votre dossier Téléchargements.","zh":"下载链接已准备好。请查看下载文件夹。","ja":"ダウンロードリンクの準備ができました。ダウンロードフォルダを確認してください。","pt":"O link de download está pronto. Verifique sua pasta de downloads.","ko":"다운로드 링크가 준비되었습니다. 다운로드 폴더를 확인하세요.","tr":"İndirme bağlantısı hazır. İndirilenler klasörünüzü kontrol edin."},
  "Could not publish story. Check your connection and try again.": {"ar":"تعذر نشر القصة. تحقق من الإنترنت وحاول مرة أخرى.","es":"No se pudo publicar la historia. Comprueba tu conexión e inténtalo de nuevo.","fr":"Impossible de publier la story. Vérifiez votre connexion et réessayez.","zh":"无法发布快拍。请检查网络连接后重试。","ja":"ストーリーを投稿できませんでした。接続を確認して再試行してください。","pt":"Não foi possível publicar o story. Verifique sua conexão e tente novamente.","ko":"스토리를 게시할 수 없습니다. 연결을 확인하고 다시 시도하세요.","tr":"Hikâye paylaşılamadı. Bağlantınızı kontrol edip tekrar deneyin."},
  "Story reply sent.": {"ar":"تم إرسال ردك على القصة.","es":"Tu respuesta a la historia se envió.","fr":"Votre réponse à la story a été envoyée.","zh":"快拍回复已发送。","ja":"ストーリーへの返信を送信しました。","pt":"Sua resposta ao story foi enviada.","ko":"스토리 답장이 전송되었습니다.","tr":"Hikâye yanıtınız gönderildi."},
  "Could not send reply. Try again.": {"ar":"تعذر إرسال الرد. حاول مرة ثانية.","es":"No se pudo enviar la respuesta. Inténtalo de nuevo.","fr":"Impossible d’envoyer la réponse. Réessayez.","zh":"无法发送回复，请重试。","ja":"返信を送信できませんでした。もう一度お試しください。","pt":"Não foi possível enviar a resposta. Tente novamente.","ko":"답장을 보낼 수 없습니다. 다시 시도하세요.","tr":"Yanıt gönderilemedi. Tekrar deneyin."},
  "Sign in with Pi to reply.": {"ar":"سجّل الدخول عبر Pi للرد على القصة.","es":"Inicia sesión con Pi para responder a la historia.","fr":"Connectez-vous avec Pi pour répondre à la story.","zh":"请使用 Pi 登录以回复快拍。","ja":"ストーリーに返信するにはPiでログインしてください。","pt":"Entre com Pi para responder ao story.","ko":"스토리에 답장하려면 Pi로 로그인하세요.","tr":"Hikâyeye yanıt vermek için Pi ile giriş yapın."},
  "Sign in with Pi to react.": {"ar":"سجّل الدخول عبر Pi للتفاعل.","es":"Inicia sesión con Pi para reaccionar.","fr":"Connectez-vous avec Pi pour réagir.","zh":"请使用 Pi 登录以进行互动。","ja":"リアクションするにはPiでログインしてください。","pt":"Entre com Pi para reagir.","ko":"반응하려면 Pi로 로그인하세요.","tr":"Tepki vermek için Pi ile giriş yapın."},
  "❤️ sent to story.": {"ar":"أرسلت ❤️ على القصة.","es":"Enviaste ❤️ a la historia.","fr":"Vous avez envoyé ❤️ à la story.","zh":"已向快拍发送 ❤️。","ja":"ストーリーに❤️を送りました。","pt":"Você enviou ❤️ ao story.","ko":"스토리에 ❤️를 보냈습니다.","tr":"Hikâyeye ❤️ gönderildi."},
  "Could not send reaction. Try again.": {"ar":"تعذر إرسال التفاعل. حاول مرة ثانية.","es":"No se pudo enviar la reacción. Inténtalo de nuevo.","fr":"Impossible d’envoyer la réaction. Réessayez.","zh":"无法发送互动，请重试。","ja":"リアクションを送信できませんでした。もう一度お試しください。","pt":"Não foi possível enviar a reação. Tente novamente.","ko":"반응을 보낼 수 없습니다. 다시 시도하세요.","tr":"Tepki gönderilemedi. Tekrar deneyin."},
  "Loading story...": {"ar":"جاري تحميل القصة...","es":"Cargando historia...","fr":"Chargement de la story...","zh":"正在加载快拍...","ja":"ストーリーを読み込み中...","pt":"Carregando story...","ko":"스토리를 불러오는 중...","tr":"Hikâye yükleniyor."},
  "Choose photo": {"ar":"اختيار صورة","es":"Elegir foto","fr":"Choisir une photo","zh":"选择照片","ja":"写真を選択","pt":"Escolher foto","ko":"사진 선택","tr":"Fotoğraf seç"},
  "Choose video": {"ar":"اختيار فيديو","es":"Elegir video","fr":"Choisir une vidéo","zh":"选择视频","ja":"動画を選択","pt":"Escolher vídeo","ko":"동영상 선택","tr":"Video seç"},
  "Open advanced video editor": {"ar":"فتح محرر الفيديو المتقدم","es":"Abrir editor de video avanzado","fr":"Ouvrir l’éditeur vidéo avancé","zh":"打开高级视频编辑器","ja":"高度な動画エディターを開く","pt":"Abrir editor de vídeo avançado","ko":"고급 동영상 편집기 열기","tr":"Gelişmiş video düzenleyiciyi aç"},
  "Change file": {"ar":"تغيير الملف","es":"Cambiar archivo","fr":"Changer de fichier","zh":"更换文件","ja":"ファイルを変更","pt":"Alterar arquivo","ko":"파일 변경","tr":"Dosyayı değiştir"},
  "Video preview": {"ar":"معاينة الفيديو","es":"Vista previa del video","fr":"Aperçu vidéo","zh":"视频预览","ja":"動画プレビュー","pt":"Prévia do vídeo","ko":"동영상 미리보기","tr":"Video önizlemesi"},
  "Edit photo": {"ar":"تعديل الصورة","es":"Editar foto","fr":"Modifier la photo","zh":"编辑照片","ja":"写真を編集","pt":"Editar foto","ko":"사진 편집","tr":"Fotoğrafı düzenle"},
  "Ratio & manual crop": {"ar":"النسبة والقص اليدوي","es":"Relación y recorte manual","fr":"Format et recadrage manuel","zh":"比例与手动裁剪","ja":"比率と手動トリミング","pt":"Proporção e corte manual","ko":"비율 및 수동 자르기","tr":"Oran ve manuel kırpma"},
  "Text on photo": {"ar":"الكتابة على الصورة","es":"Texto en la foto","fr":"Texte sur la photo","zh":"照片文字","ja":"写真にテキスト","pt":"Texto na foto","ko":"사진에 텍스트","tr":"Fotoğrafa metin"},
  "Story audio settings": {"ar":"إعدادات صوت القصة","es":"Ajustes de audio de la historia","fr":"Paramètres audio de la story","zh":"快拍音频设置","ja":"ストーリーの音声設定","pt":"Configurações de áudio do story","ko":"스토리 오디오 설정","tr":"Hikâye ses ayarları"},
  "Choose audio file": {"ar":"اختيار ملف صوتي","es":"Elegir archivo de audio","fr":"Choisir un fichier audio","zh":"选择音频文件","ja":"音声ファイルを選択","pt":"Escolher arquivo de áudio","ko":"오디오 파일 선택","tr":"Ses dosyası seç"},
  "Drag to select": {
    "ar": "اسحب لتحديد الجزء",
    "es": "Arrastra para seleccionar",
    "fr": "Faites glisser pour sélectionner",
    "zh": "拖动以选择",
    "ja": "ドラッグして選択",
    "pt": "Arraste para selecionar",
    "ko": "드래그하여 선택",
    "tr": "Seçmek için sürükleyin"
  },
  "Reset selection": {
    "ar": "إعادة التحديد",
    "es": "Restablecer selección",
    "fr": "Réinitialiser la sélection",
    "zh": "重置选择",
    "ja": "選択をリセット",
    "pt": "Redefinir seleção",
    "ko": "선택 초기화",
    "tr": "Seçimi sıfırla"
  },
  "Free": {
    "ar": "حر",
    "es": "Libre",
    "fr": "Libre",
    "zh": "自由",
    "ja": "フリー",
    "pt": "Livre",
    "ko": "자유",
    "tr": "Serbest"
  },
  "Original": {
    "ar": "أصلية",
    "es": "Original",
    "fr": "Original",
    "zh": "原始",
    "ja": "オリジナル",
    "pt": "Original",
    "ko": "원본",
    "tr": "Orijinal"
  },
  "Warm": {
    "ar": "دافئة",
    "es": "Cálido",
    "fr": "Chaud",
    "zh": "暖色",
    "ja": "暖色",
    "pt": "Quente",
    "ko": "따뜻함",
    "tr": "Sıcak"
  },
  "Mono": {
    "ar": "أبيض وأسود",
    "es": "Monocromo",
    "fr": "Monochrome",
    "zh": "单色",
    "ja": "モノクロ",
    "pt": "Monocromático",
    "ko": "흑백",
    "tr": "Tek renk"
  },
  "Vivid": {
    "ar": "حيوية",
    "es": "Vívido",
    "fr": "Vif",
    "zh": "鲜艳",
    "ja": "鮮やか",
    "pt": "Vívido",
    "ko": "선명함",
    "tr": "Canlı"
  },
  "Rotate": {
    "ar": "تدوير",
    "es": "Girar",
    "fr": "Faire pivoter",
    "zh": "旋转",
    "ja": "回転",
    "pt": "Girar",
    "ko": "회전",
    "tr": "Döndür"
  },
  "Flip": {
    "ar": "قلب الصورة",
    "es": "Voltear",
    "fr": "Retourner",
    "zh": "翻转",
    "ja": "反転",
    "pt": "Virar",
    "ko": "뒤집기",
    "tr": "Çevir"
  },
  "Overlays": {
    "ar": "التراكيب",
    "es": "Superposiciones",
    "fr": "Superpositions",
    "zh": "叠加效果",
    "ja": "オーバーレイ",
    "pt": "Sobreposições",
    "ko": "오버레이",
    "tr": "Kaplamalar"
  },
  "None": {
    "ar": "بدون",
    "es": "Ninguno",
    "fr": "Aucun",
    "zh": "无",
    "ja": "なし",
    "pt": "Nenhum",
    "ko": "없음",
    "tr": "Yok"
  },
  "Soft": {
    "ar": "ناعم",
    "es": "Suave",
    "fr": "Doux",
    "zh": "柔和",
    "ja": "ソフト",
    "pt": "Suave",
    "ko": "부드럽게",
    "tr": "Yumuşak"
  },
  "Cinema": {
    "ar": "سينمائي",
    "es": "Cine",
    "fr": "Cinéma",
    "zh": "电影",
    "ja": "シネマ",
    "pt": "Cinema",
    "ko": "시네마",
    "tr": "Sinema"
  },
  "Frame": {
    "ar": "إطار",
    "es": "Marco",
    "fr": "Cadre",
    "zh": "边框",
    "ja": "フレーム",
    "pt": "Moldura",
    "ko": "프레임",
    "tr": "Çerçeve"
  },
  "Type text here...": {"ar": "اكتب النص هنا...", "es": "Escribe el texto aquí...", "fr": "Saisissez le texte ici...", "zh": "在此输入文字...", "ja": "ここにテキストを入力...", "pt": "Digite o texto aqui...", "ko": "여기에 텍스트 입력...", "tr": "Buraya metin yazın..."},
  "Text size": {"ar": "حجم النص", "es": "Tamaño del texto", "fr": "Taille du texte", "zh": "文字大小", "ja": "文字サイズ", "pt": "Tamanho do texto", "ko": "텍스트 크기", "tr": "Metin boyutu"},
  "Text position": {"ar": "مكان النص", "es": "Posición del texto", "fr": "Position du texte", "zh": "文字位置", "ja": "テキスト位置", "pt": "Posição do texto", "ko": "텍스트 위치", "tr": "Metin konumu"},
  "Mute original video sound": {"ar": "كتم صوت الفيديو الأصلي", "es": "Silenciar el audio original del video", "fr": "Couper le son original de la vidéo", "zh": "静音原视频", "ja": "元の動画音声をミュート", "pt": "Silenciar o áudio original do vídeo", "ko": "원본 동영상 소리 끄기", "tr": "Orijinal video sesini kapat"},
  "Remove audio": {"ar": "إزالة الصوت", "es": "Quitar audio", "fr": "Supprimer l’audio", "zh": "移除音频", "ja": "音声を削除", "pt": "Remover áudio", "ko": "오디오 제거", "tr": "Sesi kaldır"},
  "MP3, WAV, AAC or OGG · up to 20MB": {"ar": "MP3 أو WAV أو AAC أو OGG · حتى 20MB", "es": "MP3, WAV, AAC u OGG · hasta 20 MB", "fr": "MP3, WAV, AAC ou OGG · jusqu’à 20 Mo", "zh": "MP3、WAV、AAC 或 OGG · 最大 20MB", "ja": "MP3、WAV、AAC、OGG · 最大20MB", "pt": "MP3, WAV, AAC ou OGG · até 20 MB", "ko": "MP3, WAV, AAC 또는 OGG · 최대 20MB", "tr": "MP3, WAV, AAC veya OGG · en fazla 20 MB"},
  "Story editing tools": {"ar": "أدوات تعديل القصة", "es": "Herramientas de edición de historias", "fr": "Outils de modification de story", "zh": "快拍编辑工具", "ja": "ストーリー編集ツール", "pt": "Ferramentas de edição do story", "ko": "스토리 편집 도구", "tr": "Hikâye düzenleme araçları"},
  "Crop": {"ar": "قص", "es": "Recortar", "fr": "Rogner", "zh": "裁剪", "ja": "トリミング", "pt": "Cortar", "ko": "자르기", "tr": "Kırp"},
  "Text": {"ar": "نص", "es": "Texto", "fr": "Texte", "zh": "文字", "ja": "テキスト", "pt": "Texto", "ko": "텍스트", "tr": "Metin"},
  "Audio": {"ar": "صوت", "es": "Audio", "fr": "Audio", "zh": "音频", "ja": "音声", "pt": "Áudio", "ko": "오디오", "tr": "Ses"},
  "CAPTION": {"ar": "الوصف", "es": "DESCRIPCIÓN", "fr": "LÉGENDE", "zh": "说明", "ja": "キャプション", "pt": "LEGENDA", "ko": "캡션", "tr": "AÇIKLAMA"},
  "OPTIONAL": {"ar": "اختياري", "es": "OPCIONAL", "fr": "FACULTATIF", "zh": "可选", "ja": "任意", "pt": "OPCIONAL", "ko": "선택 사항", "tr": "İSTEĞE BAĞLI"},
  "Say something about this moment...": {"ar": "اكتب شيئاً عن هذه اللحظة...", "es": "Di algo sobre este momento...", "fr": "Dites quelque chose sur ce moment...", "zh": "说说此刻的感受...", "ja": "この瞬間について書いてみましょう...", "pt": "Diga algo sobre este momento...", "ko": "이 순간에 대해 적어보세요...", "tr": "Bu an hakkında bir şeyler yazın..."},
  "Please choose a supported image.": {"ar": "يرجى اختيار صورة مدعومة.", "es": "Elige una imagen compatible.", "fr": "Veuillez choisir une image compatible.", "zh": "请选择受支持的图片。", "ja": "対応している画像を選択してください。", "pt": "Escolha uma imagem compatível.", "ko": "지원되는 이미지를 선택하세요.", "tr": "Lütfen desteklenen bir görsel seçin."},
  "Photo must be 10MB or less.": {"ar": "يجب ألا يتجاوز حجم الصورة 10MB.", "es": "La foto debe tener un máximo de 10 MB.", "fr": "La photo doit faire 10 Mo maximum.", "zh": "照片大小不得超过 10MB。", "ja": "写真は10MB以下にしてください。", "pt": "A foto deve ter no máximo 10 MB.", "ko": "사진은 10MB 이하여야 합니다.", "tr": "Fotoğraf en fazla 10 MB olmalıdır."},
  "Choose an MP4, WebM or MOV video.": {"ar": "اختر فيديو بصيغة MP4 أو WebM أو MOV.", "es": "Elige un video MP4, WebM o MOV.", "fr": "Choisissez une vidéo MP4, WebM ou MOV.", "zh": "请选择 MP4、WebM 或 MOV 视频。", "ja": "MP4、WebM、MOV形式の動画を選択してください。", "pt": "Escolha um vídeo MP4, WebM ou MOV.", "ko": "MP4, WebM 또는 MOV 동영상을 선택하세요.", "tr": "MP4, WebM veya MOV video seçin."},
  "Video must be 50MB or less.": {"ar": "يجب ألا يتجاوز حجم الفيديو 50MB.", "es": "El video debe tener un máximo de 50 MB.", "fr": "La vidéo doit faire 50 Mo maximum.", "zh": "视频大小不得超过 50MB。", "ja": "動画は50MB以下にしてください。", "pt": "O vídeo deve ter no máximo 50 MB.", "ko": "동영상은 50MB 이하여야 합니다.", "tr": "Video en fazla 50 MB olmalıdır."},
  "Uploading story media": {"ar": "جارٍ رفع وسائط القصة", "es": "Subiendo contenido de la historia", "fr": "Téléversement du média de la story", "zh": "正在上传快拍媒体", "ja": "ストーリーメディアをアップロード中", "pt": "Enviando mídia do story", "ko": "스토리 미디어 업로드 중", "tr": "Hikâye medyası yükleniyor"},
  "Uploading audio": {"ar": "جارٍ رفع الصوت", "es": "Subiendo audio", "fr": "Téléversement de l’audio", "zh": "正在上传音频", "ja": "音声をアップロード中", "pt": "Enviando áudio", "ko": "오디오 업로드 중", "tr": "Ses yükleniyor"},
  "Saving story": {"ar": "جارٍ حفظ القصة", "es": "Guardando historia", "fr": "Enregistrement de la story", "zh": "正在保存快拍", "ja": "ストーリーを保存中", "pt": "Salvando story", "ko": "스토리 저장 중", "tr": "Hikâye kaydediliyor"},
  "Keep this window open until publishing is complete": {"ar": "يرجى إبقاء هذه النافذة مفتوحة حتى يكتمل النشر", "es": "Mantén esta ventana abierta hasta que termine la publicación", "fr": "Gardez cette fenêtre ouverte jusqu’à la fin de la publication", "zh": "请保持此窗口打开，直到发布完成", "ja": "公開が完了するまでこのウィンドウを開いたままにしてください", "pt": "Mantenha esta janela aberta até a publicação terminar", "ko": "게시가 완료될 때까지 이 창을 열어 두세요", "tr": "Yayın tamamlanana kadar bu pencereyi açık tutun"},
  "Story disappears after 24 hours": {"ar": "تختفي القصة تلقائياً بعد 24 ساعة", "es": "La historia desaparece después de 24 horas", "fr": "La story disparaît après 24 heures", "zh": "快拍将在24小时后消失", "ja": "ストーリーは24時間後に消えます", "pt": "O story desaparece após 24 horas", "ko": "스토리는 24시간 후 사라집니다", "tr": "Hikâye 24 saat sonra kaybolur"},
  "Share story": {"ar": "نشر القصة", "es": "Compartir historia", "fr": "Partager la story", "zh": "分享快拍", "ja": "ストーリーをシェア", "pt": "Compartilhar story", "ko": "스토리 공유", "tr": "Hikâyeyi paylaş"},
  "Next": {"ar": "التالي", "es": "Siguiente", "fr": "Suivant", "zh": "下一步", "ja": "次へ", "pt": "Avançar", "ko": "다음", "tr": "İleri"},
  "Story viewers": {"ar": "مشاهدو القصة", "es": "Espectadores de la historia", "fr": "Spectateurs de la story", "zh": "快拍观看者", "ja": "ストーリーの閲覧者", "pt": "Visualizadores do story", "ko": "스토리 시청자", "tr": "Hikâye izleyicileri"},
  "Loading viewers...": {"ar": "جارٍ تحميل المشاهدين...", "es": "Cargando espectadores...", "fr": "Chargement des spectateurs...", "zh": "正在加载观看者...", "ja": "閲覧者を読み込み中...", "pt": "Carregando visualizadores...", "ko": "시청자 불러오는 중...", "tr": "İzleyiciler yükleniyor..."},
  "No views yet.": {"ar": "لا توجد مشاهدات بعد.", "es": "Aún no hay visualizaciones.", "fr": "Aucune vue pour le moment.", "zh": "暂无观看记录。", "ja": "まだ閲覧はありません。", "pt": "Ainda não há visualizações.", "ko": "아직 조회수가 없습니다.", "tr": "Henüz görüntülenme yok."}};

function translateAppMessage(language: Language, arabic: string, english: string): string {
  if (language === "ar") return arabic;
  if (language === "en") return english;
  return appMessageTranslations[english]?.[language] || english;
}

const privacyPolicyContent: Record<Language, string[]> = {
  "ar": [
    "نحترم خصوصيتك ونعمل على حماية معلوماتك. توضح هذه السياسة البيانات التي يتعامل معها تطبيق LIVORA وكيفية استخدامها ومشاركتها والخيارات المتاحة لك.",
    "1. المعلومات التي نتعامل معها",
    "بيانات حساب Pi: معرّف Pi الفريد واسم المستخدم اللذان نتلقاهما عبر Pi Authentication عند تسجيل الدخول.",
    "بيانات الملف الشخصي: الاسم الظاهر والنبذة والموقع والموقع الإلكتروني وصور الملف الشخصي أو الغلاف التي تختار إضافتها.",
    "المحتوى والنشاط: المنشورات والصور ومقاطع الفيديو والقصص والتعليقات والإعجابات وإعادات النشر والمتابعات والمشاركات.",
    "الرسائل: محتوى الرسائل وبيانات المحادثات اللازمة لإيصال الرسائل إلى المشاركين فيها.",
    "التفضيلات والحالة: لغة التطبيق وإعداد إظهار حالة النشاط وبيانات الجلسة اللازمة لإبقائك مسجلاً للدخول.",
    "2. كيفية استخدام المعلومات",
    "نستخدم المعلومات لإنشاء حسابك وتشغيله، وتوفير ميزات LIVORA، وعرض المحتوى والوسائط، وإيصال الرسائل والإشعارات، وإظهار حالة النشاط وفق إعداداتك، وحماية الخدمة وتشخيص الأخطاء.",
    "3. المعلومات التي يمكن للآخرين رؤيتها",
    "قد تكون المنشورات والقصص والتعليقات والوسائط التي تنشرها في المساحات العامة مرئية لمستخدمي LIVORA. وقد تكون معلومات الملف الشخصي، مثل اسم المستخدم والاسم الظاهر والصورة والنبذة والموقع والموقع الإلكتروني، متاحة للعامة. الرسائل الخاصة مخصصة للمشاركين في المحادثة. لا تنشر معلومات لا ترغب في أن يراها الآخرون.",
    "4. مزودو الخدمة ومشاركة المعلومات",
    "تعتمد LIVORA على Pi Network للتحقق من تسجيل الدخول، وعلى Supabase لتوفير قاعدة البيانات والمصادقة وتخزين الملفات والخدمات الفورية. تُرسل المعلومات اللازمة إلى هذه الجهات لتشغيل الميزات المطلوبة. لا نبيع المعلومات الشخصية للمعلنين.",
    "5. التخزين والأمان",
    "نستخدم ضوابط الوصول وأذونات قاعدة البيانات لحماية الحسابات والمحادثات والملفات. تُخزّن جلسة تسجيل الدخول وتفضيل اللغة على جهازك. لا توجد وسيلة نقل أو تخزين إلكتروني آمنة بالكامل، ولذلك لا يمكن ضمان الأمان المطلق.",
    "6. الاحتفاظ بالمعلومات والتحكم فيها",
    "نحتفظ بالمعلومات ما دامت ضرورية لتشغيل الحسابات والميزات أو للامتثال للمتطلبات القانونية أو حل النزاعات. يمكنك تعديل معلومات ملفك الشخصي وحذف منشوراتك وتعليقاتك وقصصك باستخدام عناصر التحكم المتاحة داخل التطبيق. تتوقف القصص عن الظهور بعد 24 ساعة، لكن ذلك لا يعني بالضرورة حذف سجلاتها المخزنة فوراً. يمكنك تقديم طلب حذف الحساب من الإعدادات باستخدام خيار «طلب حذف الحساب». بعد تأكيد الطلب، يُعلّق الحساب لمدة 30 يوماً ولا يمكن استخدامه خلال هذه الفترة. يمكنك تسجيل الدخول مجدداً عبر Pi وإلغاء الطلب خلال فترة الانتظار لاستعادة الحساب. عند انتهاء فترة الانتظار، تُجدول عملية حذف حساب المصادقة والملف الشخصي والمحتوى والرسائل والملفات المرفوعة المرتبطة بالحساب. قد تظل المنشورات والوسائط العامة وروابط الملفات العامة متاحة خلال فترة الانتظار إلى أن يكتمل الحذف. وقد نحتفظ ببعض المعلومات إذا كان ذلك مطلوباً قانوناً أو ضرورياً لحل النزاعات أو حماية الخدمة.",
    "7. خياراتك",
    "يمكنك التحكم في ظهور حالة نشاطك من الإعدادات، وتغيير لغة التطبيق، وإدارة المحتوى باستخدام عناصر التحكم المتاحة. ويمكنك التوقف عن استخدام التطبيق في أي وقت. إزالة التطبيق من جهازك لا تحذف تلقائياً البيانات المخزنة على خوادمنا.",
    "8. خصوصية الأطفال",
    "الخدمة غير موجهة للأطفال دون السن المسموح به بموجب القوانين المعمول بها. إذا كنت تعتقد أن طفلاً قد زودنا بمعلومات شخصية، فتواصل معنا عبر البريد الإلكتروني:",
    "9. التغييرات وطرق التواصل",
    "قد نحدّث هذه السياسة عند تغيير الميزات أو ممارسات التعامل مع البيانات. سننشر النسخة المحدّثة وتاريخ مراجعتها داخل التطبيق. لطلبات الخصوصية أو حذف الحساب أو الاستفسارات، راسلنا عبر البريد الإلكتروني:"
  ],
  "en": [
    "We respect your privacy and work to protect your information. This policy explains what information LIVORA handles, how it is used and shared, and the choices available to you.",
    "1. Information we handle",
    "Pi account data: Your unique Pi identifier and username received through Pi Authentication when you sign in.",
    "Profile data: Your display name, bio, location, website, and profile or cover images that you choose to add.",
    "Content and activity: Posts, images, videos, stories, comments, likes, reposts, follows, and shares.",
    "Messages: Message content and conversation data needed to deliver messages to conversation participants.",
    "Preferences and status: App language, activity-visibility setting, and session data required to keep you signed in.",
    "2. How we use information",
    "We use information to create and operate your account, provide LIVORA features, display content and media, deliver messages and notifications, show activity status according to your settings, protect the service, and diagnose errors.",
    "3. What other users can see",
    "Posts, stories, comments, and media you publish in public areas may be visible to LIVORA users. Profile information such as your username, display name, photo, bio, location, and website may also be publicly visible. Private messages are intended for the participants in that conversation. Do not publish information you do not want others to see.",
    "4. Service providers and sharing",
    "LIVORA relies on Pi Network to verify sign-in and Supabase for database, authentication, file storage, and realtime services. Necessary information is sent to these providers to operate the requested features. We do not sell personal information to advertisers.",
    "5. Storage and security",
    "We use database access controls and permissions to protect accounts, conversations, and files. Your sign-in session and language preference are stored on your device. No electronic transmission or storage method is completely secure, so absolute security cannot be guaranteed.",
    "6. Retention and control",
    "We retain information while it is needed to operate accounts and features, comply with legal requirements, or resolve disputes. You can edit profile information and delete posts, comments, and stories using the available in-app controls. Stories stop appearing after 24 hours; this does not necessarily mean their stored records are immediately erased. You can submit an account-deletion request from Settings using the “Request account deletion” option. After you confirm, the account is suspended for 30 days and cannot be used during this period. You may sign in again through Pi and cancel the request during the waiting period to restore the account. When the waiting period ends, the authentication account, profile, content, messages, and associated uploaded files are scheduled for deletion. Public posts, media, and public file links may remain accessible during the waiting period until deletion is completed. We may retain certain information where required by law or necessary to resolve disputes or protect the service.",
    "7. Your choices",
    "You can control activity visibility in Settings, change the app language, and manage content using the available controls. You can stop using the app at any time. Removing the app from your device does not automatically delete data stored on our servers.",
    "8. Children's privacy",
    "The service is not directed to children below the age permitted by applicable law. If you believe a child has provided personal information, contact us at:",
    "9. Changes and contact",
    "We may update this policy when features or data practices change. The updated version and revision date will be published in the app. For privacy requests, account-deletion requests, or questions, email us at:"
  ],
  "es": [
    "Respetamos tu privacidad y protegemos tu información. Esta política explica qué información trata LIVORA, cómo se utiliza y comparte y qué opciones tienes.",
    "1. Información que tratamos",
    "Datos de la cuenta Pi: tu identificador único de Pi y tu nombre de usuario recibidos mediante Pi Authentication al iniciar sesión.",
    "Datos del perfil: nombre visible, biografía, ubicación, sitio web e imágenes de perfil o portada que decidas añadir.",
    "Contenido y actividad: publicaciones, imágenes, vídeos, historias, comentarios, Me gusta, republicaciones, seguimientos y contenido compartido.",
    "Mensajes: contenido y datos de conversación necesarios para entregar mensajes a sus participantes.",
    "Preferencias y estado: idioma de la aplicación, ajuste de visibilidad de actividad y datos de sesión necesarios para mantener tu sesión iniciada.",
    "2. Cómo utilizamos la información",
    "Utilizamos la información para gestionar tu cuenta, ofrecer las funciones de LIVORA, mostrar contenido y archivos multimedia, entregar mensajes y notificaciones, mostrar el estado de actividad según tus ajustes, proteger el servicio y diagnosticar errores.",
    "3. Qué pueden ver otros usuarios",
    "Las publicaciones, historias, comentarios y archivos multimedia que publiques en espacios públicos pueden ser visibles para usuarios de LIVORA. La información del perfil también puede ser pública. Los mensajes privados están destinados a los participantes de la conversación. No publiques información que no quieras que otros vean.",
    "4. Proveedores y uso compartido",
    "LIVORA utiliza Pi Network para verificar el inicio de sesión y Supabase para la base de datos, autenticación, almacenamiento y servicios en tiempo real. Se envía la información necesaria a estos proveedores. No vendemos información personal a anunciantes.",
    "5. Almacenamiento y seguridad",
    "Utilizamos controles de acceso y permisos para proteger cuentas, conversaciones y archivos. La sesión y el idioma se almacenan en tu dispositivo. Ningún método electrónico es completamente seguro, por lo que no se puede garantizar una seguridad absoluta.",
    "6. Conservación y control",
    "Conservamos la información mientras sea necesaria para operar cuentas y funciones, cumplir requisitos legales o resolver disputas. Puedes editar tu perfil y eliminar publicaciones, comentarios e historias desde la aplicación. Las historias dejan de mostrarse tras 24 horas, pero sus registros no necesariamente se eliminan de inmediato. Puedes solicitar la eliminación desde Ajustes. Tras confirmar, la cuenta se suspende durante 30 días y no puede utilizarse. Durante ese plazo puedes iniciar sesión mediante Pi y cancelar la solicitud para restaurarla. Al finalizar, se programa la eliminación de la cuenta de autenticación, el perfil, el contenido, los mensajes y los archivos asociados. El contenido y los enlaces públicos pueden seguir accesibles durante la espera. Podemos conservar información cuando lo exija la ley o sea necesario para resolver disputas o proteger el servicio.",
    "7. Tus opciones",
    "Puedes controlar la visibilidad de actividad en Ajustes, cambiar el idioma y gestionar el contenido. Puedes dejar de utilizar la aplicación cuando quieras. Desinstalarla no elimina automáticamente los datos de nuestros servidores.",
    "8. Privacidad de los menores",
    "El servicio no está dirigido a menores por debajo de la edad permitida por la ley. Si crees que un menor nos ha proporcionado información personal, escríbenos a:",
    "9. Cambios y contacto",
    "Podemos actualizar esta política si cambian las funciones o las prácticas de datos. La versión actualizada y su fecha se publicarán en la aplicación. Para solicitudes de privacidad, eliminación de cuenta o consultas, escríbenos a:"
  ],
  "fr": [
    "Nous respectons votre vie privée et protégeons vos informations. Cette politique explique les informations traitées par LIVORA, leur utilisation et leur partage, ainsi que vos choix.",
    "1. Informations traitées",
    "Compte Pi : votre identifiant Pi unique et votre nom d’utilisateur reçus via Pi Authentication lors de la connexion.",
    "Profil : nom affiché, bio, emplacement, site web et images de profil ou de couverture que vous choisissez d’ajouter.",
    "Contenu et activité : publications, images, vidéos, stories, commentaires, mentions J’aime, republications, abonnements et partages.",
    "Messages : contenu et données de conversation nécessaires à leur transmission aux participants.",
    "Préférences et statut : langue de l’application, visibilité de l’activité et données de session nécessaires à votre connexion.",
    "2. Utilisation des informations",
    "Nous utilisons ces informations pour gérer votre compte, fournir les fonctionnalités de LIVORA, afficher les contenus et médias, transmettre les messages et notifications, afficher le statut selon vos réglages, protéger le service et diagnostiquer les erreurs.",
    "3. Informations visibles par les autres",
    "Les publications, stories, commentaires et médias publiés dans les espaces publics peuvent être visibles par les utilisateurs de LIVORA. Les informations du profil peuvent également être publiques. Les messages privés sont destinés aux participants concernés. Ne publiez pas d’informations que vous ne souhaitez pas rendre visibles.",
    "4. Prestataires et partage",
    "LIVORA utilise Pi Network pour vérifier la connexion et Supabase pour la base de données, l’authentification, le stockage et les services en temps réel. Les informations nécessaires sont transmises à ces prestataires. Nous ne vendons pas les informations personnelles aux annonceurs.",
    "5. Stockage et sécurité",
    "Nous utilisons des contrôles d’accès pour protéger les comptes, conversations et fichiers. La session et la langue sont stockées sur votre appareil. Aucun moyen électronique n’est totalement sûr ; une sécurité absolue ne peut donc être garantie.",
    "6. Conservation et contrôle",
    "Nous conservons les informations aussi longtemps que nécessaire au fonctionnement du service, au respect de la loi ou au règlement des litiges. Vous pouvez modifier votre profil et supprimer vos publications, commentaires et stories dans l’application. Les stories disparaissent après 24 heures, sans que leurs enregistrements soient nécessairement supprimés immédiatement. Vous pouvez demander la suppression du compte dans les paramètres. Après confirmation, le compte est suspendu pendant 30 jours et inutilisable. Vous pouvez vous reconnecter via Pi et annuler la demande pendant ce délai pour restaurer le compte. À son terme, la suppression du compte d’authentification, du profil, du contenu, des messages et des fichiers associés est programmée. Les contenus et liens publics peuvent rester accessibles pendant l’attente. Certaines informations peuvent être conservées si la loi l’exige ou pour régler des litiges ou protéger le service.",
    "7. Vos choix",
    "Vous pouvez gérer la visibilité de votre activité, modifier la langue et gérer vos contenus dans les paramètres. Vous pouvez cesser d’utiliser l’application à tout moment. La désinstaller ne supprime pas automatiquement les données de nos serveurs.",
    "8. Vie privée des enfants",
    "Le service ne s’adresse pas aux enfants n’ayant pas atteint l’âge autorisé par la loi applicable. Si vous pensez qu’un enfant nous a transmis des informations personnelles, contactez-nous à :",
    "9. Modifications et contact",
    "Nous pouvons actualiser cette politique si les fonctionnalités ou les pratiques relatives aux données changent. La version mise à jour et sa date seront publiées dans l’application. Pour toute demande relative à la confidentialité, à la suppression d’un compte ou toute question, écrivez-nous à :"
  ],
  "zh": [
    "我们尊重您的隐私并致力于保护您的信息。本政策说明 LIVORA 处理的信息、使用和共享方式，以及您可作出的选择。",
    "1. 我们处理的信息",
    "Pi 账户数据：您通过 Pi Authentication 登录时收到的唯一 Pi 标识符和用户名。",
    "个人资料：您选择添加的显示名称、简介、位置、网站以及头像或封面图片。",
    "内容与活动：帖子、图片、视频、快拍、评论、点赞、转发、关注和分享。",
    "消息：向对话参与者传递消息所需的消息内容和对话数据。",
    "偏好与状态：应用语言、活动状态可见性设置，以及保持登录所需的会话数据。",
    "2. 信息的使用方式",
    "我们使用信息管理账户、提供 LIVORA 功能、展示内容和媒体、发送消息与通知、按设置显示活动状态、保护服务并诊断错误。",
    "3. 其他用户可以看到的信息",
    "您在公开区域发布的帖子、快拍、评论和媒体可能对 LIVORA 用户可见。个人资料信息也可能公开。私信仅供对话参与者使用。请勿发布不希望他人看到的信息。",
    "4. 服务提供商与共享",
    "LIVORA 使用 Pi Network 验证登录，并使用 Supabase 提供数据库、身份验证、文件存储和实时服务。必要信息会发送给这些服务提供商。我们不会向广告商出售个人信息。",
    "5. 存储与安全",
    "我们使用访问控制保护账户、对话和文件。登录会话和语言偏好存储在您的设备上。任何电子传输或存储方式都无法保证绝对安全。",
    "6. 信息保留与控制",
    "我们会在运营服务、遵守法律或解决争议所需期间保留信息。您可以在应用内修改资料并删除帖子、评论和快拍。快拍在 24 小时后停止显示，但其存储记录不一定立即删除。您可以在设置中申请删除账户。确认后账户暂停 30 天，期间无法使用。您可在等待期内通过 Pi 重新登录并取消申请以恢复账户。等待期结束后，将安排删除身份验证账户、资料、内容、消息及相关上传文件。公开内容和链接在等待期间可能仍可访问。法律要求或为解决争议、保护服务所必需时，我们可能保留部分信息。",
    "7. 您的选择",
    "您可以在设置中管理活动状态可见性、更改应用语言并管理内容。您可以随时停止使用应用。卸载应用不会自动删除服务器上的数据。",
    "8. 儿童隐私",
    "本服务不面向低于适用法律规定年龄的儿童。如您认为儿童向我们提供了个人信息，请通过以下邮箱联系：",
    "9. 政策变更与联系",
    "功能或数据处理方式变化时，我们可能更新本政策。更新版本和修订日期将在应用内发布。隐私请求、账户删除请求或其他问题，请发送邮件至："
  ],
  "ja": [
    "私たちはプライバシーを尊重し、情報の保護に努めます。このポリシーでは、LIVORA が取り扱う情報、その利用・共有方法、お客様の選択肢を説明します。",
    "1. 取り扱う情報",
    "Pi アカウント：Pi Authentication でログインした際に受け取る一意の Pi 識別子とユーザー名。",
    "プロフィール：追加を選択した表示名、自己紹介、所在地、ウェブサイト、プロフィール画像またはカバー画像。",
    "コンテンツとアクティビティ：投稿、画像、動画、ストーリー、コメント、いいね、再投稿、フォロー、共有。",
    "メッセージ：会話の参加者に届けるために必要なメッセージ内容と会話データ。",
    "設定とステータス：アプリの言語、アクティビティ表示設定、ログイン維持に必要なセッションデータ。",
    "2. 情報の利用方法",
    "アカウントの運用、LIVORA の機能提供、コンテンツ表示、メッセージと通知の配信、設定に応じたステータス表示、サービス保護、エラー診断に情報を利用します。",
    "3. 他のユーザーに表示される情報",
    "公開エリアに投稿した内容は LIVORA ユーザーに表示される場合があります。プロフィール情報も公開される場合があります。プライベートメッセージは会話参加者向けです。公開したくない情報は投稿しないでください。",
    "4. サービス提供者と共有",
    "LIVORA はログイン確認に Pi Network を、データベース、認証、ファイル保存、リアルタイムサービスに Supabase を利用します。必要な情報が提供者に送信されます。広告主に個人情報を販売することはありません。",
    "5. 保存とセキュリティ",
    "アクセス制御を使用してアカウント、会話、ファイルを保護します。ログインセッションと言語設定は端末に保存されます。電子的な送信や保存に絶対安全な方法はなく、完全な安全性は保証できません。",
    "6. 情報の保持と管理",
    "サービス運用、法令遵守、紛争解決に必要な期間、情報を保持します。アプリ内でプロフィールを編集し、投稿、コメント、ストーリーを削除できます。ストーリーは24時間後に表示されなくなりますが、保存記録が直ちに削除されるとは限りません。設定からアカウント削除を申請できます。確認後、アカウントは30日間停止され、その間は使用できません。待機期間中に Pi で再ログインして申請を取り消すと復元できます。期間終了後、認証アカウント、プロフィール、コンテンツ、メッセージ、関連ファイルの削除が予定されます。公開コンテンツやリンクは待機中も利用可能な場合があります。法律上必要な場合や紛争解決、サービス保護のため、一部情報を保持することがあります。",
    "7. お客様の選択",
    "設定でアクティビティの表示範囲を管理し、言語を変更してコンテンツを管理できます。いつでも利用を停止できます。アプリを削除してもサーバー上のデータは自動削除されません。",
    "8. 子どものプライバシー",
    "本サービスは適用法で認められる年齢未満の子どもを対象としていません。子どもが個人情報を提供したと思われる場合は、次のメールアドレスまでご連絡ください：",
    "9. 変更とお問い合わせ",
    "機能やデータの取り扱いが変わった場合、このポリシーを更新することがあります。更新版と改定日はアプリ内に掲載します。プライバシーやアカウント削除に関する依頼、ご質問は次のメールアドレスまでご連絡ください："
  ],
  "pt": [
    "Respeitamos sua privacidade e trabalhamos para proteger suas informações. Esta política explica quais informações a LIVORA trata, como são usadas e compartilhadas e quais opções você tem.",
    "1. Informações tratadas",
    "Conta Pi: seu identificador Pi exclusivo e nome de usuário recebidos pelo Pi Authentication ao entrar.",
    "Perfil: nome de exibição, biografia, localização, site e imagens de perfil ou capa que você decidir adicionar.",
    "Conteúdo e atividade: publicações, imagens, vídeos, stories, comentários, curtidas, republicações, seguimentos e compartilhamentos.",
    "Mensagens: conteúdo e dados da conversa necessários para entregar mensagens aos participantes.",
    "Preferências e status: idioma do aplicativo, configuração de visibilidade da atividade e dados de sessão necessários para manter sua conexão.",
    "2. Como usamos as informações",
    "Usamos informações para operar sua conta, fornecer recursos da LIVORA, exibir conteúdo e mídia, entregar mensagens e notificações, mostrar o status conforme suas configurações, proteger o serviço e diagnosticar erros.",
    "3. O que outros usuários podem ver",
    "Publicações, stories, comentários e mídias em áreas públicas podem ficar visíveis aos usuários da LIVORA. Informações do perfil também podem ser públicas. Mensagens privadas destinam-se aos participantes da conversa. Não publique informações que não deseja tornar visíveis.",
    "4. Prestadores e compartilhamento",
    "A LIVORA usa a Pi Network para verificar o login e a Supabase para banco de dados, autenticação, armazenamento e serviços em tempo real. As informações necessárias são enviadas a esses provedores. Não vendemos informações pessoais a anunciantes.",
    "5. Armazenamento e segurança",
    "Usamos controles de acesso para proteger contas, conversas e arquivos. A sessão e o idioma ficam armazenados no dispositivo. Nenhum método eletrônico é totalmente seguro; portanto, não é possível garantir segurança absoluta.",
    "6. Retenção e controle",
    "Mantemos informações enquanto forem necessárias para operar o serviço, cumprir exigências legais ou resolver disputas. Você pode editar o perfil e excluir publicações, comentários e stories no aplicativo. Stories deixam de aparecer após 24 horas, mas seus registros não são necessariamente apagados imediatamente. Você pode solicitar a exclusão da conta em Configurações. Após a confirmação, a conta fica suspensa por 30 dias e não pode ser usada. Durante esse prazo, você pode entrar pelo Pi e cancelar a solicitação para restaurá-la. Ao fim do prazo, será programada a exclusão da conta de autenticação, perfil, conteúdo, mensagens e arquivos associados. Conteúdos e links públicos podem continuar acessíveis durante a espera. Podemos manter informações quando exigido por lei ou necessário para resolver disputas ou proteger o serviço.",
    "7. Suas opções",
    "Você pode controlar a visibilidade da atividade, alterar o idioma e gerenciar conteúdo em Configurações. Pode parar de usar o aplicativo a qualquer momento. Remover o aplicativo não exclui automaticamente os dados armazenados nos servidores.",
    "8. Privacidade de crianças",
    "O serviço não se destina a crianças abaixo da idade permitida pela legislação aplicável. Se acredita que uma criança forneceu informações pessoais, entre em contato pelo e-mail:",
    "9. Alterações e contato",
    "Podemos atualizar esta política quando os recursos ou práticas de dados mudarem. A versão atualizada e a data serão publicadas no aplicativo. Para solicitações de privacidade, exclusão de conta ou dúvidas, escreva para:"
  ],
  "ko": [
    "당사는 개인정보를 존중하고 보호하기 위해 노력합니다. 이 정책은 LIVORA가 처리하는 정보, 이용 및 공유 방식과 사용자의 선택 사항을 설명합니다.",
    "1. 처리하는 정보",
    "Pi 계정: Pi Authentication 로그인 시 제공되는 고유 Pi 식별자와 사용자 이름.",
    "프로필: 직접 추가하기로 선택한 표시 이름, 소개, 위치, 웹사이트, 프로필 또는 커버 이미지.",
    "콘텐츠 및 활동: 게시물, 이미지, 동영상, 스토리, 댓글, 좋아요, 재게시, 팔로우 및 공유.",
    "메시지: 대화 참여자에게 전달하는 데 필요한 메시지 내용과 대화 데이터.",
    "환경설정 및 상태: 앱 언어, 활동 공개 설정, 로그인 유지를 위한 세션 데이터.",
    "2. 정보 이용 방법",
    "계정 운영, LIVORA 기능 제공, 콘텐츠 표시, 메시지와 알림 전달, 설정에 따른 활동 상태 표시, 서비스 보호 및 오류 진단을 위해 정보를 사용합니다.",
    "3. 다른 사용자에게 표시되는 정보",
    "공개 영역에 게시한 콘텐츠는 LIVORA 사용자에게 표시될 수 있습니다. 프로필 정보도 공개될 수 있습니다. 비공개 메시지는 대화 참여자만을 위한 것입니다. 공개를 원하지 않는 정보는 게시하지 마세요.",
    "4. 서비스 제공업체 및 공유",
    "LIVORA는 로그인 확인에 Pi Network를, 데이터베이스·인증·파일 저장·실시간 서비스에 Supabase를 사용합니다. 필요한 정보가 해당 업체에 전달됩니다. 개인정보를 광고주에게 판매하지 않습니다.",
    "5. 저장 및 보안",
    "접근 제어를 사용해 계정, 대화 및 파일을 보호합니다. 로그인 세션과 언어 설정은 기기에 저장됩니다. 완전히 안전한 전자 전송 또는 저장 방식은 없으므로 절대적인 보안을 보장할 수 없습니다.",
    "6. 정보 보관 및 관리",
    "서비스 운영, 법적 의무 준수 또는 분쟁 해결에 필요한 동안 정보를 보관합니다. 앱에서 프로필을 수정하고 게시물, 댓글 및 스토리를 삭제할 수 있습니다. 스토리는 24시간 후 표시되지 않지만 저장 기록이 즉시 삭제되는 것은 아닙니다. 설정에서 계정 삭제를 요청할 수 있습니다. 확인 후 계정은 30일간 정지되며 사용할 수 없습니다. 대기 기간 중 Pi로 다시 로그인해 요청을 취소하면 계정을 복구할 수 있습니다. 기간이 끝나면 인증 계정, 프로필, 콘텐츠, 메시지 및 관련 파일의 삭제가 예약됩니다. 공개 콘텐츠와 링크는 대기 기간 중 계속 접근 가능할 수 있습니다. 법률상 요구되거나 분쟁 해결 및 서비스 보호에 필요한 경우 일부 정보를 보관할 수 있습니다.",
    "7. 사용자의 선택",
    "설정에서 활동 공개 여부와 앱 언어를 변경하고 콘텐츠를 관리할 수 있습니다. 언제든 앱 사용을 중단할 수 있습니다. 앱을 삭제해도 서버 데이터는 자동으로 삭제되지 않습니다.",
    "8. 아동 개인정보 보호",
    "본 서비스는 관련 법률이 허용하는 연령 미만의 아동을 대상으로 하지 않습니다. 아동이 개인정보를 제공했다고 생각되면 다음 이메일로 문의해 주세요:",
    "9. 변경 및 문의",
    "기능이나 데이터 처리 방식이 변경되면 정책을 업데이트할 수 있습니다. 업데이트 버전과 개정일은 앱에 게시됩니다. 개인정보 또는 계정 삭제 요청과 문의는 다음 이메일로 보내 주세요:"
  ],
  "tr": [
    "Gizliliğinize saygı duyuyor ve bilgilerinizi korumaya çalışıyoruz. Bu politika, LIVORA'nın işlediği bilgileri, bunların kullanım ve paylaşımını ve seçeneklerinizi açıklar.",
    "1. İşlediğimiz bilgiler",
    "Pi hesabı: Pi Authentication ile giriş yaptığınızda alınan benzersiz Pi kimliğiniz ve kullanıcı adınız.",
    "Profil: eklemeyi seçtiğiniz görünen ad, biyografi, konum, web sitesi ve profil veya kapak görselleri.",
    "İçerik ve etkinlik: gönderiler, görseller, videolar, hikâyeler, yorumlar, beğeniler, yeniden paylaşımlar, takipler ve paylaşımlar.",
    "Mesajlar: mesajları konuşma katılımcılarına iletmek için gereken içerik ve konuşma verileri.",
    "Tercihler ve durum: uygulama dili, etkinlik görünürlüğü ayarı ve oturumu açık tutmak için gereken veriler.",
    "2. Bilgileri nasıl kullanıyoruz",
    "Bilgileri hesabınızı işletmek, LIVORA özelliklerini sunmak, içerikleri görüntülemek, mesaj ve bildirimleri iletmek, ayarlarınıza göre etkinlik durumunu göstermek, hizmeti korumak ve hataları teşhis etmek için kullanırız.",
    "3. Diğer kullanıcıların görebilecekleri",
    "Herkese açık alanlarda paylaştığınız içerikler LIVORA kullanıcılarına görünebilir. Profil bilgileriniz de herkese açık olabilir. Özel mesajlar yalnızca konuşma katılımcılarına yöneliktir. Başkalarının görmesini istemediğiniz bilgileri paylaşmayın.",
    "4. Hizmet sağlayıcıları ve paylaşım",
    "LIVORA giriş doğrulaması için Pi Network'ü; veritabanı, kimlik doğrulama, dosya depolama ve gerçek zamanlı hizmetler için Supabase'i kullanır. Gerekli bilgiler bu sağlayıcılara iletilir. Kişisel bilgileri reklamverenlere satmayız.",
    "5. Depolama ve güvenlik",
    "Hesapları, konuşmaları ve dosyaları korumak için erişim denetimleri kullanırız. Oturum ve dil tercihi cihazınızda saklanır. Hiçbir elektronik yöntem tamamen güvenli olmadığından mutlak güvenlik garanti edilemez.",
    "6. Saklama ve kontrol",
    "Bilgileri hizmeti işletmek, yasal yükümlülüklere uymak veya anlaşmazlıkları çözmek için gerekli olduğu sürece saklarız. Profilinizi düzenleyebilir, gönderi, yorum ve hikâyelerinizi uygulama içinden silebilirsiniz. Hikâyeler 24 saat sonra görünmez olur ancak kayıtları hemen silinmeyebilir. Ayarlar bölümünden hesap silme talebi gönderebilirsiniz. Onaydan sonra hesap 30 gün askıya alınır ve kullanılamaz. Bu süre içinde Pi ile yeniden giriş yapıp talebi iptal ederek hesabı geri yükleyebilirsiniz. Süre sonunda kimlik doğrulama hesabı, profil, içerik, mesajlar ve ilişkili dosyaların silinmesi planlanır. Herkese açık içerik ve bağlantılar bekleme süresince erişilebilir kalabilir. Yasa gerektirirse veya anlaşmazlıkları çözmek ya da hizmeti korumak için gerekliyse bazı bilgileri saklayabiliriz.",
    "7. Seçimleriniz",
    "Ayarlar'dan etkinlik görünürlüğünü kontrol edebilir, uygulama dilini değiştirebilir ve içeriği yönetebilirsiniz. Uygulamayı istediğiniz zaman kullanmayı bırakabilirsiniz. Uygulamayı kaldırmak sunucudaki verileri otomatik silmez.",
    "8. Çocukların gizliliği",
    "Hizmet, yürürlükteki yasaların izin verdiği yaşın altındaki çocuklara yönelik değildir. Bir çocuğun kişisel bilgi verdiğini düşünüyorsanız şu e-posta adresinden bize ulaşın:",
    "9. Değişiklikler ve iletişim",
    "Özellikler veya veri uygulamaları değiştiğinde bu politikayı güncelleyebiliriz. Güncel sürüm ve revizyon tarihi uygulamada yayımlanır. Gizlilik, hesap silme talepleri veya sorularınız için şu adrese e-posta gönderin:"
  ]
};

export default function App() {
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const [profileBioExpanded, setProfileBioExpanded] = useState(false);
  const [profileAuthoredPostCount, setProfileAuthoredPostCount] = useState(0);
  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem("livora-language") as Language | null;
      return saved && languages.some(item => item.code === saved) ? saved : "ar";
    } catch { return "ar"; }
  });
  useEffect(() => {
    try { localStorage.setItem("livora-language", language); } catch (error) { console.warn("Could not save language preference:", error); }
  }, [language]);
  const [activePage, setActivePage] = useState("home");
  const [tokenWalletTab, setTokenWalletTab] = useState<"overview" | "purchase" | "history" | "earnings" | "security" | "rewards" | "convert">("overview");
  const [walletHistoryFilter, setWalletHistoryFilter] = useState<"all" | "credit" | "debit">("all");
  const [walletHistorySearch, setWalletHistorySearch] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [feedCursor, setFeedCursor] = useState<string | null>(null);
  const [feedHasMore, setFeedHasMore] = useState(true);
  const [feedLoadingMore, setFeedLoadingMore] = useState(false);
  const feedLoadingMoreRef = useRef(false);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [collaborationCandidates, setCollaborationCandidates] = useState<ChatProfile[]>([]);
  const [selectedPostCollaboratorIds, setSelectedPostCollaboratorIds] = useState<string[]>([]);
  const [collaborationSearch, setCollaborationSearch] = useState("");
  const [collaborationCandidatesLoading, setCollaborationCandidatesLoading] = useState(false);
  const [collaborationInvites, setCollaborationInvites] = useState<Array<{id:string;post_id:string;creator_id:string;creatorName:string;creatorAvatar:string|null;postPreview:string;created_at:string}>>([]);
  const [collaborationRespondingId, setCollaborationRespondingId] = useState<string|null>(null);
  const [stories, setStories] = useState<LivoraStory[]>([]);
  const [showStoryCreate, setShowStoryCreate] = useState(false);
  const [showVideoEditor, setShowVideoEditor] = useState(false);
  const [reelSoundOn, setReelSoundOn] = useState(false);
  const [showReelDiscovery, setShowReelDiscovery] = useState(false);
  const [reelSearchQuery, setReelSearchQuery] = useState("");
  const [shareReelPost, setShareReelPost] = useState<Post | null>(null);
  const [sharingReelTo, setSharingReelTo] = useState<string | null>(null);
  const [selectedReelRecipients, setSelectedReelRecipients] = useState<string[]>([]);
  const [reelShareMessage, setReelShareMessage] = useState("");
  const [reelFriendSearch, setReelFriendSearch] = useState("");
  const [downloadingReelId, setDownloadingReelId] = useState<string | number | null>(null);
  const [fullscreenReelId, setFullscreenReelId] = useState<string | number | null>(null);
  const [profileReelViewerIndex, setProfileReelViewerIndex] = useState<number | null>(null);
  const profileReelTouchStartYRef = useRef<number | null>(null);
  // Holds an explicitly requested Reel until the user manually navigates away.
  const pendingSelectedReelIdRef = useRef<string | null>(null);
  const [reelZoom, setReelZoom] = useState({ scale: 1, x: 0, y: 0 });
  const reelGestureRef = useRef<{ mode: "pinch" | "pan" | "swipe" | null; startDistance: number; startScale: number; startX: number; startY: number; startMidX: number; startMidY: number } | null>(null);
  useEffect(() => {
    if (fullscreenReelId === null) return;
    const exitOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setFullscreenReelId(null); };
    window.addEventListener("keydown", exitOnEscape);
    return () => window.removeEventListener("keydown", exitOnEscape);
  }, [fullscreenReelId]);
  useEffect(() => {
    if (profileReelViewerIndex === null) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setProfileReelViewerIndex(null); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [profileReelViewerIndex]);
  useEffect(() => {
    const closeReelMenuOutside = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest(".reel-more-native")) return;
      document.querySelectorAll(".reel-more-native.is-open").forEach((menu) => {
        menu.classList.remove("is-open");
        menu.querySelector(".reel-more-trigger")?.setAttribute("aria-expanded", "false");
      });
    };
    document.addEventListener("pointerdown", closeReelMenuOutside, true);
    return () => document.removeEventListener("pointerdown", closeReelMenuOutside, true);
  }, []);
  const [reelSearchSettled, setReelSearchSettled] = useState("");
  useEffect(() => {
    const query = reelSearchQuery.trim();
    if (!query) { setReelSearchSettled(""); return; }
    const timer = window.setTimeout(() => setReelSearchSettled(query), 650);
    return () => window.clearTimeout(timer);
  }, [reelSearchQuery]);
  const [reelDiscoveryTab, setReelDiscoveryTab] = useState<"tags" | "music" | "people" | "more">("tags");
  const [reelDiscoverySort, setReelDiscoverySort] = useState<"latest" | "popular">("latest");
  const [reelPeopleResults, setReelPeopleResults] = useState<ChatProfile[]>([]);
  const [reelPeopleLoading, setReelPeopleLoading] = useState(false);
  const [reelSearchHistory, setReelSearchHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("livora-reel-search-history");
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string").slice(0, 8) : [];
    } catch { return []; }
  });
  const saveReelSearch = (value: string) => {
    const query = value.trim();
    if (!query) return;
    setReelSearchHistory((current) => {
      const next = [query, ...current.filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, 8);
      try { localStorage.setItem("livora-reel-search-history", JSON.stringify(next)); } catch (error) { console.warn("Could not save reel search history:", error); }
      return next;
    });
  };
  const removeReelSearchHistoryItem = (value: string) => {
    setReelSearchHistory((current) => {
      const next = current.filter((item) => item !== value);
      try { localStorage.setItem("livora-reel-search-history", JSON.stringify(next)); } catch (error) { console.warn("Could not update reel search history:", error); }
      return next;
    });
  };
  const clearReelSearchHistory = () => {
    setReelSearchHistory([]);
    try { localStorage.removeItem("livora-reel-search-history"); } catch (error) { console.warn("Could not clear reel search history:", error); }
  };
  const [pausedReelIds, setPausedReelIds] = useState<Set<string | number>>(new Set());
  const [doubleTapHeartIds, setDoubleTapHeartIds] = useState<Set<string | number>>(new Set());
  const reelClickTimerRef = useRef<number | null>(null);
  const userPausedVideoRef = useRef<HTMLVideoElement | null>(null);
  const [reelFile, setReelFile] = useState<File | null>(null);
  const [reelCaption, setReelCaption] = useState("");
  const [reelPreviewUrl, setReelPreviewUrl] = useState<string | null>(null);
  const [reelPublishing, setReelPublishing] = useState(false);
  const [reelUploadProgress, setReelUploadProgress] = useState(0);
  // Keep the Reel playback controller mounted while the Reels page is open.
  // Post updates (likes/comments) must not restart every video or reset playback.
  useEffect(() => {
    if (activePage !== "reels") return;
    const reelList = document.querySelector<HTMLElement>(".reels-list");
    if (!reelList) return;

    // Preserve an explicitly selected profile/shared Reel. Only ordinary entry
    // into the Reels tab should reset the list to its first item.
    const hasExplicitSelection = pendingSelectedReelIdRef.current !== null;
    const resetInitialReelPosition = () => {
      if (pendingSelectedReelIdRef.current !== null) return;
      reelList.scrollTop = 0;
      reelList.scrollTo({ top: 0, left: 0, behavior: "auto" });
    };
    if (!hasExplicitSelection) resetInitialReelPosition();
    let initialPositionFrame = 0;
    let initialPositionFrame2 = 0;
    let initialPositionTimeout = 0;
    // Apply the reset after the Reels cards have completed layout and scroll-snap setup.
    initialPositionFrame = window.requestAnimationFrame(() => {
      resetInitialReelPosition();
      initialPositionFrame2 = window.requestAnimationFrame(resetInitialReelPosition);
    });
    initialPositionTimeout = window.setTimeout(resetInitialReelPosition, 120);

    let reelVideos: HTMLVideoElement[] = [];
    let activeVideo: HTMLVideoElement | null = null;
    let frame = 0;
    // Ignore browser scroll restoration and scroll-snap movement during initial entry.
    // The first Reel stays active until the user deliberately navigates the feed.
    let userNavigatedReels = hasExplicitSelection;
    let touchStartY: number | null = null;
    const markReelNavigation = () => {
      userNavigatedReels = true;
      pendingSelectedReelIdRef.current = null;
    };
    const handleReelTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 1) touchStartY = event.touches[0].clientY;
    };
    const handleReelTouchEnd = (event: TouchEvent) => {
      if (touchStartY !== null && event.changedTouches.length) {
        if (Math.abs(event.changedTouches[0].clientY - touchStartY) > 24) {
          markReelNavigation();
          scheduleSync();
        }
      }
      touchStartY = null;
    };
    const handleReelKeyDown = (event: KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " "].includes(event.key)) markReelNavigation();
    };
    const syncPlayback = () => {
      frame = 0;
      const rootRect = reelList.getBoundingClientRect();
      const visibility = reelVideos.map((video, index) => {
        const rect = video.getBoundingClientRect();
        const visibleHeight = Math.max(0, Math.min(rect.bottom, rootRect.bottom) - Math.max(rect.top, rootRect.top));
        return { video, index, ratio: rect.height ? visibleHeight / rect.height : 0 };
      });
      // When the feed is at its true start, always activate the first Reel.
      // This avoids a partially measured first card letting the second video autoplay.
      const explicitlySelected = pendingSelectedReelIdRef.current;
      const selectedItem = explicitlySelected
        ? (visibility.find(({ video }) => video.closest("[data-reel-post-id]")?.getAttribute("data-reel-post-id") === explicitlySelected) || null)
        : null;
      const activeItem = selectedItem || (!userNavigatedReels
        ? (visibility[0] || null)
        : (visibility.filter((item) => item.ratio >= 0.55).sort((a, b) => b.ratio - a.ratio)[0] || null));
      const nextActive = activeItem?.video || null;

      const currentVideoReady = !!nextActive && nextActive.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
      visibility.forEach(({ video, index }) => {
        const distance = activeItem ? Math.abs(index - activeItem.index) : Number.POSITIVE_INFINITY;
        const isCurrentReel = distance === 0;
        const isNextReel = !!activeItem && index === activeItem.index + 1;
        const isThirdReel = !!activeItem && index === activeItem.index + 2;
        // Attach the next Reel early with metadata-only priority. This lets the
        // browser discover its duration/initial byte ranges while the current Reel
        // starts, then promote it to full buffering once the current Reel is playable.
        // Keep all distant sources detached to avoid unnecessary network traffic.
        const shouldAttachSource = isCurrentReel || isNextReel || (currentVideoReady && isThirdReel);
        const preload = isCurrentReel ? "auto" : isNextReel ? (currentVideoReady ? "auto" : "metadata") : currentVideoReady && isThirdReel ? "metadata" : "none";
        if (video.preload !== preload) video.preload = preload;
        const desiredSource = shouldAttachSource ? video.dataset.reelSrc || "" : "";
        const currentSource = video.getAttribute("src") || "";
        // Signed URLs can rotate after likes/comments/reposts refresh the feed. Keep the
        // existing video element and playback position when both URLs point to the same file.
        const sameMediaFile = (() => {
          if (!currentSource || !desiredSource) return false;
          try {
            const currentUrl = new URL(currentSource, window.location.href);
            const desiredUrl = new URL(desiredSource, window.location.href);
            return currentUrl.origin === desiredUrl.origin && currentUrl.pathname === desiredUrl.pathname;
          } catch {
            return currentSource.split("?")[0] === desiredSource.split("?")[0];
          }
        })();
        if (desiredSource && currentSource !== desiredSource && !sameMediaFile) {
          video.src = desiredSource;
          video.load();
        } else if (!desiredSource && currentSource) {
          video.pause();
          video.removeAttribute("src");
          video.load();
        }
      });

      reelVideos.forEach((video) => {
        if (video !== nextActive && !video.paused) video.pause();
      });
      if (nextActive !== activeVideo) userPausedVideoRef.current = null;
      if (nextActive && nextActive !== userPausedVideoRef.current && (nextActive !== activeVideo || nextActive.paused)) {
        activeVideo = nextActive;
        void nextActive.play().catch(() => {
          // Keep the active element selected; canplay will retry when media data arrives.
        });
      } else if (!nextActive) {
        activeVideo = null;
        userPausedVideoRef.current = null;
      }
    };

    const scheduleSync = () => {
      if (!frame) frame = window.requestAnimationFrame(syncPlayback);
    };
    const handleReelScroll = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      syncPlayback();
    };

    const videoReadyHandlers = new Map<HTMLVideoElement, () => void>();
    const refreshVideoNodes = () => {
      const nextVideos = Array.from(reelList.querySelectorAll<HTMLVideoElement>(".reel-video"));
      const previousSet = new Set(reelVideos);
      const nextSet = new Set(nextVideos);
      reelVideos.forEach((video) => {
        if (!nextSet.has(video)) {
          video.pause();
          const handler = videoReadyHandlers.get(video);
          if (handler) {
            video.removeEventListener("loadeddata", handler);
            video.removeEventListener("canplay", handler);
            videoReadyHandlers.delete(video);
          }
        }
      });
      nextVideos.forEach((video) => {
        if (!previousSet.has(video)) {
          video.preload = "none";
          const handleVideoReady = () => {
            if (video === activeVideo && video.paused && video !== userPausedVideoRef.current) {
              void video.play().catch(() => {});
            }
            // Re-evaluate preload priorities as soon as the current Reel has data.
            // This starts buffering the next Reel without waiting for another scroll.
            scheduleSync();
          };
          videoReadyHandlers.set(video, handleVideoReady);
          video.addEventListener("loadeddata", handleVideoReady);
          video.addEventListener("canplay", handleVideoReady);
        }
      });
      reelVideos = nextVideos;
      scheduleSync();
    };

    const intersectionObserver = new IntersectionObserver(scheduleSync, {
      root: reelList,
      threshold: [0, 0.25, 0.45, 0.55, 0.75, 0.9, 1]
    });
    const mutationObserver = new MutationObserver(() => {
      intersectionObserver.disconnect();
      refreshVideoNodes();
      reelVideos.forEach((video) => intersectionObserver.observe(video));
    });

    refreshVideoNodes();
    reelVideos.forEach((video) => intersectionObserver.observe(video));
    mutationObserver.observe(reelList, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-reel-src"] });
    reelList.addEventListener("scroll", handleReelScroll, { passive: true });
    reelList.addEventListener("wheel", markReelNavigation, { passive: true });
    reelList.addEventListener("touchstart", handleReelTouchStart, { passive: true });
    reelList.addEventListener("touchend", handleReelTouchEnd, { passive: true });
    reelList.addEventListener("keydown", handleReelKeyDown);
    window.addEventListener("resize", scheduleSync);
    // If the selected Reel is requested while this tab is already mounted,
    // the explicit target still wins until the user performs a manual gesture.

    const feedVideos = Array.from(document.querySelectorAll<HTMLVideoElement>(".post-media-image"));
    const feedObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.3) (entry.target as HTMLVideoElement).pause();
      });
    }, { threshold: [0, 0.3, 0.6] });
    feedVideos.forEach((video) => feedObserver.observe(video));

    scheduleSync();
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      if (initialPositionFrame) window.cancelAnimationFrame(initialPositionFrame);
      if (initialPositionFrame2) window.cancelAnimationFrame(initialPositionFrame2);
      if (initialPositionTimeout) window.clearTimeout(initialPositionTimeout);
      reelList.removeEventListener("scroll", handleReelScroll);
      reelList.removeEventListener("wheel", markReelNavigation);
      reelList.removeEventListener("touchstart", handleReelTouchStart);
      reelList.removeEventListener("touchend", handleReelTouchEnd);
      reelList.removeEventListener("keydown", handleReelKeyDown);
      window.removeEventListener("resize", scheduleSync);
      mutationObserver.disconnect();
      intersectionObserver.disconnect();
      feedObserver.disconnect();
      reelVideos.forEach((video) => {
        video.pause();
        const handler = videoReadyHandlers.get(video);
        if (handler) {
          video.removeEventListener("loadeddata", handler);
          video.removeEventListener("canplay", handler);
        }
      });
      videoReadyHandlers.clear();
    };
  }, [activePage]);
  // Stop the browser's pull-to-refresh/rubber-band gesture only when the Reels
  // scroller is already at its first item and the user drags downward.
  useEffect(() => {
    if (activePage !== "reels") return;
    const list = document.querySelector<HTMLElement>(".reels-list");
    if (!list) return;
    let touchStartY = 0;
    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 1) touchStartY = event.touches[0].clientY;
    };
    const handleTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const currentY = event.touches[0].clientY;
      const draggingDown = currentY > touchStartY;
      if (draggingDown && list.scrollTop <= 0) {
        event.preventDefault();
      }
    };
    list.addEventListener("touchstart", handleTouchStart, { passive: true });
    list.addEventListener("touchmove", handleTouchMove, { passive: false });
    return () => {
      list.removeEventListener("touchstart", handleTouchStart);
      list.removeEventListener("touchmove", handleTouchMove);
    };
  }, [activePage]);
  useEffect(() => {
    if (!reelFile) { setReelPreviewUrl(null); return; }
    const url = URL.createObjectURL(reelFile);
    setReelPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [reelFile]);
  const [storyFile, setStoryFile] = useState<File | null>(null);
  const [storyAudioFile, setStoryAudioFile] = useState<File | null>(null);
  const [storyMuteOriginalAudio, setStoryMuteOriginalAudio] = useState(false);
  const [storyAudioPreviewUrl, setStoryAudioPreviewUrl] = useState<string | null>(null);
  const [storyCaption, setStoryCaption] = useState("");
  const [storyPreviewUrl, setStoryPreviewUrl] = useState<string | null>(null);
  const [storyImageFilter, setStoryImageFilter] = useState<"original" | "warm" | "mono" | "vivid">("original");
  const [storyImageRotation, setStoryImageRotation] = useState(0);
  const [storyImageZoom, setStoryImageZoom] = useState(1);
  const [storyImageBrightness, setStoryImageBrightness] = useState(100);
  const [storyImageContrast, setStoryImageContrast] = useState(100);
  const [storyImageSaturation, setStoryImageSaturation] = useState(100);
  const [storyImageFlip, setStoryImageFlip] = useState(false);
  const [storyCropAspect, setStoryCropAspect] = useState<"free" | "1:1" | "4:5" | "9:16">("free");
  const [storyCropX, setStoryCropX] = useState(50);
  const [storyCropY, setStoryCropY] = useState(50);
  const [storyCropBox, setStoryCropBox] = useState({ x: 8, y: 8, w: 84, h: 84 });
  const [storyCropDragging, setStoryCropDragging] = useState(false);
  const [storyOverlayText, setStoryOverlayText] = useState("");
  const [storyTextColor, setStoryTextColor] = useState("#ffffff");
  const [storyTextSize, setStoryTextSize] = useState(6.5);
  const [storyTextY, setStoryTextY] = useState(76);
  const [storyOverlayFrame, setStoryOverlayFrame] = useState<"none" | "soft" | "cinema" | "border">("none");
  const [storyReviewStep, setStoryReviewStep] = useState(false);
  const [storyEditorTool, setStoryEditorTool] = useState<"ratio" | "adjust" | "filter" | "overlays" | "text" | "audio">("ratio");
  const storyIsVideo = !!storyFile && (storyFile.type.startsWith("video/") || /\.(mp4|m4v|webm|mov)$/i.test(storyFile.name));
  const groupedStories = Array.from(
    stories.reduce((groups, story) => {
      const group = groups.get(story.user_id) || [];
      group.push(story);
      groups.set(story.user_id, group);
      return groups;
    }, new Map<string, LivoraStory[]>()).entries()
  ).map(([userId, userStories]) => ({
    userId,
    stories: [...userStories].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
  }));
  useEffect(() => {
    if (!storyFile) { setStoryPreviewUrl(null); return; }
    const previewUrl = URL.createObjectURL(storyFile);
    setStoryPreviewUrl(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [storyFile]);
  useEffect(() => {
    if (!storyAudioFile) { setStoryAudioPreviewUrl(null); return; }
    const previewUrl = URL.createObjectURL(storyAudioFile);
    setStoryAudioPreviewUrl(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [storyAudioFile]);
  const [storyUploading, setStoryUploading] = useState(false);
  const [storyUploadProgress, setStoryUploadProgress] = useState(0);
  const [activeStory, setActiveStory] = useState<LivoraStory | null>(null);
  const [storyNavigationMode, setStoryNavigationMode] = useState<"community" | "profile">("community");
  const [storyReplyDraft, setStoryReplyDraft] = useState("");
  const [storyReplySending, setStoryReplySending] = useState(false);
  const [storyHeartSending, setStoryHeartSending] = useState(false);
  const [storyHeartSentIds, setStoryHeartSentIds] = useState<Set<string>>(new Set());
  const [seenStoryIds, setSeenStoryIds] = useState<Set<string>>(new Set());
  const [storyVideoProgress, setStoryVideoProgress] = useState(0);
  const [storyMediaReady, setStoryMediaReady] = useState(false);
  const [storyPaused, setStoryPaused] = useState(false);
  const [storyDeleting, setStoryDeleting] = useState(false);
  const [storyViewerCount, setStoryViewerCount] = useState(0);
  const [storyViewerList, setStoryViewerList] = useState<Array<{id:string;display_name:string;username:string;avatar_url:string|null;viewed_at:string}>>([]);
  const [storyReactionViewerIds, setStoryReactionViewerIds] = useState<Set<string>>(new Set());
  const [showStoryViewers, setShowStoryViewers] = useState(false);
  const [storyViewersLoading, setStoryViewersLoading] = useState(false);
  const [showStoryMenu, setShowStoryMenu] = useState(false);
  const storyRemainingMs = useRef(6000);
  const storyStartedAt = useRef(0);
  const storyTimerCompleted = useRef(false);
  const storyHoldTimer = useRef<number | null>(null);
  const storyAudioRef = useRef<HTMLAudioElement | null>(null);
  const storyViewersPlaybackRef = useRef<{ wasPlaying: boolean; wasPaused: boolean } | null>(null);
  const storyHoldTriggered = useRef(false);
  const storyReplyWasVideoPlayingRef = useRef(false);
  useEffect(() => {
    setShowStoryMenu(false);
    storyRemainingMs.current = 6000;
    storyStartedAt.current = 0;
    storyTimerCompleted.current = false;
    setStoryPaused(false);
  }, [activeStory?.id]);
  const activeUserStories = activeStory ? (groupedStories.find((group) => group.userId === activeStory.user_id)?.stories || []) : [];
  const [piUser, setPiUser] = useState<VerifiedPiUser | null>(null);
  const [tokenWalletBalance, setTokenWalletBalance] = useState(0);
  const [giftWalletBalance, setGiftWalletBalance] = useState(0);
  const [giftConversionLoading, setGiftConversionLoading] = useState(false);
  const [tokenPricePer100, setTokenPricePer100] = useState(0.5);
  const [tokenWalletTransactions, setTokenWalletTransactions] = useState<any[]>([]);
  const [tokenWalletLoading, setTokenWalletLoading] = useState(false);
  const [tokenWalletLoadError, setTokenWalletLoadError] = useState(false);
  const [tokenPurchaseLoading, setTokenPurchaseLoading] = useState(false);

  const [premiumWalletAddress, setPremiumWalletAddress] = useState("");
  const [premiumSubmitting, setPremiumSubmitting] = useState(false);
  const [premiumTxHash, setPremiumTxHash] = useState("");
  const [premiumTxStatus, setPremiumTxStatus] = useState<"idle" | "pending" | "confirmed" | "failed">("idle");
  const [premiumSubscription, setPremiumSubscription] = useState<any>(null);
  const [premiumStatusLoading, setPremiumStatusLoading] = useState(false);
  const premiumStorageKey = (kind: "wallet" | "tx") => piUser?.id
    ? `livora_premium_${kind === "wallet" ? "wallet_testnet" : "pending_tx"}:${piUser.id}`
    : null;
  useEffect(() => {
    const walletKey = premiumStorageKey("wallet");
    const txKey = premiumStorageKey("tx");
    setPremiumWalletAddress(walletKey ? localStorage.getItem(walletKey) || "" : "");
    setPremiumTxHash(txKey ? localStorage.getItem(txKey) || "" : "");
    setPremiumTxStatus(txKey && localStorage.getItem(txKey) ? "pending" : "idle");
  }, [piUser?.id]);
  useEffect(() => {
    let alive = true;
    // Never carry the previous account's Premium state across an account switch.
    setPremiumSubscription(null);
    if (!piUser) {
      setPremiumStatusLoading(false);
      return () => { alive = false; };
    }
    setPremiumStatusLoading(true);
    void supabase.functions.invoke("pi-premium-subscription", { body: { action: "status" } })
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) throw error;
        setPremiumSubscription(data?.subscription || null);
      })
      .catch(error => {
        if (!alive) return;
        setPremiumSubscription(null);
        console.warn("Could not load Premium status for active account:", error);
      })
      .finally(() => { if (alive) setPremiumStatusLoading(false); });
    return () => { alive = false; };
  }, [piUser?.id, piUser?.uid, piUser?.accountType]);
  const [activeClientRevision, setActiveClientRevision] = useState(0);
  useEffect(() => {
    let alive = true;
    if (!piUser || activePage !== "tokenWallet") {
      setTokenWalletLoading(false);
      return () => { alive = false; };
    }
    setTokenWalletLoading(true);
    setTokenWalletLoadError(false);
    void Promise.all([
      supabase.from("token_wallets").select("balance_tokens").eq("user_id", piUser.id).maybeSingle(),
      supabase.from("gift_wallets").select("balance_tokens").eq("user_id", piUser.id).maybeSingle(),
      supabase.from("token_store_settings").select("pi_per_100_tokens").eq("id", true).maybeSingle(),
      supabase.from("token_wallet_transactions").select("id,amount_tokens,direction,reason,pi_amount,description,created_at").eq("user_id", piUser.id).order("created_at", { ascending: false }).limit(30),
    ]).then(([walletResult, giftWalletResult, priceResult, transactionsResult]) => {
      if (!alive) return;
      if (walletResult.error || giftWalletResult.error || priceResult.error || transactionsResult.error) {
        console.error("LIVORA token wallet load failed:", walletResult.error || giftWalletResult.error || priceResult.error || transactionsResult.error);
        setTokenWalletLoadError(true);
        return;
      }
      setTokenWalletBalance(Number(walletResult.data?.balance_tokens || 0));
      setGiftWalletBalance(Number(giftWalletResult.data?.balance_tokens || 0));
      setTokenPricePer100(Number(priceResult.data?.pi_per_100_tokens || 0.5));
      setTokenWalletTransactions(transactionsResult.data || []);
    }).catch((error) => {
      if (!alive) return;
      console.error("LIVORA token wallet load failed:", error);
      setTokenWalletLoadError(true);
    }).finally(() => {
      if (alive) setTokenWalletLoading(false);
    });
    return () => { alive = false; };
  }, [piUser?.id, activePage, activeClientRevision]);

  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const accountMenuTriggerRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!showAccountMenu) return;
    const closeAccountMenuOnPageScroll = () => setShowAccountMenu(false);
    window.addEventListener("scroll", closeAccountMenuOnPageScroll, { passive: true });
    return () => window.removeEventListener("scroll", closeAccountMenuOnPageScroll);
  }, [showAccountMenu]);
  const [savedPiAccounts, setSavedPiAccounts] = useState(() => getSavedPiAccounts());
  const [accountProfileMap, setAccountProfileMap] = useState<Record<string, { avatar_url?: string | null; display_name?: string | null }>>({});
  const [showSubAccountSetupPage, setShowSubAccountSetupPage] = useState(false);
  const [subAccountUsername, setSubAccountUsername] = useState("");
  const [subAccountDisplayName, setSubAccountDisplayName] = useState("");
  const [subAccountBio, setSubAccountBio] = useState("");
  const [subAccountPrivate, setSubAccountPrivate] = useState(false);
  const [subAccountAvatarFile, setSubAccountAvatarFile] = useState<File | null>(null);
  const [subAccountAvatarPreview, setSubAccountAvatarPreview] = useState("");
  const [subAccountUsernameStatus, setSubAccountUsernameStatus] = useState<"idle" | "checking" | "available" | "taken" | "error">("idle");
  const [subAccountCount, setSubAccountCount] = useState(1);
  const [showSubAccountProfilePreview, setShowSubAccountProfilePreview] = useState(false);
  const [subAccountSaving, setSubAccountSaving] = useState(false);
  const [revokingAccountId, setRevokingAccountId] = useState<string | null>(null);
  const primaryPiAccount = savedPiAccounts.find(account => !account.uid.startsWith("sub:"))
    || (piUser && !piUser.uid.startsWith("sub:") ? { uid: piUser.uid, userId: piUser.id, username: piUser.username } : null);
  const linkedPiAccounts = [
    ...savedPiAccounts.filter(account => account.uid.startsWith("sub:")),
    ...(piUser?.uid.startsWith("sub:") && !savedPiAccounts.some(account => account.uid === piUser.uid)
      ? [{ uid: piUser.uid, userId: piUser.id, username: piUser.username }]
      : []),
  ];
  const isPrimaryPiAccountActive = !!primaryPiAccount && piUser?.uid === primaryPiAccount.uid;

  useEffect(() => {
    if (!showAccountMenu || !piUser) return;
    let active = true;
    const accounts = [
      { uid: piUser.uid, userId: piUser.id },
      ...savedPiAccounts.filter(account => account.uid !== piUser.uid).map(account => ({ uid: account.uid, userId: account.userId })),
    ];
    Promise.all(accounts.map(async account => {
      try {
        const { data, error } = await supabase.from("profiles").select("avatar_url, display_name").eq("id", account.userId).maybeSingle();
        if (error) return null;
        return [account.userId, data] as const;
      } catch {
        return null;
      }
    })).then(results => {
      if (!active) return;
      setAccountProfileMap(current => {
        const next = { ...current };
        results.forEach(item => { if (item?.[1]) next[item[0]] = item[1]; });
        return next;
      });
    });
    return () => { active = false; };
  }, [showAccountMenu, piUser?.id, piUser?.uid, savedPiAccounts]);

  useEffect(() => {
    return () => { if (subAccountAvatarPreview) URL.revokeObjectURL(subAccountAvatarPreview); };
  }, [subAccountAvatarPreview]);

  useEffect(() => {
    if (!showSubAccountSetupPage || !piUser || piUser.accountType === "sub") return;
    let cancelled = false;
    const username = subAccountUsername.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(username)) { setSubAccountUsernameStatus("idle"); return; }
    setSubAccountUsernameStatus("checking");
    const timer = window.setTimeout(async () => {
      try {
        const { data, error } = await supabase.functions.invoke("livora-accounts", { body: { action: "username_available", username } });
        if (error) throw error;
        if (!cancelled) setSubAccountUsernameStatus(data?.available ? "available" : "taken");
      } catch (error) {
        console.warn("LIVORA username availability check failed:", error);
        if (!cancelled) setSubAccountUsernameStatus("error");
      }
    }, 450);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [showSubAccountSetupPage, subAccountUsername, piUser?.id]);

  useEffect(() => {
    if (!showSubAccountSetupPage || !piUser || piUser.accountType === "sub") return;
    let cancelled = false;
    void supabase.functions.invoke("livora-accounts", { body: { action: "list" } }).then(({ data, error }) => {
      if (!cancelled && !error && Array.isArray(data?.accounts)) setSubAccountCount(data.accounts.filter((item: any) => item.status === "active").length);
    }).catch(error => console.warn("Could not load account count:", error));
    return () => { cancelled = true; };
  }, [showSubAccountSetupPage, piUser?.id]);

  const orderedStoryGroups = [...groupedStories].sort((a, b) => {
    const aOwn = a.userId === piUser?.id;
    const bOwn = b.userId === piUser?.id;
    if (aOwn !== bOwn) return aOwn ? -1 : 1;
    const aSeen = !aOwn && a.stories.every((story) => seenStoryIds.has(story.id));
    const bSeen = !bOwn && b.stories.every((story) => seenStoryIds.has(story.id));
    return Number(aSeen) - Number(bSeen);
  });
  const communityStorySequence = orderedStoryGroups.flatMap((group) => group.stories);
  const navigateAcrossStories = (direction: -1 | 1) => {
    if (!activeStory) return;
    const sequence = storyNavigationMode === "community" ? communityStorySequence : activeUserStories;
    const currentIndex = sequence.findIndex((story) => story.id === activeStory.id);
    const target = currentIndex >= 0 ? sequence[currentIndex + direction] : null;
    if (storyHoldTimer.current !== null) window.clearTimeout(storyHoldTimer.current);
    storyHoldTimer.current = null;
    storyHoldTriggered.current = false;
    storyAudioRef.current?.pause();
    storyAudioRef.current = null;
    if (target) {
      setStoryMediaReady(false);
      setStoryVideoProgress(0);
      setActiveStory(target);
    } else if (direction === 1) setActiveStory(null);
  };
  useEffect(() => {
    if (!activeStory || !piUser || activeStory.user_id === piUser.id) return;
    let cancelled = false;
    void (async () => {
      const { data, error } = await supabase.rpc("has_reacted_to_story", { p_story_id: activeStory.id });
      if (cancelled) return;
      if (error) {
        console.warn("Could not restore story reaction state:", error);
        return;
      }
      setStoryHeartSentIds((current) => {
        const next = new Set(current);
        if (data === true) next.add(activeStory.id);
        else next.delete(activeStory.id);
        return next;
      });
    })();
    return () => { cancelled = true; };
  }, [activeStory?.id, activeStory?.user_id, piUser?.id]);

  useEffect(() => {
    let cancelled = false; setShowStoryViewers(false); setStoryViewerList([]); setStoryViewerCount(0); setStoryReactionViewerIds(new Set());
    if (!activeStory || !piUser || activeStory.user_id !== piUser.id) return;
    void (async () => { const { count, error } = await supabase.from("story_views").select("id", { count: "exact", head: true }).eq("story_id", activeStory.id); if (!cancelled && !error) setStoryViewerCount(count || 0); })();
    return () => { cancelled = true; };
  }, [activeStory?.id, activeStory?.user_id, piUser?.id]);
  async function recordStoryView(story: LivoraStory) {
    if (!piUser || story.user_id === piUser.id || new Date(story.expires_at).getTime() <= Date.now()) return;
    const { error } = await supabase.rpc("record_story_view", { p_story_id: story.id });
    if (error) {
      console.warn("Could not record story view:", error);
      return;
    }
    setSeenStoryIds((current) => {
      if (current.has(story.id)) return current;
      const next = new Set(current);
      next.add(story.id);
      return next;
    });
  }
  useEffect(() => {
    let cancelled = false;
    if (!piUser) {
      setSeenStoryIds(new Set());
      return;
    }
    void (async () => {
      const { data, error } = await supabase
        .from("story_views")
        .select("story_id")
        .eq("viewer_id", piUser.id);
      if (cancelled) return;
      if (error) {
        console.warn("Could not load previously viewed stories:", error);
        return;
      }
      setSeenStoryIds(new Set((data || []).map((row: { story_id: string }) => row.story_id)));
    })();
    return () => { cancelled = true; };
  }, [piUser?.id]);
  // Record each opened story independently of media load events (cached images/videos may skip expected timing).
  useEffect(() => {
    if (!activeStory || !piUser || activeStory.user_id === piUser.id) return;
    void recordStoryView(activeStory);
  }, [activeStory?.id, piUser?.id]);
  useEffect(() => {
    if (!activeStory) {
      storyViewersPlaybackRef.current = null;
      return;
    }
    const video = document.querySelector<HTMLVideoElement>(".story-viewer video.story-viewer-image");
    if (showStoryViewers) {
      if (!storyViewersPlaybackRef.current) {
        storyViewersPlaybackRef.current = {
          wasPlaying: Boolean(video && !video.paused && !video.ended),
          wasPaused: storyPaused,
        };
      }
      setStoryPaused(true);
      video?.pause();
      return;
    }
    const previousPlayback = storyViewersPlaybackRef.current;
    if (!previousPlayback) return;
    storyViewersPlaybackRef.current = null;
    setStoryPaused(previousPlayback.wasPaused);
    if (previousPlayback.wasPlaying && video && !video.ended) {
      void video.play().catch((error) => console.warn("Story video resume failed:", error));
    }
  }, [showStoryViewers, activeStory?.id]);

  async function openStoryViewers() {
    if (!activeStory || activeStory.user_id !== piUser?.id) return;
    setShowStoryViewers(true); setStoryViewersLoading(true);
    try {
      const { data, error } = await supabase.from("story_views").select("viewer_id,viewed_at").eq("story_id", activeStory.id).order("viewed_at", { ascending: false });
      if (error) throw error;
      // Story hearts live in notifications, not in private chat messages.
      const { data: savedReactions, error: reactionError } = await supabase.from("story_reactions").select("actor_id,created_at").eq("story_id", activeStory.id);
      if (reactionError) console.warn("Could not load saved story reactions:", reactionError);
      const reactionsByViewer = new Map<string, string>();
      (savedReactions || []).forEach((reaction:any) => {
        if (reaction.actor_id) reactionsByViewer.set(reaction.actor_id, reaction.created_at || new Date().toISOString());
      });
      // Keep compatibility with reactions sent by older app versions.
      const { data: legacyReactionMessages } = await supabase.from("messages").select("sender_id,content,created_at").like("content", "LIVORA_STORY_REACTION::%");
      (legacyReactionMessages || []).forEach((message:any) => {
        try {
          const payload = JSON.parse(String(message.content || "").slice("LIVORA_STORY_REACTION::".length));
          if (payload?.storyId === activeStory.id && message.sender_id && !reactionsByViewer.has(message.sender_id)) reactionsByViewer.set(message.sender_id, message.created_at || new Date().toISOString());
        } catch { /* Ignore malformed legacy reaction messages. */ }
      });
      const viewedAtById = new Map<string, string>();
      (data || []).forEach((item:any) => { if (item.viewer_id && !viewedAtById.has(item.viewer_id)) viewedAtById.set(item.viewer_id, item.viewed_at); });
      reactionsByViewer.forEach((createdAt, viewerId) => { if (!viewedAtById.has(viewerId)) viewedAtById.set(viewerId, createdAt); });
      const ids = [...viewedAtById.keys()];
      const { data: profiles, error: profileError } = ids.length ? await supabase.from("profiles").select("id,display_name,username,avatar_url").in("id", ids) : { data: [], error: null };
      if (profileError) throw profileError;
      const byId = new Map((profiles || []).map((profile:any) => [profile.id, profile]));
      setStoryReactionViewerIds(new Set(reactionsByViewer.keys()));
      setStoryViewerList(ids.map((viewerId) => { const profile:any = byId.get(viewerId); return { id:viewerId, display_name:profile?.display_name || profile?.username || "Pi Pioneer", username:profile?.username || "pioneer", avatar_url:profile?.avatar_url || null, viewed_at:viewedAtById.get(viewerId) || new Date().toISOString() }; }));
      setStoryViewerCount(ids.length);
    } catch (error) { console.error("Could not load story viewers:", error); showMessage(translateAppMessage(language, "تعذر تحميل قائمة المشاهدين.", "Could not load viewers.")); }
    finally { setStoryViewersLoading(false); }
  }
  const activeStoryIndex = activeStory ? activeUserStories.findIndex((story) => story.id === activeStory.id) : -1;
  useEffect(() => { setStoryVideoProgress(0); }, [activeStory?.id]);
  useEffect(() => {
    if (!activeStory || activeStory.media_type === "video" || storyPaused) return;
    const sequence = storyNavigationMode === "community" ? communityStorySequence : activeUserStories;
    const currentIndex = sequence.findIndex((story) => story.id === activeStory.id);
    storyStartedAt.current = Date.now();
    storyTimerCompleted.current = false;
    const timer = window.setTimeout(() => {
      storyTimerCompleted.current = true;
      storyRemainingMs.current = 6000;
      setActiveStory(currentIndex >= 0 && currentIndex < sequence.length - 1 ? sequence[currentIndex + 1] : null);
    }, Math.max(0, storyRemainingMs.current));
    return () => {
      window.clearTimeout(timer);
      if (!storyTimerCompleted.current && storyStartedAt.current) {
        storyRemainingMs.current = Math.max(0, storyRemainingMs.current - (Date.now() - storyStartedAt.current));
      }
    };
  }, [activeStory?.id, activeStory?.user_id, stories, storyPaused, storyNavigationMode, groupedStories, orderedStoryGroups]);
  const [notice, setNotice] = useState("");
  const [piLoginLoading, setPiLoginLoading] = useState(false);
  const [accountDeleting, setAccountDeleting] = useState(false);
  const [showDeleteAccountConfirm, setShowDeleteAccountConfirm] = useState(false);
  const [accountDeletionRequest, setAccountDeletionRequest] = useState<{ requested_at: string; scheduled_for: string } | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [chatSearch, setChatSearch] = useState("");
  const [chatResults, setChatResults] = useState<ChatProfile[]>([]);
  const [chatConversations, setChatConversations] = useState<ChatConversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<ChatConversation | null>(null);
  const [showChatInfo, setShowChatInfo] = useState(false);
  const [showChatGallery, setShowChatGallery] = useState(false);
  const [selectedChatGalleryVideo, setSelectedChatGalleryVideo] = useState<string | null>(null);
  const [chatGalleryTab, setChatGalleryTab] = useState<"all" | "photos" | "videos" | "files" | "links">("all");
  const [returnToChatAfterSharedPost, setReturnToChatAfterSharedPost] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [privateChatReactions, setPrivateChatReactions] = useState<Array<{id:string;message_id:string;user_id:string;emoji:string}>>([]);
  const [expandedPrivateReactionPicker, setExpandedPrivateReactionPicker] = useState<string | null>(null);
  const privateReactionEmojis = ["❤️", "😂", "😮", "😢", "👍", "🔥"];
  const extraPrivateReactionEmojis = ["😍", "🥰", "😘", "😭", "🤣", "😡", "👏", "🙏", "💯", "🎉", "🥳", "🤔", "😎", "🤩", "💔", "✨", "💚", "🙌", "👀", "🤝", "😴", "🤯", "😅", "🫡"];
  const [chatMessagesLoading, setChatMessagesLoading] = useState(false);
  const [hiddenChatMessageIds, setHiddenChatMessageIds] = useState<string[]>([]);
  const [chatDeleteTarget, setChatDeleteTarget] = useState<ChatMessage | null>(null);
  const [chatConversationDeleteTarget, setChatConversationDeleteTarget] = useState<string | null>(null);
  const [openChatMessageMenuId, setOpenChatMessageMenuId] = useState<string | null>(null);
  const [chatSelectionMode, setChatSelectionMode] = useState(false);
  const [selectedChatMessageIds, setSelectedChatMessageIds] = useState<string[]>([]);
  const [chatBulkDeleting, setChatBulkDeleting] = useState(false);
  const chatLongPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chatLongPressStartRef = useRef<{x:number;y:number}|null>(null);
  const [editingChatMessageId, setEditingChatMessageId] = useState<string | null>(null);
  const [editingChatMessageDraft, setEditingChatMessageDraft] = useState("");
  const [chatMessageSaving, setChatMessageSaving] = useState(false);
  const [chatDeleting, setChatDeleting] = useState(false);
  const [chatListFilter, setChatListFilter] = useState<"all" | "unread" | "requests" | "archived">("all");
  const [chatRequestConversationIds, setChatRequestConversationIds] = useState<string[]>([]);
  const [chatSettings, setChatSettings] = useState<Record<string, ChatConversationSettings>>({});
  const [chatLastMessages, setChatLastMessages] = useState<Record<string, ChatMessage>>({});
  const [chatUnreadByConversation, setChatUnreadByConversation] = useState<Record<string, number>>({});
  const [chatActionMenu, setChatActionMenu] = useState<string | null>(null);
  const [chatAttachment, setChatAttachment] = useState<File | null>(null);
  const [chatMediaUrls, setChatMediaUrls] = useState<Record<string, string>>({});
  const chatPosterJobsRef = useRef<Set<string>>(new Set());
  const [chatImagePreview, setChatImagePreview] = useState<{ url: string; path: string; name: string } | null>(null);
  const [chatImageDownloading, setChatImageDownloading] = useState(false);
  const [chatImageZoom, setChatImageZoom] = useState({ scale: 1, x: 0, y: 0 });
  const chatImageGestureRef = useRef<{ mode: "pinch" | "pan" | null; startDistance: number; startScale: number; startX: number; startY: number; lastX: number; lastY: number } | null>(null);
  useEffect(() => {
    if (!chatImagePreview) {
      setChatImageZoom({ scale: 1, x: 0, y: 0 });
      chatImageGestureRef.current = null;
    }
  }, [chatImagePreview]);
  const [chatAttachmentUploading, setChatAttachmentUploading] = useState(false);
  const [chatRecording, setChatRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const chatFileInputRef = useRef<HTMLInputElement | null>(null);
  const chatScrollPositions = useRef<Record<string, number>>({});
  const chatListRef = useRef<HTMLDivElement | null>(null);
  const chatScrollRestoreReadyRef = useRef<string | null>(null);
  const chatSelectionScrollTopRef = useRef(0);
  const persistActiveChatScroll = () => {
    const conversationId = activeConversation?.id;
    const userId = piUser?.id;
    const list = chatListRef.current;
    if (!conversationId || !userId || !list) return;
    const top = list.scrollTop;
    chatScrollPositions.current[conversationId] = top;
    const key = "livora-chat-scroll-v2-" + userId + "-" + conversationId;
    try { localStorage.setItem(key, String(top)); } catch { /* session fallback below */ }
    try { sessionStorage.setItem("livora-chat-scroll-" + conversationId, String(top)); } catch { /* in-memory position remains available */ }
  };
  const chatOpenRequestRef = useRef(0);
  const activeChatContextRef = useRef({ page: activePage, conversationId: activeConversation?.id || null });
  activeChatContextRef.current = { page: activePage, conversationId: activeConversation?.id || null };
  useLayoutEffect(() => {
    if (activePage !== "messages" || !activeConversation || !piUser?.id || chatMessagesLoading) return;
    const conversationId = activeConversation.id;
    const userId = piUser.id;
    const key = "livora-chat-scroll-v2-" + userId + "-" + conversationId;
    let stored = 0;
    try {
      const localValue = localStorage.getItem(key);
      const sessionValue = sessionStorage.getItem("livora-chat-scroll-" + conversationId);
      stored = Number(localValue !== null ? localValue : sessionValue || 0);
    } catch {
      stored = Number(sessionStorage.getItem("livora-chat-scroll-" + conversationId) || 0);
    }
    const memoryTop = chatScrollPositions.current[conversationId] ?? 0;
    const target = Math.max(memoryTop, stored);
    let cancelled = false;
    let frame = 0;
    let attempts = 0;
    const restoreAfterLayout = () => {
      if (cancelled) return;
      const list = chatListRef.current;
      if (!list) {
        frame = requestAnimationFrame(restoreAfterLayout);
        return;
      }
      const maxTop = Math.max(0, list.scrollHeight - list.clientHeight);
      if (target > 0 && maxTop === 0 && attempts < 90) {
        attempts += 1;
        frame = requestAnimationFrame(restoreAfterLayout);
        return;
      }
      const restoredTop = Math.min(target, maxTop);
      list.scrollTop = restoredTop;
      chatScrollPositions.current[conversationId] = restoredTop;
      const saved = String(restoredTop);
      try { localStorage.setItem(key, saved); } catch { /* session fallback below */ }
      try { sessionStorage.setItem("livora-chat-scroll-" + conversationId, saved); } catch { /* localStorage is preferred */ }
      // Ignore the browser's initial scroll event until restoration is complete.
      chatScrollRestoreReadyRef.current = conversationId;
    };
    chatScrollRestoreReadyRef.current = null;
    frame = requestAnimationFrame(restoreAfterLayout);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [activePage, activeConversation?.id, piUser?.id, chatMessagesLoading, chatMessages.length]);
  useLayoutEffect(() => {
    if (!chatSelectionMode) return;
    let frame1 = 0;
    let frame2 = 0;
    frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => {
        const list = chatListRef.current;
        if (!list) return;
        list.scrollTop = chatSelectionScrollTopRef.current;
        if (activeConversation) chatScrollPositions.current[activeConversation.id] = list.scrollTop;
      });
    });
    return () => { cancelAnimationFrame(frame1); cancelAnimationFrame(frame2); };
  }, [chatSelectionMode, selectedChatMessageIds.length]);
  const [chatDraft, setChatDraft] = useState("");
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const chatTypingChannelRef = useRef<any>(null);
  const chatTypingExpiryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingBroadcastAtRef = useRef(0);
  const [replyingToMessage, setReplyingToMessage] = useState<ChatMessage | null>(null);
  const [returnToChatMessageId, setReturnToChatMessageId] = useState<string | null>(null);
  const chatSwipeStart = useRef<{ x: number; y: number; row: HTMLDivElement | null; dragging: boolean } | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [chatUnreadDivider, setChatUnreadDivider] = useState<{ conversationId: string; firstMessageId: string; count: number } | null>(null);
  const notificationAudioContext = useRef<AudioContext | null>(null);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [showActivity, setShowActivity] = useState(true);
  const [privacySaving, setPrivacySaving] = useState(false);
  const [notificationPreferences, setNotificationPreferences] = useState<Record<NotificationPreferenceKey, boolean>>({ likes: true, comments: true, follows: true, stories: true, system: true });
  const [notificationPreferenceSaving, setNotificationPreferenceSaving] = useState<NotificationPreferenceKey | null>(null);
  const [isPrivateAccount, setIsPrivateAccount] = useState(false);
  const [privateAccountSaving, setPrivateAccountSaving] = useState(false);
  const [incomingFollowRequests, setIncomingFollowRequests] = useState<any[]>([]);
  const [outgoingFollowRequestIds, setOutgoingFollowRequestIds] = useState<string[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [followModal, setFollowModal] = useState<"followers" | "following" | "suggestions">("followers");
  const [followProfiles, setFollowProfiles] = useState<ChatProfile[]>([]);
  const [followListLoading, setFollowListLoading] = useState(false);
  const [followActionBusyId, setFollowActionBusyId] = useState<string | null>(null);
  const [profileTab, setProfileTab] = useState<"posts" | "media" | "reels" | "likes" | "saved" | "reposts" | "about">("posts");
  const [viewedProfile, setViewedProfile] = useState<ChatProfile | null>(null);
  const [selectedCollaborativePost, setSelectedCollaborativePost] = useState<Post | null>(null);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  const [blockedByUserIds, setBlockedByUserIds] = useState<string[]>([]);
  const [isLivoraAdmin, setIsLivoraAdmin] = useState(false);
  const [adminReports, setAdminReports] = useState<any[]>([]);
  const [adminReportsLoading, setAdminReportsLoading] = useState(false);
  const [adminReportBusyId, setAdminReportBusyId] = useState<string | null>(null);
  const [expandedAdminReportId, setExpandedAdminReportId] = useState<string | null>(null);
  const [blockedProfiles, setBlockedProfiles] = useState<ChatProfile[]>([]);
  const [blockedProfilesLoading, setBlockedProfilesLoading] = useState(false);
  const [blockActionBusy, setBlockActionBusy] = useState(false);
  const [reportTarget, setReportTarget] = useState<(ChatProfile & { postId?: string | number; commentId?: string | number; contentLabel?: string }) | null>(null);
  const [reportReason, setReportReason] = useState("harassment");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [profileSafetyMenuOpen, setProfileSafetyMenuOpen] = useState(false);
  const [profileReturnPage, setProfileReturnPage] = useState("home");
  const [viewedFollowerCount, setViewedFollowerCount] = useState(0);
  const [viewedFollowingCount, setViewedFollowingCount] = useState(0);
  const [viewedFollowsMe, setViewedFollowsMe] = useState(false);
  const [profileImagePreview, setProfileImagePreview] = useState<string | null>(null);
  const [profilePhotoScale, setProfilePhotoScale] = useState(1);
  const [profilePhotoOffset, setProfilePhotoOffset] = useState({ x: 0, y: 0 });
  const profilePhotoPointers = useRef(new Map<number, { x: number; y: number }>());
  const profilePhotoGesture = useRef<{ mode: "pan" | "pinch"; startX: number; startY: number; startDistance: number; startMidX: number; startMidY: number; startOffsetX: number; startOffsetY: number; startScale: number } | null>(null);
  const [profileQrOpen, setProfileQrOpen] = useState(false);
  const profileImagePressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string | null>(null);
  const [profileDisplayName, setProfileDisplayName] = useState("");
  const [profileUsername, setProfileUsername] = useState("");
  const [profileBio, setProfileBio] = useState("");
  const [profileLocation, setProfileLocation] = useState("");
  const [profileWebsite, setProfileWebsite] = useState("");
  const [profileCoverUrl, setProfileCoverUrl] = useState<string | null>(null);
  const [showProfileEditor, setShowProfileEditor] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileRepostedIds, setProfileRepostedIds] = useState<string[]>([]);
  const [profileReelViewCounts, setProfileReelViewCounts] = useState<Record<string, number>>({});
  const [profilePinnedReelIds, setProfilePinnedReelIds] = useState<string[]>([]);
  const [profileReelManagePost, setProfileReelManagePost] = useState<Post | null>(null);
  const [profileReelCaptionDraft, setProfileReelCaptionDraft] = useState("");




  useEffect(() => subscribeToActiveSupabaseClient(() => {
    setViewedProfile(null);
    setProfileTab("posts");
    setActivePage("home");
    setActiveClientRevision(value => value + 1);
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }), []);

  useEffect(() => {
    let mounted = true;
    setAuthReady(false);
    setPiUser(null);
    const resolveSessionUser = async (user: any) => {
      const { data: deletionStatus, error: deletionStatusError } = await supabase.functions.invoke("manage-account-deletion", { body: { action: "status" } });
      if (!mounted) return;
      if (deletionStatusError) {
        console.error("LIVORA account deletion status check failed:", deletionStatusError);
        setPiUser(null);
        setAuthReady(true);
        return;
      }
      if (deletionStatus?.pending && deletionStatus.request) {
        setAccountDeletionRequest(deletionStatus.request);
        setPiUser(null);
        setAuthReady(true);
        return;
      }
      setAccountDeletionRequest(null);
      const { data: profile } = await supabase
        .from("profiles")
        .select("username, display_name, bio, avatar_url, location, website, cover_url")
        .eq("id", user.id)
        .maybeSingle();
      if (!mounted) return;
      setProfileAvatarUrl(profile?.avatar_url || null);
      setProfileDisplayName(profile?.display_name || profile?.username || "");
      setProfileUsername(profile?.username || String(user.user_metadata?.pi_username || user.email || ""));
      setProfileBio(profile?.bio || "");
      setProfileLocation(profile?.location || "");
      setProfileWebsite(profile?.website || "");
      setProfileCoverUrl(profile?.cover_url || null);
      const isSubAccount = user.app_metadata?.livora_account_type === "sub";
      const resolvedUid = isSubAccount ? `sub:${user.id}` : String(user.app_metadata?.pi_uid || user.user_metadata?.pi_uid || "");
      if (resolvedUid) {
        registerActivePiAccount(resolvedUid);
        rememberPiAccount({ uid: resolvedUid, userId: user.id, username: profile?.username || String(user.user_metadata?.pi_username || user.email || "LIVORA account") });
        if (!isSubAccount) {
          const { data: accountList, error: accountListError } = await supabase.functions.invoke("livora-accounts", { body: { action: "list" } });
          if (!mounted) return;
          if (accountListError) console.error("LIVORA linked account list failed:", accountListError);
          else if (Array.isArray(accountList?.accounts)) {
            for (const account of accountList.accounts) {
              if (account?.account_type !== "sub" || account.status !== "active" || typeof account.auth_user_id !== "string") continue;
              const linkedProfile = Array.isArray(account.profiles) ? account.profiles[0] : account.profiles;
              rememberPiAccount({ uid: `sub:${account.auth_user_id}`, userId: account.auth_user_id, username: String(linkedProfile?.username || "LIVORA account") });
              if (linkedProfile && (linkedProfile.avatar_url || linkedProfile.display_name)) setAccountProfileMap(current => ({ ...current, [account.auth_user_id]: { avatar_url: linkedProfile.avatar_url || null, display_name: linkedProfile.display_name || null } }));
            }
          }
        }
        setSavedPiAccounts(getSavedPiAccounts());
      }
      setPiUser({
        id: user.id,
        uid: resolvedUid,
        username: profile?.username || String(user.user_metadata?.pi_username || user.email || "LIVORA account"),
        accountType: isSubAccount ? "sub" : "primary",
      });
      setAuthReady(true);
    };
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      if (data.session?.user) await resolveSessionUser(data.session.user);
      else setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (!session?.user) {
        setPiUser(null);
        setAccountDeletionRequest(null);
        return;
      }
      void resolveSessionUser(session.user);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [activeClientRevision]);



  useEffect(() => {
    if (!piUser || blockedUserIds.length === 0) {
      setBlockedProfiles([]);
      setBlockedProfilesLoading(false);
      return;
    }
    let active = true;
    setBlockedProfilesLoading(true);
    supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", blockedUserIds)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) console.error("LIVORA blocked profiles load failed:", error);
        setBlockedProfiles((data || []) as ChatProfile[]);
        setBlockedProfilesLoading(false);
      });
    return () => { active = false; };
  }, [piUser?.id, blockedUserIds.join(",")]);

  useEffect(() => {
    let active = true;
    if (!piUser) {
      setIsLivoraAdmin(false); setAdminReports([]); setAdminReportsLoading(false);
      return () => { active = false; };
    }
    const loadAdminAccessAndReports = async () => {
      const { data: adminRecord, error: adminError } = await supabase.from("app_admins").select("user_id").eq("user_id", piUser.id).maybeSingle();
      if (!active) return;
      if (adminError) { console.error("LIVORA admin access check failed:", adminError); setIsLivoraAdmin(false); return; }
      const allowed = !!adminRecord;
      setIsLivoraAdmin(allowed);
      if (!allowed) { setAdminReports([]); return; }
      setAdminReportsLoading(true);
      const { data: reports, error: reportsError } = await supabase.from("user_reports").select("*").order("created_at", { ascending: false }).limit(100);
      if (!active) return;
      if (reportsError) { console.error("LIVORA reports load failed:", reportsError); setAdminReports([]); setAdminReportsLoading(false); return; }
      const ids = Array.from(new Set((reports || []).flatMap((report: any) => [report.reporter_id, report.reported_user_id]).filter(Boolean)));
      const postIds = Array.from(new Set((reports || []).map((report: any) => report.post_id).filter(Boolean)));
      const commentIds = Array.from(new Set((reports || []).map((report: any) => report.comment_id).filter(Boolean)));
      const [{ data: profiles, error: profilesError }, { data: comments, error: commentsError }] = await Promise.all([
        ids.length ? supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", ids) : Promise.resolve({ data: [], error: null }),
        commentIds.length ? supabase.from("comments").select("id, post_id, user_id, content, created_at").in("id", commentIds) : Promise.resolve({ data: [], error: null }),
      ]);
      if (!active) return;
      if (profilesError) console.error("LIVORA report profile lookup failed:", profilesError);
      if (commentsError) console.error("LIVORA report comments lookup failed:", commentsError);
      const allPostIds = Array.from(new Set([...postIds, ...(comments || []).map((comment: any) => comment.post_id).filter(Boolean)]));
      const { data: posts, error: postsError } = allPostIds.length
        ? await supabase.from("posts").select("id, user_id, content, media_url, created_at").in("id", allPostIds)
        : { data: [], error: null };
      if (!active) return;
      if (postsError) console.error("LIVORA report posts lookup failed:", postsError);
      const profileMap = new Map((profiles || []).map((profile: any) => [profile.id, profile]));
      const postMap = new Map((posts || []).map((post: any) => [post.id, post]));
      const commentMap = new Map((comments || []).map((comment: any) => [comment.id, comment]));
      setAdminReports((reports || []).map((report: any) => {
        const linkedComment = report.comment_id ? commentMap.get(report.comment_id) || null : null;
        const linkedPostId = report.post_id || linkedComment?.post_id || null;
        return { ...report, reporterProfile: profileMap.get(report.reporter_id) || null, reportedProfile: profileMap.get(report.reported_user_id) || null, linkedComment, linkedPost: linkedPostId ? postMap.get(linkedPostId) || null : null };
      }));
      setAdminReportsLoading(false);
    };
    void loadAdminAccessAndReports();
    return () => { active = false; };
  }, [piUser?.id]);

  useEffect(() => {
    if (!piUser) { setBlockedUserIds([]); setBlockedByUserIds([]); return; }
    let active = true;
    Promise.all([
      supabase.from("user_blocks").select("blocked_user_id").eq("blocker_id", piUser.id),
      supabase.from("user_blocks").select("blocker_id").eq("blocked_user_id", piUser.id),
    ]).then(([mine, theirs]) => {
      if (!active) return;
      if (mine.error) console.error("LIVORA blocked users load failed:", mine.error);
      if (theirs.error) console.error("LIVORA blocked-by users load failed:", theirs.error);
      setBlockedUserIds((mine.data || []).map((row: any) => String(row.blocked_user_id)));
      setBlockedByUserIds((theirs.data || []).map((row: any) => String(row.blocker_id)));
    });
    return () => { active = false; };
  }, [piUser?.id]);

  useEffect(() => {
    if (!piUser) return;
    let active = true;
    const refreshBlockRelationships = async () => {
      const [mine, theirs] = await Promise.all([
        supabase.from("user_blocks").select("blocked_user_id").eq("blocker_id", piUser.id),
        supabase.from("user_blocks").select("blocker_id").eq("blocked_user_id", piUser.id),
      ]);
      if (!active) return;
      if (mine.error) console.error("LIVORA realtime blocked users refresh failed:", mine.error);
      else setBlockedUserIds((mine.data || []).map((row: any) => String(row.blocked_user_id)));
      if (theirs.error) console.error("LIVORA realtime blocked-by refresh failed:", theirs.error);
      else setBlockedByUserIds((theirs.data || []).map((row: any) => String(row.blocker_id)));
    };
    const channel = supabase
      .channel(`livora-blocks-${piUser.id}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "user_blocks",
        filter: `blocker_id=eq.${piUser.id}`,
      }, () => { void refreshBlockRelationships(); })
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "user_blocks",
        filter: `blocked_user_id=eq.${piUser.id}`,
      }, () => { void refreshBlockRelationships(); })
      .subscribe();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [piUser?.id]);

  useEffect(() => {
    if (!piUser) {
      setFollowerCount(0);
      setFollowingCount(0);
      setFollowingIds([]);
      return;
    }
    let active = true;
    const loadFollowData = async () => {
      // Do not let a request from the previous account update the newly active account's counters.
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (!active || sessionError || sessionData.session?.user?.id !== piUser.id) return;
      const [followers, following] = await Promise.all([
        supabase.from("user_follows").select("follower_id", { count: "exact", head: true }).eq("following_id", piUser.id),
        supabase.from("user_follows").select("following_id").eq("follower_id", piUser.id),
      ]);
      if (!active) return;
      if (followers.error) console.error("LIVORA followers load failed:", followers.error);
      if (following.error) console.error("LIVORA following load failed:", following.error);
      if (!followers.error) setFollowerCount(followers.count || 0);
      if (!following.error) {
        const ids = (following.data || []).map((row: any) => String(row.following_id));
        setFollowingIds(ids);
        setFollowingCount(ids.length);
      }
    };
    void loadFollowData();
    return () => { active = false; };
  }, [piUser?.id, activeClientRevision]);

  useEffect(() => {
    if (!showCreate || !piUser?.id) {
      if (!showCreate) {
        setCollaborationCandidates([]);
        setSelectedPostCollaboratorIds([]);
        setCollaborationSearch("");
      }
      return;
    }

    let active = true;
    const loadCollaborationCandidates = async () => {
      setCollaborationCandidatesLoading(true);
      setCollaborationCandidates([]);
      setSelectedPostCollaboratorIds([]);
      setCollaborationSearch("");

      const { data: follows, error: followsError } = await supabase
        .from("user_follows")
        .select("following_id")
        .eq("follower_id", piUser.id);

      if (followsError) {
        console.error("LIVORA collaboration following list load failed:", followsError);
        if (active) {
          setCollaborationCandidatesLoading(false);
          showMessage(translateAppMessage(language, "تعذر تحميل قائمة الأصدقاء.", "Could not load your following list."));
        }
        return;
      }

      const ids = [...new Set((follows || []).map((row: any) => String(row.following_id)))]
        .filter((id) => id && id !== piUser.id);

      if (!ids.length) {
        if (active) setCollaborationCandidatesLoading(false);
        return;
      }

      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url")
        .in("id", ids);

      if (profilesError) {
        console.error("LIVORA collaboration profiles load failed:", profilesError);
        if (active) showMessage(translateAppMessage(language, "تعذر تحميل بيانات الأصدقاء.", "Could not load friend profiles."));
      } else if (active) {
        setCollaborationCandidates((profiles || []) as ChatProfile[]);
      }

      if (active) setCollaborationCandidatesLoading(false);
    };

    void loadCollaborationCandidates();
    return () => { active = false; };
  }, [showCreate, piUser?.id, language]);

  async function openFollowList(kind: "followers" | "following" | "suggestions", ownerId?: string) {
    if (!piUser) return;
    const listOwnerId = ownerId || viewedProfile?.id || piUser.id;
    setFollowModal(kind);
    setActivePage("follow");
    setFollowListLoading(true);
    setFollowProfiles([]);
    if (kind === "suggestions") {
      const { data, error } = await supabase.from("profiles").select("id, username, display_name, avatar_url").neq("id", piUser.id).limit(30);
      if (error) {
        console.error("LIVORA suggested profiles load failed:", error);
        showMessage(translateAppMessage(language, "تعذر تحميل الاقتراحات.", "Could not load suggestions."));
      } else {
        setFollowProfiles(((data || []) as ChatProfile[]).filter((profile) => !followingIds.includes(profile.id)));
      }
      setFollowListLoading(false);
      return;
    }
    const relation = kind === "followers"
      ? await supabase.from("user_follows").select("follower_id").eq("following_id", listOwnerId)
      : await supabase.from("user_follows").select("following_id").eq("follower_id", listOwnerId);
    if (relation.error) {
      console.error("LIVORA follow list load failed:", relation.error);
      showMessage(translateAppMessage(language, "تعذر تحميل قائمة المتابعة.", "Could not load follow list."));
      setFollowListLoading(false);
      return;
    }
    const ids = (relation.data || []).map((row: any) => String(kind === "followers" ? row.follower_id : row.following_id));
    if (!ids.length) { setFollowListLoading(false); return; }
    const { data, error } = await supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", ids);
    if (error) {
      console.error("LIVORA follow profiles load failed:", error);
      showMessage(translateAppMessage(language, "تعذر تحميل الحسابات.", "Could not load profiles."));
    } else setFollowProfiles((data || []) as ChatProfile[]);
    setFollowListLoading(false);
  }

  function startProfileImagePress(imageUrl: string | null | undefined) {
    if (!imageUrl) return;
    if (profileImagePressTimer.current) clearTimeout(profileImagePressTimer.current);
    profileImagePressTimer.current = setTimeout(() => { setProfilePhotoScale(1); setProfilePhotoOffset({ x: 0, y: 0 }); profilePhotoPointers.current.clear(); profilePhotoGesture.current = null; setProfileImagePreview(imageUrl); }, 450);
  }

  function cancelProfileImagePress() {
    if (profileImagePressTimer.current) { clearTimeout(profileImagePressTimer.current); profileImagePressTimer.current = null; }
  }

  function onProfilePhotoPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
    const points = profilePhotoPointers.current; points.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const values = Array.from(points.values());
    if (values.length >= 2) {
      const [a, b] = values; const dx = b.x - a.x; const dy = b.y - a.y;
      profilePhotoGesture.current = { mode: "pinch", startX: 0, startY: 0, startScale: profilePhotoScale, startDistance: Math.max(1, Math.hypot(dx, dy)), startMidX: (a.x + b.x) / 2, startMidY: (a.y + b.y) / 2, startOffsetX: profilePhotoOffset.x, startOffsetY: profilePhotoOffset.y };
    } else profilePhotoGesture.current = null;
  }

  function onProfilePhotoPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const points = profilePhotoPointers.current; if (!points.has(event.pointerId)) return;
    points.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const gesture = profilePhotoGesture.current; if (!gesture) return;
    const values = Array.from(points.values());
    if (gesture.mode === "pinch" && values.length >= 2) {
      const [a, b] = values; const dx = b.x - a.x; const dy = b.y - a.y;
      const midX = (a.x + b.x) / 2; const midY = (a.y + b.y) / 2;
      const nextScale = Math.min(4, Math.max(1, gesture.startScale * Math.hypot(dx, dy) / gesture.startDistance));
      const maxOffset = 165 * (nextScale - 1);
      setProfilePhotoScale(nextScale);
      setProfilePhotoOffset({ x: Math.max(-maxOffset, Math.min(maxOffset, gesture.startOffsetX + midX - gesture.startMidX)), y: Math.max(-maxOffset, Math.min(maxOffset, gesture.startOffsetY + midY - gesture.startMidY)) });
    }
  }

  function onProfilePhotoPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const points = profilePhotoPointers.current; points.delete(event.pointerId);
    profilePhotoGesture.current = null;
  }

  async function toggleBlockProfile(target: ChatProfile) {
    if (!piUser || target.id === piUser.id || blockActionBusy) return;
    const isBlocked = blockedUserIds.includes(target.id);
    setBlockActionBusy(true);
    const result = isBlocked
      ? await supabase.from("user_blocks").delete().eq("blocker_id", piUser.id).eq("blocked_user_id", target.id)
      : await supabase.from("user_blocks").insert({ blocker_id: piUser.id, blocked_user_id: target.id });
    if (result.error) {
      console.error("LIVORA block action failed:", result.error);
      showMessage(translateAppMessage(language, "تعذر تحديث قائمة الحظر. حاول مرة أخرى.", "Could not update your blocked users."));
    } else {
      setBlockedUserIds(current => isBlocked ? current.filter(id => id !== target.id) : [...current, target.id]);
      if (!isBlocked) {
        setFollowingIds(current => current.filter(id => id !== target.id));
        showMessage(translateAppMessage(language, "تم حظر المستخدم. ستظل المحادثة وسجل الرسائل محفوظين، لكن لن يتمكن أي منكما من إرسال رسائل جديدة.", "User blocked. The conversation and message history remain, but neither of you can send new messages."));
      } else showMessage(translateAppMessage(language, "تم إلغاء حظر المستخدم.", "User unblocked."));
    }
    setBlockActionBusy(false);
  }

  async function updateAdminReportStatus(reportId: string, status: "reviewing" | "resolved" | "dismissed") {
    if (!isLivoraAdmin || adminReportBusyId) return;
    setAdminReportBusyId(reportId);
    const { error } = await supabase.from("user_reports").update({ status }).eq("id", reportId);
    if (error) {
      console.error("LIVORA moderation update failed:", error);
      showMessage(translateAppMessage(language, "تعذر تحديث حالة البلاغ.", "Could not update report status."));
    } else {
      setAdminReports(current => current.map(report => report.id === reportId ? { ...report, status } : report));
      showMessage(translateAppMessage(language, "تم تحديث حالة البلاغ.", "Report status updated."));
    }
    setAdminReportBusyId(null);
  }

  async function submitUserReport() {
    if (!piUser || !reportTarget || reportSubmitting) return;
    setReportSubmitting(true);
    const { error } = await supabase.from("user_reports").insert({
      reporter_id: piUser.id, reported_user_id: reportTarget.id,
      post_id: reportTarget.postId ?? null, comment_id: reportTarget.commentId ?? null,
      reason: reportReason, details: reportDetails.trim().slice(0, 1000),
    });
    if (error) {
      if (error.code === "23505") {
        showMessage(translateAppMessage(language, "سبق وأرسلت بلاغاً عن هذا المحتوى، وبلاغك الحالي ما زال قيد المراجعة.", "You already have an open report for this content."));
      } else {
        console.error("LIVORA report submission failed:", error);
        showMessage(translateAppMessage(language, "تعذر إرسال البلاغ. حاول مرة أخرى.", "Could not submit the report. Please try again."));
      }
    } else {
      showMessage(translateAppMessage(language, "تم استلام بلاغك وسيتم مراجعته.", "Your report has been submitted for review."));
      setReportTarget(null); setReportDetails(""); setReportReason("harassment");
    }
    setReportSubmitting(false);
  }

  async function openMentionedProfile(username: string) {
    const { data, error } = await supabase.from("profiles").select("id, username, display_name, avatar_url").ilike("username", username).maybeSingle();
    if (error || !data) { showMessage(translateAppMessage(language, "تعذر العثور على هذا الحساب.", "Could not find this account.")); return; }
    await openMemberProfile(data as ChatProfile);
  }

  async function openMemberProfile(target: ChatProfile) {
    setProfileReturnPage(activePage);
    const scrollProfileToTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      const main = document.querySelector<HTMLElement>(".main-content");
      if (main) main.scrollTop = 0;
    };
    if (target.id === piUser?.id) {
      setViewedProfile(null);
      setActivePage("profile");
      setProfileTab("posts");
      requestAnimationFrame(scrollProfileToTop);
      return;
    }
    setFollowListLoading(true);
    const [profileResult, followers, following, followsMe] = await Promise.all([
      supabase.from("profiles").select("id, username, display_name, avatar_url, bio, location, website, cover_url, is_private, is_premium_verified").eq("id", target.id).maybeSingle(),
      supabase.from("user_follows").select("follower_id", { count: "exact", head: true }).eq("following_id", target.id),
      supabase.from("user_follows").select("following_id").eq("follower_id", target.id),
      piUser ? supabase.from("user_follows").select("follower_id", { count: "exact", head: true }).eq("follower_id", target.id).eq("following_id", piUser.id) : Promise.resolve({ count: 0, error: null }),
    ]);
    if (profileResult.error || !profileResult.data) { console.error("Could not load member profile:", profileResult.error); showMessage(translateAppMessage(language, "تعذر فتح الملف الشخصي.", "Could not open profile.")); setFollowListLoading(false); return; }
    setViewedProfile(profileResult.data as ChatProfile); setViewedFollowerCount(followers.count || 0); setViewedFollowingCount(following.data?.length || 0); setViewedFollowsMe((followsMe.count || 0) > 0); setProfileTab("posts"); setActivePage("profile"); setFollowListLoading(false);
    requestAnimationFrame(scrollProfileToTop);
  }

  function getProfileShareUrl(username?: string | null) {
    const profileUsername = username || piUser?.username;
    const url = new URL(window.location.origin + window.location.pathname);
    if (profileUsername) url.searchParams.set("profile", profileUsername);
    return url.toString();
  }

  useEffect(() => {
    const requestedUsername = new URLSearchParams(window.location.search).get("profile");
    if (!requestedUsername) return;
    let active = true;
    const loadSharedProfile = async () => {
      const { data, error } = await supabase.from("profiles").select("id, username, display_name, avatar_url, bio, location, website, cover_url, is_premium_verified").eq("username", requestedUsername).maybeSingle();
      if (!active) return;
      if (error || !data) { console.error("Could not load shared profile:", error); showMessage(translateAppMessage(language, "تعذر العثور على هذا الملف الشخصي.", "This profile could not be found.")); return; }
      await openMemberProfile(data as ChatProfile);
    };
    void loadSharedProfile();
    return () => { active = false; };
  }, [language]);

  async function toggleFollowProfile(target: ChatProfile) {
    if (!piUser || followActionBusyId) return;
    setFollowActionBusyId(target.id);
    const isFollowing = followingIds.includes(target.id);
    const alreadyRequested = outgoingFollowRequestIds.includes(target.id);
    const result = isFollowing
      ? await supabase.from("user_follows").delete().eq("follower_id", piUser.id).eq("following_id", target.id)
      : target.is_private
        ? alreadyRequested
          ? await supabase.rpc("cancel_own_follow_request", { p_target_id: target.id })
          : await supabase.rpc("send_private_follow_request", { p_target_id: target.id })
        : await supabase.from("user_follows").insert({ follower_id: piUser.id, following_id: target.id });
    if (result.error) {
      console.error("LIVORA follow action failed:", result.error);
      showMessage(translateAppMessage(language, "تعذر تحديث المتابعة.", "Could not update follow."));
    } else if (target.is_private && !isFollowing) {
      const canceledRequest = alreadyRequested;
      if (canceledRequest && result.data !== true) {
        showMessage(translateAppMessage(language, "لم يتم العثور على طلب متابعة معلّق لإلغائه. حدّث الصفحة وحاول مرة أخرى.", "No pending follow request was found to cancel. Refresh and try again."));
        setFollowActionBusyId(null);
        return;
      }
      setOutgoingFollowRequestIds((current) => canceledRequest ? current.filter((id) => id !== target.id) : [...current, target.id]);
      showMessage(canceledRequest ? translateAppMessage(language, "تم إلغاء طلب المتابعة.", "Follow request canceled.") : translateAppMessage(language, "تم إرسال طلب المتابعة.", "Follow request sent."));
    } else {
      setFollowingIds((current) => isFollowing ? current.filter((id) => id !== target.id) : [...current, target.id]);
      setFollowingCount((count) => Math.max(0, count + (isFollowing ? -1 : 1)));
      if ((isFollowing && followModal === "following") || (!isFollowing && followModal === "suggestions")) setFollowProfiles((current) => current.filter((profile) => profile.id !== target.id));
    }
    setFollowActionBusyId(null);
  }

  useEffect(() => {
    if (!piUser) { setProfileRepostedIds([]); return; }
    let active = true;
    supabase.from("post_reposts").select("post_id").eq("user_id", piUser.id).then(({ data, error }) => {
      if (error) { console.error("Could not load reposts:", error.message); return; }
      if (active) setProfileRepostedIds((data || []).map((row: any) => String(row.post_id)));
    });
    return () => { active = false; };
  }, [piUser?.id]);

  async function togglePinnedReel(post: Post) {
    if (!piUser || post.ownerId !== piUser.id || typeof post.id !== "string") return;
    const id = String(post.id);
    const current = profilePinnedReelIds;
    const exists = current.includes(id);
    if (exists) {
      const { error } = await supabase.from("profile_pinned_reels").delete().eq("user_id", piUser.id).eq("post_id", id);
      if (error) { showMessage(translateAppMessage(language, "تعذّر إلغاء تثبيت الريلز.", "Could not unpin this Reel.")); return; }
      const remaining = current.filter((item) => item !== id);
      for (let index = 0; index < remaining.length; index += 1) {
        await supabase.from("profile_pinned_reels").update({ position: index + 1 }).eq("user_id", piUser.id).eq("post_id", remaining[index]);
      }
      setProfilePinnedReelIds(remaining);
      showMessage(translateAppMessage(language, "تم إلغاء تثبيت الريلز.", "Reel unpinned."));
      return;
    }
    if (current.length >= 3) {
      showMessage(translateAppMessage(language, "يمكنك تثبيت 3 مقاطع فقط. ألغِ تثبيت أحدها أولاً.", "You can pin up to 3 Reels. Unpin one first."));
      return;
    }
    const { error } = await supabase.from("profile_pinned_reels").insert({ user_id: piUser.id, post_id: id, position: current.length + 1 });
    if (error) { console.error("Pin Reel failed:", error); showMessage(translateAppMessage(language, "تعذّر تثبيت الريلز.", "Could not pin this Reel.")); return; }
    setProfilePinnedReelIds([...current, id]);
    showMessage(translateAppMessage(language, "تم تثبيت الريلز في ملفك الشخصي.", "Reel pinned to your profile."));
  }

  async function recordReelView(post: Post) {
    if (!piUser || typeof post.id !== "string" || post.ownerId === piUser.id) return;
    const id = String(post.id);
    const { data, error } = await supabase
      .from("reel_views")
      .upsert({ post_id: id, viewer_id: piUser.id }, { onConflict: "post_id,viewer_id", ignoreDuplicates: true })
      .select("id")
      .maybeSingle();
    if (error) {
      console.error("LIVORA Reel view tracking failed:", error);
      return;
    }
    if (data) setProfileReelViewCounts((current) => ({ ...current, [id]: (current[id] || 0) + 1 }));
  }

  async function editOwnReelCaption(post: Post, caption: string) {
    if (!piUser || post.ownerId !== piUser.id || typeof post.id !== "string") return;
    const nextText = caption.trim();
    if (nextText === post.text.trim()) { setProfileReelManagePost(null); return; }
    const { error } = await supabase.from("posts").update({ content: nextText }).eq("id", post.id).eq("user_id", piUser.id);
    if (error) { showMessage(translateAppMessage(language, "تعذّر تعديل وصف الريلز.", "Could not update Reel caption.")); return; }
    setPosts((current) => current.map((item) => String(item.id) === post.id ? { ...item, text: nextText } : item));
    setProfileReelManagePost(null);
    showMessage(translateAppMessage(language, "تم تحديث وصف الريلز.", "Reel caption updated."));
  }

  async function toggleProfileRepost(postId: string | number) {
    if (!piUser) return;
    const id = String(postId);
    const exists = profileRepostedIds.includes(id);
    const result = exists
      ? await supabase.from("post_reposts").delete().eq("user_id", piUser.id).eq("post_id", id)
      : await supabase.from("post_reposts").insert({ user_id: piUser.id, post_id: id });
    if (result.error) {
      console.error("Could not update repost:", result.error.message);
      showMessage(translateAppMessage(language, "تعذر تحديث إعادة النشر.", "Could not update repost."));
      return;
    }
    setProfileRepostedIds((current) => exists ? current.filter((item) => item !== id) : [...current, id]);
    setPosts((current) => current.map((item) => String(item.id) === id
      ? { ...item, reposted: !exists, reposts: Math.max(0, (item.reposts || 0) + (exists ? -1 : 1)) }
      : item));
    showMessage(exists ? (translateAppMessage(language, "تم إلغاء إعادة النشر", "Repost removed")) : (translateAppMessage(language, "تمت إعادة النشر", "Post reposted")));
  }

  async function saveProfileDetails() {
    if (!piUser || profileSaving) return;
    const normalizedUsername = profileUsername.trim().toLowerCase().replace(/^@/, "");
    if (!/^[a-z0-9_]{3,24}$/.test(normalizedUsername)) {
      showMessage(translateAppMessage(language, "اسم المستخدم يجب أن يكون من 3 إلى 24 حرفاً إنجليزياً أو رقماً أو _.", "Username must be 3–24 characters using letters, numbers, or _."));
      return;
    }
    setProfileSaving(true);
    const { error } = await supabase.from("profiles").update({
      username: normalizedUsername,
      display_name: profileDisplayName.trim() || normalizedUsername,
      bio: profileBio.trim(),
      location: profileLocation.trim(),
      website: profileWebsite.trim(),
      updated_at: new Date().toISOString(),
    }).eq("id", piUser.id);
    if (error) {
      console.error("LIVORA profile update failed:", error);
      const duplicateUsername = /unique|duplicate|profiles_username/i.test([error.code, error.message, error.details].join(" "));
      showMessage(duplicateUsername ? translateAppMessage(language, "اسم المستخدم مستخدم بالفعل. اختر اسماً آخر.", "That username is already taken. Choose another.") : translateAppMessage(language, "تعذّر حفظ الملف الشخصي.", "Could not save profile."));
    } else {
      setProfileUsername(normalizedUsername);
      setPiUser(current => current ? { ...current, username: normalizedUsername } : current);
      showMessage(translateAppMessage(language, "تم حفظ الملف الشخصي بنجاح.", "Profile saved successfully."));
      setShowProfileEditor(false);
    }
    setProfileSaving(false);
  }

  async function uploadProfileImage(file: File, kind: "avatar" | "cover") {
    if (!piUser) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      showMessage(translateAppMessage(language, "استخدم صورة JPG أو PNG أو WebP بحجم أقل من 5 ميغابايت.", "Use a JPG, PNG, or WebP image under 5 MB."));
      return;
    }
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${piUser.id}/${kind}-${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage.from("livora-profile-media").upload(path, file, { upsert: false, contentType: file.type });
    if (uploadError) {
      console.error("LIVORA profile image upload failed:", {
        message: uploadError.message,
        name: uploadError.name,
        status: (uploadError as any).statusCode,
        error: (uploadError as any).error,
        userId: piUser.id,
        fileType: file.type,
        fileSize: file.size,
        bucket: "livora-profile-media",
      });
      showMessage(translateAppMessage(language, "فشل رفع الصورة: ", "Image upload failed: ") + uploadError.message);
      return;
    }
    const { data } = supabase.storage.from("livora-profile-media").getPublicUrl(path);
    const url = data.publicUrl;
    const previousUrl = kind === "avatar" ? profileAvatarUrl : profileCoverUrl;
    const update = kind === "avatar" ? { avatar_url: url } : { cover_url: url };
    const { error } = await supabase.from("profiles").update(update).eq("id", piUser.id);
    if (error) {
      console.error("LIVORA profile image save failed:", error);
      const { error: cleanupError } = await supabase.storage.from("livora-profile-media").remove([path]);
      if (cleanupError) console.warn("New profile image could not be cleaned up after profile save failed:", cleanupError);
      showMessage(translateAppMessage(language, "تعذّر حفظ الصورة. يُرجى المحاولة مرة أخرى.", "Could not save the image. Please try again."));
      return;
    }
    if (kind === "avatar") setProfileAvatarUrl(url); else setProfileCoverUrl(url);
    if (previousUrl && previousUrl !== url) {
      try {
        const previousPath = previousUrl.split("/livora-profile-media/")[1]?.split("?")[0];
        if (previousPath) {
          const { error: cleanupError } = await supabase.storage.from("livora-profile-media").remove([decodeURIComponent(previousPath)]);
          if (cleanupError) console.warn("Profile image updated, but the previous image could not be removed:", cleanupError);
        }
      } catch (cleanupError) {
        console.warn("Profile image updated, but the previous image path could not be cleaned up:", cleanupError);
      }
    }
    showMessage(translateAppMessage(language, "تم تحديث الصورة.", "Image updated."));
  }

  useEffect(() => {
    let active = true;
    if (!piUser) { setShowActivity(true); setNotificationPreferences({ likes: true, comments: true, follows: true, stories: true, system: true }); return; }
    supabase.from("user_privacy_settings").select("show_activity,notify_likes,notify_comments,notify_follows,notify_stories,notify_system").eq("user_id", piUser.id).maybeSingle().then(({ data, error }) => {
      if (!active) return;
      if (error) { console.error("LIVORA privacy settings load failed:", error); return; }
      setShowActivity(data?.show_activity ?? true);
      setNotificationPreferences({ likes: data?.notify_likes ?? true, comments: data?.notify_comments ?? true, follows: data?.notify_follows ?? true, stories: data?.notify_stories ?? true, system: data?.notify_system ?? true });
    });
    return () => { active = false; };
  }, [piUser?.id]);

  async function deleteMyAccount() {
    if (!piUser || accountDeleting) return;
    setAccountDeleting(true);
    setShowDeleteAccountConfirm(false);
    try {
      const { data, error } = await supabase.functions.invoke("manage-account-deletion", { body: { action: "request" } });
      if (error) throw error;
      if (!data?.success || !data?.request?.scheduled_for) throw new Error(data?.error || "Could not schedule account deletion.");
      setAccountDeletionRequest(data.request);
      setPiUser(null);
      setActivePage("home");
      showMessage(translateAppMessage(language, "تم استلام طلب الحذف. حسابك معلّق لمدة 30 يوماً ويمكنك استعادته خلال المهلة.", "Deletion request received. Your account is pending for 30 days and can be restored during that period."));
    } catch (error) {
      console.error("LIVORA account deletion request failed:", error);
      const message = error instanceof Error ? error.message : "";
      showMessage(message || translateAppMessage(language, "تعذر إرسال طلب حذف الحساب. يُرجى المحاولة مرة أخرى.", "Could not submit the deletion request. Please try again."));
    } finally {
      setAccountDeleting(false);
    }
  }

  async function cancelAccountDeletion() {
    if (accountDeleting) return;
    setAccountDeleting(true);
    try {
      const { data, error } = await supabase.functions.invoke("manage-account-deletion", { body: { action: "cancel" } });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Could not cancel deletion.");
      setAccountDeletionRequest(null);
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user) {
        const user = userData.user;
        setPiUser({
          id: user.id,
          uid: String(user.app_metadata?.pi_uid || user.user_metadata?.pi_uid || ""),
          username: String(user.user_metadata?.pi_username || user.email || "Pi Pioneer"),
        });
      }
      showMessage(translateAppMessage(language, "أُلغي طلب الحذف واستُعيد حسابك.", "Deletion canceled. Your account has been restored."));
    } catch (error) {
      console.error("LIVORA deletion cancellation failed:", error);
      showMessage(translateAppMessage(language, "تعذّر إلغاء طلب الحذف. يُرجى المحاولة مرة أخرى.", "Could not cancel the deletion request. Please try again."));
    } finally {
      setAccountDeleting(false);
    }
  }

  useEffect(() => {
    if (!piUser) {
      setIsPrivateAccount(false);
      setIncomingFollowRequests([]);
      setOutgoingFollowRequestIds([]);
      return;
    }
    const currentUserId = piUser.id;
    let active = true;
    async function loadPrivacyAndRequests() {
      const [profileResult, incomingResult, outgoingResult] = await Promise.all([
        supabase.from("profiles").select("is_private").eq("id", currentUserId).maybeSingle(),
        supabase.from("follow_requests").select("id,requester_id,created_at").eq("target_id", currentUserId).eq("status", "pending").order("created_at", { ascending: false }),
        supabase.from("follow_requests").select("target_id").eq("requester_id", currentUserId).eq("status", "pending")
      ]);
      if (!active) return;
      if (profileResult.error) console.error("Private account setting load failed:", profileResult.error);
      else setIsPrivateAccount(!!profileResult.data?.is_private);
      if (outgoingResult.error) console.error("Outgoing follow requests load failed:", outgoingResult.error);
      else setOutgoingFollowRequestIds((outgoingResult.data || []).map((row: any) => row.target_id));
      if (incomingResult.error) {
        console.error("Incoming follow requests load failed:", incomingResult.error);
        setIncomingFollowRequests([]);
      } else {
        const requests = incomingResult.data || [];
        const requesterIds = requests.map((row: any) => row.requester_id);
        const profilesResult = requesterIds.length
          ? await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", requesterIds)
          : { data: [] as any[] };
        const profileMap = new Map((profilesResult.data || []).map((profile: any) => [profile.id, profile]));
        if (active) setIncomingFollowRequests(requests.map((request: any) => ({ ...request, profile: profileMap.get(request.requester_id) })));
      }
    }
    void loadPrivacyAndRequests();
    return () => { active = false; };
  }, [piUser?.id]);

  async function updatePrivateAccount(nextValue: boolean) {
    if (!piUser || privateAccountSaving) return;
    setPrivateAccountSaving(true);
    const { error } = await supabase.from("profiles").update({ is_private: nextValue, updated_at: new Date().toISOString() }).eq("id", piUser.id);
    if (error) {
      console.error("Private account update failed:", error);
      showMessage(translateAppMessage(language, "تعذّر تحديث إعدادات خصوصية الحساب.", "Could not update account privacy."));
    } else {
      setIsPrivateAccount(nextValue);
      showMessage(nextValue ? translateAppMessage(language, "أصبح حسابك خاصاً. المتابعون الحاليون احتُفظ بهم.", "Your account is now private. Existing followers were kept.") : translateAppMessage(language, "أصبح حسابك عاماً.", "Your account is now public."));
    }
    setPrivateAccountSaving(false);
  }

  async function respondToFollowRequest(requestId: string, accept: boolean) {
    const { data, error } = await supabase.from("follow_requests").update({ status: accept ? "accepted" : "rejected", updated_at: new Date().toISOString() }).eq("id", requestId).eq("status", "pending").select("id").maybeSingle();
    if (error || !data) {
      console.error("Follow request response failed:", error);
      showMessage(translateAppMessage(language, "تعذر تحديث طلب المتابعة.", "Could not update follow request."));
      return;
    }
    setIncomingFollowRequests((current) => current.filter((item) => item.id !== requestId));
    if (accept) {
      setFollowerCount((count) => count + 1);
      showMessage(translateAppMessage(language, "تم قبول طلب المتابعة.", "Follow request accepted."));
    } else showMessage(translateAppMessage(language, "تم رفض طلب المتابعة.", "Follow request declined."));
  }

  async function updateNotificationPreference(key: NotificationPreferenceKey, nextValue: boolean) {
    if (!piUser || notificationPreferenceSaving) return;
    setNotificationPreferenceSaving(key);
    const nextPreferences = { ...notificationPreferences, [key]: nextValue };
    const { error } = await supabase.from("user_privacy_settings").upsert({
      user_id: piUser.id,
      show_activity: showActivity,
      notify_likes: nextPreferences.likes,
      notify_comments: nextPreferences.comments,
      notify_follows: nextPreferences.follows,
      notify_stories: nextPreferences.stories,
      notify_system: nextPreferences.system,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (error) {
      console.error("LIVORA notification preference update failed:", error);
      showMessage(translateAppMessage(language, "تعذّر حفظ إعداد الإشعارات.", "Could not save notification preference."));
    } else {
      setNotificationPreferences((current) => ({ ...current, [key]: nextValue }));
      showMessage(translateAppMessage(language, "تم حفظ تفضيلات الإشعارات.", "Notification preferences saved."));
    }
    setNotificationPreferenceSaving(null);
  }

  async function updateShowActivity(nextValue: boolean) {
    if (!piUser || privacySaving) return;
    setPrivacySaving(true);
    const { error } = await supabase.from("user_privacy_settings").upsert({
      user_id: piUser.id,
      show_activity: nextValue,
      notify_likes: notificationPreferences.likes,
      notify_comments: notificationPreferences.comments,
      notify_follows: notificationPreferences.follows,
      notify_stories: notificationPreferences.stories,
      notify_system: notificationPreferences.system,
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (error) {
      console.error("LIVORA privacy setting update failed:", error);
      showMessage(translateAppMessage(language, "تعذّر حفظ إعداد الخصوصية.", "Could not save privacy setting."));
    } else {
      setShowActivity(nextValue);
      showMessage(nextValue ? translateAppMessage(language, "سيظهر نشاطك للآخرين.", "Your activity is visible.") : translateAppMessage(language, "أخفيت حالة نشاطك عن الآخرين.", "Your activity is hidden."));
    }
    setPrivacySaving(false);
  }
  useEffect(() => {
    if (!piUser || !showActivity) {
      setOnlineUserIds([]);
      return;
    }
    const presenceChannel = supabase.channel("livora-online-presence", {
      config: { presence: { key: piUser.id } },
    });
    let presenceRefreshTimer: ReturnType<typeof window.setTimeout> | null = null;
    const updateOnlineUsers = () => {
      // Coalesce bursts of presence join/leave events so one busy room
      // does not trigger a full application render for every connected user.
      if (presenceRefreshTimer !== null) window.clearTimeout(presenceRefreshTimer);
      presenceRefreshTimer = window.setTimeout(() => {
        presenceRefreshTimer = null;
        const state = presenceChannel.presenceState();
        setOnlineUserIds(Object.keys(state));
      }, 400);
    };
    presenceChannel
      .on("presence", { event: "sync" }, updateOnlineUsers)
      .on("presence", { event: "join" }, updateOnlineUsers)
      .on("presence", { event: "leave" }, updateOnlineUsers)
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await presenceChannel.track({
            user_id: piUser.id,
            username: piUser.username,
            online_at: new Date().toISOString(),
          });
          updateOnlineUsers();
        }
      });
    return () => {
      if (presenceRefreshTimer !== null) window.clearTimeout(presenceRefreshTimer);
      void supabase.removeChannel(presenceChannel);
    };
  }, [piUser?.id, showActivity]);

  const isUserOnline = (userId: string) => onlineUserIds.includes(userId);

  useEffect(() => {
    let active = true;
    setSelectedNotificationIds([]);
    setSwipedNotificationId(null);
    if (!piUser) {
      setNotifications([]);
      return () => { active = false; };
    }

    const toNotificationItem = (row: any): NotificationItem => {
      const rawType = String(row.type || "");
      const type = (rawType === "comment_like" ? "commentLike"
        : ["mention", "post_mention", "comment_mention", "mention_post", "mention_comment", "tag"].includes(rawType) ? "mention"
        : ["gift", "gift_received", "gift_sent", "live_gift"].includes(rawType) ? "gift"
        : ["live", "live_started", "broadcast", "live_stream", "live_invite"].includes(rawType) ? "live"
        : rawType) as NotificationItem["type"];
      const title = type === "story_reaction"
        ? (translateAppMessage(language, "إعجاب بالقصة", "Story like"))
        : type === "message"
        ? (translateAppMessage(language, "رسالة جديدة", "New message"))
        : type === "commentLike"
          ? (translateAppMessage(language, "إعجاب بتعليق", "Comment liked"))
          : type === "comment"
            ? (translateAppMessage(language, "تعليق جديد", "New comment"))
            : type === "follow"
              ? (translateAppMessage(language, "متابع جديد", "New follower"))
              : type === "system"
                ? (translateAppMessage(language, "إشعار من LIVORA", "LIVORA update"))
                : type === "mention"
                  ? (translateAppMessage(language, "إشارة إليك", "You were mentioned"))
                  : type === "gift"
                    ? (translateAppMessage(language, "هدية جديدة", "New gift"))
                    : type === "live"
                      ? (translateAppMessage(language, "إشعار بث مباشر", "Live notification"))
                      : (translateAppMessage(language, "إعجاب بالمنشور", "Post liked"));
      return {
        id: row.id,
        type,
        title,
        message: type === "story_reaction"
          ? (translateAppMessage(language, "أعجب بقصتك ❤️", "liked your story ❤️"))
          : type === "comment"
          ? (translateAppMessage(language, "أضاف تعليقاً على أحد منشوراتك", "commented on one of your posts"))
          : type === "follow"
            ? (translateAppMessage(language, "بدأ بمتابعتك", "started following you"))
            : type === "system"
              ? String(row.message || translateAppMessage(language, "لديك تحديث جديد من LIVORA", "You have a new LIVORA update"))
              : type === "mention"
                ? String(row.message || translateAppMessage(language, "أشار إليك في منشور أو تعليق", "mentioned you in a post or comment"))
                : type === "gift"
                  ? String(row.message || translateAppMessage(language, "أرسل إليك هدية", "sent you a gift"))
                  : type === "live"
                    ? String(row.message || translateAppMessage(language, "هناك نشاط جديد في بث مباشر", "There is new activity in a live stream"))
                    : type === "commentLike"
            ? (translateAppMessage(language, "أعجب بتعليقك", "liked your comment"))
            : type === "like"
              ? (translateAppMessage(language, "أعجب بأحد منشوراتك", "liked one of your posts"))
              : (translateAppMessage(language, "أرسل إليك رسالة جديدة", "sent you a new message")),
        postId: row.post_id || "",
        commentId: row.comment_id || null,
        actorId: row.actor_id || null,
        conversationId: row.conversation_id || null,
        storyId: type === "story_reaction" ? row.message || null : null,
        createdAt: new Date(row.created_at).toLocaleString(language === "ar" ? "ar" : language),
        createdAtISO: row.created_at,
        read: row.is_read,
      };
    };

    const loadNotifications = async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("id, type, message, post_id, comment_id, actor_id, conversation_id, is_read, created_at")
        .eq("user_id", piUser.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (!active) return;
      if (error) {
        console.error("LIVORA notifications load failed:", error);
        showMessage(translateAppMessage(language, "تعذر تحميل الإشعارات.", "Could not load notifications."));
        return;
      }
      const rows = (data || []).filter((row: any) => row.type !== "message" && row.type !== "group_message");
      const actorIds = [...new Set(rows.map((row: any) => row.actor_id).filter(Boolean))];
      const postIds = [...new Set(rows.map((row: any) => row.post_id).filter(Boolean))];
      const [actorResult, postResult] = await Promise.all([
        actorIds.length
          ? supabase.from("profiles").select("id, username, display_name, avatar_url, is_private").in("id", actorIds)
          : Promise.resolve({ data: [] as any[] }),
        postIds.length
          ? supabase.from("posts").select("id, content").in("id", postIds)
          : Promise.resolve({ data: [] as any[] }),
      ]);
      const actorMap = new Map((actorResult.data || []).map((profile: any) => [profile.id, profile]));
      const postMap = new Map((postResult.data || []).map((post: any) => [post.id, post]));
      setNotifications(rows.map((row: any) => {
        const actor: any = actorMap.get(row.actor_id);
        const post: any = postMap.get(row.post_id);
        const base = toNotificationItem(row);
        return {
          ...base,
          actorName: actor?.display_name || actor?.username || translateAppMessage(language, "أحد أعضاء LIVORA", "A LIVORA member"),
          actorUsername: actor?.username || "",
          actorAvatar: actor?.avatar_url || null,
          actorIsPrivate: Boolean(actor?.is_private),
          postPreview: String(post?.content || "").trim().slice(0, 110),
        };
      }));
    };

    const channel = supabase
      .channel(`livora-notifications-${piUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${piUser.id}`,
        },
        (payload) => {
          if (!active) return;
          if ((payload.new as any).type === "message") return;
          const item = toNotificationItem(payload.new as any);
          void (async () => {
            const actorId = (payload.new as any).actor_id;
            const postId = (payload.new as any).post_id;
            const [actorResult, postResult] = await Promise.all([
              actorId ? supabase.from("profiles").select("username, display_name, avatar_url, is_private").eq("id", actorId).maybeSingle() : Promise.resolve({ data: null }),
              postId ? supabase.from("posts").select("content").eq("id", postId).maybeSingle() : Promise.resolve({ data: null }),
            ]);
            const enriched = {
              ...item,
              actorName: actorResult.data?.display_name || actorResult.data?.username || (language === "ar" ? "أحد أعضاء LIVORA" : "A LIVORA member"),
              actorUsername: actorResult.data?.username || "",
              actorAvatar: actorResult.data?.avatar_url || null,
              actorIsPrivate: Boolean(actorResult.data?.is_private),
              postPreview: String(postResult.data?.content || "").trim().slice(0, 110),
            };
            if (active) setNotifications((current) => [enriched, ...current.filter((notification) => notification.id !== enriched.id)]);
          })();
          if (item.message) showMessage(item.message);
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("LIVORA notifications realtime status:", status);
        }
      });

    void loadNotifications();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [piUser?.id, language]);

  const [activeCommentPost, setActiveCommentPost] = useState<string | number | null>(null);
  const [reelGiftPickerOpen, setReelGiftPickerOpen] = useState(false);
  const [selectedReelGift, setSelectedReelGift] = useState<"rose" | "heart" | "diamond" | "sunflower" | "star" | "crown" | "rocket" | "trophy">("rose");
  const [pendingCommentGift, setPendingCommentGift] = useState<"rose" | "heart" | "diamond" | "sunflower" | "star" | "crown" | "rocket" | "trophy" | null>(null);
  const [openCommentMenuId, setOpenCommentMenuId] = useState<string | number | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | number | null>(null);
  const [editingCommentDraft, setEditingCommentDraft] = useState("");
  const commentLongPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commentLongPressTriggeredRef = useRef(false);
  const commentLongPressStartRef = useRef<{ x: number; y: number } | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, PostComment[]>>({});
  // Gift summaries are immutable once recorded; keep a session cache so delayed feed/realtime refreshes cannot hide them.
  const commentGiftCacheRef = useRef<Record<string, Array<{ giftKey: string; count: number }>>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingToCommentId, setReplyingToCommentId] = useState<string | number | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notificationFilter, setNotificationFilter] = useState<"none" | "all" | "unread" | "likes" | "comments" | "followers" | "mentions" | "gifts" | "live">("none");
  const [selectedNotificationIds, setSelectedNotificationIds] = useState<string[]>([]);
  const [swipedNotificationId, setSwipedNotificationId] = useState<string | null>(null);
  const notificationTouchStartRef = useRef<{ id: string; x: number; y: number } | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState<{ title: string; description: string; action: () => Promise<void> } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const t = translations[language];
  const rtl = language === "ar";
  const activeCommentPostOwnerId = posts.find((post) => post.id === activeCommentPost)?.ownerId;
  const isActivePostOwner = !!piUser && !!activeCommentPostOwnerId && activeCommentPostOwnerId === piUser.id;
  const isNotificationEnabled = (item: NotificationItem) => {
    if (item.type === "like" || item.type === "commentLike") return notificationPreferences.likes;
    if (item.type === "comment") return notificationPreferences.comments;
    if (item.type === "follow") return notificationPreferences.follows;
    if (item.type === "story_reaction") return notificationPreferences.stories;
    if (item.type === "system") return notificationPreferences.system;
    return true;
  };
  const visibleNotifications = notifications.filter(isNotificationEnabled);
  const unreadCount = visibleNotifications.filter((item) => !item.read).length;
  const hasUnreadNotificationType = (types: NotificationItem["type"][]) =>
    visibleNotifications.some((item) => !item.read && types.includes(item.type));
  const hasUnreadLikes = hasUnreadNotificationType(["like", "commentLike", "story_reaction"]);
  const hasUnreadComments = hasUnreadNotificationType(["comment"]);
  const hasUnreadFollowers = hasUnreadNotificationType(["follow"]);
  const hasUnreadMentions = hasUnreadNotificationType(["mention"]);
  const hasUnreadGifts = hasUnreadNotificationType(["gift"]);
  const hasUnreadLive = hasUnreadNotificationType(["live"]);
  const filteredNotifications = visibleNotifications.filter((item) =>
    notificationFilter === "none" ||
    notificationFilter === "all" ||
    (notificationFilter === "unread" && !item.read) ||
    (notificationFilter === "likes" && (item.type === "like" || item.type === "commentLike" || item.type === "story_reaction")) ||
    (notificationFilter === "comments" && item.type === "comment") ||
    (notificationFilter === "followers" && item.type === "follow") ||
    (notificationFilter === "mentions" && item.type === "mention") ||
    (notificationFilter === "gifts" && item.type === "gift") ||
    (notificationFilter === "live" && item.type === "live")
  );
  const notificationGroups = (() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 86400000;
    const weekStart = todayStart - 6 * 86400000;
    const buckets = [
      { key: "today", label: translateAppMessage(language, "اليوم", "Today"), test: (time: number) => time >= todayStart },
      { key: "yesterday", label: translateAppMessage(language, "أمس", "Yesterday"), test: (time: number) => time >= yesterdayStart && time < todayStart },
      { key: "week", label: translateAppMessage(language, "هذا الأسبوع", "This week"), test: (time: number) => time >= weekStart && time < yesterdayStart },
      { key: "older", label: translateAppMessage(language, "سابقاً", "Earlier"), test: (time: number) => time < weekStart },
    ];
    const groupSimilarNotifications = (items: NotificationItem[]) => {
      const displayItems: Array<{ key: string; items: NotificationItem[] }> = [];
      items.forEach((item) => {
        const itemTime = new Date(item.createdAtISO || "").getTime();
        const matching = item.type === "like" && item.postId
          ? [...displayItems].reverse().find((entry) => {
              const first = entry.items[0];
              const firstTime = new Date(first.createdAtISO || "").getTime();
              return first.type === "like" && first.postId === item.postId && Number.isFinite(itemTime) && Number.isFinite(firstTime) && Math.abs(firstTime - itemTime) <= 10 * 60 * 1000;
            })
          : undefined;
        if (matching) matching.items.push(item);
        else displayItems.push({ key: String(item.id), items: [item] });
      });
      return displayItems;
    };
    return buckets.map((bucket) => {
      const dayItems = filteredNotifications.filter((item) => {
        const parsed = new Date(item.createdAtISO || "").getTime();
        return Number.isFinite(parsed) && bucket.test(parsed);
      });
      return { key: bucket.key, label: bucket.label, items: groupSimilarNotifications(dayItems) };
    }).filter((group) => group.items.length > 0);
  })();


  const navigation = [
    { id: "home", icon: House, label: t[0] },
    { id: "reels", icon: Clapperboard, label: translateAppMessage(language, "ريلز", "Reels") },
    { id: "messages", icon: MessageCircle, label: t[2] },
    { id: "live", icon: Radio, label: translateAppMessage(language, "البث المباشر", "Live") },
    { id: "profile", icon: UserRound, label: t[4] },
  ];


  const visiblePosts = useMemo(() => posts.filter(post => !post.ownerId || (!blockedUserIds.includes(post.ownerId) && !blockedByUserIds.includes(post.ownerId))), [posts, blockedUserIds, blockedByUserIds]);
  const profileOwnerPosts = useMemo(() => visiblePosts.filter((post) => post.ownerId === (viewedProfile?.id || piUser?.id) || post.coauthorId === (viewedProfile?.id || piUser?.id) || post.coauthors?.some((person) => person.id === (viewedProfile?.id || piUser?.id))), [visiblePosts, viewedProfile?.id, piUser?.id]);
  const isVideoPost = (post: Post) => !!post.mediaUrl && /\.(mp4|webm|mov|m4v)(?:[?#].*)?$/i.test(post.mediaUrl);
  const profileReelPosts = useMemo(() => profileOwnerPosts.filter(isVideoPost), [profileOwnerPosts]);
  const profileWrittenPosts = useMemo(() => profileOwnerPosts.filter((post) => !isVideoPost(post)), [profileOwnerPosts]);
  useEffect(() => {
    let active = true;
    const ownerId = viewedProfile?.id || piUser?.id;
    if (!ownerId) { setProfileAuthoredPostCount(0); return () => { active = false; }; }
    void supabase.from("posts").select("id", { count: "exact", head: true }).eq("user_id", ownerId)
      .then(({ count, error }) => {
        if (!active) return;
        if (error) { console.error("Could not load profile post count:", error.message); return; }
        setProfileAuthoredPostCount(count || 0);
      });
    return () => { active = false; };
  }, [viewedProfile?.id, piUser?.id]);
  const sortedProfileReelPosts = useMemo(() => [...profileReelPosts].sort((a, b) => {
    const ai = profilePinnedReelIds.indexOf(String(a.id));
    const bi = profilePinnedReelIds.indexOf(String(b.id));
    if (ai >= 0 && bi >= 0) return ai - bi;
    if (ai >= 0) return -1;
    if (bi >= 0) return 1;
    return 0;
  }), [profileReelPosts, profilePinnedReelIds]);
  useEffect(() => {
    let active = true;
    const ownerId = viewedProfile?.id || piUser?.id;
    if (!ownerId) { setProfilePinnedReelIds([]); setProfileReelViewCounts({}); return; }
    const ids = profileReelPosts.map((post) => String(post.id)).filter((id) => /^[0-9a-f-]{36}$/i.test(id));
    void (async () => {
      const [pins, views] = await Promise.all([
        supabase.from("profile_pinned_reels").select("post_id,position").eq("user_id", ownerId).order("position", { ascending: true }),
        ids.length ? supabase.from("reel_views").select("post_id").in("post_id", ids) : Promise.resolve({ data: [], error: null }),
      ]);
      if (!active) return;
      if (!pins.error) setProfilePinnedReelIds((pins.data || []).map((row: any) => String(row.post_id)));
      if (!views.error) {
        const counts: Record<string, number> = {};
        for (const row of views.data || []) counts[String((row as any).post_id)] = (counts[String((row as any).post_id)] || 0) + 1;
        setProfileReelViewCounts(counts);
      }
    })();
    return () => { active = false; };
  }, [viewedProfile?.id, piUser?.id, profileReelPosts.map((post) => String(post.id)).join("|"), activeClientRevision]);
  // The Home feed is text-only; media posts remain available in Reels and profiles.
  const textOnlyPosts = useMemo(() => visiblePosts.filter((post) => !post.mediaUrl && !!post.text.trim()), [visiblePosts]);
  const trendingTextPosts = useMemo(() => [...textOnlyPosts]
    .filter(post => post.likes + post.comments > 0)
    .sort((a, b) => (b.likes * 2 + b.comments * 3) - (a.likes * 2 + a.comments * 3))
    .slice(0, 5), [textOnlyPosts]);
  // Keep video reels in the Reels tab; the Home feed shows text and image posts only.
  const homeFeedPosts = useMemo(
    () => visiblePosts.filter((post) => !post.mediaUrl || !/\.(mp4|webm|mov|m4v)(?:[?#].*)?$/i.test(post.mediaUrl)),
    [visiblePosts]
  );
  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return homeFeedPosts;
    return homeFeedPosts.filter((post) =>
      `${post.name} ${post.handle} ${post.text}`.toLowerCase().includes(query)
    );
  }, [homeFeedPosts, search]);

  const filteredReelPosts = useMemo(() => {
    const query = reelSearchSettled.trim().toLowerCase().replace(/^#/, "");
    const videoPosts = visiblePosts.filter((post) => !!post.mediaUrl && /\.(mp4|webm|mov|m4v)(?:[?#].*)?$/i.test(post.mediaUrl || ""));
    if (query) return videoPosts.filter((post) => `${post.name} ${post.handle} ${post.text}`.toLowerCase().includes(query));
    return videoPosts;
  }, [visiblePosts, reelSearchSettled]);
  const reelDiscoveryPosts = useMemo(() => {
    const rawQuery = reelSearchSettled.trim().toLowerCase();
    const query = rawQuery.replace(/^#/, "");
    const isHashtagSearch = rawQuery.startsWith("#");
    let results = visiblePosts.filter((post) => !!post.mediaUrl && /\.(mp4|webm|mov|m4v)(?:[?#].*)?$/i.test(post.mediaUrl || ""));
    if (reelDiscoveryTab === "music") {
      results = results.filter((post) => /#(موسيقى|اغاني|أغاني|music|song|songs|audio)|\b(music|song|songs|audio|soundtrack)\b/i.test(post.text));
    }
    if (query && reelDiscoveryTab !== "people") {
      results = results.filter((post) => {
        if (isHashtagSearch && reelDiscoveryTab === "tags") {
          const tags = post.text.match(/#[\p{L}\p{N}_]+/gu) || [];
          return tags.some((tag) => tag.toLowerCase() === `#${query}`);
        }
        return `${post.name} ${post.handle} ${post.text}`.toLowerCase().includes(query);
      });
    }
    return results;
  }, [visiblePosts, reelSearchSettled, reelDiscoveryTab]);
  const sortedReelDiscoveryPosts = useMemo(() => reelDiscoverySort === "popular" ? [...reelDiscoveryPosts].sort((a, b) => b.likes - a.likes) : reelDiscoveryPosts, [reelDiscoveryPosts, reelDiscoverySort]);

  async function downloadReelVideo(post: Post) {
    if (!post.mediaUrl || downloadingReelId !== null) return;
    setDownloadingReelId(post.id);
    try {
      // Reel URLs are short-lived signed links. Re-sign the underlying storage path at download time.
      const mediaPath = getLivoraMediaPath(post.mediaUrl);
      if (!mediaPath) throw new Error("The reel storage path could not be resolved.");
      const extension = mediaPath.split(".").pop()?.split("?")[0]?.toLowerCase() || "mp4";
      const fileName = `LIVORA-Reel-${post.id}.${extension}`;
      const { data, error } = await supabase.storage
        .from("livora-post-media")
        .createSignedUrl(mediaPath, 3600, { download: fileName });
      if (error || !data?.signedUrl) throw error || new Error("Could not create a download link.");
      const link = document.createElement("a");
      link.href = data.signedUrl;
      link.download = fileName;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      showMessage(translateAppMessage(language, "تم تجهيز رابط التنزيل. تحقق من مجلد التنزيلات.", "Download link is ready. Check your Downloads folder."));
    } catch (error) {
      console.error("LIVORA reel download failed:", error);
      showMessage(translateAppMessage(language, "تعذّر تنزيل مقطع الريلز. يُرجى تحديث الصفحة ثم المحاولة مرة أخرى.", "Could not download this Reel. Please refresh and try again."));
    } finally {
      setDownloadingReelId(null);
    }
  }

  async function searchReelPeople() {
    const query = reelSearchSettled.trim();
    if (!query) { setReelPeopleResults([]); return; }
    setReelPeopleLoading(true);
    const clean = query.replace(/^@/, "");
    const { data, error } = await supabase.from("profiles").select("id, username, display_name, avatar_url, bio, location, website, cover_url").or(`username.ilike.%${clean}%,display_name.ilike.%${clean}%`).limit(30);
    if (error) { console.error("LIVORA people search failed:", error); setReelPeopleResults([]); }
    else setReelPeopleResults((data || []) as ChatProfile[]);
    setReelPeopleLoading(false);
  }
  useEffect(() => {
    if (reelDiscoveryTab === "people" && reelSearchSettled) void searchReelPeople();
    else setReelPeopleResults([]);
  }, [reelSearchSettled, reelDiscoveryTab]);

  const selectedCommentPost = posts.find((post) => post.id === activeCommentPost);

  useEffect(() => {
    const previousAudio = storyAudioRef.current;
    if (previousAudio) {
      previousAudio.pause();
      previousAudio.currentTime = 0;
      storyAudioRef.current = null;
    }
    setStoryMediaReady(false);
    if (activeStory?.audio_url) {
      // The story loader already generated a fresh signed URL; use it immediately to avoid playback delay.
      const audio = new Audio(activeStory.audio_url);
      audio.preload = "auto";
      audio.loop = false;
      storyAudioRef.current = audio;
      void audio.play().catch((audioError) => {
        console.warn("Story soundtrack could not start:", audioError);
      });
    }
    return () => {
      const audio = storyAudioRef.current;
      if (audio) {
        audio.pause();
        storyAudioRef.current = null;
      }
    };
  }, [activeStory?.id, activeStory?.audio_url]);

  useEffect(() => {
    if (activePage !== "home") return;
    let active = true;
    let storiesRefreshTimer: ReturnType<typeof setTimeout> | null = null;
    async function loadStories() {
      const { data, error } = await supabase.from("stories").select("id,user_id,media_url,audio_url,mute_original_audio,media_type,caption,created_at,expires_at").gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false }).limit(80);
      if (error) { console.error("Could not load stories:", error); return; }
      if (!data?.length) { if (active) setStories([]); return; }
      const ids = [...new Set(data.map((item) => item.user_id))];
      const { data: profiles } = await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", ids);
      const profileMap = new Map((profiles || []).map((profile: any) => [profile.id, profile]));
      const securedStories = await Promise.all(data.map(async (item: any) => {
        const p: any = profileMap.get(item.user_id);
        const [mediaUrl, audioUrl] = await Promise.all([
          createLivoraMediaUrl(item.media_url),
          createLivoraMediaUrl(item.audio_url),
        ]);
        return { ...item, media_url: mediaUrl || "", audio_url: audioUrl, username: p?.username || "Pi Pioneer", display_name: p?.display_name || null, avatar_url: p?.avatar_url || null };
      }));
      if (active) setStories(securedStories.filter((item) => !!item.media_url));
    }
    const scheduleStoriesRefresh = () => {
      if (!active) return;
      if (storiesRefreshTimer) clearTimeout(storiesRefreshTimer);
      storiesRefreshTimer = setTimeout(() => {
        storiesRefreshTimer = null;
        if (active) void loadStories();
      }, 800);
    };
    void loadStories();
    const channel = supabase
      .channel("livora-stories-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "stories" }, scheduleStoriesRefresh)
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("LIVORA stories realtime status:", status);
        }
      });
    return () => {
      active = false;
      if (storiesRefreshTimer) clearTimeout(storiesRefreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [piUser?.id, activePage]);


  useEffect(() => {
    if (!authReady || activePage !== "home") return;
    let active = true;
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    // Realtime can trigger overlapping feed loads. Only the newest request may commit state.
    let latestFeedRequest = 0;
    const scheduleFeedRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        refreshTimer = null;
        if (active) void loadCommunityPosts();
      }, 650);
    };

    async function loadCommunityPosts() {
      const requestId = ++latestFeedRequest;
      setPostsLoading(true);
      const { data, error } = await supabase
        .from("posts")
        .select("id, user_id, content, media_url, created_at")
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) {
        console.error("Could not load LIVORA posts:", error.message);
        if (active && requestId === latestFeedRequest) setPostsLoading(false);
        return;
      }
      if (!active || requestId !== latestFeedRequest || !data) return;

      const postIds = data.map((row) => row.id);
      const userIds = [...new Set(data.map((row) => row.user_id))];
      const mediaPaths = [...new Set(data.map((row) => getLivoraMediaPath(row.media_url)).filter((path): path is string => !!path))];

      // Load only data needed to paint the first feed immediately. Comments are deferred.
      const [profileResult, likesResult, bookmarksResult, repostCountsResult, myRepostsResult, shareCountsResult, collaboratorsResult, initialCommentsResult] = await Promise.all([
        userIds.length ? supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", userIds) : Promise.resolve({ data: [] as any[] }),
        postIds.length ? supabase.from("post_likes").select("post_id, user_id").in("post_id", postIds) : Promise.resolve({ data: [] as any[], error: null }),
        piUser && postIds.length ? supabase.from("bookmarks").select("post_id").eq("user_id", piUser.id).in("post_id", postIds) : Promise.resolve({ data: [] as any[] }),
        postIds.length ? supabase.from("post_repost_counts").select("post_id, repost_count").in("post_id", postIds) : Promise.resolve({ data: [] as any[], error: null }),
        piUser && postIds.length ? supabase.from("post_reposts").select("post_id").eq("user_id", piUser.id).in("post_id", postIds) : Promise.resolve({ data: [] as any[], error: null }),
        postIds.length ? supabase.from("post_share_counts").select("post_id, share_count").in("post_id", postIds) : Promise.resolve({ data: [] as any[], error: null }),
        postIds.length ? supabase.from("post_collaborators").select("post_id, collaborator_id").eq("status", "accepted").in("post_id", postIds) : Promise.resolve({ data: [] as any[], error: null }),
        postIds.length ? supabase.from("comments").select("post_id, parent_comment_id").in("post_id", postIds).limit(2000) : Promise.resolve({ data: [] as any[], error: null }),
      ]);
      if (!active || requestId !== latestFeedRequest) return;
      const signedMediaUrlMap = await getLivoraMediaUrls(mediaPaths);
      if (!active || requestId !== latestFeedRequest) return;
      const profileMap = new Map((profileResult.data || []).map((profile: any) => [profile.id, profile]));
      const likeRows = likesResult.data || [];
      const likesByPost = new Map<string, any[]>();
      likeRows.forEach((like: any) => {
        const key = String(like.post_id);
        const rows = likesByPost.get(key) || [];
        rows.push(like);
        likesByPost.set(key, rows);
      });
      const likerIds = [...new Set(likeRows.map((like: any) => like.user_id))];
      const { data: likerProfiles } = likerIds.length
        ? await supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", likerIds)
        : { data: [] as any[] };
      const likerProfileMap = new Map((likerProfiles || []).map((profile: any) => [profile.id, profile]));
      const bookmarkedIds = new Set((bookmarksResult.data || []).map((row: any) => row.post_id));
      const repostCountMap = new Map((repostCountsResult.data || []).map((row: any) => [String(row.post_id), Number(row.repost_count) || 0]));
      const myRepostedIds = new Set((myRepostsResult.data || []).map((row: any) => String(row.post_id)));
      const shareCountMap = new Map((shareCountsResult.data || []).map((row: any) => [String(row.post_id), Number(row.share_count) || 0]));
      const initialCommentCountMap = new Map<string, number>();
      (initialCommentsResult.data || []).forEach((row: any) => {
        if (!row.parent_comment_id) {
          const key = String(row.post_id);
          initialCommentCountMap.set(key, (initialCommentCountMap.get(key) || 0) + 1);
        }
      });
      if (initialCommentsResult.error) console.error("Could not load initial LIVORA comment counts:", initialCommentsResult.error.message);
      if (likesResult.error) console.error("Could not load initial LIVORA post likes:", likesResult.error.message);
      const coauthorIds = [...new Set((collaboratorsResult.data || []).map((row: any) => row.collaborator_id))];
      const { data: coauthorProfiles } = coauthorIds.length
        ? await supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", coauthorIds)
        : { data: [] as any[] };
      const coauthorProfileMap = new Map((coauthorProfiles || []).map((profile: any) => [profile.id, profile]));
      const coauthorsByPost = new Map<string, Array<{id:string;name:string;username:string;avatarUrl:string|null}>>();
      (collaboratorsResult.data || []).forEach((row: any) => {
        const profile: any = coauthorProfileMap.get(row.collaborator_id);
        if (!profile) return;
        const list = coauthorsByPost.get(String(row.post_id)) || [];
        list.push({id:String(profile.id),name:profile.display_name || profile.username || "LIVORA member",username:profile.username || "",avatarUrl:profile.avatar_url || null});
        coauthorsByPost.set(String(row.post_id), list);
      });

      const savedPosts: Post[] = data.map((row) => {
        const profile: any = profileMap.get(row.user_id);
        const username = profile?.username || profile?.display_name || "Pi Pioneer";
        const postLikes = likesByPost.get(String(row.id)) || [];
        const mediaPath = getLivoraMediaPath(row.media_url);
        return {
          id: row.id,
          ownerId: row.user_id,
          name: profile?.display_name || username,
          handle: `@${username}`,
          avatar: username.slice(0, 1).toUpperCase(),
          avatarUrl: profile?.avatar_url || null,
          time: new Date(row.created_at).toLocaleString(language === "ar" ? "ar" : language, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
          text: row.content,
          mediaUrl: mediaPath ? signedMediaUrlMap.get(mediaPath) || null : null,
          likes: postLikes.length,
          likerAvatars: postLikes.slice(0, 3).map((like: any) => {
            const profile: any = likerProfileMap.get(like.user_id);
            const name = profile?.display_name || profile?.username || "L";
            return { id: String(like.user_id), url: profile?.avatar_url || null, initial: String(name).slice(0, 1).toUpperCase() };
          }),
          comments: initialCommentCountMap.get(String(row.id)) || 0,
          liked: !!piUser && postLikes.some((like: any) => like.user_id === piUser.id),
          saved: bookmarkedIds.has(row.id),
          reposted: myRepostedIds.has(String(row.id)),
          reposts: repostCountMap.get(String(row.id)) || 0,
          shares: shareCountMap.get(String(row.id)) || 0,
          coauthors: coauthorsByPost.get(String(row.id)) || [],
          coauthorName: coauthorsByPost.get(String(row.id))?.[0]?.name || null,
          coauthorId: coauthorsByPost.get(String(row.id))?.[0]?.id || null,
          coauthorAvatarUrl: coauthorsByPost.get(String(row.id))?.[0]?.avatarUrl || null,
        };
      });

      if (!active || requestId !== latestFeedRequest) return;
      setPosts(savedPosts);
      setFeedCursor(data.length ? data[data.length - 1].created_at : null);
      setFeedHasMore(data.length === 20);
      setPostsLoading(false);
      if (active && requestId === latestFeedRequest) setProfileRepostedIds((myRepostsResult.data || []).map((row: any) => String(row.post_id)));

      // Fetch comments, their authors and likes after the feed is already visible.
      if (!postIds.length) { if (active && requestId === latestFeedRequest) setCommentsByPost({}); return; }
      const { data: commentRows, error: commentsError } = await supabase
        .from("comments")
        .select("id, post_id, user_id, content, created_at, pinned_at, parent_comment_id")
        .in("post_id", postIds)
        .order("created_at", { ascending: true })
        .limit(200);
      if (commentsError) console.error("Could not load LIVORA comments:", commentsError.message);
      if (!active || requestId !== latestFeedRequest) return;
      const comments = commentRows || [];
      const commentIds = comments.map((comment: any) => comment.id);
      const commentUserIds = [...new Set(comments.map((comment: any) => comment.user_id))];
      const [commentLikesResult, commentProfilesResult, commentGiftsResult] = await Promise.all([
        commentIds.length ? supabase.from("comment_likes").select("comment_id, user_id").in("comment_id", commentIds) : Promise.resolve({ data: [] as any[], error: null }),
        commentUserIds.length ? supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", commentUserIds) : Promise.resolve({ data: [] as any[], error: null }),
        commentIds.length ? supabase.from("comment_gifts").select("comment_id, gift_key").in("comment_id", commentIds) : Promise.resolve({ data: [] as any[], error: null }),
      ]);
      if (!active || requestId !== latestFeedRequest) return;
      if (commentLikesResult.error) console.error("Could not load LIVORA comment likes:", commentLikesResult.error.message);
      if (commentProfilesResult.error) console.error("Could not load LIVORA comment authors:", commentProfilesResult.error.message);
      if (commentGiftsResult.error) console.error("Could not load LIVORA comment gifts:", commentGiftsResult.error.message);
      const commentGiftCounts = new Map<string, Map<string, number>>();
      (commentGiftsResult.data || []).forEach((gift: any) => {
        const key = String(gift.comment_id);
        const counts = commentGiftCounts.get(key) || new Map<string, number>();
        counts.set(gift.gift_key, (counts.get(gift.gift_key) || 0) + 1);
        commentGiftCounts.set(key, counts);
      });
      commentGiftCounts.forEach((counts, commentId) => {
        commentGiftCacheRef.current[commentId] = [...counts.entries()].map(([giftKey, count]) => ({ giftKey, count }));
      });
      const commentLikeRows = commentLikesResult.data || [];
      const commentLikesById = new Map<string, { count: number; userIds: Set<string> }>();
      commentLikeRows.forEach((like: any) => {
        const key = String(like.comment_id);
        const info = commentLikesById.get(key) || { count: 0, userIds: new Set<string>() };
        info.count += 1;
        info.userIds.add(String(like.user_id));
        commentLikesById.set(key, info);
      });
      const postOwnerMap = new Map((data || []).map((post: any) => [String(post.id), post.user_id]));
      const commentProfileMap = new Map((commentProfilesResult.data || []).map((profile: any) => [profile.id, profile]));
      const groupedComments: Record<string, PostComment[]> = {};
      const mappedComments = new Map<string, PostComment>();
      for (const comment of comments as any[]) {
        const authorProfile: any = commentProfileMap.get(comment.user_id);
        const likeInfo = commentLikesById.get(String(comment.id));
        mappedComments.set(String(comment.id), {
          id: comment.id,
          text: comment.content,
          author: authorProfile?.display_name || authorProfile?.username || "Pi Pioneer",
          time: new Date(comment.created_at).toLocaleString(language === "ar" ? "ar" : language),
          likes: likeInfo?.count || 0,
          liked: !!piUser && !!likeInfo?.userIds.has(String(piUser.id)),
          creatorLiked: !!likeInfo?.userIds.has(String(postOwnerMap.get(String(comment.post_id)) || "")),
          userId: comment.user_id,
          avatarUrl: authorProfile?.avatar_url || null,
          authorUsername: authorProfile?.username || null,
          isPinned: !!comment.pinned_at,
          parentCommentId: comment.parent_comment_id || null,
          replies: [],
          gifts: [...(commentGiftCounts.get(String(comment.id)) || new Map<string, number>()).entries()].map(([giftKey, count]) => ({ giftKey, count })).length ? [...(commentGiftCounts.get(String(comment.id)) || new Map<string, number>()).entries()].map(([giftKey, count]) => ({ giftKey, count })) : (commentGiftCacheRef.current[String(comment.id)] || []),
        });
      }
      for (const comment of comments as any[]) {
        const mapped = mappedComments.get(String(comment.id));
        if (!mapped) continue;
        if (comment.parent_comment_id) {
          const parent = mappedComments.get(String(comment.parent_comment_id));
          if (parent) {
            parent.replies = parent.replies || [];
            parent.replies.push(mapped);
          }
        } else {
          if (!groupedComments[comment.post_id]) groupedComments[comment.post_id] = [];
          groupedComments[comment.post_id].push(mapped);
        }
      }
      Object.values(groupedComments).forEach((items) => items.sort((left, right) => Number(!!right.isPinned) - Number(!!left.isPinned)));
      const rootCommentCounts = new Map<string, number>();
      comments.forEach((comment: any) => {
        if (!comment.parent_comment_id) {
          const key = String(comment.post_id);
          rootCommentCounts.set(key, (rootCommentCounts.get(key) || 0) + 1);
        }
      });
      if (active && requestId === latestFeedRequest) {
        // Preserve known gifts when overlapping realtime refreshes return a
        // temporarily incomplete (but technically successful) gifts result.
        setCommentsByPost((current) => {
          // Feed refreshes fetch only the first 200 comments across the entire feed.
          // They are a partial snapshot, not an authoritative replacement for threads
          // already loaded by openComments. Merge by comment id and retain rows omitted
          // by that capped background query, including their gift summaries and replies.
          const merged: Record<string, PostComment[]> = { ...current };
          Object.entries(groupedComments).forEach(([postId, incomingComments]) => {
            const existingComments = current[postId] || [];
            const previousById = new Map(existingComments.map((item) => [String(item.id), item]));
            const mergeItems = (items: PostComment[], previousItems: PostComment[]): PostComment[] => {
              const previousMap = new Map(previousItems.map((item) => [String(item.id), item]));
              const incomingIds = new Set(items.map((item) => String(item.id)));
              const refreshed = items.map((item) => {
                const previous = previousMap.get(String(item.id));
                const gifts = item.gifts?.length ? item.gifts : previous?.gifts?.length ? previous.gifts : commentGiftCacheRef.current[String(item.id)] || [];
                if (gifts.length) commentGiftCacheRef.current[String(item.id)] = gifts;
                return { ...item, gifts, replies: mergeItems(item.replies || [], previous?.replies || []) };
              });
              const retained = previousItems.filter((item) => !incomingIds.has(String(item.id)));
              return [...refreshed, ...retained];
            };
            merged[postId] = mergeItems(incomingComments, existingComments);
          });
          return merged;
        });
        setPosts((current) => current.map((post) => ({
          ...post,
          comments: rootCommentCounts.get(String(post.id)) || 0,
        })));
      }
    }

    void loadCommunityPosts();
    const channel = supabase
      .channel("livora-community-social")
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, scheduleFeedRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "post_likes" }, scheduleFeedRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "comments" }, scheduleFeedRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "comment_likes" }, scheduleFeedRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "comment_gifts" }, scheduleFeedRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "post_reposts" }, scheduleFeedRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "post_shares" }, scheduleFeedRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "post_share_counts" }, scheduleFeedRefresh)
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("LIVORA realtime subscription status:", status);
        }
      });

    return () => {
      active = false;
      if (refreshTimer) clearTimeout(refreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [activePage, authReady, language, piUser?.id]);

  const loadMoreCommunityPosts = async () => {
    if (feedLoadingMoreRef.current || !feedHasMore || !feedCursor || postsLoading) return;
    feedLoadingMoreRef.current = true;
    setFeedLoadingMore(true);
    try {
      const { data, error } = await supabase
        .from("posts")
        .select("id, user_id, content, media_url, created_at")
        .lt("created_at", feedCursor)
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      if (!data || data.length === 0) {
        setFeedHasMore(false);
        return;
      }
      const postIds = data.map((row) => row.id);
      const userIds = [...new Set(data.map((row) => row.user_id))];
      const mediaPaths = [...new Set(data.map((row) => getLivoraMediaPath(row.media_url)).filter((path): path is string => !!path))];
      const [profileResult, likesResult, bookmarksResult, repostCountsResult, myRepostsResult, shareCountsResult, commentsResult] = await Promise.all([
        userIds.length ? supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", userIds) : Promise.resolve({ data: [] as any[] }),
        supabase.from("post_likes").select("post_id, user_id").in("post_id", postIds),
        piUser ? supabase.from("bookmarks").select("post_id").eq("user_id", piUser.id).in("post_id", postIds) : Promise.resolve({ data: [] as any[] }),
        supabase.from("post_repost_counts").select("post_id, repost_count").in("post_id", postIds),
        piUser ? supabase.from("post_reposts").select("post_id").eq("user_id", piUser.id).in("post_id", postIds) : Promise.resolve({ data: [] as any[] }),
        supabase.from("post_share_counts").select("post_id, share_count").in("post_id", postIds),
        supabase.from("comments").select("post_id, parent_comment_id").in("post_id", postIds).limit(2000),
      ]);
      const mediaMap = await getLivoraMediaUrls(mediaPaths);
      const profiles = new Map((profileResult.data || []).map((profile: any) => [profile.id, profile]));
      const likes = likesResult.data || [];
      const likesByPost = new Map<string, any[]>();
      likes.forEach((like: any) => {
        const key = String(like.post_id);
        const rows = likesByPost.get(key) || [];
        rows.push(like);
        likesByPost.set(key, rows);
      });
      const bookmarks = new Set((bookmarksResult.data || []).map((row: any) => row.post_id));
      const repostCounts = new Map((repostCountsResult.data || []).map((row: any) => [String(row.post_id), Number(row.repost_count) || 0]));
      const myReposts = new Set((myRepostsResult.data || []).map((row: any) => String(row.post_id)));
      const shareCounts = new Map((shareCountsResult.data || []).map((row: any) => [String(row.post_id), Number(row.share_count) || 0]));
      const commentCounts = new Map<string, number>();
      (commentsResult.data || []).forEach((row: any) => { if (!row.parent_comment_id) commentCounts.set(String(row.post_id), (commentCounts.get(String(row.post_id)) || 0) + 1); });
      const nextPosts: Post[] = data.map((row) => {
        const profile: any = profiles.get(row.user_id);
        const username = profile?.username || profile?.display_name || "Pi Pioneer";
        const mediaPath = getLivoraMediaPath(row.media_url);
        const postLikes = likesByPost.get(String(row.id)) || [];
        return {
          id: row.id, ownerId: row.user_id, name: profile?.display_name || username,
          handle: `@${username}`, avatar: username.slice(0, 1).toUpperCase(),
          avatarUrl: profile?.avatar_url || null,
          time: new Date(row.created_at).toLocaleString(language === "ar" ? "ar" : language),
          text: row.content,
          mediaUrl: mediaPath ? mediaMap.get(mediaPath) || null : null,
          likes: postLikes.length, comments: commentCounts.get(String(row.id)) || 0,
          liked: !!piUser && postLikes.some((like: any) => like.user_id === piUser.id),
          saved: bookmarks.has(row.id), reposted: myReposts.has(String(row.id)),
          reposts: repostCounts.get(String(row.id)) || 0, shares: shareCounts.get(String(row.id)) || 0,
        };
      });
      setPosts((current) => {
        const existing = new Set(current.map((post) => String(post.id)));
        return [...current, ...nextPosts.filter((post) => !existing.has(String(post.id)))];
      });
      setFeedCursor(data[data.length - 1].created_at);
      setFeedHasMore(data.length === 20);
    } catch (error) {
      console.error("Could not load more LIVORA posts:", error);
    } finally {
      feedLoadingMoreRef.current = false;
      setFeedLoadingMore(false);
    }
  };

  useEffect(() => {
    if (activePage !== "home") return;
    const handleFeedScroll = () => {
      const nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 900;
      if (nearBottom) void loadMoreCommunityPosts();
    };
    window.addEventListener("scroll", handleFeedScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleFeedScroll);
  }, [activePage, feedCursor, feedHasMore, feedLoadingMore, postsLoading, piUser?.id, language]);

  async function revokeLinkedSubAccount(account: { uid: string; userId: string; username: string }) {
    if (!piUser || piUser.accountType === "sub" || piUser.uid.startsWith("sub:")) {
      showMessage(translateAppMessage(language, "يجب استخدام الحساب الأساسي لإلغاء حساب فرعي.", "Switch to the primary account to revoke a linked account."));
      return;
    }
    setRevokingAccountId(account.userId);
    try {
      const { data: accountList, error: listError } = await supabase.functions.invoke("livora-accounts", { body: { action: "list" } });
      if (listError) throw listError;
      const target = Array.isArray(accountList?.accounts)
        ? accountList.accounts.find((item: any) => item.auth_user_id === account.userId && item.account_type === "sub" && item.status === "active")
        : null;
      if (!target?.id) throw new Error(translateAppMessage(language, "لم يتم العثور على الحساب الفرعي.", "Linked account was not found."));
      const { data, error } = await supabase.functions.invoke("livora-accounts", {
        body: { action: "revoke", accountId: target.id }
      });
      if (error) throw error;
      if (!data?.revoked) throw new Error(data?.error || "Could not revoke the linked account.");
      const childClient = getPiAccountClient(account.uid);
      await childClient.auth.signOut({ scope: "local" });
      forgetPiAccount(account.uid);
      setSavedPiAccounts(getSavedPiAccounts());
      showMessage(translateAppMessage(language, "تم إلغاء الحساب الفرعي.", "Linked account revoked."));
    } catch (error) {
      console.error("LIVORA linked account revoke failed:", error);
      showMessage(error instanceof Error ? error.message : (translateAppMessage(language, "تعذر إلغاء الحساب الفرعي.", "Could not revoke the linked account.")));
    } finally {
      setRevokingAccountId(null);
    }
  }

  async function createLinkedSubAccount() {
    if (!piUser || piUser.accountType === "sub" || piUser.uid.startsWith("sub:")) {
      showMessage(translateAppMessage(language, "ارجع إلى الحساب الأساسي لإضافة حساب فرعي.", "Switch to your primary account to add a linked account."));
      return;
    }
    const username = subAccountUsername.trim().toLowerCase();
    const displayName = subAccountDisplayName.trim() || username;
    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
      showMessage(translateAppMessage(language, "اسم المستخدم يجب أن يكون من 3 إلى 24 حرفاً أو رقماً أو _.", "Username must be 3–24 characters using letters, numbers or underscores."));
      return;
    }
    if (displayName.length < 1 || displayName.length > 40 || subAccountBio.trim().length > 160) {
      showMessage(translateAppMessage(language, "الاسم الظاهر يجب ألا يتجاوز 40 حرفاً.", "Display name must be 1–40 characters."));
      return;
    }
    if (!window.Pi) {
      showMessage(translateAppMessage(language, "افتح LIVORA من متصفح Pi للتحقق من الملكية.", "Open LIVORA in Pi Browser to verify ownership."));
      return;
    }
    if (window.__piSdkReadyState !== "ready") {
      const initMessage = window.__piSdkInitError;
      showMessage(language === "ar"
        ? (initMessage ? `تعذر تهيئة Pi SDK: ${initMessage}` : "خدمة Pi ما زالت تتهيأ. انتظر لحظة ثم حاول مرة أخرى.")
        : (initMessage ? `Pi SDK initialization failed: ${initMessage}` : "Pi SDK is still initializing. Wait a moment and try again."));
      return;
    }

    setSubAccountSaving(true);
    setPiLoginLoading(true);
    try {
      // Invoke authenticate immediately from the user gesture, but never leave
      // the account-creation UI spinning forever if Pi Browser does not respond.
      const piAuth = await new Promise<PiAuthResult>((resolve, reject) => {
        const timeout = window.setTimeout(() => reject(new Error(
          language === "ar"
            ? "لم يستجب تحقق Pi. تأكد من اعتماد نطاق LIVORA في تطبيق Pi ثم حاول مرة أخرى."
            : "Pi verification did not respond. Make sure the LIVORA domain is approved in the Pi app and try again."
        )), 45000);
        let authPromise: Promise<PiAuthResult>;
        try {
          authPromise = window.Pi!.authenticate(
            ["username", "payments"],
            (payment) => console.warn("LIVORA received an incomplete Pi payment:", payment)
          );
        } catch (error) {
          window.clearTimeout(timeout);
          reject(error);
          return;
        }
        authPromise.then((result) => {
          window.clearTimeout(timeout);
          resolve(result);
        }).catch((error) => {
          window.clearTimeout(timeout);
          reject(error);
        });
      });
      const { data, error } = await supabase.functions.invoke("livora-accounts", {
        body: {
          action: "create",
          piAccessToken: piAuth.accessToken,
          username,
          displayName,
          bio: subAccountBio.trim(),
          isPrivate: subAccountPrivate,
        },
      });
      if (error) throw error;
      if (!data?.tokenHash || !data?.user?.id || !data?.accountId) {
        throw new Error(data?.error || "Could not create the linked account.");
      }

      const accountKey = `sub:${data.user.id}`;
      const childClient = getPiAccountClient(accountKey);
      const { data: sessionData, error: sessionError } = await childClient.auth.verifyOtp({
        token_hash: data.tokenHash,
        type: "magiclink",
      });
      if (sessionError || !sessionData.user || !sessionData.session) {
        throw sessionError || new Error("The linked account session could not be started.");
      }

      let avatarUploadWarning = false;
      if (subAccountAvatarFile) {
        try {
          const extension = subAccountAvatarFile.name.split(".").pop()?.toLowerCase() || "jpg";
          const avatarPath = `${sessionData.user.id}/avatar-${Date.now()}.${extension}`;
          const { error: uploadError } = await childClient.storage.from("livora-profile-media").upload(avatarPath, subAccountAvatarFile, { contentType: subAccountAvatarFile.type, upsert: true });
          if (uploadError) throw uploadError;
          const { data: publicAvatar } = childClient.storage.from("livora-profile-media").getPublicUrl(avatarPath);
          const { error: avatarUpdateError } = await childClient.from("profiles").update({ avatar_url: publicAvatar.publicUrl }).eq("id", sessionData.user.id);
          if (avatarUpdateError) throw avatarUpdateError;
        } catch (avatarError) {
          console.warn("LIVORA sub-account avatar upload failed:", avatarError);
          avatarUploadWarning = true;
        }
      }

      await activatePiAccount(accountKey);
      rememberPiAccount({ uid: accountKey, userId: sessionData.user.id, username: data.user.username });
      setSavedPiAccounts(getSavedPiAccounts());
      setPiUser({ id: sessionData.user.id, uid: accountKey, username: data.user.username, accountType: "sub" });
      setShowSubAccountSetupPage(false);
      setSubAccountUsername("");
      setSubAccountDisplayName("");
      setSubAccountBio("");
      setSubAccountPrivate(false);
      setSubAccountAvatarFile(null);
      setSubAccountAvatarPreview("");
      setSubAccountUsernameStatus("idle");
      setShowAccountMenu(false);
      showMessage(avatarUploadWarning
        ? (translateAppMessage(language, "تم إنشاء الحساب، لكن تعذر رفع الصورة. يمكنك إضافتها لاحقاً.", "Account created, but the avatar could not be uploaded. You can add it later."))
        : (translateAppMessage(language, "تم إنشاء الحساب الفرعي وتسجيل الدخول إليه.", "Linked account created and signed in.")));
    } catch (error) {
      console.error("LIVORA linked account creation failed:", error);
      const message = error instanceof Error ? error.message : "";
      showMessage(message || (translateAppMessage(language, "تعذر إنشاء الحساب الفرعي.", "Could not create the linked account.")));
    } finally {
      setSubAccountSaving(false);
      setPiLoginLoading(false);
    }
  }

  async function signInWithPi() {
    if (piLoginLoading) return;

    if (!window.Pi) {
      showMessage(language === "ar"
        ? "افتح LIVORA من متصفح Pi لإتمام تسجيل الدخول."
        : "Open LIVORA in Pi Browser to sign in.");
      return;
    }

    if (window.__piSdkReadyState !== "ready") {
      const initMessage = window.__piSdkInitError;
      showMessage(language === "ar"
        ? (initMessage
            ? `تعذر تهيئة Pi SDK: ${initMessage}`
            : "ما زال Pi SDK يتهيأ. انتظر لحظة ثم حاول مرة أخرى.")
        : (initMessage
            ? `Pi SDK initialization failed: ${initMessage}`
            : "Pi SDK is still initializing. Wait a moment and try again."));
      return;
    }

    setPiLoginLoading(true);
    try {
      const auth = await new Promise<any>((resolve, reject) => {
        const timeout = window.setTimeout(() => {
          reject(new Error(language === "ar"
            ? "انتهت مهلة تسجيل الدخول من Pi. تأكد أنك تستخدم Pi Browser وأن نطاق LIVORA معتمد في تطبيق Pi."
            : "Pi sign-in timed out. Make sure you are using Pi Browser and the LIVORA domain is approved in the Pi app."));
        }, 45000);

        // Invoke Pi.authenticate immediately in the click call stack.
        // Deferring it to a microtask can lose Pi Browser's user-gesture context.
        let authPromise: Promise<PiAuthResult>;
        try {
          authPromise = window.Pi!.authenticate(
            ["username", "payments"],
            (payment) => {
              console.warn("LIVORA received an incomplete Pi payment:", payment);
            }
          );
        } catch (error) {
          window.clearTimeout(timeout);
          reject(error);
          return;
        }

        authPromise.then((result) => {
          window.clearTimeout(timeout);
          resolve(result);
        }).catch((error) => {
          window.clearTimeout(timeout);
          reject(error);
        });
      });

      const { data, error } = await supabase.functions.invoke("pi-auth", {
        body: { accessToken: auth.accessToken },
      });
      if (error) throw error;
      if (!data?.tokenHash || !data?.user?.uid || !data?.user?.username) {
        throw new Error(data?.error || "Pi identity verification failed.");
      }

      const accountClient = getPiAccountClient(String(data.user.uid));
      const { data: sessionData, error: sessionError } = await accountClient.auth.verifyOtp({
        token_hash: data.tokenHash,
        type: "magiclink",
      });
      if (sessionError || !sessionData.user || !sessionData.session) {
        throw sessionError || new Error("Could not establish a LIVORA session.");
      }
      await activatePiAccount(String(data.user.uid));
      rememberPiAccount({ uid: String(data.user.uid), userId: sessionData.user.id, username: String(data.user.username) });
      setSavedPiAccounts(getSavedPiAccounts());

      const { data: deletionStatus, error: deletionStatusError } = await supabase.functions.invoke("manage-account-deletion", { body: { action: "status" } });
      if (deletionStatusError) throw deletionStatusError;
      if (deletionStatus?.pending && deletionStatus.request) {
        setAccountDeletionRequest(deletionStatus.request);
        setPiUser(null);
        showMessage(translateAppMessage(language, "هذا الحساب لديه طلب حذف معلّق. يمكنك إلغاء الطلب لاستعادته.", "This account has a pending deletion request. Cancel it to restore access."));
        return;
      }
      setAccountDeletionRequest(null);
      setPiUser({
        id: sessionData.user.id,
        uid: data.user.uid,
        username: data.user.username,
      });
      showMessage(language === "ar"
        ? `أهلاً بك في LIVORA، ${data.user.username}`
        : `Welcome to LIVORA, ${data.user.username}`);
    } catch (error) {
      console.error("Pi sign-in failed:", error);
      const message = error instanceof Error ? error.message : "";
      showMessage(language === "ar"
        ? (message || "تعذر تسجيل الدخول عبر Pi. حاول مرة أخرى.")
        : (message || "Pi sign-in failed. Please try again."));
    } finally {
      setPiLoginLoading(false);
    }
  }

  async function startPremiumSubscription() {
    const wallet = premiumWalletAddress.trim().toUpperCase();
    if (!piUser) { showMessage(translateAppMessage(language, "سجّل الدخول أولاً.", "Please sign in first.")); return; }
    if (!/^G[A-Z2-7]{55}$/.test(wallet)) { showMessage(translateAppMessage(language, "أدخل عنوان محفظة Pi Testnet صحيحاً يبدأ بحرف G.", "Enter a valid Pi Testnet wallet address beginning with G.")); return; }
    const sdk = window.Pi?.SmartContract;
    if (!sdk?.Subscription || !sdk.pollTransaction) { showMessage(translateAppMessage(language, "افتح LIVORA من Pi Browser المحدّث لإكمال الاشتراك.", "Open LIVORA in an updated Pi Browser to subscribe.")); return; }
    setPremiumSubmitting(true); setPremiumTxStatus("idle");
    try {
      const service = await sdk.Subscription.getService(wallet, "685");
      if (!service?.is_active || String(service.price) !== "10000000" || String(service.period_secs) !== "2629746" || String(service.trial_period_secs || "0") !== "0") throw new Error("LIVORA Premium Testnet service does not match the configured 1 Pi monthly plan.");
      const periods = "5";
      await sdk.Subscription.subscribe(wallet, "685", true, periods, { mode: "simulate" });
      const submitted: any = await sdk.Subscription.subscribe(wallet, "685", true, periods);
      if (!submitted?.hash) throw new Error("Pi did not return a transaction hash.");
      setPremiumTxHash(String(submitted.hash));
      if (premiumStorageKey("tx")) localStorage.setItem(premiumStorageKey("tx")!, String(submitted.hash));
      if (premiumStorageKey("wallet")) localStorage.setItem(premiumStorageKey("wallet")!, wallet);
      const confirmation = await sdk.pollTransaction(String(submitted.hash));
      if (confirmation?.status === "FAILED") { setPremiumTxStatus("failed"); throw new Error("Pi subscription transaction failed."); }
      if (confirmation?.status !== "SUCCESS") {
        setPremiumTxStatus("pending");
        showMessage(translateAppMessage(language, "المعاملة قيد التأكيد. لا تعاود الاشتراك الآن.", "Transaction is pending. Do not subscribe again yet."));
        return;
      }
      const { data: verification, error: verificationError } = await supabase.functions.invoke("pi-premium-subscription", {
        body: { walletAddress: wallet, txHash: String(submitted.hash) },
      });
      if (verificationError || verification?.status !== "active") {
        setPremiumTxStatus("pending");
        showMessage(translateAppMessage(language, "تأكدت المعاملة، لكن التحقق الخلفي لم يكتمل بعد. لا تعاود الدفع؛ احتفظنا بمعرّف المعاملة.", "The transaction is confirmed, but server verification is not complete. Do not pay again; keep this transaction hash."));
        return;
      }
      setPremiumTxStatus("confirmed");
      setPremiumSubscription({ status: "active", wallet_address: wallet, service_id: "685", subscription_tx_hash: String(submitted.hash), service_end_ts: verification.serviceEndTs, auto_renew: true });
      showMessage(translateAppMessage(language, "تم التحقق من اشتراكك على Pi Testnet وربطه بحسابك.", "Your Pi Testnet subscription has been verified and linked to your account."));
    } catch (error: any) {
      console.error("LIVORA Premium subscription failed:", error);
      showMessage(error?.message || translateAppMessage(language, "تعذّر إكمال الاشتراك.", "Could not complete the subscription."));
    } finally { setPremiumSubmitting(false); }
  }

  async function retryPremiumVerification() {
    const wallet = premiumWalletAddress.trim().toUpperCase();
    const txHash = premiumTxHash.trim();
    if (!piUser) { showMessage(translateAppMessage(language, "سجّل الدخول أولاً.", "Please sign in first.")); return; }
    if (!/^G[A-Z2-7]{55}$/.test(wallet) || !/^[a-fA-F0-9]{64}$/.test(txHash)) {
      showMessage(translateAppMessage(language, "بيانات المعاملة المحفوظة غير مكتملة. لا تدفع مرة ثانية؛ تواصل معنا لمراجعتها.", "Saved transaction details are incomplete. Do not pay again; contact support for review."));
      return;
    }
    const sdk = window.Pi?.SmartContract;
    if (!sdk?.pollTransaction) { showMessage(translateAppMessage(language, "افتح LIVORA من Pi Browser المحدّث للتحقق من المعاملة.", "Open LIVORA in an updated Pi Browser to verify the transaction.")); return; }
    setPremiumSubmitting(true);
    try {
      const confirmation = await sdk.pollTransaction(txHash);
      if (confirmation?.status === "FAILED") {
        setPremiumTxStatus("failed");
        showMessage(translateAppMessage(language, "تُظهر شبكة Pi أن المعاملة فشلت. لن نعيد الدفع تلقائياً.", "Pi reports that this transaction failed. No payment will be retried automatically."));
        return;
      }
      if (confirmation?.status !== "SUCCESS") {
        setPremiumTxStatus("pending");
        showMessage(translateAppMessage(language, "المعاملة ما زالت قيد التأكيد. لا تعاود الدفع.", "The transaction is still pending. Do not pay again."));
        return;
      }
      const { data: verification, error } = await supabase.functions.invoke("pi-premium-subscription", {
        body: { walletAddress: wallet, txHash },
      });
      if (error || verification?.status !== "active") {
        setPremiumTxStatus("pending");
        showMessage(translateAppMessage(language, verification?.error || "تعذر التحقق بعد. لم يتم طلب أي دفعة جديدة.", verification?.error || "Verification is not complete yet. No new payment was requested."));
        return;
      }
      setPremiumTxStatus("confirmed");
      setPremiumSubscription({ status: "active", wallet_address: wallet, service_id: "685", subscription_tx_hash: txHash, service_end_ts: verification.serviceEndTs, auto_renew: true });
      if (premiumStorageKey("tx")) localStorage.removeItem(premiumStorageKey("tx")!);
      showMessage(translateAppMessage(language, "تم التحقق من معاملتك السابقة وتفعيل LIVORA Premium.", "Your existing transaction was verified and LIVORA Premium is active."));
    } catch (error: any) {
      console.error("LIVORA Premium verification retry failed:", error);
      showMessage(error?.message || translateAppMessage(language, "تعذر إعادة التحقق من المعاملة.", "Could not retry transaction verification."));
    } finally {
      setPremiumSubmitting(false);
    }
  }

  async function changePage(page: string) {
    setActivePage(page);
  }

  function playIncomingMessageSound() {
    try {
      if (!window.AudioContext) return;
      const context = notificationAudioContext.current || (notificationAudioContext.current = new window.AudioContext());
      if (context.state === "suspended") void context.resume();
      const now = context.currentTime;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.12, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.43);
      gain.connect(context.destination);
      const first = context.createOscillator();
      first.type = "sine";
      first.frequency.setValueAtTime(880, now);
      first.connect(gain);
      first.start(now);
      first.stop(now + 0.18);
      const second = context.createOscillator();
      second.type = "sine";
      second.frequency.setValueAtTime(1174.66, now + 0.13);
      second.connect(gain);
      second.start(now + 0.13);
      second.stop(now + 0.43);
    } catch (error) {
      console.debug("LIVORA message sound unavailable:", error);
    }
  }

  useEffect(() => {
    const unlockAudio = () => {
      try {
        if (!notificationAudioContext.current && window.AudioContext) notificationAudioContext.current = new window.AudioContext();
        if (notificationAudioContext.current?.state === "suspended") void notificationAudioContext.current.resume();
      } catch { /* Sound is optional; visual notifications remain available. */ }
    };
    window.addEventListener("pointerdown", unlockAudio, { passive: true });
    window.addEventListener("touchstart", unlockAudio, { passive: true });
    window.addEventListener("keydown", unlockAudio);
    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, []);


  function showMessage(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2800);
  }

  async function togglePost(id: string | number, field: "liked" | "saved") {
    const post = posts.find((item) => item.id === id);

    if (!piUser) {
      showMessage(translateAppMessage(language, "يرجى تسجيل الدخول عبر Pi أولاً.", "Sign in with Pi first."));
      return;
    }

    const isAdding = field === "liked" ? !post?.liked : !post?.saved;
    if (typeof id === "string") {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const sessionUserId = sessionData.session?.user?.id;

      if (sessionError || !sessionUserId || sessionUserId !== piUser.id) {
        console.error("LIVORA reaction auth mismatch:", {
          sessionError: sessionError?.message,
          sessionUserId,
          appUserId: piUser.id,
        });
        showMessage(language === "ar"
          ? "جلسة الحساب غير متطابقة. سجّل الخروج ثم ادخل عبر Pi مرة ثانية."
          : "Account session mismatch. Sign out and sign in with Pi again.");
        return;
      }

      const table = field === "liked" ? "post_likes" : "bookmarks";
      const action = isAdding
        ? supabase.from(table).insert({ post_id: id, user_id: sessionUserId })
        : supabase.from(table).delete().eq("post_id", id).eq("user_id", sessionUserId);
      const { error } = await action;
      if (error) {
        console.error("LIVORA reaction save failed:", {
          message: error.message,
          code: error.code,
          details: error.details,
          userId: sessionUserId,
          postId: id,
          table,
        });
        showMessage(translateAppMessage(language, "تعذّر حفظ التفاعل. يُرجى المحاولة مرة أخرى.", "Could not save your reaction."));
        return;
      }
    }

    setPosts((current) => current.map((item) => {
      if (item.id !== id) return item;
      return {
        ...item,
        [field]: !item[field],
        ...(field === "liked"
          ? { likes: item.likes + (item.liked ? -1 : 1) }
          : {}),
      };
    }));


  }

  async function addReelToStory(post: Post) {
    if (!piUser) { showMessage(translateAppMessage(language, "سجّل الدخول أولاً لإضافة قصة.", "Sign in first to add a story.")); return; }
    if (!post.mediaUrl) { showMessage(translateAppMessage(language, "ملف الفيديو غير متاح حالياً.", "This video is unavailable.")); return; }
    try {
      showMessage(translateAppMessage(language, "جارٍ تجهيز الفيديو للقصة...", "Preparing video for your story..."));
      const response = await fetch(post.mediaUrl);
      if (!response.ok) throw new Error("Could not fetch reel media");
      const blob = await response.blob();
      if (!blob.size || blob.size > 50 * 1024 * 1024) {
        showMessage(translateAppMessage(language, "حجم الفيديو يتجاوز الحد المسموح للقصة (50MB).", "Video exceeds the 50MB story limit."));
        return;
      }
      const contentType = blob.type || "video/mp4";
      const extension = contentType.includes("webm") ? "webm" : contentType.includes("quicktime") ? "mov" : "mp4";
      const file = new File([blob], `livora-reel-${post.id}.${extension}`, { type: contentType });
      setStoryFile(file);
      setStoryAudioFile(null);
      setStoryMuteOriginalAudio(false);
      setStoryCaption("");
      setStoryImageFilter("original");
      setStoryImageRotation(0);
      setStoryImageZoom(1);
      setStoryImageBrightness(100);
      setStoryImageContrast(100);
      setStoryImageSaturation(100);
      setStoryImageFlip(false);
      setStoryCropAspect("free");
      setStoryCropX(50);
      setStoryCropY(50);
      setStoryCropBox({x:8,y:8,w:84,h:84});
      setStoryOverlayText("");
      setStoryOverlayFrame("none");
      setStoryReviewStep(false);
      setShowStoryCreate(true);
    } catch (error) {
      console.error("Could not add reel to story:", error);
      showMessage(translateAppMessage(language, "تعذر تجهيز الفيديو للقصة. تحقق من اتصالك وحاول مجدداً.", "Could not prepare this video for your story. Check your connection and try again."));
    }
  }

  async function publishStory() {
    if (!piUser) { showMessage(translateAppMessage(language, "سجّل الدخول عبر Pi لإضافة قصة.", "Sign in with Pi to add a story.")); return; }
    if (!storyFile || storyUploading) return;
    setStoryUploading(true);
    setStoryUploadProgress(0);
    const uploadedStoryPaths: string[] = [];
    try {
      const { Upload } = await import("tus-js-client");
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user?.id;
      if (!userId || userId !== piUser.id) throw new Error("Session mismatch");
      const mediaType = storyIsVideo ? "video" : "image";
      const fileExtension = storyFile.name.split(".").pop()?.toLowerCase() || "";
      const detectedVideoType = fileExtension === "webm" ? "video/webm" : (fileExtension === "mov" ? "video/quicktime" : "video/mp4");
      let uploadFile = storyIsVideo && !storyFile.type ? new File([storyFile], storyFile.name, { type: detectedVideoType }) : storyFile;
      if (mediaType === "image" && (storyImageFilter !== "original" || storyImageRotation !== 0 || storyImageZoom !== 1 || storyImageBrightness !== 100 || storyImageContrast !== 100 || storyImageSaturation !== 100 || storyImageFlip || storyCropAspect !== "free" || storyCropX !== 50 || storyCropY !== 50 || storyCropBox.x !== 8 || storyCropBox.y !== 8 || storyCropBox.w !== 84 || storyCropBox.h !== 84 || !!storyOverlayText || storyOverlayFrame !== "none")) {
        const bitmap = await createImageBitmap(storyFile);
        const rotated = storyImageRotation % 180 !== 0;
        const canvas = document.createElement("canvas");
        canvas.width = rotated ? bitmap.height : bitmap.width;
        canvas.height = rotated ? bitmap.width : bitmap.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Image editor is unavailable");
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(storyImageRotation * Math.PI / 180);
        ctx.scale(storyImageZoom * (storyImageFlip ? -1 : 1), storyImageZoom);
        const filterPreset = storyImageFilter === "warm" ? "sepia(.28)" : storyImageFilter === "mono" ? "grayscale(1)" : storyImageFilter === "vivid" ? "saturate(1.25)" : "";
        ctx.filter = `${filterPreset} brightness(${storyImageBrightness}%) contrast(${storyImageContrast}%) saturate(${storyImageSaturation}%)`;
        ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
        bitmap.close();
        let finalCanvas = canvas;
        if (storyCropAspect !== "free") {
          const [ratioW, ratioH] = storyCropAspect.split(":").map(Number);
          const targetRatio = ratioW / ratioH;
          const sourceRatio = canvas.width / canvas.height;
          const cropWidth = sourceRatio > targetRatio ? Math.round(canvas.height * targetRatio) : canvas.width;
          const cropHeight = sourceRatio > targetRatio ? canvas.height : Math.round(canvas.width / targetRatio);
          const cropCanvas = document.createElement("canvas");
          cropCanvas.width = cropWidth;
          cropCanvas.height = cropHeight;
          const cropContext = cropCanvas.getContext("2d");
          if (!cropContext) throw new Error("Crop tool is unavailable");
          cropContext.drawImage(canvas, Math.round((canvas.width - cropWidth) * storyCropX / 100 + canvas.width * storyCropBox.x / 100), Math.round((canvas.height - cropHeight) * storyCropY / 100 + canvas.height * storyCropBox.y / 100), Math.min(cropWidth,Math.round(canvas.width * storyCropBox.w / 100)), Math.min(cropHeight,Math.round(canvas.height * storyCropBox.h / 100)), 0, 0, cropWidth, cropHeight);
          finalCanvas = cropCanvas;
        }
        if (storyOverlayText.trim()) { const textContext=finalCanvas.getContext("2d"); if(textContext){ const size=Math.max(24,Math.round(finalCanvas.width*storyTextSize/100)); textContext.font=`700 ${size}px sans-serif`; textContext.textAlign="center"; textContext.textBaseline="middle"; textContext.lineWidth=Math.max(3,size*.09); textContext.strokeStyle="rgba(0,0,0,.7)"; textContext.fillStyle=storyTextColor; textContext.strokeText(storyOverlayText.trim(),finalCanvas.width/2,finalCanvas.height*storyTextY/100); textContext.fillText(storyOverlayText.trim(),finalCanvas.width/2,finalCanvas.height*storyTextY/100); } }
        const editedBlob = await new Promise<Blob>((resolve, reject) => finalCanvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not process image")), storyFile.type, .92));
        uploadFile = new File([editedBlob], storyFile.name, { type: storyFile.type });
      }
      // Keep story videos in their original format for reliable playback and audio sync.
      // Browser-side MediaRecorder canvas capture caused frozen/black story frames on some Android devices.
      // Optimize story photos before upload: cap resolution at 1920px and encode efficiently.
      // Videos keep their original codec, duration and audio to avoid damaging playback or compatibility.
      if (mediaType === "image") {
        const bitmap = await createImageBitmap(uploadFile);
        const maxDimension = 1920;
        const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
        const optimizedCanvas = document.createElement("canvas");
        optimizedCanvas.width = Math.max(1, Math.round(bitmap.width * scale));
        optimizedCanvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const optimizedContext = optimizedCanvas.getContext("2d");
        if (!optimizedContext) { bitmap.close(); throw new Error("Could not optimize story image"); }
        optimizedContext.drawImage(bitmap, 0, 0, optimizedCanvas.width, optimizedCanvas.height);
        bitmap.close();
        const optimizedBlob = await new Promise<Blob>((resolve, reject) => optimizedCanvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not compress story image")), "image/webp", 0.82));
        if (optimizedBlob.size < uploadFile.size) {
          uploadFile = new File([optimizedBlob], storyFile.name.replace(/\\.[^.]+$/, "") + ".webp", { type: "image/webp" });
        }
      }
      const ext = mediaType === "video"
        ? (fileExtension === "webm" ? "webm" : fileExtension === "mov" ? "mov" : fileExtension === "m4v" ? "m4v" : "mp4")
        : storyFile.type === "image/png" ? "png" : storyFile.type === "image/webp" ? "webp" : "jpg";
      const path = userId + "/stories/" + Date.now() + "-" + Math.random().toString(36).slice(2) + "." + ext;
      const mediaContentType = (uploadFile.type || (mediaType === "video" ? detectedVideoType : "image/jpeg")).split(";")[0].trim();
      await new Promise<void>((resolve, reject) => {
        const upload = new Upload(uploadFile, {
          endpoint: LIVORA_TUS_UPLOAD_ENDPOINT,
          retryDelays: [0, 3000, 5000, 10000, 20000],
          headers: { authorization: `Bearer ${sessionData.session!.access_token}`, apikey: supabasePublishableKey, "x-upsert": "false" },
          uploadDataDuringCreation: true, removeFingerprintOnSuccess: true, chunkSize: mediaType === "video" ? 8 * 1024 * 1024 : 4 * 1024 * 1024,
          metadata: { bucketName: "livora-post-media", objectName: path, contentType: mediaContentType, cacheControl: "3600" },
          onError: reject,
          onProgress: (uploaded, total) => setStoryUploadProgress(Math.min(85, Math.round(uploaded / total * 85))),
          onSuccess: () => resolve(),
        });
        void upload.findPreviousUploads().then(previous => { if (previous.length) upload.resumeFromPreviousUpload(previous[0]); upload.start(); }).catch(reject);
      });
      setStoryUploadProgress(85);
      uploadedStoryPaths.push(path);
      const mediaUrl = await createLivoraMediaUrl(path);
      if (!mediaUrl) throw new Error("Could not create an authorized story media URL.");
      let audioUrl: string | null = null;
      if (storyAudioFile && mediaType === "video") {
        const audioExt = storyAudioFile.name.split(".").pop()?.toLowerCase() || "mp3";
        const audioPath = userId + "/stories/audio-" + Date.now() + "-" + Math.random().toString(36).slice(2) + "." + audioExt;
        const audioContentType = (storyAudioFile.type || "audio/mpeg").split(";")[0].trim();
        await new Promise<void>((resolve, reject) => {
          const upload = new Upload(storyAudioFile, {
            endpoint: LIVORA_TUS_UPLOAD_ENDPOINT,
            retryDelays: [0, 3000, 5000, 10000, 20000],
            headers: { authorization: `Bearer ${sessionData.session!.access_token}`, apikey: supabasePublishableKey, "x-upsert": "false" },
            uploadDataDuringCreation: true, removeFingerprintOnSuccess: true, chunkSize: 6 * 1024 * 1024,
            metadata: { bucketName: "livora-post-media", objectName: audioPath, contentType: audioContentType, cacheControl: "3600" },
            onError: reject,
            onProgress: (uploaded, total) => setStoryUploadProgress(85 + Math.min(10, Math.round(uploaded / total * 10))),
            onSuccess: () => resolve(),
          });
          void upload.findPreviousUploads().then(previous => { if (previous.length) upload.resumeFromPreviousUpload(previous[0]); upload.start(); }).catch(reject);
        });
        uploadedStoryPaths.push(audioPath);
        setStoryUploadProgress(95);
        audioUrl = await createLivoraMediaUrl(audioPath);
        if (!audioUrl) throw new Error("Could not create an authorized story audio URL.");
      }
      setStoryUploadProgress(97);
      const now = new Date();
      const expires = new Date(now.getTime() + 86400000);
      const insertController = new AbortController();
      const insertTimeout = window.setTimeout(() => insertController.abort(), 25000);
      let insertError: Error | null = null;
      try {
        const result = await supabase.from("stories").insert({ user_id: userId, media_url: path, audio_url: storyAudioFile && mediaType === "video" ? uploadedStoryPaths[1] || null : null, mute_original_audio: storyMuteOriginalAudio, media_type: mediaType, caption: storyCaption.trim(), expires_at: expires.toISOString() }).abortSignal(insertController.signal);
        if (result.error) insertError = new Error(result.error.message + (result.error.details ? " — " + result.error.details : ""));
      } catch (error) {
        insertError = error instanceof Error ? error : new Error("Story record request failed");
      } finally {
        window.clearTimeout(insertTimeout);
      }
      if (insertError) throw insertError;
      setStoryUploadProgress(100);
      setStoryFile(null); setStoryAudioFile(null); setStoryMuteOriginalAudio(false); setStoryCaption(""); setStoryImageFilter("original"); setStoryImageRotation(0); setStoryImageZoom(1); setStoryImageBrightness(100); setStoryImageContrast(100); setStoryImageSaturation(100); setStoryImageFlip(false); setStoryCropAspect("free"); setShowStoryCreate(false);
      showMessage(translateAppMessage(language, "تم نشر قصتك لمدة 24 ساعة.", "Your story is live for 24 hours."));
      setActivePage("home");
    } catch (error) {
      if (uploadedStoryPaths.length) {
        const { error: cleanupError } = await supabase.storage.from("livora-post-media").remove(uploadedStoryPaths);
        if (cleanupError) console.warn("Failed story publishing left uploaded media behind:", cleanupError);
      }
      console.error("Story publish failed:", error);
      const detail = error instanceof Error ? error.message : "";
      showMessage(detail ? translateAppMessage(language, "تعذر نشر القصة: ", "Could not publish story: ") + detail : translateAppMessage(language, "تعذر نشر القصة. تحقق من الإنترنت وحاول مرة أخرى.", "Could not publish story. Check your connection and try again."));
    } finally { setStoryUploading(false); setStoryUploadProgress(0); }
  }

  function requestDeleteActiveStory() {
    if (!activeStory || !piUser || activeStory.user_id !== piUser.id || storyDeleting) return;
    const storyToDelete = activeStory;
    const storyIndex = activeStoryIndex;
    setDeleteConfirmation({
      title: translateAppMessage(language, "حذف القصة؟", "Delete story?"),
      description: translateAppMessage(language, "سيتم حذف هذه القصة نهائياً، ولن يتمكن متابعوك من مشاهدتها بعد ذلك. لا يمكن التراجع عن هذا الإجراء.", "This story will be permanently deleted and can no longer be viewed. This action cannot be undone."),
      action: async () => {
        setStoryDeleting(true);
        try {
          const { data, error } = await supabase.from("stories").delete().eq("id", storyToDelete.id).eq("user_id", piUser.id).select("id").maybeSingle();
          if (error) throw error;
          if (!data) throw new Error("Story was not deleted. Check the stories delete policy.");
          const mediaPaths = [storyToDelete.media_url, storyToDelete.audio_url]
            .filter((url): url is string => typeof url === "string" && url.length > 0)
            .map((url) => url.split("/livora-post-media/")[1]?.split("?")[0])
            .filter((path): path is string => Boolean(path))
            .map((path) => decodeURIComponent(path));
          if (mediaPaths.length) {
            const { error: storageError } = await supabase.storage.from("livora-post-media").remove([...new Set(mediaPaths)]);
            if (storageError) console.warn("Story row deleted, but media cleanup failed:", storageError);
          }
          const remaining = stories.filter((story) => story.id !== storyToDelete.id);
          setStories(remaining);
          const next = remaining.filter((story) => story.user_id === storyToDelete.user_id);
          const nextStory = next[Math.min(storyIndex, next.length - 1)] || null;
          setActiveStory(nextStory);
          showMessage(translateAppMessage(language, "تم حذف القصة بنجاح.", "Story deleted successfully."));
        } catch (error) {
          console.error("Story deletion failed:", error);
          showMessage(translateAppMessage(language, "تعذر حذف القصة. تحقق من صلاحيات الحذف وحاول مرة أخرى.", "Could not delete story. Check delete permissions and try again."));
        } finally {
          setStoryDeleting(false);
        }
      },
    });
  }

  async function toggleRepost(post: Post) {
    if (!piUser) { showMessage(language === "ar" ? "سجّل الدخول عبر Pi أولاً." : "Sign in with Pi first."); return; }
    if (typeof post.id !== "string") { showMessage(language === "ar" ? "لا يمكن إعادة نشر هذا المنشور التجريبي." : "This demo post cannot be reposted."); return; }
    const isReposted = profileRepostedIds.includes(String(post.id));
    const action = isReposted
      ? supabase.from("post_reposts").delete().eq("post_id", post.id).eq("user_id", piUser.id)
      : supabase.from("post_reposts").insert({ post_id: post.id, user_id: piUser.id });
    const { error } = await action;
    if (error) {
      console.error("LIVORA repost failed:", error);
      showMessage(translateAppMessage(language, "تعذّرت إعادة نشر المنشور. يُرجى المحاولة مرة أخرى.", "Could not repost. Please try again."));
      return;
    }
    setProfileRepostedIds((current) => isReposted ? current.filter((id) => id !== String(post.id)) : [...current, String(post.id)]);
    setPosts((current) => current.map((item) => item.id === post.id
      ? { ...item, reposted: !isReposted, reposts: Math.max(0, (item.reposts || 0) + (isReposted ? -1 : 1)) }
      : item));
    showMessage(language === "ar" ? (isReposted ? "تم إلغاء إعادة النشر." : "تمت إعادة نشر المنشور.") : (isReposted ? "Repost removed." : "Post reposted."));
  }

  async function publishReel() {
    if (!reelFile || reelPublishing) return;
    if (reelFile.size > 50 * 1024 * 1024) {
      showMessage(translateAppMessage(language, "حجم الريلز يجب ألا يتجاوز 50MB.", "Reel size must be 50MB or less."));
      return;
    }
    setReelPublishing(true);
    setReelUploadProgress(0);
    let uploadedReelPath: string | null = null;
    try {
      const { Upload } = await import("tus-js-client");
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const session = sessionData.session;
      if (sessionError || !session?.user?.id) throw new Error(language === "ar" ? "انتهت جلسة الدخول. سجّل الدخول مجدداً." : "Your session expired. Please sign in again.");
      const extension = reelFile.name.split(".").pop()?.toLowerCase() || (reelFile.type.includes("mp4") ? "mp4" : "webm");
      const safeExtension = ["mp4", "webm", "mov", "m4v"].includes(extension) ? extension : "webm";
      const mediaPath = session.user.id + "/reels/" + Date.now() + "-" + Math.random().toString(36).slice(2) + "." + safeExtension;
      const contentType = (reelFile.type || (safeExtension === "mp4" ? "video/mp4" : "video/webm")).split(";")[0].trim();
      await new Promise<void>((resolve, reject) => {
        const upload = new Upload(reelFile, {
          endpoint: LIVORA_TUS_UPLOAD_ENDPOINT,
          retryDelays: [0, 3000, 5000, 10000, 20000],
          headers: { authorization: `Bearer ${session.access_token}`, apikey: supabasePublishableKey, "x-upsert": "false" },
          uploadDataDuringCreation: true,
          removeFingerprintOnSuccess: true,
          chunkSize: 6 * 1024 * 1024,
          metadata: { bucketName: "livora-post-media", objectName: mediaPath, contentType, cacheControl: "31536000" },
          onError: reject,
          onProgress: (uploaded, total) => setReelUploadProgress(Math.min(95, Math.round(uploaded / total * 95))),
          onSuccess: () => resolve(),
        });
        void upload.findPreviousUploads().then(previous => {
          if (previous.length) upload.resumeFromPreviousUpload(previous[0]);
          upload.start();
        }).catch(reject);
      });
      uploadedReelPath = mediaPath;
      const mediaUrl = await createLivoraMediaUrl(mediaPath);
      if (!mediaUrl) throw new Error("Could not create an authorized reel media URL.");
      setReelUploadProgress(97);
      const content = reelCaption.trim() || " ";
      const { data, error } = await supabase.from("posts").insert({
        user_id: session.user.id,
        content,
        media_url: mediaUrl,
      }).select("id, user_id, content, media_url, created_at").single();
      if (error || !data) {
        await supabase.storage.from("livora-post-media").remove([mediaPath]);
        throw new Error(error?.message || "Could not create reel post");
      }
      const username = piUser?.username || String(session.user.user_metadata?.pi_username || "Pi Pioneer");
      const newPost: Post = {
        id: data.id,
        ownerId: session.user.id,
        name: username,
        handle: `@${username}`,
        avatar: username.slice(0, 1).toUpperCase(),
        avatarUrl: profileAvatarUrl,
        time: language === "ar" ? "الآن" : "Now",
        text: data.content,
        mediaUrl: data.media_url || mediaUrl,
        likes: 0,
        comments: 0,
        liked: false,
        saved: false,
      };
      setPosts(current => [newPost, ...current.filter(post => post.id !== data.id)]);

      setReelUploadProgress(100);
      setReelFile(null);
      setReelCaption("");
      setActivePage("reels");
      showMessage(translateAppMessage(language, "تم نشر الريلز بنجاح! 💚", "Your reel is live! 💚"));
    } catch (error) {
      if (uploadedReelPath) {
        const { error: cleanupError } = await supabase.storage.from("livora-post-media").remove([uploadedReelPath]);
        if (cleanupError) console.warn("Failed reel publishing left uploaded media behind:", cleanupError);
      }
      console.error("LIVORA reel publishing failed:", error);
      const detail = error instanceof Error ? error.message : "";
      showMessage(language === "ar" ? (detail ? `تعذر نشر الريلز: ${detail}` : "تعذر نشر الريلز. حاول مرة أخرى.") : (detail ? `Could not publish reel: ${detail}` : "Could not publish reel. Please try again."));
    } finally {
      setReelPublishing(false);
      setReelUploadProgress(0);
    }
  }

  useEffect(() => {
    if (!showCreate || !piUser) return;
    let active = true;
    setCollaborationCandidatesLoading(true);
    void (async () => {
      const { data: follows, error: followsError } = await supabase
        .from("user_follows").select("following_id").eq("follower_id", piUser.id);
      if (followsError) {
        console.warn("Could not load collaboration candidates:", followsError);
        if (active) setCollaborationCandidates([]);
        setCollaborationCandidatesLoading(false);
        return;
      }
      const ids = (follows || []).map((row: any) => row.following_id).filter(Boolean);
      const { data: profiles, error } = ids.length
        ? await supabase.from("profiles").select("id, username, display_name, avatar_url, is_private").in("id", ids)
        : { data: [], error: null };
      if (!active) return;
      if (error) console.warn("Could not load collaboration profiles:", error);
      setCollaborationCandidates((profiles || []) as ChatProfile[]);
      setCollaborationCandidatesLoading(false);
    })();
    return () => { active = false; };
  }, [showCreate, piUser?.id]);

  useEffect(() => {
    if (!piUser) { setCollaborationInvites([]); return; }
    let active = true;
    void (async () => {
      const { data: invites, error } = await supabase.from("post_collaborators")
        .select("id, post_id, creator_id, created_at")
        .eq("collaborator_id", piUser.id).eq("status", "pending")
        .order("created_at", { ascending: false }).limit(10);
      if (!active) return;
      if (error) { console.warn("Could not load collaboration invitations:", error); return; }
      const creatorIds = [...new Set((invites || []).map((item: any) => item.creator_id))];
      const postIds = [...new Set((invites || []).map((item: any) => item.post_id))];
      const [people, postRows] = await Promise.all([
        creatorIds.length ? supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", creatorIds) : Promise.resolve({data:[] as any[]}),
        postIds.length ? supabase.from("posts").select("id, content").in("id", postIds) : Promise.resolve({data:[] as any[]}),
      ]);
      if (!active) return;
      const peopleMap = new Map((people.data || []).map((p: any) => [p.id, p]));
      const postsMap = new Map((postRows.data || []).map((p: any) => [p.id, p]));
      setCollaborationInvites((invites || []).map((item: any) => {
        const person: any = peopleMap.get(item.creator_id);
        const post: any = postsMap.get(item.post_id);
        return {...item, creatorName: person?.display_name || person?.username || "LIVORA member", creatorAvatar: person?.avatar_url || null, postPreview: String(post?.content || "").slice(0,100)};
      }));
    })();
    return () => { active = false; };
  }, [piUser?.id]);

  async function respondToCollaboration(inviteId: string, accept: boolean) {
    if (collaborationRespondingId) return;
    setCollaborationRespondingId(inviteId);
    const { data, error } = await supabase.rpc("respond_to_post_collaboration", {p_invitation_id: inviteId, p_accept: accept});
    if (error || data !== true) {
      console.error("Post collaboration response failed:", error);
      showMessage(translateAppMessage(language, "تعذر تحديث دعوة المنشور.", "Could not update collaboration invitation."));
    } else {
      setCollaborationInvites(current => current.filter(item => item.id !== inviteId));
      showMessage(accept
        ? (translateAppMessage(language, "وافقت! سيظهر المنشور في ملفك الشخصي.", "Accepted! The post will appear on your profile."))
        : (translateAppMessage(language, "تم رفض الدعوة.", "Invitation declined.")));
    }
    setCollaborationRespondingId(null);
  }

  async function publishPost() {
    const content = draft.trim();
    if (!content || publishing) return;

    setPublishing(true);
    let uploadedPostPath: string | null = null;
    try {
      // Always use the current persisted Supabase session, not only React state.
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const session = sessionData.session;

      if (sessionError || !session?.user?.id) {
        setPiUser(null);
        showMessage(language === "ar"
          ? "انتهت جلسة الدخول. سجّل الدخول عبر Pi مرة ثانية."
          : "Your session expired. Please sign in with Pi again.");
        return;
      }

      if (piUser && piUser.id !== session.user.id) {
        console.error("LIVORA auth mismatch:", {
          appUserId: piUser.id,
          sessionUserId: session.user.id,
        });
        setPiUser({
          id: session.user.id,
          uid: String(session.user.app_metadata?.pi_uid || session.user.user_metadata?.pi_uid || ""),
          username: String(session.user.user_metadata?.pi_username || session.user.email || "Pi Pioneer"),
        });
      }

      const { data, error } = await supabase.rpc("create_collaborative_post_multi", {
        p_content: content,
        p_collaborator_ids: selectedPostCollaboratorIds,
      });

      if (error || !data) {
        if (uploadedPostPath) {
          const { error: cleanupError } = await supabase.storage.from("livora-post-media").remove([uploadedPostPath]);
          if (cleanupError) console.warn("Failed post publishing left uploaded media behind:", cleanupError);
          uploadedPostPath = null;
        }
        console.error("LIVORA database insert failed:", {
          message: error?.message,
          code: error?.code,
          details: error?.details,
          hint: error?.hint,
          userId: session.user.id,
        });
        showMessage(language === "ar"
          ? `فشل حفظ المنشور في قاعدة البيانات: ${error?.message || "خطأ غير معروف"}`
          : `Could not save post: ${error?.message || "Unknown error"}`);
        return;
      }

      const newPost: Post = {
        id: data.id,
        ownerId: session.user.id,
        name: piUser?.username || String(session.user.user_metadata?.pi_username || "Pi Pioneer"),
        handle: `@${piUser?.username || String(session.user.user_metadata?.pi_username || "Pi Pioneer")}`,
        avatar: (piUser?.username || "P").slice(0, 1).toUpperCase(),
        time: language === "ar" ? "الآن" : "Now",
        text: data.content,
        mediaUrl: data.media_url || null,
        likes: 0,
        comments: 0,
        liked: false,
        saved: false,
      };

      setPosts((current) => [newPost, ...current.filter((post) => post.id !== data.id)]);
      setDraft("");
      setSelectedPostCollaboratorIds([]);
      setCollaborationSearch("");
      setShowCreate(false);
      setActivePage("home");
      showMessage(language === "ar"
        ? "تم حفظ منشورك في قاعدة البيانات بنجاح 💚"
        : "Your post was saved to the database 💚");
    } catch (error) {
      if (uploadedPostPath) {
        const { error: cleanupError } = await supabase.storage.from("livora-post-media").remove([uploadedPostPath]);
        if (cleanupError) console.warn("Unexpected post publishing failure left uploaded media behind:", cleanupError);
      }
      console.error("Unexpected LIVORA publish error:", error);
      showMessage(language === "ar"
        ? "حدث خطأ أثناء حفظ المنشور. افتح وحدة التحكم لمعرفة التفاصيل."
        : "An unexpected error occurred while saving your post.");
    } finally {
      setPublishing(false);
    }
  }

  async function openComments(postId: string | number) {
    if (typeof postId !== "string") {
      showMessage(translateAppMessage(language, "التعليقات متاحة للمنشورات المحفوظة فقط.", "Comments are available for saved posts only."));
      return;
    }

    setActiveCommentPost(postId);

    const { data: rows, error } = await supabase
      .from("comments")
      .select("id, post_id, user_id, content, created_at, pinned_at, parent_comment_id")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("LIVORA comments load failed:", error);
      showMessage(language === "ar"
        ? `تعذر تحميل التعليقات: ${error.message}`
        : `Could not load comments: ${error.message}`);
      return;
    }

    const userIds = [...new Set((rows || []).map((row: any) => row.user_id))];
    const { data: profiles, error: profilesError } = userIds.length
      ? await supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", userIds)
      : { data: [], error: null };

    if (profilesError) {
      console.error("LIVORA comment profiles load failed:", profilesError);
    }

    const profileMap = new Map((profiles || []).map((profile: any) => [profile.id, profile]));
    const commentIds = (rows || []).map((row: any) => row.id);
    const { data: commentLikes, error: commentLikesError } = commentIds.length
      ? await supabase.from("comment_likes").select("comment_id, user_id").in("comment_id", commentIds)
      : { data: [], error: null };
    if (commentLikesError) {
      console.error("LIVORA comment likes load failed:", commentLikesError);
      showMessage(translateAppMessage(language, "تعذر تحميل إعجابات التعليقات.", "Could not load comment likes."));
    }
    const { data: commentGifts, error: commentGiftsError } = commentIds.length
      ? await supabase.from("comment_gifts").select("comment_id, gift_key").in("comment_id", commentIds)
      : { data: [], error: null };
    if (commentGiftsError) {
      console.error("LIVORA comment gifts load failed:", commentGiftsError);
    }
    const giftCountsByComment = new Map<string, Map<string, number>>();
    (commentGifts || []).forEach((gift: any) => {
      const key = String(gift.comment_id);
      const counts = giftCountsByComment.get(key) || new Map<string, number>();
      counts.set(gift.gift_key, (counts.get(gift.gift_key) || 0) + 1);
      giftCountsByComment.set(key, counts);
    });
    giftCountsByComment.forEach((counts, commentId) => {
      commentGiftCacheRef.current[commentId] = [...counts.entries()].map(([giftKey, count]) => ({ giftKey, count }));
    });
    const mappedComments = new Map<string, PostComment>();
    (rows || []).forEach((row: any) => {
      const profile: any = profileMap.get(row.user_id);
      const likesForComment = (commentLikes || []).filter((like: any) => like.comment_id === row.id);
      mappedComments.set(String(row.id), {
        id: row.id,
        text: row.content,
        author: profile?.display_name || profile?.username || "Pi Pioneer",
        authorUsername: profile?.username || null,
        avatarUrl: profile?.avatar_url || null,
        userId: row.user_id,
        time: new Date(row.created_at).toLocaleString(language === "ar" ? "ar" : language),
        likes: likesForComment.length,
        liked: !!piUser && likesForComment.some((like: any) => like.user_id === piUser.id),
        creatorLiked: likesForComment.some((like: any) => like.user_id === posts.find((post) => String(post.id) === String(postId))?.ownerId),
        isPinned: !!row.pinned_at,
        parentCommentId: row.parent_comment_id || null,
        replies: [],
        gifts: [...(giftCountsByComment.get(String(row.id)) || new Map<string, number>()).entries()].map(([giftKey, count]) => ({ giftKey, count })).length ? [...(giftCountsByComment.get(String(row.id)) || new Map<string, number>()).entries()].map(([giftKey, count]) => ({ giftKey, count })) : (commentGiftCacheRef.current[String(row.id)] || []),
      });
    });
    const loadedComments: PostComment[] = [];
    (rows || []).forEach((row: any) => {
      const mapped = mappedComments.get(String(row.id));
      if (!mapped) return;
      if (row.parent_comment_id) {
        const parent = mappedComments.get(String(row.parent_comment_id));
        if (parent) parent.replies = [...(parent.replies || []), mapped];
      } else {
        loadedComments.push(mapped);
      }
    });
    loadedComments.sort((a, b) => Number(!!b.isPinned) - Number(!!a.isPinned));
    setCommentsByPost((current) => {
      const existingById = new Map((current[postId] || []).map((item) => [String(item.id), item]));
      const mergeGiftState = (items: PostComment[]): PostComment[] => items.map((item) => {
        const previous = existingById.get(String(item.id));
        const cachedGifts = commentGiftCacheRef.current[String(item.id)];
        const gifts = item.gifts?.length ? item.gifts : previous?.gifts?.length ? previous.gifts : cachedGifts || [];
        if (gifts.length) commentGiftCacheRef.current[String(item.id)] = gifts;
        return { ...item, gifts, replies: mergeGiftState(item.replies || []) };
      });
      return { ...current, [postId]: mergeGiftState(loadedComments) };
    });
  }

  async function addComment() {
    if (activeCommentPost === null) return;
    const content = (commentDrafts[activeCommentPost] || "").trim();
    if (!content) return;

    if (!piUser || typeof activeCommentPost !== "string") {
      showMessage(translateAppMessage(language, "سجّل الدخول للتعليق على المنشورات.", "Sign in to comment on posts."));
      return;
    }
    const giftToAttach = pendingCommentGift;
    const { data: commentRow, error: commentError } = await supabase
      .from("comments")
      .insert({ post_id: activeCommentPost, user_id: piUser.id, content })
      .select("id, user_id, content, created_at")
      .single();
    if (commentError || !commentRow) {
      showMessage(translateAppMessage(language, "تعذر إضافة التعليق.", "Could not add comment."));
      return;
    }


    let sentGift: { giftKey: string; count: number } | null = null;
    if (giftToAttach) {
      const { data: giftData, error: giftError } = await supabase.rpc("send_comment_gift", { p_comment_id: commentRow.id, p_gift_key: giftToAttach, p_idempotency_key: crypto.randomUUID() });
      const giftResult = Array.isArray(giftData) ? giftData[0] : giftData;
      if (giftError || !giftResult?.gift_id) {
        console.error("LIVORA attached comment gift failed:", giftError);
        showMessage(translateAppMessage(language, "تم نشر التعليق لكن تعذر إرسال الهدية. لم يتم خصم رصيدها.", "Comment posted, but the gift could not be sent. No gift tokens were deducted."));
      } else sentGift = { giftKey: giftToAttach, count: 1 };
    }

    const newComment: PostComment = {
      id: commentRow.id,
      userId: commentRow.user_id,
      text: commentRow.content,
      author: piUser.username,
      authorUsername: piUser.username,
      avatarUrl: profileAvatarUrl,
      time: language === "ar" ? "الآن" : "Now",
      likes: 0,
      liked: false,
      isPinned: false,
      gifts: sentGift ? [sentGift] : [],
    };

    if (sentGift) commentGiftCacheRef.current[String(commentRow.id)] = [sentGift];
    setCommentsByPost((current) => ({
      ...current,
      [activeCommentPost]: [...(current[activeCommentPost] || []), newComment],
    }));

    setPosts((current) => current.map((item) =>
      item.id === activeCommentPost
        ? { ...item, comments: item.comments + 1 }
        : item
    ));


    setCommentDrafts((current) => ({ ...current, [activeCommentPost]: "" }));
    setPendingCommentGift(null);
    if (!giftToAttach || sentGift) showMessage(translateAppMessage(language, giftToAttach ? "تم نشر تعليقك وإرسال الهدية 💚" : "تم إضافة تعليقك", giftToAttach ? "Comment and gift posted 💚" : "Comment added"));
  }

  async function addCommentReply(postId: string | number, parentComment: PostComment) {
    const parentId = String(parentComment.id);
    const content = (replyDrafts[parentId] || "").trim();
    if (!content) return;
    if (!piUser || typeof postId !== "string" || typeof parentComment.id !== "string") {
      showMessage(translateAppMessage(language, "سجّل الدخول للرد على التعليقات.", "Sign in to reply to comments."));
      return;
    }
    const { data: replyRow, error } = await supabase
      .from("comments")
      .insert({ post_id: postId, user_id: piUser.id, content, parent_comment_id: parentComment.id })
      .select("id, post_id, user_id, content, created_at, parent_comment_id")
      .single();
    if (error || !replyRow) {
      console.error("LIVORA comment reply failed:", error);
      showMessage(translateAppMessage(language, "تعذر إرسال الرد. حاول مرة أخرى.", "Could not send reply. Please try again."));
      return;
    }
    const reply: PostComment = {
      id: replyRow.id,
      userId: replyRow.user_id,
      text: replyRow.content,
      author: piUser.username,
      authorUsername: piUser.username,
      avatarUrl: profileAvatarUrl,
      time: language === "ar" ? "الآن" : "Now",
      likes: 0,
      liked: false,
      isPinned: false,
      parentCommentId: parentComment.id as string,
      replies: [],
    };
    setCommentsByPost((current) => ({
      ...current,
      [postId]: (current[postId] || []).map((item) => item.id === parentComment.id
        ? { ...item, replies: [...(item.replies || []), reply] }
        : item),
    }));
    setReplyDrafts((current) => ({ ...current, [parentId]: "" }));
    setReplyingToCommentId(null);
    showMessage(translateAppMessage(language, "تم إرسال ردك.", "Your reply was sent."));
  }

  async function toggleCommentLike(postId: string | number, commentId: string | number) {
    const findInThread = (items: PostComment[]): PostComment | undefined => {
      for (const item of items) {
        if (item.id === commentId) return item;
        const nested = findInThread(item.replies || []);
        if (nested) return nested;
      }
      return undefined;
    };
    const comment = findInThread(commentsByPost[postId] || []);
    if (!comment) return;

    if (!piUser) {
      showMessage(language === "ar" ? "سجّل الدخول عبر Pi أولاً." : "Sign in with Pi first.");
      return;
    }
    if (typeof commentId !== "string") {
      showMessage(translateAppMessage(language, "لا يمكن حفظ إعجاب هذا التعليق.", "This comment cannot be liked yet."));
      return;
    }

    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const sessionUserId = sessionData.session?.user?.id;
    if (sessionError || !sessionUserId || sessionUserId !== piUser.id) {
      console.error("LIVORA comment reaction auth mismatch:", {
        sessionError: sessionError?.message,
        sessionUserId,
        appUserId: piUser.id,
      });
      showMessage(language === "ar"
        ? "جلسة الحساب غير متطابقة. سجّل الخروج ثم ادخل عبر Pi مرة ثانية."
        : "Account session mismatch. Sign out and sign in with Pi again.");
      return;
    }

    const isAdding = !comment.liked;
    const action = isAdding
      ? supabase.from("comment_likes").insert({ comment_id: commentId, user_id: sessionUserId })
      : supabase.from("comment_likes").delete().eq("comment_id", commentId).eq("user_id", sessionUserId);
    const { error } = await action;

    if (error) {
      console.error("LIVORA comment like save failed:", {
        message: error.message,
        code: error.code,
        details: error.details,
        userId: sessionUserId,
        commentId,
      });
      showMessage(translateAppMessage(language, "تعذر حفظ إعجاب التعليق. حاول مرة أخرى.", "Could not save comment like. Please try again."));
      return;
    }

    const updateThread = (items: PostComment[]): PostComment[] => items.map((item) => item.id === commentId
      ? { ...item, liked: isAdding, likes: Math.max(0, item.likes + (isAdding ? 1 : -1)), ...(posts.find((post) => String(post.id) === String(postId))?.ownerId === piUser?.id ? { creatorLiked: isAdding } : {}) }
      : { ...item, replies: updateThread(item.replies || []) });
    setCommentsByPost((current) => ({
      ...current,
      [postId]: updateThread(current[postId] || []),
    }));

  }

  async function refreshUnreadMessagesCount() {
    if (!piUser) {
      setUnreadMessagesCount(0);
      return;
    }
    const { count, error } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .neq("sender_id", piUser.id)
      .is("read_at", null);
    if (error) {
      console.error("LIVORA unread message count failed:", error);
      return;
    }
    setUnreadMessagesCount(count || 0);
  }

  useEffect(() => {
    if (!piUser) {
      setUnreadMessagesCount(0);
      return;
    }
    void refreshUnreadMessagesCount();
    const channel = supabase
      .channel(`livora-unread-messages-${piUser.id}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `sender_id=neq.${piUser.id}`,
      }, (payload) => {
        void refreshUnreadMessagesCount();
        const incoming = payload.new as ChatMessage;
        if (!incoming?.id || incoming.sender_id === piUser.id) return;
        // Immediately promote the conversation that received a new message.
        // The conversation list is sorted by latest message time, while pinned
        // conversations retain their intentional pinned priority.
        setChatLastMessages((current) => ({ ...current, [incoming.conversation_id]: incoming }));
        setChatConversations((current) => current.map((conversation) =>
          conversation.id === incoming.conversation_id
            ? { ...conversation, updated_at: incoming.created_at }
            : conversation
        ));
        void loadChatConversations(false);
        // Avoid interrupting the user with a toast or sound while this exact chat is open.
        if (activeChatContextRef.current.page === "messages" && activeChatContextRef.current.conversationId === incoming.conversation_id) return;
        void (async () => {
          const { data: settings } = await supabase
            .from("chat_conversation_settings")
            .select("is_muted")
            .eq("user_id", piUser.id)
            .eq("conversation_id", incoming.conversation_id)
            .maybeSingle();
          if (settings?.is_muted) return;
          playIncomingMessageSound();
          const { data: sender } = await supabase
            .from("profiles")
            .select("username, display_name")
            .eq("id", incoming.sender_id)
            .maybeSingle();
          const senderName = sender?.display_name || sender?.username || (language === "ar" ? "مستخدم" : "Someone");
          const preview = String(incoming.content || "").trim();
          const shortPreview = preview.length > 70 ? preview.slice(0, 67) + "…" : preview;
          showMessage(language === "ar"
            ? `رسالة جديدة من ${senderName}${shortPreview ? `: ${shortPreview}` : ""}`
            : `New message from ${senderName}${shortPreview ? `: ${shortPreview}` : ""}`);
        })();
      })
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "messages",
        filter: `sender_id=neq.${piUser.id}`,
      }, (payload) => {
        // The unread total changes when an incoming message is marked read.
        // Ignore unrelated updates to messages that are still unread.
        const updated = payload.new as ChatMessage;
        if (updated?.read_at) void refreshUnreadMessagesCount();
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("LIVORA incoming message notification channel:", status);
        }
      });
    return () => { void supabase.removeChannel(channel); };
  }, [piUser?.id]);

  async function loadChatConversations(showLoading = true) {
    if (!piUser) return;
    if (showLoading) setChatLoading(true);
    const { data, error } = await supabase
      .from("conversations")
      .select("id, participant_1, participant_2, updated_at")
      .or(`participant_1.eq.${piUser.id},participant_2.eq.${piUser.id}`)
      .order("updated_at", { ascending: false });
    if (error) {
      console.error("LIVORA conversations load failed:", error);
      showMessage(translateAppMessage(language, "تعذر تحميل المحادثات.", "Could not load conversations."));
      if (showLoading) setChatLoading(false);
      return;
    }
    const rows = data || [];
    const conversationIds = rows.map((row: any) => row.id);
    const otherIds = rows.map((row: any) => row.participant_1 === piUser.id ? row.participant_2 : row.participant_1);
    const [profilesResult, settingsResult, messagesResult, unreadResult, hiddenConversationsResult] = await Promise.all([
      otherIds.length ? supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", otherIds) : Promise.resolve({ data: [], error: null }),
      conversationIds.length ? supabase.from("chat_conversation_settings").select("conversation_id,is_pinned,is_muted,is_archived").eq("user_id", piUser.id).in("conversation_id", conversationIds) : Promise.resolve({ data: [], error: null }),
      conversationIds.length ? supabase.from("messages").select("id,conversation_id,sender_id,content,created_at,read_at,edited_at,reply_to_message_id").in("conversation_id", conversationIds).order("created_at", { ascending: false }).limit(500) : Promise.resolve({ data: [], error: null }),
      conversationIds.length ? supabase.rpc("get_my_chat_unread_counts") : Promise.resolve({ data: [], error: null }),
      conversationIds.length ? supabase.from("chat_conversation_hidden").select("conversation_id").eq("user_id", piUser.id).in("conversation_id", conversationIds) : Promise.resolve({ data: [], error: null })
    ]);
    if (profilesResult.error) console.error("LIVORA chat profiles load failed:", profilesResult.error);
    if (settingsResult.error) console.error("LIVORA chat settings load failed:", settingsResult.error);
    if (messagesResult.error) console.error("LIVORA chat previews load failed:", messagesResult.error);
    if (unreadResult.error) console.error("LIVORA chat unread counts load failed:", unreadResult.error);
    if (hiddenConversationsResult.error) console.error("LIVORA hidden conversations load failed:", hiddenConversationsResult.error);
    const hiddenIds = ((hiddenConversationsResult.data || []) as any[]).map((item: any) => item.conversation_id as string);
    const profileMap = new Map(((profilesResult.data || []) as any[]).map((profile: any) => [profile.id, profile]));
    const settingsMap: Record<string, ChatConversationSettings> = {};
    ((settingsResult.data || []) as any[]).forEach((item: any) => {
      settingsMap[item.conversation_id] = { is_pinned: !!item.is_pinned, is_muted: !!item.is_muted, is_archived: !!item.is_archived };
    });
    const latestMap: Record<string, ChatMessage> = {};
    const conversationsWithIncoming = new Set<string>();
    const conversationsWithOutgoing = new Set<string>();
    ((messagesResult.data || []) as ChatMessage[]).forEach((message) => {
      if (!latestMap[message.conversation_id]) latestMap[message.conversation_id] = message;
      if (message.sender_id === piUser.id) conversationsWithOutgoing.add(message.conversation_id);
      else conversationsWithIncoming.add(message.conversation_id);
    });
    setChatRequestConversationIds([...conversationsWithIncoming].filter((id) => !conversationsWithOutgoing.has(id)));
    const unreadMap: Record<string, number> = {};
    ((unreadResult.data || []) as any[]).forEach((row: any) => {
      const unreadCount = Number(row.unread_count);
      if (Number.isFinite(unreadCount) && unreadCount > 0) unreadMap[row.conversation_id] = unreadCount;
    });
    setChatSettings(settingsMap);
    setChatLastMessages(latestMap);
    setChatUnreadByConversation(unreadMap);
    setChatConversations(rows.flatMap((row: any) => {
      if (hiddenIds.includes(row.id)) return [];
      const otherId = row.participant_1 === piUser.id ? row.participant_2 : row.participant_1;
      const other = profileMap.get(otherId) as ChatProfile | undefined;
      return other ? [{ ...row, other }] : [];
    }));
    if (showLoading) setChatLoading(false);
  }

  async function updateChatSetting(conversationId: string, patch: Partial<ChatConversationSettings>) {
    if (!piUser) return;
    const current = chatSettings[conversationId] || { is_pinned: false, is_muted: false, is_archived: false };
    const next = { ...current, ...patch };
    setChatSettings((items) => ({ ...items, [conversationId]: next }));
    const { error } = await supabase.from("chat_conversation_settings").upsert({
      user_id: piUser.id, conversation_id: conversationId, ...next, updated_at: new Date().toISOString()
    }, { onConflict: "user_id,conversation_id" });
    if (error) {
      console.error("LIVORA chat setting update failed:", error);
      setChatSettings((items) => ({ ...items, [conversationId]: current }));
      showMessage(translateAppMessage(language, "تعذر حفظ إعداد المحادثة.", "Could not save chat setting."));
      return;
    }
    setChatActionMenu(null);
  }

  async function deleteChatConversation(conversationId: string, mode: "me" | "everyone") {
    if (!piUser || chatDeleting) return;
    setChatDeleting(true);
    try {
      if (mode === "me") {
        const { error } = await supabase.from("chat_conversation_hidden").upsert({ conversation_id: conversationId, user_id: piUser.id }, { onConflict: "conversation_id,user_id", ignoreDuplicates: true });
        if (error) throw error;
      } else {
        const { data: messagesToRemove, error: messagesError } = await supabase.from("messages").select("content").eq("conversation_id", conversationId);
        if (messagesError) throw messagesError;
        const { error } = await supabase.rpc("delete_chat_conversation_for_everyone", { p_conversation_id: conversationId });
        if (error) throw error;
        const mediaPaths = (messagesToRemove || []).flatMap((message: any) => {
          if (typeof message.content !== "string" || !message.content.startsWith("LIVORA_CHAT_MEDIA::")) return [];
          try { const payload = JSON.parse(message.content.slice("LIVORA_CHAT_MEDIA::".length)) as ChatMediaPayload; return payload.path ? [payload.path] : []; } catch { return []; }
        });
        if (mediaPaths.length) {
          const { error: storageError } = await supabase.storage.from("livora-chat-media").remove(mediaPaths);
          if (storageError) console.warn("LIVORA conversation media cleanup failed:", storageError);
        }
        setChatSettings((current) => { const next = { ...current }; delete next[conversationId]; return next; });
        setChatLastMessages((current) => { const next = { ...current }; delete next[conversationId]; return next; });
        setChatUnreadByConversation((current) => { const next = { ...current }; delete next[conversationId]; return next; });
      }
      setChatConversations((current) => current.filter((item) => item.id !== conversationId));
      setChatActionMenu(null);
      setChatConversationDeleteTarget(null);
      showMessage(language === "ar" ? (mode === "me" ? "تم حذف المحادثة من قائمتك فقط." : "تم حذف المحادثة لدى الطرفين.") : (mode === "me" ? "Conversation deleted from your list only." : "Conversation deleted for both participants."));
    } catch (error) {
      console.error("LIVORA conversation deletion failed:", error);
      showMessage(translateAppMessage(language, "تعذر حذف المحادثة. حاول مرة أخرى.", "Could not delete the conversation. Please try again."));
    } finally { setChatDeleting(false); }
  }

  function formatChatListTime(value?: string) {
    if (!value) return "";
    const date = new Date(value);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) return date.toLocaleTimeString(language === "ar" ? "ar" : language, { hour: "2-digit", minute: "2-digit" });
    return date.toLocaleDateString(language === "ar" ? "ar" : language, { month: "short", day: "numeric" });
  }

  function formatStoryRelativeTime(value?: string) {
    if (!value) return "";
    const timestamp = new Date(value).getTime();
    if (!Number.isFinite(timestamp)) return "";
    const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
    if (seconds < 45) return language === "ar" ? "الآن" : "now";
    const units: Array<[number, Intl.RelativeTimeFormatUnit]> = [
      [60, "second"],
      [60, "minute"],
      [24, "hour"],
      [7, "day"],
      [4.345, "week"],
      [12, "month"],
      [Number.POSITIVE_INFINITY, "year"]
    ];
    let amount = seconds;
    let unit: Intl.RelativeTimeFormatUnit = "second";
    for (const [step, nextUnit] of units) {
      if (amount < step) { unit = nextUnit; break; }
      amount = Math.floor(amount / step);
      unit = nextUnit;
    }
    const locale = language || "en";
    return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-amount, unit);
  }

  async function uploadChatAttachment(file: File, kind: "image" | "file" | "audio" | "video" = "file") {
    if (!piUser || !activeConversation || chatAttachmentUploading) return;
    if (file.size > 25 * 1024 * 1024) {
      showMessage(translateAppMessage(language, "الحد الأقصى لحجم الملف 25 ميغابايت.", "Maximum file size is 25 MB."));
      return;
    }

    const conversationId = activeConversation.id;
    const senderId = piUser.id;
    setChatAttachmentUploading(true);
    let uploadedPath: string | null = null;
    let messageSent = false;
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-90) || (kind === "audio" ? "voice-note.webm" : "attachment");
      const path = `${senderId}/${conversationId}/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from("livora-chat-media")
        .upload(path, file, { upsert: false, contentType: file.type || "application/octet-stream" });
      if (uploadError) throw uploadError;
      uploadedPath = path;

      let posterPath: string | undefined;
      if (kind === "video") {
        const posterBlob = await createChatVideoPoster(file);
        if (posterBlob) {
          const candidate = `${senderId}/${conversationId}/posters/${Date.now()}-${safeName}.jpg`;
          const { error: posterError } = await supabase.storage.from("livora-chat-media").upload(candidate, posterBlob, {
            upsert: false, contentType: "image/jpeg", cacheControl: "31536000"
          });
          if (posterError) console.warn("LIVORA chat video poster upload failed:", posterError);
          else posterPath = candidate;
        }
      }

      const payload: ChatMediaPayload = {
        kind, path, ...(posterPath ? { poster_path: posterPath } : {}), name: file.name || safeName,
        mime: file.type || "application/octet-stream", size: file.size
      };
      const { data, error } = await supabase.from("messages").insert({
        conversation_id: conversationId,
        sender_id: senderId,
        content: "LIVORA_CHAT_MEDIA::" + JSON.stringify(payload),
        reply_to_message_id: replyingToMessage?.id || null
      }).select("id,conversation_id,sender_id,content,created_at,read_at,edited_at,reply_to_message_id").single();
      if (error) throw error;

      messageSent = true;
      if (posterPath) {
        const { error: previewIndexError } = await supabase.from("chat_media_previews").insert({
          message_id: data.id,
          conversation_id: conversationId,
          poster_path: posterPath,
          created_by: senderId
        });
        if (previewIndexError) console.warn("LIVORA chat poster index insert failed:", previewIndexError);
      }
      setChatMessages((items) => items.some((item) => item.id === data.id) ? items : [...items, data as ChatMessage]);
      setChatLastMessages((items) => ({ ...items, [conversationId]: data as ChatMessage }));
      setReplyingToMessage(null);
      setChatAttachment(null);
      showMessage(translateAppMessage(language, "تم إرسال المرفق.", "Attachment sent."));

      // Do not keep the send button spinning while non-critical inbox refreshes run.
      void supabase.from("conversations")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", conversationId)
        .then(({ error: updateError }) => {
          if (updateError) console.warn("LIVORA conversation timestamp update failed:", updateError);
        });
      void loadChatConversations();
    } catch (error) {
      console.error("LIVORA chat media send failed:", error);
      if (uploadedPath && !messageSent) {
        const { error: cleanupError } = await supabase.storage.from("livora-chat-media").remove([uploadedPath]);
        if (cleanupError) console.warn("LIVORA failed upload cleanup:", cleanupError);
      }
      showMessage(translateAppMessage(language, "تعذر إرسال المرفق. بقي الملف محدداً؛ حاول مرة أخرى.", "Could not send attachment. Your file is still selected; please try again."));
    } finally {
      setChatAttachmentUploading(false);
    }
  }

  async function toggleChatRecording() {
    if (!activeConversation || !piUser || chatAttachmentUploading) return;
    if (chatRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setChatRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      showMessage(translateAppMessage(language, "تسجيل الصوت غير مدعوم في هذا المتصفح.", "Audio recording is not supported in this browser."));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recordingChunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size) recordingChunksRef.current.push(event.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(recordingChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size) void uploadChatAttachment(new File([blob], `livora-voice-${Date.now()}.webm`, { type: blob.type }), "audio");
      };
      recorder.start();
      setChatRecording(true);
    } catch (error) {
      console.error("LIVORA microphone permission failed:", error);
      showMessage(translateAppMessage(language, "اسمح باستخدام الميكروفون لتسجيل رسالة صوتية.", "Allow microphone access to record a voice message."));
    }
  }

  async function saveEditedChatMessage(message: ChatMessage) {
    const content = editingChatMessageDraft.trim();
    if (!piUser || message.sender_id !== piUser.id || !activeConversation || message.conversation_id !== activeConversation.id || !content || chatMessageSaving) return;
    if (content === message.content) { setEditingChatMessageId(null); setEditingChatMessageDraft(""); return; }
    setChatMessageSaving(true);
    try {
      const { data, error } = await supabase.from("messages")
        .update({ content })
        .eq("id", message.id)
        .eq("conversation_id", activeConversation.id)
        .eq("sender_id", piUser.id)
        .select("id, conversation_id, sender_id, content, created_at, read_at, edited_at, reply_to_message_id")
        .single();
      if (error || !data) throw error || new Error("Edited message was not returned");
      const updated = data as ChatMessage;
      setChatMessages((current) => current.map((item) => item.id === updated.id ? updated : item));
      setChatLastMessages((current) => current[activeConversation.id]?.id === updated.id ? { ...current, [activeConversation.id]: updated } : current);
      setEditingChatMessageId(null);
      setEditingChatMessageDraft("");
      showMessage(translateAppMessage(language, "تم تعديل الرسالة.", "Message edited."));
    } catch (error) {
      console.error("LIVORA chat message edit failed:", error);
      showMessage(translateAppMessage(language, "تعذر تعديل الرسالة. حاول مرة أخرى.", "Could not edit the message. Please try again."));
    } finally { setChatMessageSaving(false); }
  }

  async function deleteChatMessage(message: ChatMessage, mode: "me" | "everyone") {
    if (!piUser || !activeConversation || chatDeleting) return;
    if (mode === "everyone" && message.sender_id !== piUser.id) return;
    setChatDeleting(true);
    try {
      if (mode === "me") {
        const { error } = await supabase.from("chat_message_hidden").upsert({
          message_id: message.id, conversation_id: message.conversation_id, user_id: piUser.id
        }, { onConflict: "message_id,user_id", ignoreDuplicates: true });
        if (error) throw error;
        setHiddenChatMessageIds((current) => current.includes(message.id) ? current : [...current, message.id]);
      } else {
        const { error } = await supabase.from("messages").delete().eq("id", message.id).eq("sender_id", piUser.id);
        if (error) throw error;
        if (message.content.startsWith("LIVORA_CHAT_MEDIA::")) {
          try {
            const payload = JSON.parse(message.content.slice("LIVORA_CHAT_MEDIA::".length)) as ChatMediaPayload;
            if (payload.path) await supabase.storage.from("livora-chat-media").remove([payload.path]);
          } catch (storageError) { console.warn("LIVORA deleted message media cleanup failed:", storageError); }
        }
        setChatMessages((current) => current.filter((item) => item.id !== message.id));
        setChatMediaUrls((current) => { const next = { ...current }; delete next[message.id]; return next; });
        void loadChatConversations();
      }
      setChatDeleteTarget(null);
      showMessage(language === "ar" ? (mode === "everyone" ? "تم حذف الرسالة لدى الجميع." : "تم حذف الرسالة من محادثتك.") : (mode === "everyone" ? "Message deleted for everyone." : "Message deleted from your chat."));
    } catch (error) {
      console.error("LIVORA chat message deletion failed:", error);
      showMessage(translateAppMessage(language, "تعذر حذف الرسالة. حاول مرة أخرى.", "Could not delete the message. Please try again."));
    } finally { setChatDeleting(false); }
  }

  async function deleteSelectedChatMessages(mode: "me" | "everyone") {
    if (!piUser || !activeConversation || !selectedChatMessageIds.length || chatBulkDeleting) return;
    const selected = chatMessages.filter(message => selectedChatMessageIds.includes(message.id) && !hiddenChatMessageIds.includes(message.id));
    if (!selected.length) return;
    if (mode === "everyone" && selected.some(message => message.sender_id !== piUser.id)) {
      showMessage(translateAppMessage(language, "يمكن حذف رسائلك فقط لدى الجميع.", "You can only delete your own messages for everyone."));
      return;
    }
    setChatBulkDeleting(true);
    try {
      if (mode === "me") {
        const rows = selected.map(message => ({ message_id: message.id, conversation_id: message.conversation_id, user_id: piUser.id }));
        const { error } = await supabase.from("chat_message_hidden").upsert(rows, { onConflict: "message_id,user_id", ignoreDuplicates: true });
        if (error) throw error;
        setHiddenChatMessageIds(current => Array.from(new Set([...current, ...selected.map(message => message.id)])));
      } else {
        const { error } = await supabase.from("messages").delete().in("id", selected.map(message => message.id)).eq("conversation_id", activeConversation.id).eq("sender_id", piUser.id);
        if (error) throw error;
        const mediaPaths = selected.flatMap(message => {
          if (!message.content.startsWith("LIVORA_CHAT_MEDIA::")) return [];
          try { const payload = JSON.parse(message.content.slice("LIVORA_CHAT_MEDIA::".length)) as ChatMediaPayload; return payload.path ? [payload.path] : []; } catch { return []; }
        });
        if (mediaPaths.length) {
          const { error: storageError } = await supabase.storage.from("livora-chat-media").remove(mediaPaths);
          if (storageError) console.warn("LIVORA bulk chat media cleanup failed:", storageError);
        }
        setChatMessages(current => current.filter(message => !selectedChatMessageIds.includes(message.id)));
        setChatMediaUrls(current => { const next = { ...current }; selectedChatMessageIds.forEach(id => delete next[id]); return next; });
        void loadChatConversations();
      }
      setChatSelectionMode(false);
      setSelectedChatMessageIds([]);
      setOpenChatMessageMenuId(null);
      showMessage(language === "ar" ? `تم حذف ${selected.length} رسائل.` : `Deleted ${selected.length} messages.`);
    } catch (error) {
      console.error("LIVORA bulk chat deletion failed:", error);
      showMessage(translateAppMessage(language, "تعذر حذف الرسائل المحددة. حاول مرة أخرى.", "Could not delete selected messages. Please try again."));
    } finally { setChatBulkDeleting(false); }
  }

  async function searchChatUsers(value: string) {
    setChatSearch(value);
    if (!piUser || value.trim().length < 2) {
      setChatResults([]);
      return;
    }
    const { data, error } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url")
      .ilike("username", `%${value.trim().replace(/[%_]/g, "")}%`)
      .neq("id", piUser.id)
      .limit(8);
    if (error) {
      console.error("LIVORA user search failed:", error);
      showMessage(translateAppMessage(language, "تعذر البحث عن المستخدمين.", "Could not search users."));
      return;
    }
    setChatResults(((data || []) as ChatProfile[]).filter(profile => !blockedUserIds.includes(profile.id) && !blockedByUserIds.includes(profile.id)));
  }

  useEffect(() => {
    if (activePage !== "messages" || !activeConversation) {
      setChatUnreadDivider(null);
      setChatSelectionMode(false);
      setSelectedChatMessageIds([]);
    }
  }, [activePage, activeConversation?.id]);

  async function startChatWith(profile: ChatProfile) {
    if (!piUser) return;
    const requestId = ++chatOpenRequestRef.current;
    const isBlockedWithProfile = blockedUserIds.includes(profile.id) || blockedByUserIds.includes(profile.id);
    const [participant_1, participant_2] = [piUser.id, profile.id].sort();
    const { data: existing, error: findError } = await supabase
      .from("conversations")
      .select("id, participant_1, participant_2, updated_at")
      .eq("participant_1", participant_1)
      .eq("participant_2", participant_2)
      .maybeSingle();
    // Ignore an older open request if the user selected another conversation meanwhile.
    if (requestId !== chatOpenRequestRef.current) return;
    if (findError) {
      console.error("LIVORA conversation lookup failed:", findError);
      showMessage(translateAppMessage(language, "تعذر فتح المحادثة.", "Could not open conversation."));
      return;
    }
    let conversation = existing;
    if (!conversation && isBlockedWithProfile) {
      showMessage(translateAppMessage(language, "لا يمكن بدء محادثة جديدة بسبب إعدادات الحظر.", "A new conversation cannot be started because of blocking settings."));
      return;
    }
    if (!conversation) {
      const { data, error } = await supabase
        .from("conversations")
        .insert({ participant_1, participant_2 })
        .select("id, participant_1, participant_2, updated_at")
        .single();
      if (requestId !== chatOpenRequestRef.current) return;
      if (error) {
        console.error("LIVORA conversation create failed:", error);
        showMessage(translateAppMessage(language, "تعذر إنشاء المحادثة.", "Could not create conversation."));
        return;
      }
      conversation = data;
    }
    const selected: ChatConversation = { ...conversation, other: profile };
    chatScrollRestoreReadyRef.current = null;
    setActiveConversation(selected);
    setChatUnreadDivider(null);
    setChatSelectionMode(false);
    setSelectedChatMessageIds([]);
    setChatMediaUrls({});
    setChatResults([]);
    setChatSearch("");
    setChatMessages([]);
    setChatMessagesLoading(true);
    setReplyingToMessage(null);
    try {
      const { data: messages, error: messagesError } = await supabase
        .from("messages")
        .select("id, conversation_id, sender_id, content, created_at, read_at, edited_at, reply_to_message_id")
        .eq("conversation_id", selected.id)
        .order("created_at", { ascending: true });
      if (requestId !== chatOpenRequestRef.current) return;
      if (messagesError) {
        console.error("LIVORA chat messages load failed:", messagesError);
        showMessage(language === "ar" ? "تعذر تحميل الرسائل." : "Could not load messages.");
      } else {
        setChatMessages((messages || []) as ChatMessage[]);
        const loadedMessageIds = (messages || []).map((message: any) => message.id);
        if (loadedMessageIds.length) {
          const { data: reactions, error: reactionsError } = await supabase.from("chat_message_reactions").select("id,message_id,user_id,emoji").in("message_id", loadedMessageIds);
          if (reactionsError) console.error("LIVORA private chat reactions load failed:", reactionsError);
          else setPrivateChatReactions((reactions || []) as Array<{id:string;message_id:string;user_id:string;emoji:string}>);
        } else setPrivateChatReactions([]);
        const unreadMessages = (messages || []).filter((message: any) => message.sender_id !== piUser.id && !message.read_at);
        const unreadIds = unreadMessages.map((message: any) => message.id);
        setChatUnreadDivider(unreadMessages.length ? {
          conversationId: selected.id,
          firstMessageId: unreadMessages[0].id,
          count: unreadMessages.length,
        } : null);
        if (unreadIds.length) {
          const { error: readError } = await supabase
            .from("messages")
            .update({ read_at: new Date().toISOString() })
            .in("id", unreadIds);
          if (requestId !== chatOpenRequestRef.current) return;
          if (readError) console.error("LIVORA mark conversation messages read failed:", readError);
          else void refreshUnreadMessagesCount();
        }
      }
      await loadChatConversations();
    } finally {
      if (requestId === chatOpenRequestRef.current) setChatMessagesLoading(false);
    }
  }

  async function togglePrivateChatReaction(message: ChatMessage, emoji: string) {
    if (!piUser) return;
    const existing = privateChatReactions.find(item => item.message_id === message.id && item.user_id === piUser.id);
    if (existing?.emoji === emoji) {
      const { error } = await supabase.from("chat_message_reactions").delete().eq("id", existing.id);
      if (error) { showMessage(language === "ar" ? "تعذر إزالة التفاعل." : "Could not remove reaction."); return; }
      setPrivateChatReactions(current => current.filter(item => item.id !== existing.id));
      return;
    }
    if (existing) {
      const { error } = await supabase.from("chat_message_reactions").delete().eq("id", existing.id);
      if (error) { showMessage(language === "ar" ? "تعذر تغيير التفاعل." : "Could not change reaction."); return; }
    }
    const { data, error } = await supabase.from("chat_message_reactions").insert({ message_id: message.id, user_id: piUser.id, emoji }).select("id,message_id,user_id,emoji").single();
    if (error) { showMessage(language === "ar" ? "تعذر إضافة التفاعل." : "Could not add reaction."); return; }
    if (data) setPrivateChatReactions(current => [...current.filter(item => !(item.message_id === message.id && item.user_id === piUser.id)), data]);
  }

  function handleChatDraftChange(value: string) {
    setChatDraft(value);
    const channel = chatTypingChannelRef.current;
    if (!channel || !piUser || !activeConversation) return;
    const now = Date.now();
    const isTyping = value.trim().length > 0;
    if (!isTyping || now - lastTypingBroadcastAtRef.current >= 900) {
      lastTypingBroadcastAtRef.current = now;
      void channel.send({
        type: "broadcast",
        event: "typing",
        payload: { user_id: piUser.id, is_typing: isTyping }
      });
    }
  }

  function stopChatTypingBroadcast() {
    const channel = chatTypingChannelRef.current;
    if (channel && piUser) {
      void channel.send({
        type: "broadcast",
        event: "typing",
        payload: { user_id: piUser.id, is_typing: false }
      });
    }
  }

  function getChatReplyPreviewText(content: string) {
    if (content.startsWith("LIVORA_CHAT_MEDIA::")) {
      try {
        const payload = JSON.parse(content.slice("LIVORA_CHAT_MEDIA::".length)) as ChatMediaPayload;
        return payload.kind === "image" ? (language === "ar" ? "🖼️ صورة" : "🖼️ Image")
          : payload.kind === "video" ? (language === "ar" ? "🎬 فيديو" : "🎬 Video")
          : payload.kind === "audio" ? (language === "ar" ? "🎙️ رسالة صوتية" : "🎙️ Voice message")
          : (language === "ar" ? "📎 مرفق" : "📎 Attachment");
      } catch { return language === "ar" ? "📎 مرفق" : "📎 Attachment"; }
    }
    if (content.startsWith("LIVORA_REEL_SHARE::")) {
      try {
        const data = JSON.parse(content.slice("LIVORA_REEL_SHARE::".length));
        return data.caption || data.message || data.title || (language === "ar" ? "🎬 مقطع من LIVORA" : "🎬 Video from LIVORA");
      } catch { return language === "ar" ? "🎬 مقطع من LIVORA" : "🎬 Video from LIVORA"; }
    }
    if (/https?:\/\/[^\s]+\.(?:mp4|webm|mov)(?:\?[^\s]*)?/i.test(content)) return language === "ar" ? "🎬 مقطع فيديو" : "🎬 Video";
    return content;
  }

  function jumpToQuotedChatMessage(messageId: string) {
    const target = document.getElementById("chat-message-" + messageId);
    const list = chatListRef.current;
    if (!target || !list || !list.contains(target)) {
      showMessage(language === "ar" ? "الرسالة الأصلية لم تعد متاحة." : "The original message is no longer available.");
      return;
    }

    // Calculate the target position inside the actual scrollable chat list.
    // Avoid scrollIntoView: it can scroll an outer page/container and may animate.
    const listRect = list.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const centeredTop = list.scrollTop + targetRect.top - listRect.top - (list.clientHeight - target.offsetHeight) / 2;
    const nextTop = Math.max(0, Math.min(centeredTop, list.scrollHeight - list.clientHeight));

    // Force an immediate jump even if a global CSS rule enables smooth scrolling.
    const previousBehavior = list.style.scrollBehavior;
    list.style.scrollBehavior = "auto";
    list.scrollTop = nextTop;
    list.style.scrollBehavior = previousBehavior;

    target.classList.remove("chat-message-jump-highlight");
    void target.offsetWidth;
    target.classList.add("chat-message-jump-highlight");
  }

  async function sendChatMessage() {
    if (!piUser || !activeConversation || !chatDraft.trim() || chatSending) return;
    setChatSending(true);
    const content = chatDraft.trim();
    const { data, error } = await supabase
      .from("messages")
      .insert({ conversation_id: activeConversation.id, sender_id: piUser.id, content, reply_to_message_id: replyingToMessage?.id || null })
      .select("id, conversation_id, sender_id, content, created_at, read_at, edited_at, reply_to_message_id")
      .single();
    if (error) {
      console.error("LIVORA message send failed:", error);
      showMessage(language === "ar" ? "تعذر إرسال الرسالة." : "Could not send message.");
    } else {
      setChatMessages((current) => current.some((item) => item.id === data.id) ? current : [...current, data as ChatMessage]);
      setChatLastMessages((current) => ({ ...current, [activeConversation.id]: data as ChatMessage }));
      setChatDraft("");
      stopChatTypingBroadcast();
      setReplyingToMessage(null);
      await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", activeConversation.id);
      await loadChatConversations();
    }
    setChatSending(false);
  }

  useEffect(() => {
    if (activePage === "messages" && piUser) void loadChatConversations();
  }, [activePage, piUser?.id]);

  useEffect(() => {
    let cancelled = false;
    setHiddenChatMessageIds([]);
    if (!activeConversation || !piUser) return () => { cancelled = true; };
    void supabase.from("chat_message_hidden").select("message_id").eq("conversation_id", activeConversation.id).eq("user_id", piUser.id)
      .then(({ data, error }) => {
        if (error) { console.error("LIVORA hidden chat messages load failed:", error); return; }
        if (!cancelled) setHiddenChatMessageIds((data || []).map((item: { message_id: string }) => item.message_id));
      });
    return () => { cancelled = true; };
  }, [activeConversation?.id, piUser?.id]);

  useEffect(() => {
    let cancelled = false;
    const mediaMessages = chatMessages.filter((message) =>
      message.content.startsWith("LIVORA_CHAT_MEDIA::") || message.content.startsWith("LIVORA_REEL_SHARE::")
    );
    if (!mediaMessages.length || !activeConversation || !piUser) return;
    let nextIndex = 0;
    const worker = async () => {
      while (nextIndex < mediaMessages.length && !cancelled) {
        const message = mediaMessages[nextIndex++];
        try {
          const isReelShare = message.content.startsWith("LIVORA_REEL_SHARE::");
          let mediaPath = "";
          let mediaUrl = "";
          let posterPath = "";
          let isVideo = isReelShare;
          if (isReelShare) {
            const shared = JSON.parse(message.content.slice("LIVORA_REEL_SHARE::".length)) as { videoUrl?: string; poster_path?: string; postId?: string | number };
            mediaUrl = shared.videoUrl || "";
            posterPath = shared.poster_path || "";
            // Older shared reels may contain expired signed URLs. Refresh from the
            // original post's stored media path before trying to generate a poster.
            if (shared.postId) {
              const { data: originalPost, error: postLookupError } = await supabase
                .from("posts")
                .select("media_url")
                .eq("id", String(shared.postId))
                .maybeSingle();
              if (postLookupError) console.warn("LIVORA shared reel source lookup failed:", postLookupError);
              const sourceUrl = originalPost?.media_url || mediaUrl;
              if (sourceUrl) {
                try {
                  const parsedUrl = new URL(sourceUrl);
                  const marker = "/storage/v1/object/sign/livora-post-media/";
                  const publicMarker = "/storage/v1/object/public/livora-post-media/";
                  const markerIndex = parsedUrl.pathname.indexOf(marker);
                  const publicIndex = parsedUrl.pathname.indexOf(publicMarker);
                  const startIndex = markerIndex >= 0 ? markerIndex + marker.length : publicIndex >= 0 ? publicIndex + publicMarker.length : -1;
                  if (startIndex >= 0) {
                    const storagePath = decodeURIComponent(parsedUrl.pathname.slice(startIndex));
                    const { data: refreshed, error: refreshError } = await supabase.storage
                      .from("livora-post-media")
                      .createSignedUrl(storagePath, 604800);
                    if (refreshError) console.warn("LIVORA shared reel URL refresh failed:", refreshError);
                    else if (refreshed?.signedUrl) mediaUrl = refreshed.signedUrl;
                  } else if (originalPost?.media_url) {
                    mediaUrl = originalPost.media_url;
                  }
                } catch (urlError) {
                  console.warn("LIVORA shared reel URL could not be refreshed:", urlError);
                }
              }
            }
            if (mediaUrl && mediaUrl !== shared.videoUrl) {
              setChatMediaUrls(current => ({ ...current, [message.id]: mediaUrl }));
            }
            if (!mediaUrl) continue;
          } else {
            const payload = JSON.parse(message.content.slice("LIVORA_CHAT_MEDIA::".length)) as ChatMediaPayload;
            mediaPath = payload.path || "";
            posterPath = payload.poster_path || "";
            if (!mediaPath) continue;
            const mediaName = String(payload.name || mediaPath).toLowerCase();
            isVideo = payload.kind === "video" || String(payload.mime || "").toLowerCase().startsWith("video/") || /\.(mp4|webm|mov|m4v|ogv|mkv)(?:$|\?)/i.test(mediaName);
            mediaUrl = chatMediaUrls[message.id] || "";
            if (!mediaUrl) {
              const { data, error } = await supabase.storage.from("livora-chat-media").createSignedUrl(mediaPath, 604800);
              if (error) throw error;
              mediaUrl = data?.signedUrl || "";
              if (mediaUrl) setChatMediaUrls(current => ({ ...current, [message.id]: mediaUrl }));
            }
          }
          if (!isVideo || !mediaUrl) continue;
          let posterUrl = chatMediaUrls[message.id + ":poster"] || "";
          if (!posterPath) {
            const { data: cachedPreview, error: cacheReadError } = await supabase
              .from("chat_media_previews")
              .select("poster_path")
              .eq("message_id", message.id)
              .maybeSingle();
            if (cacheReadError) console.warn("LIVORA cached preview lookup failed:", cacheReadError);
            else posterPath = cachedPreview?.poster_path || "";
          }
          if (posterPath && !posterUrl) {
            const { data: posterData, error: posterError } = await supabase.storage.from("livora-chat-media").createSignedUrl(posterPath, 604800);
            if (posterError) console.warn("LIVORA saved chat poster URL failed:", posterError);
            else posterUrl = posterData?.signedUrl || "";
          }
          if (!posterUrl && showChatGallery && !chatPosterJobsRef.current.has(message.id)) {
            chatPosterJobsRef.current.add(message.id);
            try {
              const posterBlob = await createChatVideoPosterFromUrl(mediaUrl);
              if (posterBlob && !cancelled) {
                const safePosterPath = `${piUser.id}/${message.conversation_id}/posters/${message.id}.jpg`;
                const { error: uploadError } = await supabase.storage.from("livora-chat-media").upload(safePosterPath, posterBlob, {
                  upsert: false, contentType: "image/jpeg", cacheControl: "31536000"
                });
                if (uploadError && uploadError.message?.toLowerCase().includes("duplicate")) {
                  console.info("LIVORA chat poster already exists:", message.id);
                } else if (uploadError) {
                  console.warn("LIVORA persistent chat poster upload failed:", uploadError);
                } else {
                  const { error: insertError } = await supabase.from("chat_media_previews").insert({
                    message_id: message.id,
                    conversation_id: message.conversation_id,
                    poster_path: safePosterPath,
                    created_by: piUser.id
                  });
                  if (insertError) {
                    console.warn("LIVORA persistent chat poster index insert failed:", insertError);
                    await supabase.storage.from("livora-chat-media").remove([safePosterPath]);
                  } else {
                    posterPath = safePosterPath;
                  }
                }
                if (!posterPath) {
                  const { data: winner } = await supabase.from("chat_media_previews").select("poster_path").eq("message_id", message.id).maybeSingle();
                  posterPath = winner?.poster_path || "";
                }
                if (posterPath) {
                  const { data: savedPoster, error: signedPosterError } = await supabase.storage.from("livora-chat-media").createSignedUrl(posterPath, 604800);
                  if (!signedPosterError) posterUrl = savedPoster?.signedUrl || "";
                }
              }
            } finally {
              chatPosterJobsRef.current.delete(message.id);
            }
          }
          if (posterUrl && !cancelled) {
            setChatMediaUrls(current => ({ ...current, [message.id + ":poster"]: posterUrl }));
          }
        } catch (error) {
          console.error("LIVORA persistent chat media preview failed:", error);
        }
      }
    };
    void Promise.all(Array.from({ length: Math.min(3, mediaMessages.length) }, () => worker()));
    return () => { cancelled = true; };
  }, [chatMessages, activeConversation?.id, showChatGallery, piUser?.id]);

  useEffect(() => {
    if (!activeConversation || !piUser) return;
    const channel = supabase
      .channel(`livora-chat-${activeConversation.id}`, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (activeChatContextRef.current.conversationId !== activeConversation.id) return;
        if (payload?.user_id === piUser.id) return;
        setOtherUserTyping(Boolean(payload?.is_typing));
        if (chatTypingExpiryRef.current) clearTimeout(chatTypingExpiryRef.current);
        if (payload?.is_typing) {
          chatTypingExpiryRef.current = setTimeout(() => setOtherUserTyping(false), 2600);
        }
      })
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${activeConversation.id}`,
      }, (payload) => {
        if (activeChatContextRef.current.conversationId !== activeConversation.id) return;
        const message = payload.new as ChatMessage;
        if (message.conversation_id !== activeConversation.id) return;
        setChatMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
        setChatLastMessages((current) => ({ ...current, [message.conversation_id]: message }));
        if (message.sender_id !== piUser.id) {
          if (!(activeChatContextRef.current.page === "messages" && activeChatContextRef.current.conversationId === message.conversation_id)) {
            setChatUnreadByConversation((current) => ({ ...current, [message.conversation_id]: (current[message.conversation_id] || 0) + 1 }));
          }
          void supabase.from("messages").update({ read_at: new Date().toISOString() }).eq("id", message.id)
            .then(() => void refreshUnreadMessagesCount());
        }
      })
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${activeConversation.id}`,
      }, (payload) => {
        if (activeChatContextRef.current.conversationId !== activeConversation.id) return;
        const updatedMessage = payload.new as ChatMessage;
        if (!updatedMessage?.id || updatedMessage.conversation_id !== activeConversation.id) return;
        setChatMessages((current) => current.map((item) =>
          item.id === updatedMessage.id
            ? { ...item, ...updatedMessage, read_at: updatedMessage.read_at ?? item.read_at }
            : item
        ));
        setChatLastMessages((current) => {
          const last = current[updatedMessage.conversation_id];
          return last?.id === updatedMessage.id
            ? { ...current, [updatedMessage.conversation_id]: { ...last, read_at: updatedMessage.read_at ?? last.read_at } }
            : current;
        });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_message_reactions" }, (payload) => {
        if (activeChatContextRef.current.conversationId !== activeConversation.id) return;
        const reaction = (payload.eventType === "DELETE" ? payload.old : payload.new) as {id:string;message_id:string;user_id:string;emoji:string};
        if (!reaction?.id || !reaction.message_id) return;
        setPrivateChatReactions(current => payload.eventType === "INSERT"
          ? (current.some(item => item.id === reaction.id) ? current : [...current.filter(item => !(item.message_id === reaction.message_id && item.user_id === reaction.user_id)), reaction])
          : payload.eventType === "DELETE" ? current.filter(item => item.id !== reaction.id) : current);
      })
      .on("postgres_changes", {
        event: "DELETE",
        schema: "public",
        table: "messages",
      }, (payload) => {
        if (activeChatContextRef.current.conversationId !== activeConversation.id) return;
        // Supabase DELETE payloads expose the old primary key only by default.
        // A conversation_id filter cannot match that payload, so listen to
        // deletes globally and remove only IDs present in this open chat.
        const deletedId = (payload.old as { id?: string }).id;
        if (deletedId) {
          setChatMessages((current) => current.filter((item) => item.id !== deletedId));
          setChatMediaUrls((current) => { const next = { ...current }; delete next[deletedId]; return next; });
        }
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") chatTypingChannelRef.current = channel;
      });
    chatTypingChannelRef.current = channel;
    setOtherUserTyping(false);
    return () => {
      chatTypingChannelRef.current = null;
      if (chatTypingExpiryRef.current) clearTimeout(chatTypingExpiryRef.current);
      setOtherUserTyping(false);
      void supabase.removeChannel(channel);
    };
  }, [activeConversation?.id, piUser?.id]);

  async function deleteOwnPost(post: Post) {
    if (!piUser || post.ownerId !== piUser.id || typeof post.id !== "string") return;
    setDeleteConfirmation({
      title: language === "ar" ? "حذف المنشور؟" : "Delete post?",
      description: language === "ar" ? "سيتم حذف المنشور وجميع تعليقاته وإعجاباته والمحفوظات والإشعارات المرتبطة به. لا يمكن التراجع عن هذا الإجراء." : "This post and its comments, likes, bookmarks, and related notifications will be deleted. This action cannot be undone.",
      action: async () => {
        const { error } = await supabase.rpc("delete_livora_post", { p_post_id: post.id as string });
        if (error) {
          console.error("LIVORA post deletion failed:", error);
          showMessage(translateAppMessage(language, "تعذّر حذف المنشور. يُرجى المحاولة مرة أخرى.", "Could not delete the post. Please try again."));
          return;
        }
        // The database RPC removes the post and its related rows; remove its uploaded media separately.
        if (post.mediaUrl) {
          try {
            const mediaPath = post.mediaUrl.split("/livora-post-media/")[1]?.split("?")[0];
            if (mediaPath) {
              const decodedMediaPath = decodeURIComponent(mediaPath);
              const { error: storageError } = await supabase.storage.from("livora-post-media").remove([decodedMediaPath]);
              if (storageError) console.warn("Post row deleted, but media cleanup failed:", storageError);
            }
          } catch (storageCleanupError) {
            console.warn("Post row deleted, but media path could not be cleaned up:", storageCleanupError);
          }
        }
        setPosts((current) => current.filter((item) => item.id !== post.id));
        setCommentsByPost((current) => {
          const next = { ...current };
          delete next[String(post.id)];
          return next;
        });
        setNotifications((current) => current.filter((item) => item.postId !== post.id));
        if (activeCommentPost === post.id) setActiveCommentPost(null);
        showMessage(translateAppMessage(language, "حُذف المنشور بنجاح.", "Post deleted successfully."));
      },
    });
  }

  async function saveEditedComment(postId: string | number, comment: PostComment) {
    const content = editingCommentDraft.trim();
    if (!content || !piUser || comment.userId !== piUser.id || typeof comment.id !== "string") return;
    const { error } = await supabase.from("comments").update({ content }).eq("id", comment.id).eq("user_id", piUser.id);
    if (error) {
      console.error("LIVORA comment edit failed:", error);
      showMessage(translateAppMessage(language, "تعذّر تعديل التعليق.", "Could not edit the comment."));
      return;
    }
    const updateThread = (items: PostComment[]): PostComment[] => items.map((item) =>
      item.id === comment.id ? { ...item, text: content } : { ...item, replies: updateThread(item.replies || []) }
    );
    setCommentsByPost((current) => ({ ...current, [postId]: updateThread(current[postId] || []) }));
    setEditingCommentId(null);
    setEditingCommentDraft("");
    showMessage(translateAppMessage(language, "تم تحديث التعليق.", "Comment updated."));
  }

  async function deleteOwnComment(postId: string | number, comment: PostComment) {
    const isPostOwner = !!piUser && posts.some((post) => post.id === postId && post.ownerId === piUser.id);
    if (!piUser || (comment.userId !== piUser.id && !isPostOwner) || typeof comment.id !== "string") return;
    setDeleteConfirmation({
      title: language === "ar" ? "حذف التعليق؟" : "Delete comment?",
      description: language === "ar" ? "سيتم حذف التعليق وإعجاباته والإشعارات المرتبطة به نهائياً." : "The comment, its likes, and related notifications will be permanently deleted.",
      action: async () => {
        const { error } = await supabase.rpc("delete_livora_comment", { p_comment_id: comment.id as string });
        if (error) {
          console.error("LIVORA comment deletion failed:", error);
          showMessage(translateAppMessage(language, "تعذّر حذف التعليق. يُرجى المحاولة مرة أخرى.", "Could not delete the comment. Please try again."));
          return;
        }
        const removeFromThread = (items: PostComment[]): PostComment[] => items
          .filter((item) => item.id !== comment.id)
          .map((item) => ({ ...item, replies: removeFromThread(item.replies || []) }));
        setCommentsByPost((current) => ({
          ...current,
          [postId]: removeFromThread(current[postId] || []),
        }));
        if (!comment.parentCommentId) {
          setPosts((current) => current.map((post) =>
            post.id === postId ? { ...post, comments: Math.max(0, post.comments - 1) } : post
          ));
        }
        setNotifications((current) => current.filter((item) => item.commentId !== comment.id));
        showMessage(translateAppMessage(language, "حُذف التعليق بنجاح.", "Comment deleted successfully."));
      },
    });
  }

  async function toggleCommentPin(postId: string | number, comment: PostComment) {
    if (!piUser || typeof comment.id !== "string") return;
    const isPostOwner = posts.some((post) => post.id === postId && post.ownerId === piUser.id);
    if (!isPostOwner) return;
    const { data, error } = await supabase.rpc("toggle_livora_comment_pin", { p_comment_id: comment.id });
    if (error) {
      console.error("LIVORA comment pin failed:", error);
      showMessage(translateAppMessage(language, "تعذّر تثبيت التعليق. يُرجى المحاولة مرة أخرى.", "Could not pin the comment. Please try again."));
      return;
    }
    const pinned = !!data;
    setCommentsByPost((current) => {
      const next = (current[postId] || []).map((item) => ({ ...item, isPinned: pinned && item.id === comment.id }));
      next.sort((a, b) => Number(!!b.isPinned) - Number(!!a.isPinned));
      return { ...current, [postId]: next };
    });
    showMessage(pinned
      ? (translateAppMessage(language, "تم تثبيت التعليق.", "Comment pinned."))
      : (translateAppMessage(language, "تم إلغاء تثبيت التعليق.", "Comment unpinned.")));
  }

  async function deleteOneNotification(item: NotificationItem) {
    if (!piUser || typeof item.id !== "string") return;
    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("id", item.id)
      .eq("user_id", piUser.id);
    if (error) {
      console.error("LIVORA notification deletion failed:", error);
      showMessage(translateAppMessage(language, "تعذر حذف الإشعار.", "Could not delete notification."));
      return;
    }
    setNotifications((current) => current.filter((notification) => notification.id !== item.id));
    setSelectedNotificationIds((current) => current.filter((id) => id !== String(item.id)));
    showMessage(translateAppMessage(language, "تم حذف الإشعار.", "Notification deleted."));
  }

  function toggleNotificationSelection(items: NotificationItem[]) {
    const ids = items.map((item) => String(item.id));
    setSelectedNotificationIds((current) => ids.every((id) => current.includes(id))
      ? current.filter((id) => !ids.includes(id))
      : [...new Set([...current, ...ids])]);
  }

  function selectAllVisibleNotifications() {
    setSelectedNotificationIds(filteredNotifications.map((item) => String(item.id)));
  }

  function clearNotificationSelection() {
    setSelectedNotificationIds([]);
  }

  async function markSelectedNotificationsRead() {
    if (!piUser || !selectedNotificationIds.length) return;
    const ids = selectedNotificationIds;
    const { error } = await supabase.from("notifications").update({ is_read: true }).eq("user_id", piUser.id).in("id", ids);
    if (error) {
      console.error("Could not mark selected notifications read:", error);
      showMessage(translateAppMessage(language, "تعذّر تحديث الإشعارات المحددة.", "Could not update selected notifications."));
      return;
    }
    setNotifications((current) => current.map((item) => ids.includes(String(item.id)) ? { ...item, read: true } : item));
    setSelectedNotificationIds([]);
    showMessage(translateAppMessage(language, "تم تحديد الإشعارات كمقروءة.", "Selected notifications marked as read."));
  }

  async function deleteSelectedNotifications() {
    if (!piUser || !selectedNotificationIds.length) return;
    const ids = selectedNotificationIds;
    const { error } = await supabase.from("notifications").delete().eq("user_id", piUser.id).in("id", ids);
    if (error) {
      console.error("Could not delete selected notifications:", error);
      showMessage(translateAppMessage(language, "تعذّر حذف الإشعارات المحددة.", "Could not delete selected notifications."));
      return;
    }
    setNotifications((current) => current.filter((item) => !ids.includes(String(item.id))));
    setSelectedNotificationIds([]);
    showMessage(translateAppMessage(language, "تم حذف الإشعارات المحددة.", "Selected notifications deleted."));
  }

  async function markNotificationItemsRead(items: NotificationItem[]) {
    if (!items.length) return;
    const ids = items.map((item) => String(item.id));
    if (piUser) {
      const { error } = await supabase.from("notifications").update({ is_read: true }).eq("user_id", piUser.id).in("id", ids);
      if (error) {
        console.error("Could not mark notification group read:", error);
        showMessage(translateAppMessage(language, "تعذّر تحديد الإشعار كمقروء.", "Could not mark notification as read."));
        return;
      }
    }
    setNotifications((current) => current.map((item) => ids.includes(String(item.id)) ? { ...item, read: true } : item));
  }

  async function openNotificationGroup(items: NotificationItem[]) {
    if (!items.length) return;
    await markNotificationItemsRead(items);
    await openNotification(items[0]);
  }

  async function clearNotifications() {
    setSelectedNotificationIds([]);
    setNotifications([]);
    if (piUser) {
      const { error } = await supabase.from("notifications").delete().eq("user_id", piUser.id);
      if (error) {
        console.error("Could not clear notifications:", error);
        showMessage(translateAppMessage(language, "تعذر مسح الإشعارات من قاعدة البيانات.", "Could not clear notifications."));
        return;
      }
    }
    showMessage(translateAppMessage(language, "تم مسح الإشعارات", "Notifications cleared"));
  }

  async function openNotification(item: NotificationItem) {
    setNotifications((current) => current.map((notification) =>
      notification.id === item.id ? { ...notification, read: true } : notification
    ));
    if (piUser && typeof item.id === "string") {
      const { error } = await supabase.from("notifications").update({ is_read: true }).eq("id", item.id).eq("user_id", piUser.id);
      if (error) console.error("Could not mark notification read:", error);
    }

    if (item.type === "message") {
      setActivePage("messages");
      if (item.actorId) {
        const { data: profile, error } = await supabase
          .from("profiles")
          .select("id, username, display_name, avatar_url")
          .eq("id", item.actorId)
          .maybeSingle();
        if (!error && profile) await startChatWith(profile as ChatProfile);
      }
    } else if (item.type === "comment" || item.type === "commentLike") {
      void openComments(item.postId);
    } else if (item.type === "story_reaction") {
      setActivePage("home");
      const targetStory = stories.find((story) => story.id === item.storyId && new Date(story.expires_at).getTime() > Date.now());
      if (targetStory) setActiveStory(targetStory);
    } else if (item.type === "follow" && item.actorId) {
      const { data: profile, error } = await supabase.from("profiles").select("id, username, display_name, avatar_url").eq("id", item.actorId).maybeSingle();
      if (!error && profile) await openMemberProfile(profile as ChatProfile);
      else setActivePage("profile");
    } else if (item.type === "mention") {
      if (item.postId) void openComments(item.postId);
      else setActivePage("home");
    } else if (item.type === "live") {
      setActivePage("live");
    } else {
      setActivePage("home");
    }
  }

  async function recordPostShare(post: Post) {
    if (!piUser || typeof post.id !== "string") return;
    const { error } = await supabase.from("post_shares").insert({
      post_id: post.id,
      user_id: piUser.id,
    });
    if (error) {
      console.error("LIVORA post share tracking failed:", error);
      showMessage(language === "ar" ? "تم الإرسال لكن تعذر تحديث عداد المشاركات." : "Sent, but the share count could not be updated.");
      return;
    }
    setPosts((current) => current.map((item) => item.id === post.id
      ? { ...item, shares: (item.shares || 0) + 1 }
      : item));
  }

  async function shareReelWithFriends() {
    if (!piUser || !shareReelPost || !selectedReelRecipients.length || sharingReelTo) return;
    setSharingReelTo("sending");
    const reelUrl = shareReelPost.mediaUrl || "";
    const isTextPost = !reelUrl;
    const recipients = chatConversations.filter((conversation) => selectedReelRecipients.includes(conversation.id));
    let posterBlob: Blob | null = null;
    if (!isTextPost) {
      posterBlob = await createChatVideoPosterFromUrl(reelUrl);
    }
    let sent = 0;
    for (const conversation of recipients) {
      let posterPath: string | undefined;
      if (posterBlob) {
        const safePostId = String(shareReelPost.id).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "reel";
        const candidatePath = `${piUser.id}/${conversation.id}/posters/reel-${safePostId}-${Date.now()}-${sent}.jpg`;
        const { error: posterUploadError } = await supabase.storage.from("livora-chat-media").upload(candidatePath, posterBlob, {
          upsert: false, contentType: "image/jpeg", cacheControl: "31536000"
        });
        if (posterUploadError) console.warn("LIVORA shared reel poster upload failed:", posterUploadError);
        else posterPath = candidatePath;
      }
      const messageContent = isTextPost
        ? "LIVORA_POST_SHARE::" + JSON.stringify({
            message: reelShareMessage.trim(),
            content: shareReelPost.text.trim(),
            postId: shareReelPost.id,
            title: translateAppMessage(language, "منشور من LIVORA", "Post from LIVORA"),
          })
        : "LIVORA_REEL_SHARE::" + JSON.stringify({
            message: reelShareMessage.trim(),
            caption: shareReelPost.text.trim(),
            videoUrl: reelUrl,
            postId: shareReelPost.id,
            title: translateAppMessage(language, "مقطع من LIVORA", "Video from LIVORA"),
            ...(posterPath ? { poster_path: posterPath } : {}),
          });
      const { data: sharedMessage, error } = await supabase.from("messages").insert({
        conversation_id: conversation.id,
        sender_id: piUser.id,
        content: messageContent,
      }).select("id").single();
      if (error) {
        console.error("LIVORA reel share failed:", error);
        if (posterPath) await supabase.storage.from("livora-chat-media").remove([posterPath]);
      } else {
        sent += 1;
        if (posterPath && sharedMessage?.id) {
          const { error: previewIndexError } = await supabase.from("chat_media_previews").insert({
            message_id: sharedMessage.id,
            conversation_id: conversation.id,
            poster_path: posterPath,
            created_by: piUser.id
          });
          if (previewIndexError) console.warn("LIVORA shared reel poster index insert failed:", previewIndexError);
        }
        await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversation.id);
      }
    }
    for (let index = 0; index < sent; index += 1) {
      await recordPostShare(shareReelPost);
    }
    setSharingReelTo(null);
    if (sent) {
      showMessage(language === "ar" ? `تم إرسال المقطع إلى ${sent} من الأصدقاء 💚` : `Video sent to ${sent} friends 💚`);
      setShareReelPost(null);
      setSelectedReelRecipients([]);
      setReelShareMessage("");
      void loadChatConversations();
    } else {
      showMessage(language === "ar" ? "تعذر إرسال المقطع. حاول مرة ثانية." : "Could not send the video. Try again.");
    }
  }

  function openSharedPostInFeed(postId: string | number) {
    setReturnToChatAfterSharedPost(activePage === "messages" && !!activeConversation);
    setActivePage("home");
    window.setTimeout(() => {
      const card = document.querySelector('[data-feed-post-id="' + String(postId) + '"]');
      if (card instanceof HTMLElement) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        card.classList.add("shared-post-highlight");
        window.setTimeout(() => card.classList.remove("shared-post-highlight"), 1800);
      } else {
        showMessage(language === "ar" ? "المنشور غير متاح حالياً في آخر المنشورات." : "This post is not currently available in the feed.");
      }
    }, 260);
  }

  function openSharedReelInFeed(postId: string | number) {
    document.querySelectorAll(".chat-shared-video-player video").forEach((video) => (video as HTMLVideoElement).pause());
    setShowReelDiscovery(false);
    setFullscreenReelId(null);
    setReelZoom({ scale: 1, x: 0, y: 0 });
    pendingSelectedReelIdRef.current = String(postId);
    setActivePage("reels");
    let attempts = 0;
    const revealSelectedReel = () => {
      const reelList = document.querySelector<HTMLElement>(".reels-list");
      const card = reelList?.querySelector<HTMLElement>('[data-reel-post-id="' + String(postId) + '"]');
      if (!reelList || !card) {
        if (attempts++ < 24) { window.requestAnimationFrame(revealSelectedReel); return; }
        showMessage(language === "ar" ? "لم يتم العثور على هذا الريلز في القائمة حالياً." : "This Reel is not currently available in the feed.");
        return;
      }
      // Measure the card relative to the actual scroll container. offsetTop
      // can be relative to a nested positioned element, which sends the list
      // to the wrong Reel on mobile layouts.
      const scrollToSelectedReel = () => {
        const listRect = reelList.getBoundingClientRect();
        const cardRect = card.getBoundingClientRect();
        const targetTop = reelList.scrollTop + cardRect.top - listRect.top;
        reelList.scrollTo({ top: Math.max(0, targetTop), left: 0, behavior: "auto" });
      };
      scrollToSelectedReel();
      window.requestAnimationFrame(() => {
        scrollToSelectedReel();
        window.requestAnimationFrame(() => {
          scrollToSelectedReel();
          const video = card.querySelector("video");
          if (video instanceof HTMLVideoElement) {
            reelList.querySelectorAll<HTMLVideoElement>(".reel-video").forEach((item) => {
              if (item !== video) item.pause();
            });
            video.muted = !reelSoundOn;
            void video.play().catch(() => undefined);
          }
        });
      });
    };
    // Wait until the Reels page has mounted and its initial-position reset is complete.
    window.setTimeout(revealSelectedReel, 360);
  }

  async function copyReelLink(post: Post) {
    const url = post.mediaUrl || window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const field = document.createElement("textarea");
        field.value = url;
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        if (!copied) throw new Error("Clipboard copy failed");
      }
      showMessage(language === "ar" ? "تم نسخ رابط الفيديو" : "Video link copied");
    } catch (error) {
      console.error("LIVORA reel link copy failed:", error);
      showMessage(language === "ar" ? "تعذر نسخ الرابط. حاول مرة ثانية." : "Could not copy the link. Try again.");
    }
  }

  return (
    <div className="app" dir={rtl ? "rtl" : "ltr"} lang={language}>
      <style>{`
        .pi-signin-button {
          min-height: 38px;
          max-width: 180px;
          padding: 0 11px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          border: 1px solid rgba(101,230,160,.35);
          border-radius: 11px;
          color: #dfffea;
          background: linear-gradient(135deg,#123d28,#0b2116);
          font: inherit;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }
        .pi-signin-button:disabled {
          opacity: .78;
          cursor: default;
        }
        .pi-signin-button > span:last-child {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .pi-signin-mark {
          width: 22px;
          height: 22px;
          flex: 0 0 22px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          color: #062316;
          background: #8af5b6;
          font-size: 16px;
          font-weight: 900;
        }
        @media(max-width:700px) {
          .pi-signin-button {
            min-height: 33px;
            max-width: 92px;
            padding: 0 6px;
            gap: 4px;
            font-size: 9px;
          }
          .pi-signin-mark { width: 19px; height: 19px; flex-basis: 19px; }
        }
        .notification-filters { display:flex; align-items:center; justify-content:space-between; gap:12px; margin:-5px 0 16px; padding:12px 14px; border:1px solid rgba(126,190,151,.12); border-radius:15px; background:rgba(10,25,17,.62); }
        .notification-filter-caption { color:#789486; font-size:10px; font-weight:900; letter-spacing:1.4px; }
        .notification-filter-tabs { display:flex; gap:6px; }
        .notification-filter-tabs button { display:flex; align-items:center; gap:7px; padding:8px 12px; border:1px solid transparent; border-radius:10px; background:transparent; color:#91aa9b; font:inherit; font-size:12px; font-weight:750; cursor:pointer; }
        .notification-filter-tabs button.active { border-color:rgba(68,222,151,.25); background:rgba(56,217,149,.12); color:#68e9ac; }
        .notification-filter-tabs b { min-width:19px; padding:2px 5px; border-radius:7px; background:rgba(255,255,255,.07); font-size:10px; text-align:center; }
        .notification-card-v2 { min-height:105px; padding:15px 17px; gap:14px; border-radius:17px; }
        .notification-avatar-wrap { position:relative; width:52px; height:52px; flex:0 0 52px; }
        .notification-avatar { width:52px; height:52px; display:block; border:1px solid rgba(130,225,169,.22); border-radius:50%; object-fit:cover; background:#173526; }
        .notification-avatar-fallback { display:grid; place-items:center; color:#bfffd8; font-size:19px; font-weight:900; }
        .notification-avatar-badge { position:absolute; right:-4px; bottom:-3px; width:23px; height:23px; display:grid; place-items:center; border:2px solid #0b1a11; border-radius:50%; background:#163c29; color:#6ce8aa; }
        .notification-avatar-badge.notification-like,.notification-avatar-badge.notification-commentLike { background:#492033; color:#ff91aa; }
        .notification-content-v2 { gap:7px; }
        .notification-copy { color:#b9cbbf; font-size:13px; line-height:1.65; overflow-wrap:anywhere; }
        .notification-copy strong { color:#f1fff6; font-size:14px; }
        .notification-content-v2 small { display:flex; align-items:center; gap:7px; margin:0; color:#7f998a; font-size:10px; }
        .notification-dot-separator { color:#4e7760; }
        .notification-post-preview { display:block; max-width:100%; padding:7px 10px; border-inline-start:2px solid rgba(72,218,145,.55); border-radius:5px 9px 9px 5px; background:rgba(255,255,255,.035); color:#91a99a!important; font-size:11px!important; line-height:1.55!important; }
        @media(max-width:520px) { .notification-card-v2 { padding:13px 11px; gap:10px; } .notification-avatar-wrap,.notification-avatar { width:44px; height:44px; } .notification-avatar-wrap { flex-basis:44px; } .notification-avatar-badge { width:21px; height:21px; } .notification-filter-caption { display:none; } .notification-filter-tabs { width:100%; } .notification-filter-tabs button { flex:1; justify-content:center; } }
        
        .notifications-reference{width:100%;max-width:760px;padding:10px 0 26px;color:#effff5;background:radial-gradient(ellipse at 50% 0%,rgba(0,116,61,.19),transparent 62%)}
        .notifications-reference-top{margin-bottom:14px}
        .notifications-reference-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 7px 14px}
        .notifications-reference-title h2{margin:0;font-size:25px;line-height:1.25;font-weight:900;letter-spacing:0;color:#f1f6f2}
        .notifications-reference-title p{margin:5px 0 0;color:#788b7f;font-size:12px}
        .notifications-reference-title p:before{display:none}
        .notifications-reference-actions{display:flex;align-items:center;gap:7px}
        .notifications-reference-actions button{min-height:38px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0 11px;border:1px solid rgba(92,213,147,.25);border-radius:12px;background:linear-gradient(145deg,rgba(12,48,29,.98),rgba(4,20,12,.98));color:#e1f7e9;font:inherit;font-size:11px;font-weight:750;cursor:pointer;box-shadow:0 0 15px rgba(24,160,91,.08),inset 0 1px rgba(255,255,255,.06)}
        .notifications-reference-actions button{width:auto;padding:0 11px}
        .notifications-reference-filters{display:flex;align-items:center;justify-content:space-between;gap:4px;overflow-x:auto;scrollbar-width:none;padding:5px;border:1px solid rgba(65,185,117,.23);border-radius:16px;background:linear-gradient(110deg,rgba(3,25,14,.97),rgba(2,15,9,.98));box-shadow:0 0 22px rgba(0,125,63,.08),inset 0 1px rgba(255,255,255,.025)}
        .notifications-reference-filters::-webkit-scrollbar{display:none}
        .notifications-reference-filters button{flex:0 0 auto;min-height:35px;display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:0 10px;border:1px solid transparent;border-radius:11px;background:transparent;color:#a3b1a8;font:inherit;font-size:10px;font-weight:750;white-space:nowrap;cursor:pointer}
        .notifications-reference-filters button.active{border-color:rgba(72,255,165,.58);background:linear-gradient(135deg,#0ba85d 0%,#087a43 54%,#075b35 100%);color:#f5fff8;box-shadow:0 0 24px rgba(25,225,126,.34),0 0 8px rgba(36,211,128,.28),inset 0 1px rgba(255,255,255,.18)}
        .notifications-reference-filters b{min-width:18px;height:18px;display:inline-grid;place-items:center;padding:0 4px;border-radius:20px;background:rgba(255,255,255,.09);font-size:10px}
        .notifications-reference-filters .notification-filter-unread-dot{width:7px;height:7px;flex:0 0 7px;border-radius:50%;background:#43ed91;box-shadow:0 0 9px rgba(67,237,145,.9);display:inline-block}
        .notifications-reference-bulk{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
        .notifications-reference-bulk button{min-height:39px;display:flex;align-items:center;justify-content:center;gap:8px;border:1px solid rgba(79,174,117,.25);border-radius:13px;background:linear-gradient(145deg,#092719,#04170d);color:#e0f4e7;font:inherit;font-size:11px;font-weight:800;cursor:pointer;box-shadow:0 0 13px rgba(0,130,66,.07),inset 0 1px rgba(255,255,255,.045)}
        .notifications-reference-bulk button:first-child{color:#e78a91}
        .notifications-reference-bulk button:disabled{opacity:.38;cursor:not-allowed}
        .notifications-reference-list{display:flex;flex-direction:column;gap:7px}
        .notifications-reference-group{display:flex;flex-direction:column;gap:7px}
        .notifications-reference-day{display:flex;align-items:center;justify-content:flex-end;gap:7px;margin:8px 7px 2px;color:#dce8df;font-size:13px;font-weight:850}
        .notifications-reference-day svg{color:#50d894}
        .notification-reference-row{min-height:65px;display:flex;flex-direction:row;direction:ltr;align-items:center;gap:9px;padding:6px 9px;border:1px solid rgba(76,178,119,.22);border-radius:15px;background:linear-gradient(110deg,#082817 0%,#04190e 52%,#031109 100%);box-shadow:0 0 18px rgba(0,125,62,.09),inset 0 1px rgba(255,255,255,.045)}
        .notification-reference-row.is-unread{border-color:rgba(66,225,145,.4);background:linear-gradient(110deg,#0a2c19,#04190e);box-shadow:0 0 18px rgba(18,185,98,.13),inset 0 1px rgba(255,255,255,.055)}
        .notification-reference-status{width:37px;flex:0 0 37px;display:flex;align-items:center;justify-content:space-between;gap:5px}
        .notification-reference-status i{width:7px;height:7px;border-radius:50%;background:#4be59e;box-shadow:0 0 11px rgba(75,229,158,.9)}
        .notification-reference-status button{width:25px;height:32px;display:grid;place-items:center;border:0;background:transparent;color:#81968a;cursor:pointer}
        .notification-reference-preview{width:74px;height:48px;flex:0 0 74px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;overflow:hidden;border:1px solid rgba(91,207,143,.34);border-radius:10px;background:linear-gradient(135deg,#174b2d,#082416);color:#a0f4c1;cursor:pointer;box-shadow:0 0 12px rgba(35,190,112,.12),inset 0 1px rgba(255,255,255,.07)}
        .notification-reference-preview{position:relative}
        .notification-reference-preview.is-unread:after{content:"";position:absolute;top:3px;right:4px;width:9px;height:9px;border:2px solid #0a2b1a;border-radius:50%;background:#43ed91;box-shadow:0 0 10px rgba(67,237,145,.95);z-index:2}
        .notification-reference-row{position:relative}
        .notification-reference-row.is-unread:after{content:"";position:absolute;top:5px;left:7px;width:7px;height:7px;border-radius:50%;background:#43ed91;box-shadow:0 0 10px rgba(67,237,145,.9);pointer-events:none}
        .notification-reference-preview small{max-width:64px;overflow:hidden;color:#afc7b7;font-size:8px;white-space:nowrap;text-overflow:ellipsis}
        .notification-reference-copy{min-width:0;flex:1;display:flex;flex-direction:column;align-items:flex-end;gap:4px;padding:4px 0;border:0;background:transparent;color:#cbd8cf;text-align:right;direction:rtl;font:inherit;font-size:12px;line-height:1.55;cursor:pointer}
        .notification-reference-copy strong{color:#edf5ef;font-weight:850}
        .notification-reference-copy small{color:#7f9386;font-size:10px}
        .notification-reference-avatar{width:48px;height:48px;flex:0 0 48px;display:grid;place-items:center;overflow:hidden;border:2px solid #55e5a0;border-radius:50%;background:#0d3522;color:#c4ffdc;font-size:18px;font-weight:900;cursor:pointer;box-shadow:0 0 13px rgba(57,224,143,.28)}
        .notification-reference-avatar img{width:100%;height:100%;object-fit:cover}
        .notification-follow-back{flex:0 0 auto;min-height:31px;padding:0 10px;border:1px solid rgba(75,225,151,.48);border-radius:10px;background:linear-gradient(135deg,rgba(35,181,105,.28),rgba(8,65,37,.58));color:#8df3b8;font:inherit;font-size:10px;font-weight:850;white-space:nowrap;cursor:pointer;box-shadow:0 0 12px rgba(39,210,126,.12)}
        .notification-follow-back:disabled{opacity:.55;cursor:wait}
        .notifications-reference-empty{padding:25px 12px;color:#7d9184;text-align:center;font-size:12px}
        @media(max-width:600px){.notifications-reference{padding:9px 0 22px}.notifications-reference-heading{align-items:flex-start;margin:0 5px 12px}.notifications-reference-title h2{font-size:23px}.notifications-reference-actions button:nth-child(2){padding:0 8px;font-size:10px}.notifications-reference-filters{justify-content:flex-start}.notification-reference-row{min-height:62px;gap:7px;padding:6px;border-radius:14px}.notification-reference-status{width:30px;flex-basis:30px}.notification-reference-preview{width:64px;flex-basis:64px;height:45px}.notification-reference-avatar{width:43px;height:43px;flex-basis:43px}.notification-reference-copy{font-size:11px}.notifications-reference-bulk button{min-height:38px;font-size:10px}}
.story-modal-backdrop { padding:18px; background:rgba(1,8,5,.82); backdrop-filter:blur(16px); -webkit-backdrop-filter:blur(16px); }
        .story-create-pro { width:min(100%,560px); max-height:min(90dvh,820px); overflow-y:auto; padding:25px; border:1px solid rgba(116,230,169,.2); border-radius:27px; background:radial-gradient(ellipse at 90% 0%,rgba(54,178,113,.13),transparent 38%),linear-gradient(155deg,#10271b 0%,#07130d 76%); box-shadow:0 35px 100px rgba(0,0,0,.7),inset 0 1px rgba(255,255,255,.05); color:#effff5; }
        .story-modal-top { display:flex; align-items:flex-start; justify-content:space-between; gap:15px; padding-bottom:20px; border-bottom:1px solid rgba(173,220,190,.1); }
        .story-modal-heading { display:flex; align-items:center; gap:13px; }
        .story-modal-mark { width:43px; height:43px; display:grid; place-items:center; border:1px solid rgba(91,225,155,.2); border-radius:14px; background:rgba(62,213,137,.1); color:#75edb0; }
        .story-modal-heading h3 { margin:5px 0 4px; font-size:clamp(22px,5vw,28px); font-weight:900; letter-spacing:-.6px; }
        .story-modal-heading p { margin:0; color:#91aa9b; font-size:12px; }
        .story-modal-close { width:40px; height:40px; display:grid; place-items:center; border:1px solid rgba(182,221,196,.12); border-radius:13px; background:rgba(255,255,255,.04); color:#d5e9dc; cursor:pointer; }
        .story-picker-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:24px 0 12px; }
        .story-picker-option { position:relative; min-height:160px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px; padding:16px; border:1px dashed rgba(100,220,157,.32); border-radius:19px; background:linear-gradient(145deg,rgba(15,52,32,.58),rgba(6,24,14,.8)); color:#79edb4; cursor:pointer; text-align:center; }
        .story-picker-option strong { color:#e9fff1; font-size:14px; }
        .story-picker-option small { color:#88a393; font-size:11px; }
        .story-picker-option input { position:absolute; inset:0; width:100%; height:100%; opacity:0; cursor:pointer; }
        .story-editor-stage { margin-top:22px; padding:12px; border:1px solid rgba(100,220,157,.2); border-radius:19px; background:rgba(1,12,7,.55); }
        .story-editor-toolbar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:3px 3px 12px; color:#eafff1; font-size:13px; }
        .story-editor-toolbar button,.story-editor-adjust button { border:1px solid rgba(100,220,157,.2); border-radius:10px; padding:8px 11px; background:rgba(60,210,130,.08); color:#8ee9b5; font:inherit; font-size:11px; cursor:pointer; }
        .story-editor-canvas { display:grid; place-items:center; width:100%; min-height:230px; max-height:420px; overflow:hidden; border-radius:13px; background:#020805; }
        .story-editor-canvas .story-upload-preview { max-height:390px; object-fit:contain; }
        .story-editor-controls { padding-top:13px; }
        .story-crop-tools { margin:0 0 13px; padding:12px; border:1px solid rgba(100,220,157,.2); border-radius:12px; background:rgba(56,217,149,.055); }
        .story-crop-tools strong { display:block; margin-bottom:9px; color:#eafff1; font-size:12px; }
        .story-crop-ratios { display:flex; gap:7px; }
        .story-crop-ratios button { flex:1; min-height:35px; border:1px solid rgba(130,190,150,.18); border-radius:8px; background:rgba(255,255,255,.035); color:#a9c2b2; font:inherit; font-size:11px; }
        .story-crop-ratios button.active { border-color:rgba(77,225,149,.5); background:rgba(56,217,149,.16); color:#8af0b8; }
        .story-crop-tools small { display:block; margin-top:8px; color:#88a393; font-size:10px; }
        .story-editor-filter-row { display:flex; gap:7px; flex-wrap:wrap; }
        .story-editor-filter-row button { flex:1; min-width:65px; padding:9px 7px; border:1px solid rgba(130,190,150,.13); border-radius:9px; background:rgba(255,255,255,.035); color:#9bb4a4; font:inherit; font-size:10px; cursor:pointer; }
        .story-editor-filter-row button.active { border-color:rgba(77,225,149,.4); background:rgba(56,217,149,.14); color:#8af0b8; }
        .story-editor-adjust { display:flex; align-items:center; justify-content:space-between; gap:14px; margin-top:12px; }
        .story-editor-adjust button { display:flex; align-items:center; gap:7px; }
        .story-editor-adjust label { display:flex; align-items:center; gap:9px; color:#9bb4a4; font-size:11px; }
        .story-editor-adjust input { width:105px; accent-color:#53d997; }
        .story-editor-sliders { display:grid; grid-template-columns:1fr; gap:10px; margin-top:14px; padding:12px; border:1px solid rgba(130,190,150,.12); border-radius:12px; background:rgba(255,255,255,.025); }
        .story-editor-sliders label { display:flex; align-items:center; justify-content:space-between; gap:12px; color:#a9c2b2; font-size:11px; }
        .story-editor-sliders input { width:58%; accent-color:#53d997; }
        .story-create-pro.is-editing { width:min(100%,680px); max-height:94dvh; padding:18px; }
        .story-create-pro.is-editing .story-editor-canvas { min-height:300px; max-height:48dvh; }
        .story-create-pro.is-editing .story-editor-canvas .story-upload-preview { max-height:46dvh; }
        @media(max-width:390px) { .story-picker-grid { gap:8px; } .story-picker-option { min-height:135px; padding:10px; } .story-editor-filter-row { gap:4px; } .story-editor-filter-row button { min-width:55px; font-size:9px; } }
        .story-upload-tabs { display:flex; gap:8px; margin:19px 0 12px; }
        .story-upload-tabs span { display:flex; align-items:center; gap:7px; padding:8px 13px; border:1px solid rgba(155,204,173,.1); border-radius:10px; color:#8fa99a; font-size:12px; font-weight:750; }
        .story-upload-tabs span.selected { border-color:rgba(79,222,151,.28); background:rgba(56,217,149,.11); color:#78edb2; }
        .story-upload-pro { position:relative; min-height:250px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; padding:18px; border:1px dashed rgba(100,220,157,.32); border-radius:21px; background:linear-gradient(145deg,rgba(15,52,32,.58),rgba(6,24,14,.8)); color:#e9fff1; text-align:center; cursor:pointer; overflow:hidden; }
        .story-upload-pro input { position:absolute; inset:0; width:100%; height:100%; opacity:0; cursor:pointer; }
        .story-upload-pro.has-media input { pointer-events:none; }
        .story-upload-icon { width:58px; height:58px; display:grid; place-items:center; border:1px solid rgba(89,226,154,.24); border-radius:18px; background:rgba(62,214,137,.12); color:#79edb4; }
        .story-upload-pro strong { font-size:16px; font-weight:850; }
        .story-upload-pro small { color:#8da99a; font-size:12px; }
        .story-file-rules { color:#799486; font-size:10px; line-height:1.8; }
        .story-upload-preview { display:block; width:100%; max-height:390px; object-fit:contain; border-radius:14px; background:#020805; }
        .story-change-media { display:block; margin:10px auto 0; border:0; background:transparent; color:#8fe6b4; font:inherit; font-size:11px; cursor:pointer; }
        .story-caption-wrap { position:relative; display:flex; flex-direction:column; gap:9px; margin-top:18px; }
        .story-caption-wrap>span { display:flex; align-items:center; gap:8px; color:#c8e1d1; font-size:11px; font-weight:850; letter-spacing:.8px; }
        .story-caption-wrap>span small { color:#789384; font-size:9px; font-weight:600; }
        .story-caption-input { width:100%; min-height:54px; box-sizing:border-box; padding:0 16px; border:1px solid rgba(133,194,155,.13); border-radius:14px; outline:none; background:rgba(2,14,8,.72); color:#effff5; font:inherit; font-size:13px; }
        .story-caption-input:focus { border-color:rgba(76,222,146,.48); box-shadow:0 0 0 3px rgba(66,217,139,.08); }
        .story-caption-count { position:absolute; inset-inline-end:12px; bottom:7px; color:#668273; font-size:9px; }
        .story-modal-footer { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-top:19px; padding-top:17px; border-top:1px solid rgba(173,220,190,.1); }
        .story-modal-footer>span { display:flex; align-items:center; gap:7px; color:#88a392; font-size:11px; }
        .story-modal-footer .primary-button { display:inline-flex; align-items:center; justify-content:center; gap:8px; min-height:48px; padding:0 20px; border-radius:13px; }
        .story-modal-footer .primary-button:disabled { opacity:.45; cursor:not-allowed; }
        .story-viewer-backdrop { position:fixed; inset:0; z-index:4000; display:flex; align-items:center; justify-content:center; padding:18px; background:rgba(0,0,0,.94); backdrop-filter:blur(14px); -webkit-backdrop-filter:blur(14px); }
        .story-viewer { position:relative; display:flex; flex-direction:column; width:min(100%,430px); height:min( min(850px, 92dvh), 850px); overflow:hidden; border:1px solid rgba(130,235,177,.18); border-radius:24px; background:#050b08; color:#f4fff7; box-shadow:0 30px 100px rgba(0,0,0,.65); }
        .story-count { display:inline-grid; place-items:center; min-width:17px; height:17px; margin-inline-start:5px; padding:0 4px; border-radius:9px; background:rgba(84,224,151,.18); color:#8df0b9; font-size:9px; font-weight:800; vertical-align:middle; }
        .story-viewer-progress { position:absolute; z-index:4; top:12px; left:14px; right:14px; display:flex; gap:4px; height:3px; overflow:hidden; }
        .story-viewer .story-viewer-progress .story-viewer-progress-segment { position:relative; display:block; flex:1 1 0; min-width:3px; height:3px; overflow:hidden; border-radius:8px; background:#fff !important; }
        .story-viewer-progress-segment i { position:absolute; inset:0 0 0 auto; display:block; width:0; height:100%; border-radius:8px; background:#54e49a; transform-origin:right center; box-shadow:0 0 6px rgba(84,228,154,.35); }
        .story-viewer-progress-segment i.is-complete { width:100%; }
        .story-viewer-progress-segment i.is-current { width:100%; animation:livoraStoryProgress 6s linear forwards; }
        .story-viewer.is-paused .story-viewer-progress-segment i.is-current { animation-play-state:paused; }
        .story-viewer-progress-segment i.is-video { transition:width .12s linear; }
        @keyframes livoraStoryProgress { from { transform:scaleX(0); } to { transform:scaleX(1); } }
        .story-options { position:relative; margin-inline-start:auto; flex:0 0 auto; }
        .story-viewer .story-options-trigger { display:grid; place-items:center; width:36px; height:36px; border:1px solid rgba(255,255,255,.22); border-radius:11px; background:rgba(15,25,19,.62); color:#fff; cursor:pointer; }
        .story-options-menu { position:absolute; top:44px; inset-inline-end:0; z-index:8; min-width:164px; padding:6px; border:1px solid rgba(255,255,255,.14); border-radius:13px; background:rgba(8,20,14,.97); box-shadow:0 12px 32px rgba(0,0,0,.4); backdrop-filter:blur(12px); }
        .story-options-menu { width:184px; }
        .story-viewer header .story-options-menu button { display:flex; align-items:center; justify-content:flex-start; gap:11px; width:100%; height:44px; min-height:44px; padding:0 12px; border:0; border-radius:9px; background:rgba(255,104,104,.07); color:#ffaaa0; text-align:start; white-space:nowrap; font-size:14px; font-weight:600; line-height:1; }
        .story-viewer header .story-options-menu button svg { flex:0 0 17px; }
        .story-viewer header .story-options-menu button:disabled { opacity:.55; cursor:wait; }
        .story-viewer header .story-options-menu button span { display:block; flex:1; white-space:nowrap; }
        .story-viewer .story-delete-spinner { width:16px; height:16px; border:2px solid rgba(255,255,255,.35); border-top-color:#fff; border-radius:50%; animation:livoraStoryProgress .8s linear infinite; }
        .story-viewer header { position:absolute; z-index:3; top:22px; left:0; right:0; display:flex; align-items:center; gap:10px; padding:14px 15px; background:linear-gradient(180deg,rgba(0,0,0,.62),transparent); }
        .story-viewer-avatar { width:38px; height:38px; flex:0 0 38px; display:grid; place-items:center; overflow:hidden; border:1.5px solid #67e6a6; border-radius:50%; background:#173b29; font-weight:800; }
        .story-viewer-avatar img { width:100%; height:100%; object-fit:cover; }
        .story-viewer-identity { min-width:0; display:flex; flex:1; flex-direction:column; gap:3px; }
        .story-viewer-identity strong { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:13px; }
        .story-viewer-identity small { color:rgba(255,255,255,.7); font-size:11px; }
        .story-viewer header button { width:36px; height:36px; display:grid; place-items:center; border:0; border-radius:50%; background:rgba(0,0,0,.3); color:white; cursor:pointer; }
        .story-viewer-image { width:100%; height:100%; min-height:0; flex:1; object-fit:contain; background:#020805; }
        .story-viewer-caption { position:absolute; right:0; bottom:0; left:0; margin:0; padding:45px 22px 28px; color:white; text-align:center; line-height:1.7; font-size:14px; background:linear-gradient(0deg,rgba(0,0,0,.78),transparent); pointer-events:none; }
        .story-viewer-nav { position:absolute; z-index:2; top:76px; bottom:70px; width:28%; border:0; background:transparent; cursor:pointer; }
        .story-viewer-nav.prev { left:0; }
        .story-viewer-nav.next { right:0; }
        @media(max-width:520px) { .story-viewer-backdrop { padding:0; background:#020805; } .story-viewer { width:100%; height:100dvh; max-height:100dvh; border:0; border-radius:0; } }
        @media(prefers-reduced-motion:reduce) { .story-viewer-progress span { animation:none; transform:scaleX(1); } }
        .story-viewer-image { object-fit:contain; background:#020805; }
        @media(max-width:520px) { .story-create-pro { padding:19px 16px; border-radius:22px; } .story-upload-pro { min-height:220px; } .story-modal-footer { align-items:stretch; flex-direction:column; } .story-modal-footer .primary-button { width:100%; } }
        .notifications-page {
          width: 100%;
          max-width: 760px;
          margin: 0 auto;
          padding: 18px 0 45px;
        }
        .notifications-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 15px;
          margin-bottom: 25px;
        }
        .notifications-heading h2 {
          margin: 8px 0 5px;
          font-size: clamp(25px, 5vw, 32px);
          font-weight: 800;
          letter-spacing: -0.5px;
        }
        .notifications-heading p {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          margin: 5px 0 0;
          color: #91a99a;
          font-size: 12px;
        }
        .notifications-heading p::before {
          content: "";
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #45dfa0;
          box-shadow: 0 0 12px rgba(69,223,160,.45);
        }
        .notification-tools {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        .notification-tools button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 42px;
          padding: 0 15px;
          border: 1px solid rgba(91,220,157,.18);
          border-radius: 13px;
          background: linear-gradient(145deg,rgba(17,39,27,.96),rgba(9,23,16,.96));
          color: #c5dfd0;
          font-family: inherit;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: .2s ease;
        }
        .notification-tools button:hover:not(:disabled) {
          background: rgba(56,217,149,.13);
          border-color: rgba(56,217,149,.5);
          color: #54e6a5;
        }
        .notification-tools button:disabled {
          opacity: .35;
          cursor: not-allowed;
        }
        .delete-confirm-backdrop {
          position: fixed;
          inset: 0;
          z-index: 5000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(2, 10, 7, .78);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          animation: deleteFadeIn .18s ease-out;
        }
        .delete-confirm-modal {
          width: min(100%, 390px);
          padding: 26px 24px 22px;
          border: 1px solid rgba(116, 224, 164, .18);
          border-radius: 22px;
          background: linear-gradient(160deg, #10251a 0%, #08130e 78%);
          box-shadow: 0 24px 90px rgba(0,0,0,.62), inset 0 1px rgba(255,255,255,.04);
          color: #effff5;
          text-align: center;
          animation: deleteModalIn .2s ease-out;
        }
        .delete-confirm-icon {
          width: 58px;
          height: 58px;
          margin: 0 auto 16px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(255, 105, 132, .24);
          border-radius: 18px;
          background: rgba(255, 88, 119, .11);
          color: #ff7895;
        }
        .delete-confirm-modal h3 {
          margin: 0 0 10px;
          font-size: 19px;
          font-weight: 800;
        }
        .delete-confirm-modal p {
          margin: 0;
          color: #a9beb1;
          font-size: 13px;
          line-height: 1.85;
        }
        .delete-confirm-actions {
          display: flex;
          gap: 10px;
          margin-top: 24px;
        }
        .delete-confirm-actions button {
          min-height: 46px;
          flex: 1;
          border-radius: 12px;
          font: inherit;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
          transition: .18s ease;
        }
        .delete-confirm-actions button:disabled { opacity: .55; cursor: wait; }
        .delete-cancel-button {
          border: 1px solid rgba(178, 207, 190, .16);
          background: rgba(255,255,255,.045);
          color: #d4e6da;
        }
        .delete-accept-button {
          border: 1px solid rgba(255, 111, 140, .24);
          background: linear-gradient(135deg, #e94e70, #c9365b);
          color: white;
          box-shadow: 0 7px 20px rgba(210, 53, 91, .2);
        }
        .delete-confirm-actions button:active { transform: scale(.98); }
        @keyframes deleteFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes deleteModalIn { from { opacity: 0; transform: translateY(10px) scale(.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @media(max-width: 480px) {
          .delete-confirm-modal { padding: 23px 18px 18px; border-radius: 19px; }
          .delete-confirm-modal h3 { font-size: 17px; }
          .delete-confirm-actions button { min-height: 44px; }
        }
        .notification-row {
          position: relative;
          display: flex;
          align-items: stretch;
          gap: 9px;
        }
        .notification-row .notification-item { flex: 1; min-width: 0; }
        .notification-delete-button {
          width: 38px;
          flex: 0 0 38px;
          display: grid;
          place-items: center;
          align-self: center;
          min-height: 38px;
          border: 1px solid rgba(255,110,140,.14);
          border-radius: 12px;
          background: rgba(255,95,125,.055);
          color: #d97890;
          cursor: pointer;
          transition: .2s ease;
        }
        .notification-delete-button:hover,
        .delete-content-button:hover {
          background: rgba(255,95,125,.16);
          border-color: rgba(255,110,140,.45);
          color: #ff8da5;
        }
        .notifications-list {
          display: flex;
          flex-direction: column;
          gap: 11px;
        }
        .notification-item {
          position: relative;
          width: 100%;
          min-height: 94px;
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 17px 18px;
          border: 1px solid rgba(140,190,160,.09);
          border-radius: 18px;
          background: linear-gradient(125deg,rgba(16,35,25,.98),rgba(8,20,14,.98));
          color: #effff5;
          text-align: start;
          cursor: pointer;
          transition: border-color .2s ease,background .2s ease,transform .2s ease,box-shadow .2s ease;
        }
        .notification-item:hover {
          transform: translateY(-2px);
          border-color: rgba(56,217,149,.35);
          background: linear-gradient(115deg,#153222,#0b1c12);
        }
        .notification-unread {
          border-color: rgba(56,217,149,.27);
          background: linear-gradient(125deg,rgba(19,49,33,.98),rgba(8,24,16,.98));
          box-shadow: inset 3px 0 0 rgba(66,228,156,.72),0 8px 24px rgba(0,0,0,.10);
        }
        .notification-read {
          opacity: .86;
        }
        .notification-read:hover {
          opacity: 1;
        }
        .notification-icon {
          width: 48px;
          height: 48px;
          flex: 0 0 48px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(75,220,157,.10);
          border-radius: 16px;
          background: linear-gradient(145deg,rgba(56,217,149,.16),rgba(56,217,149,.07));
          color: #59e5aa;
        }
        .notification-like,.notification-commentLike {
          background: rgba(255,94,133,.12);
          color: #ff7395;
        }
        .notification-comment {
          background: rgba(56,217,149,.12);
          color: #49e3a0;
        }
        .notification-content {
          min-width: 0;
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 5px;
        }
        .notification-content strong {
          color: #f3fff7;
          font-size: 14px;
          font-weight: 800;
          letter-spacing: -.1px;
        }
        .notification-content > span {
          color: #b6c9bd;
          font-size: 12px;
          line-height: 1.65;
          overflow-wrap: anywhere;
        }
        .notification-content small {
          color: #789486;
          font-size: 10px;
          margin-top: 2px;
        }
        .notification-type {
          display: none;
        }
        .unread-indicator {
          width: 8px;
          height: 8px;
          flex: 0 0 8px;
          border-radius: 50%;
          background: #42e49c;
          box-shadow: 0 0 12px rgba(66,228,156,.55);
        }
        .read-check {
          flex: 0 0 auto;
          color: #587565;
          opacity: .7;
        }
        .notifications-empty {
          min-height: 300px;
          margin-top: 20px;
          border: 1px dashed rgba(91,220,157,.2);
          border-radius: 20px;
          background: rgba(9,24,16,.55);
          padding: 30px 20px;
        }
        .notifications-empty .empty-icon {
          width: 64px;
          height: 64px;
          display: grid;
          place-items: center;
          margin-bottom: 12px;
          border-radius: 20px;
          background: rgba(56,217,149,.1);
          color: #48dfa0;
        }
        .notification-count {
          position: absolute;
          top: -5px;
          right: -5px;
          min-width: 19px;
          height: 19px;
          padding: 0 5px;
          display: grid;
          place-items: center;
          border: 2px solid #07130e;
          border-radius: 20px;
          background: #42e49c;
          color: #042113;
          font-size: 10px;
          font-weight: 900;
        }
        .notification-button { position: relative; }
        .nav-notification-count {
          margin-inline-start: auto;
          min-width: 20px;
          height: 20px;
          padding: 0 5px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 20px;
          background: #38d995;
          color: #042113;
          font-size: 11px;
          font-weight: 800;
        }
        .mobile-nav-icon { position: relative; display: inline-flex; }
        .mobile-notification-dot {
          position: absolute;
          top: -3px;
          right: -5px;
          width: 8px;
          height: 8px;
          border: 1px solid #07130e;
          border-radius: 50%;
          background: #42e49c;
        }
        .mobile-message-count {
          position: absolute;
          top: -8px;
          right: -11px;
          min-width: 17px;
          height: 17px;
          padding: 0 4px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1.5px solid #07130e;
          border-radius: 20px;
          background: #ff5578;
          color: #fff;
          font-size: 9px;
          line-height: 1;
          font-style: normal;
          font-weight: 900;
          box-shadow: 0 2px 8px rgba(255,85,120,.35);
        }
        @media(max-width:600px) {
          .notifications-page { padding: 14px 0 35px; }
          .notifications-heading { align-items: flex-start; margin-bottom: 20px; }
          .notifications-heading h2 { font-size: 25px; }
          .notification-tools {
            width: 100%;
            display: grid;
            grid-template-columns: 1fr 1fr;
          }
          .notification-tools button { min-height: 40px; }
          .notifications-list { gap: 10px; }
          .notification-item {
            min-height: 82px;
            gap: 11px;
            padding: 13px 11px;
            border-radius: 15px;
          }
          .notification-icon {
            width: 43px;
            height: 43px;
            flex-basis: 43px;
            border-radius: 13px;
          }
          .notification-content strong { font-size: 13px; }
          .notification-content > span { font-size: 12px; }
        }
        @media(max-width:600px) {
          .story-modal-backdrop { position:fixed; inset:0; z-index:2500; display:block; padding:0; overflow:hidden; background:#090d10; backdrop-filter:none; -webkit-backdrop-filter:none; }
          .story-create-pro.is-editing { position:relative; display:flex; flex-direction:column; gap:0; width:100%; height:100dvh; max-height:100dvh; min-height:0; overflow:hidden; padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom); border:0; border-radius:0; background:#0b0f13; box-shadow:none; }
          .story-create-pro.is-editing .story-modal-top { flex:0 0 auto; min-height:66px; align-items:center; padding:10px 16px; border:0; background:#0b0f13; }
          .story-create-pro.is-editing .story-modal-heading { gap:10px; }
          .story-create-pro.is-editing .story-modal-mark { display:none; }
          .story-create-pro.is-editing .story-modal-heading .section-kicker { display:none; }
          .story-create-pro.is-editing .story-modal-heading h3 { margin:0; font-size:16px; letter-spacing:0; }
          .story-create-pro.is-editing .story-modal-heading p { margin-top:3px; font-size:11px; }
          .story-create-pro.is-editing .story-modal-close { width:40px; height:40px; border:0; background:transparent; }
          .story-create-pro.is-editing .story-editor-stage { display:flex; flex:1 1 auto; flex-direction:column; min-height:0; margin:0; padding:0 14px; overflow:hidden; border:0; border-radius:0; background:#0b0f13; }
          .story-create-pro.is-editing .story-editor-toolbar { flex:0 0 auto; padding:5px 2px 12px; }
          .story-create-pro.is-editing .story-editor-toolbar strong { font-size:12px; font-weight:600; color:#aeb7c0; }
          .story-create-pro.is-editing .story-editor-toolbar button { border:0; background:#252c33; color:#e7edf1; padding:9px 12px; }
          .story-create-pro.is-editing .story-editor-canvas { flex:1 1 auto; min-height:0; max-height:none; width:100%; border-radius:5px; background:#101214; }
          .story-create-pro.is-editing .story-editor-canvas .story-upload-preview { width:100%; height:100%; max-height:none; object-fit:contain; }
          .story-create-pro.is-editing .story-editor-controls { flex:0 0 auto; max-height:31dvh; overflow-y:auto; padding:12px 0 8px; scrollbar-width:none; }
          .story-create-pro.is-editing .story-crop-tools { margin-bottom:9px; padding:9px; }
          .story-create-pro.is-editing .story-editor-filter-row { display:flex; flex-wrap:nowrap; overflow-x:auto; padding-bottom:3px; }
          .story-create-pro.is-editing .story-editor-filter-row button { flex:0 0 auto; min-width:70px; font-size:11px; }
          .story-create-pro.is-editing .story-editor-adjust { flex-wrap:wrap; gap:9px; }
          .story-create-pro.is-editing .story-editor-sliders { grid-template-columns:1fr; padding:9px; }
          .story-create-pro.is-editing .story-caption-wrap { flex:0 0 auto; margin:8px 16px 0; }
          .story-create-pro.is-editing .story-caption-input { min-height:42px; }
          .story-create-pro.is-editing .story-modal-footer { flex:0 0 auto; position:relative; gap:10px; margin-top:8px; padding:10px 16px calc(12px + env(safe-area-inset-bottom)); background:#0b0f13; border-top:1px solid rgba(255,255,255,.07); }
          .story-create-pro.is-editing .story-modal-footer>span { font-size:10px; }
          .story-create-pro.is-editing .story-modal-footer .primary-button { flex:0 0 auto; min-width:112px; border-radius:28px; background:linear-gradient(135deg,#36d99a,#13a875); color:#032116; }
          .story-create-pro.is-editing .story-crop-tools small { line-height:1.5; }
        }

        @media(max-width:600px) {
          .story-create-pro.is-editing { display:flex; flex-direction:column; }
          .story-create-pro.is-editing .story-editor-stage { flex:1 1 0; min-height:0; }
          .story-create-pro.is-editing .story-editor-canvas { flex:1 1 0; min-height:0; }
          .story-create-pro.is-editing .story-editor-controls { flex:0 0 auto; max-height:18dvh; min-height:0; overflow-y:auto; padding:7px 0 2px; }
          .story-editor-dock { flex:0 0 auto; display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:6px; padding:8px 14px 4px; background:#0b0f13; }
          .story-editor-dock button { min-width:0; min-height:62px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; border:1px solid rgba(255,255,255,.06); border-radius:12px; background:#252c33; color:#e8edf1; font:inherit; cursor:pointer; }
          .story-editor-dock button span { font-size:9px; white-space:nowrap; }
          .story-create-pro.is-editing .story-editor-stage { display:flex; flex:1 1 auto; min-height:0; flex-direction:column; }
          .story-create-pro.is-editing .story-editor-canvas { position:relative; flex:1 1 auto; width:100%; min-height:0; max-height:none; touch-action:pan-y; background:#050708; }
          .story-create-pro.is-editing .story-editor-canvas .story-upload-preview { width:100%; height:100%; max-height:none; object-fit:contain; }
          .story-crop-selection { position:absolute; z-index:2; border:2px solid #48e0a1; box-shadow:0 0 0 9999px rgba(0,0,0,.55); pointer-events:none; display:flex; align-items:flex-end; justify-content:center; }
          .story-crop-selection span { background:rgba(0,0,0,.65); color:white; padding:3px 7px; font-size:10px; }
          .story-image-text-preview { position:absolute; left:8%; right:8%; top:76%; transform:translateY(-50%); text-align:center; color:white; font-weight:800; font-size:clamp(18px,5vw,30px); text-shadow:0 2px 6px #000; pointer-events:none; }
          .story-position-tools { display:grid; gap:8px; }
          .story-position-tools label { display:flex; align-items:center; gap:10px; color:#aeb8b3; font-size:11px; }
          .story-position-tools label input { flex:1; min-width:0; accent-color:#43d99b; }
          .story-position-tools>button { justify-self:start; border:1px solid rgba(63,220,153,.3); border-radius:9px; padding:6px 10px; background:#172b25; color:#78e8b5; font:inherit; font-size:11px; }
          .story-editor-dock button.active { border-color:rgba(63,220,153,.48); background:rgba(40,190,125,.17); color:#73eab2; }
          .story-text-tool-hint { padding:10px 12px; border:1px solid rgba(100,220,157,.16); border-radius:12px; color:#9bb4a4; font-size:11px; text-align:center; }
          .story-create-pro.is-editing .story-caption-wrap { margin:6px 16px 0; }
          .story-create-pro.is-editing .story-modal-footer { margin-top:5px; }
        }

        @media(max-width:600px) {
          .story-modal-backdrop { position:fixed; inset:0; z-index:2500; padding:0; overflow:hidden; background:#090d10; }
          .story-create-pro.is-editing { position:relative; display:flex; flex-direction:column; width:100%; height:100dvh; max-height:100dvh; min-height:0; padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom); gap:0; overflow:hidden; border:0; border-radius:0; background:#090d10; box-shadow:none; }
          .story-create-pro.is-editing .story-modal-top { flex:0 0 46px; min-height:46px; padding:4px 16px; border:0; background:#090d10; }
          .story-create-pro.is-editing .story-modal-heading { gap:0; }
          .story-create-pro.is-editing .story-modal-mark,.story-create-pro.is-editing .story-modal-heading .section-kicker,.story-create-pro.is-editing .story-modal-heading p { display:none; }
          .story-create-pro.is-editing .story-modal-heading h3 { margin:0; font-size:15px; }
          .story-create-pro.is-editing .story-modal-close { width:36px; height:36px; border:0; background:transparent; }
          .story-create-pro.is-editing .story-editor-stage { display:flex; flex:1 1 auto; flex-direction:column; min-height:0; margin:0; padding:0 12px; overflow:hidden; border:0; border-radius:0; background:#090d10; }
          .story-create-pro.is-editing .story-editor-toolbar { flex:0 0 34px; padding:0 2px 6px; font-size:11px; }
          .story-create-pro.is-editing .story-editor-toolbar strong { display:none; }
          .story-create-pro.is-editing .story-editor-toolbar button { border:0; background:transparent; padding:5px 8px; color:#aab5b0; }
          .story-create-pro.is-editing .story-editor-canvas { position:relative; display:flex; flex:1 1 auto; align-items:center; justify-content:center; width:100%; min-height:0; max-height:none; overflow:hidden; border-radius:3px; background:#090d10; touch-action:pan-y; }
          .story-create-pro.is-editing .story-editor-canvas .story-upload-preview { display:block; width:100%; height:100%; max-height:none; object-fit:contain; }
          .story-create-pro.is-editing .story-editor-controls { flex:0 0 auto; max-height:16dvh; min-height:0; overflow-y:auto; padding:7px 0 2px; scrollbar-width:none; }
          .story-create-pro.is-editing .story-crop-tools { margin:0; padding:9px 11px; border-radius:12px; }
          .story-create-pro.is-editing .story-crop-ratios { gap:5px; }
          .story-create-pro.is-editing .story-crop-ratios button { min-height:30px; }
          .story-create-pro.is-editing .story-editor-adjust { margin:0; }
          .story-create-pro.is-editing .story-editor-sliders { grid-template-columns:1fr; gap:6px; margin-top:7px; padding:8px; }
          .story-create-pro.is-editing .story-editor-sliders label { font-size:10px; }
          .story-editor-dock { flex:0 0 auto; display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:6px; padding:8px 12px 5px; background:#090d10; }
          .story-editor-dock button { min-width:0; min-height:58px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; border:1px solid transparent; border-radius:11px; background:#252c33; color:#e8edf1; font:inherit; cursor:pointer; }
          .story-editor-dock button span { font-size:9px; white-space:nowrap; }
          .story-editor-dock button.active { border-color:rgba(63,220,153,.48); background:rgba(40,190,125,.17); color:#73eab2; }
          .story-create-pro.is-editing .story-caption-wrap { flex:0 0 auto; margin:5px 14px 0; }
          .story-create-pro.is-editing .story-caption-input { min-height:38px; }
          .story-create-pro.is-editing .story-modal-footer { flex:0 0 auto; display:flex; flex-direction:column; gap:6px; margin-top:5px; padding:7px 14px calc(8px + env(safe-area-inset-bottom)); background:#090d10; border-top:1px solid rgba(255,255,255,.06); }
          .story-create-pro.is-editing .story-modal-footer>span { font-size:9px; }
          .story-create-pro.is-editing .story-modal-footer .primary-button { width:100%; min-height:46px; border-radius:25px; background:linear-gradient(135deg,#36d99a,#13a875); color:#032116; }
          .story-crop-selection { position:absolute; z-index:2; border:2px solid #48e0a1; box-shadow:0 0 0 9999px rgba(0,0,0,.55); pointer-events:none; display:flex; align-items:flex-end; justify-content:center; }
          .story-crop-selection span { background:rgba(0,0,0,.65); color:white; padding:3px 7px; font-size:10px; }
          .story-image-text-preview { position:absolute; left:8%; right:8%; top:76%; transform:translateY(-50%); text-align:center; color:white; font-weight:800; font-size:clamp(18px,5vw,30px); text-shadow:0 2px 6px #000; pointer-events:none; }
        }

        @media(max-width:600px) {
          .story-create-pro.is-editing { height:100dvh; max-height:100dvh; min-height:0; display:flex; flex-direction:column; padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom); gap:0; overflow:hidden; border:0; border-radius:0; background:#0b0f13; }
          .story-create-pro.is-editing .story-modal-top { flex:0 0 38px; min-height:38px; padding:2px 15px; border:0; background:#0b0f13; }
          .story-create-pro.is-editing .story-modal-heading .section-kicker,.story-create-pro.is-editing .story-modal-heading p,.story-create-pro.is-editing .story-modal-mark { display:none; }
          .story-create-pro.is-editing .story-modal-heading h3 { margin:0; font-size:15px; }
          .story-create-pro.is-editing .story-editor-stage { display:flex; flex:1 1 auto; flex-direction:column; min-height:0; margin:0; padding:0 12px; border:0; border-radius:0; background:#0b0f13; }
          .story-create-pro.is-editing .story-editor-toolbar { flex:0 0 28px; padding:0 2px 3px; font-size:11px; }
          .story-create-pro.is-editing .story-editor-toolbar strong { display:none; }
          .story-create-pro.is-editing .story-editor-canvas { position:relative; display:flex; flex:1 1 auto; align-items:center; justify-content:center; width:100%; min-height:0; max-height:none; overflow:hidden; background:#0b0f13; }
          .story-create-pro.is-editing .story-editor-canvas .story-upload-preview { width:100%; height:100%; max-height:none; object-fit:contain; }
          .story-create-pro.is-editing .story-editor-controls { flex:0 0 auto; max-height:18dvh; overflow-y:auto; padding:6px 0 2px; }
          .story-editor-dock { flex:0 0 auto; display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:6px; padding:8px 12px 5px; background:#0b0f13; }
          .story-editor-dock button { min-width:0; min-height:62px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; border:0; border-radius:11px; background:#252c33; color:#e8edf1; font:inherit; }
          .story-editor-dock button span { font-size:10px; white-space:nowrap; }
          .story-editor-dock button.active { background:rgba(40,190,125,.17); color:#73eab2; outline:1px solid rgba(63,220,153,.48); }
          .story-create-pro.is-editing .story-caption-wrap { flex:0 0 auto; margin:4px 15px 0; }
          .story-create-pro.is-editing .story-caption-input { min-height:37px; }
          .story-create-pro.is-editing .story-modal-footer { flex:0 0 auto; display:grid; grid-template-columns:1fr auto; align-items:center; gap:7px 10px; margin-top:5px; padding:6px 14px calc(8px + env(safe-area-inset-bottom)); background:#0b0f13; border-top:1px solid rgba(255,255,255,.06); }
          .story-create-pro.is-editing .story-modal-footer>span { grid-column:1 / -1; font-size:9px; }
          .story-create-pro.is-editing .story-modal-footer .primary-button { grid-column:1; grid-row:2; min-height:44px; border-radius:25px; background:linear-gradient(135deg,#36d99a,#13a875); color:#032116; }
          .story-add-media { grid-column:2; grid-row:2; width:44px; height:44px; display:grid; place-items:center; border-radius:10px; background:#252c33; color:white; position:relative; }
          .story-add-media input { position:absolute; inset:0; width:100%; height:100%; opacity:0; }
          .story-text-controls { display:grid; gap:7px; }
          .story-text-controls label { display:flex; align-items:center; justify-content:space-between; gap:10px; color:#aab8b0; font-size:11px; }
          .story-text-controls label input { width:60%; accent-color:#42d99a; }
          .story-text-colors { display:flex; gap:8px; }
          .story-text-colors button { width:25px; height:25px; border-radius:50%; border:2px solid rgba(255,255,255,.35); }
          .story-text-colors button.active { outline:2px solid #43d99b; outline-offset:2px; }
          .story-audio-picker { position:relative; display:flex; align-items:center; gap:9px; padding:12px; border:1px solid rgba(63,220,153,.3); border-radius:10px; background:rgba(39,190,125,.1); color:#80e9b6; font-size:12px; overflow:hidden; }.story-audio-picker input { position:absolute; inset:0; width:100%; height:100%; opacity:0; }.story-audio-preview { width:100%; height:34px; margin-top:10px; }.story-audio-remove { margin-top:8px; padding:7px 10px; border:1px solid rgba(255,100,100,.25); border-radius:8px; background:rgba(255,80,80,.08); color:#ffaaaa; font:inherit; font-size:11px; }.story-viewer-audio { position:absolute; z-index:5; bottom:58px; left:12px; right:12px; width:calc(100% - 24px); height:34px; }.story-audio-empty { display:flex; align-items:center; gap:10px; padding:10px; border-radius:10px; background:rgba(255,255,255,.04); color:#aab8b0; font-size:11px; }
          .story-image-text-preview { text-shadow:0 2px 7px #000; }
          .story-text-soft { text-shadow:0 2px 8px #000; }
          .story-text-cinema { text-shadow:0 3px 9px #000; letter-spacing:.08em; }
          .story-text-border { -webkit-text-stroke:1px #111; text-shadow:0 2px 6px #000; }
        }

        .video-editor-launch { margin-top:8px; border:1px solid rgba(63,220,153,.18)!important; }
        .story-advanced-editor { width:100%; display:flex; align-items:center; justify-content:center; gap:10px; margin-top:14px; padding:14px; border:1px solid rgba(63,220,153,.28); border-radius:14px; background:rgba(39,190,125,.1); color:#7ce8b5; font:inherit; font-weight:800; }
        .ve-shell { position:fixed; inset:0; z-index:7000; display:flex; flex-direction:column; overflow:hidden; background:#080d10; color:#eef8f2; direction:rtl; font-family:inherit; }
        .ve-header { flex:0 0 54px; display:flex; align-items:center; justify-content:space-between; padding:5px 14px; border-bottom:1px solid rgba(255,255,255,.07); background:#0b1114; }
        .ve-header>div { display:grid; gap:2px; text-align:right; }.ve-header small { color:#81938a; font-size:10px; }.ve-header button,.ve-transport button { display:grid; place-items:center; width:36px; height:36px; border:0; border-radius:10px; background:#202a2e; color:#e8f5ee; }
        .ve-preview-wrap { flex:1 1 auto; min-height:100px; display:flex; align-items:center; justify-content:center; padding:8px 14px; overflow:hidden; }
        .ve-preview { position:relative; width:auto; height:100%; max-width:100%; max-height:100%; min-width:110px; display:flex; align-items:center; justify-content:center; overflow:hidden; border-radius:8px; }
        .ve-preview video,.ve-preview>img:first-child { width:100%; height:100%; object-fit:contain; }.ve-empty { display:flex; flex-direction:column; align-items:center; gap:9px; color:#8da398; text-align:center; padding:18px; }.ve-empty b { color:#effff5; font-size:18px; }.ve-empty span { font-size:11px; }
        .ve-add-main,.ve-timeline-head label,.ve-actions label,.ve-panel>label { position:relative; display:inline-flex; align-items:center; gap:7px; padding:9px 12px; border:1px solid rgba(70,220,153,.25); border-radius:10px; background:#142820; color:#7ce8b5; font-size:11px; }
        .ve-add-main input,.ve-timeline-head input,.ve-actions input[type=file],.ve-panel input[type=file] { position:absolute; inset:0; width:100%; height:100%; opacity:0; }
        .ve-text-overlay { position:absolute; left:50%; top:50%; width:max-content; max-width:90%; padding:7px 10px; text-align:center; font-weight:900; line-height:1.2; white-space:pre-wrap; overflow-wrap:anywhere; text-shadow:0 2px 6px #000; pointer-events:auto; touch-action:none; z-index:3; border:1px dashed rgba(69,217,157,.8); border-radius:7px; }
        .ve-overlay-image { position:absolute; width:35%; height:auto; top:10%; left:10%; object-fit:contain; }
        .ve-transport { flex:0 0 43px; display:flex; align-items:center; gap:7px; padding:3px 12px; background:#0c1316; }.ve-transport span:first-of-type { flex:1; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; color:#9da9a5; font-size:10px; }.ve-transport span:last-of-type { color:#62dca5; font-size:10px; }
        .ve-timeline { flex:0 0 auto; max-height:25dvh; padding:9px 12px; border-top:1px solid rgba(255,255,255,.07); background:#10181b; overflow-y:auto; }.ve-timeline-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; font-size:12px; }.ve-track { display:flex; gap:7px; overflow-x:auto; padding:3px 0 8px; }.ve-track button { min-width:112px; max-width:145px; display:grid; gap:4px; padding:8px; border:1px solid #293438; border-radius:9px; background:#202a2e; color:#c9d5cf; text-align:right; }.ve-track button.selected { border-color:#43d99b; background:#153328; }.ve-track button b { max-width:120px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:10px; }.ve-track button small,.ve-track button span { color:#83a092; font-size:9px; }.ve-clip-tools { display:grid; grid-template-columns:1fr 1fr; gap:7px; }.ve-trim-card { min-width:0; display:grid; gap:7px; padding:10px; border:1px solid #2b4239; border-radius:11px; background:#14221e; }.ve-trim-card b { color:#d9e8df; font-size:11px; }.ve-trim-card strong { color:#53dda2; font-size:16px; font-variant-numeric:tabular-nums; }.ve-trim-card input[type=range],.ve-panel input[type=range] { width:100%; accent-color:#45d99d; }.ve-trim-summary { grid-column:1/-1; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:7px; padding:8px; border-radius:9px; background:#0b1512; color:#a9b9b0; font-size:10px; }.ve-clip-actions { grid-column:1/-1; display:flex; gap:6px; flex-wrap:wrap; }.ve-clip-tools button,.ve-panel button { display:inline-flex; align-items:center; justify-content:center; gap:5px; padding:8px 10px; border:1px solid #29383a; border-radius:9px; background:#202a2e; color:#d9e8df; font:inherit; font-size:10px; }.ve-position-hint { align-self:center; color:#8aa99a; font-size:10px; }
        .ve-tool-dock { flex:0 0 65px; display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:5px; padding:6px 10px; background:#080d10; }.ve-tool-dock button { min-width:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; border:1px solid transparent; border-radius:10px; background:#202a2e; color:#dce7e1; }.ve-tool-dock button svg { width:20px; height:20px; }.ve-tool-dock button span { font-size:9px; white-space:nowrap; }.ve-tool-dock button.active { border-color:#3cce91; background:#143126; color:#6de5ac; }
        .ve-panel { flex:0 0 auto; max-height:21dvh; overflow-y:auto; padding:8px 13px; background:#10181b; border-top:1px solid rgba(255,255,255,.05); display:flex; flex-direction:column; gap:8px; }.ve-panel h3 { display:flex; align-items:center; gap:7px; margin:0; font-size:12px; }.ve-panel input:not([type=range]):not([type=file]) { width:100%; padding:9px; border:1px solid #2b3c39; border-radius:9px; background:#0a1211; color:#effff5; }.ve-panel small { color:#84988e; font-size:9px; line-height:1.5; }.ve-panel audio { width:100%; height:32px; }.ve-actions { display:flex; flex-wrap:wrap; gap:6px; }.ve-actions button.active { border-color:#4bdb9e; color:#76eab5; background:#153529; }.ve-panel>label { width:100%; }.ve-panel>label input[type=file] { cursor:pointer; }
        .ve-footer .ve-download-wrap{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:5px}.ve-footer .ve-download-wrap .ve-download{flex:1 1 auto;min-width:0}.ve-download-status{flex:0 0 auto;display:inline-flex!important;align-items:center;justify-content:center;min-width:42px;height:34px;padding:0 7px;border:1px solid #44dfa0;border-radius:9px;background:#102b20;color:#65e6ae;font-size:11px;font-weight:900;white-space:nowrap;visibility:visible!important;opacity:1!important}.ve-download-status.uploading{background:#44dfa0;color:#062016}.ve-download-status.done{background:#237a55;color:#fff}
        .ve-footer { flex:0 0 auto; display:flex; gap:6px; padding:6px 9px calc(7px + env(safe-area-inset-bottom)); background:#0b1114; border-top:1px solid rgba(255,255,255,.06); }.ve-footer button { flex:1 1 0; min-width:0; display:flex; align-items:center; justify-content:center; gap:4px; min-height:35px; padding:0 5px; border:0; border-radius:9px; font:inherit; font-size:10px; font-weight:800; white-space:nowrap; }.ve-save { background:#202a2e; color:#d8e5de; }.ve-next { background:linear-gradient(120deg,#36d99a,#12a978); color:#032116; }.ve-story { background:#1c2927; color:#6ee5ac; font-size:9px; }.ve-download { background:#183c2d; color:#7cf0b5; border:1px solid rgba(70,220,153,.45)!important; font-size:10px; }.ve-download:disabled { opacity:.4; cursor:not-allowed; }.ve-toast { position:fixed; bottom:90px; left:50%; transform:translateX(-50%); z-index:2; padding:10px 14px; border-radius:12px; background:#183c2d; color:#e8fff2; font-size:11px; box-shadow:0 5px 25px #0008; }
        @media(max-width:600px){.ve-transport span:first-of-type{max-width:35vw}.ve-timeline{max-height:24dvh}.ve-panel{max-height:20dvh}.ve-preview-wrap{padding:5px 12px}.ve-tool-dock{flex-basis:64px}.ve-footer .ve-story{display:none}}
        /* LIVORA Video Studio — professional responsive refresh */
        .ve-shell{background:radial-gradient(ellipse at 50% -12%,rgba(35,177,111,.13),transparent 42%),#070d0b;color:#effaf3;font-family:inherit}
        .ve-header{flex:0 0 66px;padding:8px clamp(12px,2vw,26px);background:rgba(8,17,13,.96);border-bottom:1px solid rgba(111,224,157,.12);box-shadow:0 8px 24px #0003}
        .ve-header-icon{width:42px!important;height:42px!important;border:1px solid rgba(119,221,159,.14)!important;border-radius:14px!important;background:linear-gradient(145deg,#172a20,#101b15)!important;color:#a8efc2!important;transition:.2s}
        .ve-header-icon:active{transform:scale(.96)}
        .ve-brand{display:flex!important;align-items:center;gap:10px!important;text-align:right!important}
        .ve-brand-mark{width:38px;height:38px;display:grid;place-items:center;border:1px solid rgba(103,235,157,.28);border-radius:13px;background:linear-gradient(145deg,#1c5438,#102b1d);color:#83efb0;box-shadow:0 5px 18px #28b97822}
        .ve-brand b{display:block;color:#f1fff5;font-size:14px;font-weight:900;letter-spacing:.1px}
        .ve-brand small{display:block;margin-top:3px;color:#789888;font-size:10px}
        .ve-workspace{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:12px;padding:14px clamp(10px,2vw,24px) 18px;scrollbar-width:thin;scrollbar-color:#28533b transparent}
        .ve-stage-card{flex:1 0 auto;min-height:250px;display:flex;flex-direction:column;overflow:hidden;border:1px solid rgba(111,219,153,.15);border-radius:20px;background:linear-gradient(155deg,rgba(16,31,23,.96),rgba(8,17,12,.98));box-shadow:0 14px 36px #0003}
        .ve-stage-topline{height:38px;flex:0 0 38px;display:flex;align-items:center;justify-content:space-between;padding:0 13px;color:#9bb9a6;font-size:10px}
        .ve-stage-topline>span:first-child{display:flex;align-items:center;gap:7px}
        .ve-live-dot{width:7px;height:7px;border-radius:50%;background:#50dfa0;box-shadow:0 0 0 4px #50dfa01c}
        .ve-stage-ratio{padding:4px 8px;border:1px solid #ffffff12;border-radius:7px;background:#ffffff08;color:#b2c9b9;font-size:9px;font-weight:800}
        .ve-preview-wrap{flex:1 1 auto;min-height:170px;padding:8px 12px 12px;background:radial-gradient(ellipse at center,#18251d 0%,#0b130e 72%)}
        .ve-preview{height:100%;max-height:min(47dvh,520px);min-height:160px;border:1px solid rgba(155,231,178,.1);border-radius:12px;background:#050906!important;box-shadow:0 8px 26px #0005}
        .ve-preview video,.ve-preview>img:first-child{width:100%;height:100%;object-fit:contain}
        .ve-empty{gap:12px;padding:22px}
        .ve-empty-icon{width:58px;height:58px;display:grid;place-items:center;border:1px solid #5de3a044;border-radius:18px;background:linear-gradient(145deg,#163e2a,#10251a);color:#77e8a8}
        .ve-empty b{font-size:17px}.ve-empty>span{font-size:11px;color:#92aa9a}
        .ve-add-main,.ve-add-clip{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 15px;border:1px solid #54d99655;border-radius:12px;background:linear-gradient(145deg,#173c29,#10281b);color:#8af0b4;font-size:11px;font-weight:800;cursor:pointer}
        .ve-stage-controls{min-height:54px;display:flex;align-items:center;gap:7px;padding:7px 10px;border-top:1px solid #ffffff0c;background:#0b1510}
        .ve-stage-controls>button{width:36px;height:36px;flex:0 0 36px;display:grid;place-items:center;border:1px solid #ffffff10;border-radius:11px;background:#17251d;color:#b9d8c4}
        .ve-stage-controls>button:disabled{opacity:.35}
        .ve-stage-controls .ve-play-button{width:40px;height:40px;flex-basis:40px;border-color:#47d99366;background:linear-gradient(145deg,#1c5738,#123b27);color:#8cf2b5}
        .ve-stage-file{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
        .ve-stage-file b{overflow:hidden;color:#dceee2;font-size:10px;text-overflow:ellipsis;white-space:nowrap}
        .ve-stage-file small{color:#779484;font-size:9px}
        .ve-stage-duration{color:#70e4a3;font-size:12px;font-weight:850;font-variant-numeric:tabular-nums;white-space:nowrap}
        .ve-stage-duration small{font-size:9px}
        .ve-timeline{max-height:none;flex:0 0 auto;padding:14px;border:1px solid rgba(113,220,154,.13);border-radius:18px;background:linear-gradient(150deg,#101e16,#0a140e);overflow:visible}
        .ve-section-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
        .ve-section-heading>div{display:flex;flex-direction:column;gap:3px}
        .ve-section-heading b{color:#e9f8ee;font-size:14px;font-weight:900}
        .ve-section-heading small{color:#7e9a88;font-size:10px}
        .ve-eyebrow{color:#58d895;font-size:8px;font-weight:900;letter-spacing:1.8px}
        .ve-add-clip{position:relative;min-height:35px;padding:0 11px;font-size:10px}
        .ve-add-clip input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
        .ve-track{display:flex;gap:8px;overflow-x:auto;padding:3px 1px 10px;scrollbar-width:thin;scrollbar-color:#28533b transparent}
        .ve-track button{position:relative;min-width:130px;max-width:190px;min-height:65px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:5px;padding:10px 12px;border:1px solid #ffffff12;border-radius:13px;background:linear-gradient(145deg,#17241c,#101a14);color:#c9dbcf;text-align:right}
        .ve-track button.selected{border-color:#4bdc98;background:linear-gradient(145deg,#173d29,#10271b);box-shadow:0 0 0 2px #4bdc9815}
        .ve-clip-index{color:#62dc99;font-size:9px;font-weight:900}
        .ve-track button b{max-width:100%;font-size:10px}.ve-track button small{color:#7e9b89;font-size:9px}
        .ve-timeline-empty{min-height:48px;display:flex;align-items:center;justify-content:center;gap:9px;border:1px dashed #ffffff20;border-radius:12px;color:#829b8b;font-size:10px}
        .ve-tool-dock{grid-template-columns:repeat(7,minmax(0,1fr))}
        .ve-tool-page{position:relative!important;inset:auto!important;z-index:1!important;width:auto!important;height:auto!important;max-height:none!important;min-height:0!important;flex:0 0 auto!important;margin:0 10px 10px!important;padding:14px!important;border:1px solid #ffffff16!important;border-radius:18px!important;overflow:visible!important;overscroll-behavior:auto!important;background:linear-gradient(160deg,#102218 0%,#07110b 58%,#050a07 100%)!important;box-shadow:none!important;display:flex;flex-direction:column;gap:12px}
        .ve-tool-page-header{display:flex;align-items:center;gap:13px;min-height:56px;padding-bottom:13px;border-bottom:1px solid #ffffff14}
        .ve-tool-page-header>button{width:42px;height:42px;flex-shrink:0;display:grid;place-items:center;border:1px solid #ffffff19;border-radius:13px;background:#193324;color:#8deab4}
        .ve-tool-page-header>div{display:grid;gap:3px;flex:1}
        .ve-tool-page-header>div b{font-size:16px;color:#edfff3}
        .ve-tool-page-header>div small{font-size:10px;color:#86a995}
        .ve-page-mark{width:40px;height:40px;display:grid;place-items:center;border:1px solid #4cda9a44;border-radius:13px;background:#173b28;color:#72e9a8}
        .ve-tool-page>h3{font-size:16px;margin:2px 0 4px}
        .ve-tool-page>label{padding:13px;border:1px solid #ffffff16;border-radius:13px;background:#0c1b12}
        .ve-tool-page .ve-actions{gap:9px}
        .ve-tool-page .ve-actions button,.ve-tool-page>button{min-height:42px;padding:10px 13px;font-size:12px}
        .ve-timeline-page{position:relative!important;inset:auto!important;z-index:1!important;width:auto!important;height:auto!important;max-height:none!important;flex:0 0 auto!important;margin:0 10px 10px!important;padding:14px!important;overflow:visible!important;overscroll-behavior:auto!important;background:linear-gradient(160deg,#102218 0%,#07110b 58%,#050a07 100%)!important;border:1px solid #ffffff16!important;border-radius:18px!important;box-shadow:none!important;display:flex;flex-direction:column;gap:12px}
        .ve-timeline-page .ve-section-heading{margin-top:4px}
        .ve-timeline-page .ve-clip-tools{margin-top:8px}
        .ve-timeline-page .ve-trim-editor{width:100%}
        @media(max-width:380px){.ve-tool-dock{grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;padding-inline:6px}.ve-tool-dock button span:last-child{font-size:8px}.ve-tool-dock button{min-height:56px}}
        .ve-trim-editor{grid-column:1/-1;display:grid;gap:12px;padding:13px;border:1px solid #ffffff16;border-radius:16px;background:linear-gradient(145deg,#14291c,#0b1710)}
        .ve-trim-editor-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
        .ve-trim-editor-head>div{display:grid;gap:4px}
        .ve-trim-editor-head b{display:flex;align-items:center;gap:7px;color:#e0f8e8;font-size:13px}
        .ve-trim-editor-head small{color:#89a997;font-size:10px;line-height:1.5}
        .ve-trim-editor-head>button{flex-shrink:0;padding:7px 10px;border:1px solid #ffffff18;border-radius:9px;background:#1b3324;color:#9fe7ba;font-size:10px}
        .ve-trim-track-wrap{position:relative;padding:13px 3px 28px}
        .ve-trim-track{position:relative;height:13px;border-radius:20px;background:#33443a;box-shadow:inset 0 1px 4px #0009}
        .ve-trim-track-fill{position:absolute;top:0;bottom:0;border-radius:20px;background:linear-gradient(90deg,#2dbb7d,#5af0b0);box-shadow:0 0 12px #42dc9633}
        .ve-trim-time{position:absolute;top:20px;color:#8da99a;font-size:10px;font-variant-numeric:tabular-nums}
        .ve-trim-time.start{left:0}.ve-trim-time.end{right:0}
        .ve-trim-range-stack{position:absolute;inset:0 3px 19px;pointer-events:none}
        .ve-trim-range{position:absolute;inset:0;width:100%;height:20px;margin:0;background:transparent;appearance:none;-webkit-appearance:none;pointer-events:none;direction:ltr}
        .ve-trim-range::-webkit-slider-runnable-track{height:13px;background:transparent}
        .ve-trim-range::-moz-range-track{height:13px;background:transparent}
        .ve-trim-range::-webkit-slider-thumb{width:22px;height:22px;margin-top:-4px;border:3px solid #092015;border-radius:50%;background:#57e6a4;box-shadow:0 0 0 2px #57e6a455;appearance:none;-webkit-appearance:none;pointer-events:auto}
        .ve-trim-range::-moz-range-thumb{width:16px;height:16px;border:3px solid #092015;border-radius:50%;background:#57e6a4;box-shadow:0 0 0 2px #57e6a455;pointer-events:auto}
        .ve-trim-range-start{z-index:3}.ve-trim-range-end{z-index:2}
        .ve-trim-values{display:grid;grid-template-columns:1fr 1fr;gap:9px}
        .ve-trim-values>div{display:grid;grid-template-columns:1fr auto;align-items:center;gap:5px 8px;padding:9px 10px;border:1px solid #ffffff12;border-radius:12px;background:#09150e}
        .ve-trim-values small{color:#8da99a;font-size:10px}.ve-trim-values strong{grid-row:2;color:#59e4a1;font-size:17px;font-variant-numeric:tabular-nums}
        .ve-trim-values button{grid-column:2;grid-row:1/3;max-width:110px;line-height:1.5}
        .ve-trim-editor .ve-trim-summary{grid-column:auto;margin:0}
        @media(max-width:380px){.ve-trim-editor{padding:10px}.ve-trim-editor-head small{max-width:205px}.ve-trim-values button{max-width:88px;font-size:9px}}
        .ve-clip-tools{margin-top:10px;gap:9px}
        .ve-trim-card{gap:9px;padding:12px;border-color:#ffffff14;border-radius:14px;background:linear-gradient(145deg,#15271c,#0e1b13)}
        .ve-trim-heading{display:flex;align-items:center;justify-content:space-between;gap:8px}
        .ve-trim-heading b{display:flex;align-items:center;gap:6px;color:#cfe5d6;font-size:10px}
        .ve-trim-card strong{font-size:16px}
        .ve-trim-card button,.ve-clip-tools button{min-height:34px;border-color:#ffffff13;border-radius:10px;background:#1b2d22;color:#a9c9b4;font-size:9px}
        .ve-trim-summary{background:#09140e;border:1px solid #ffffff0c;border-radius:12px}
        .ve-timeline-section-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 0 2px}
        .ve-timeline-section-head>div{display:grid;gap:4px}.ve-timeline-section-head>div>b{font-size:15px;color:#eaf8ee}.ve-timeline-section-head>div>small{font-size:10px;color:#8da797}
        .ve-timeline-section-head .ve-add-clip{flex-shrink:0;min-height:42px;padding:10px 13px;border-radius:11px;font-size:11px}
        .ve-timeline-page .ve-track{display:flex;gap:9px;padding:5px 1px 9px;overflow-x:auto;scrollbar-width:thin}
        .ve-timeline-page .ve-track button{position:relative;display:grid;grid-template-columns:34px minmax(0,1fr) auto;align-items:center;gap:8px;min-width:210px;max-width:260px;min-height:64px;padding:10px 12px;border:1px solid #ffffff18;border-radius:13px;background:#0c1911;text-align:right}
        .ve-timeline-page .ve-track button.selected{border-color:#4cdda0;background:linear-gradient(120deg,#153b28,#102319);box-shadow:0 0 0 1px #4cdda022}
        .ve-timeline-page .ve-track button .ve-clip-index{display:grid;place-items:center;width:32px;height:32px;border-radius:9px;background:#1a3928;color:#75e5a8;font-size:11px;font-weight:800}
        .ve-timeline-page .ve-track button b{min-width:0;max-width:none;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
        .ve-timeline-page .ve-track button small{font-size:10px;color:#8da797;white-space:nowrap}
        .ve-trim-editor{gap:15px;padding:15px;background:linear-gradient(150deg,#11271a,#09150e);border-color:#4bca8c30}
        .ve-trim-kicker{display:block;margin-bottom:3px;color:#58d99b;font-size:9px;font-weight:800;letter-spacing:2px}
        .ve-trim-editor-head{align-items:flex-start}
        .ve-trim-editor-head b{font-size:15px}
        .ve-trim-editor-head small{font-size:11px;max-width:280px}
        .ve-trim-editor-head>button{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:8px 11px;font-size:10px;white-space:nowrap}
        .ve-trim-track-wrap{position:relative;min-height:58px;padding:0 3px}
        .ve-trim-track{position:absolute;left:4px;right:4px;top:7px;height:15px;border:1px solid #ffffff18;border-radius:20px;background:#27332c;box-shadow:inset 0 2px 4px #0006}
        .ve-trim-track-fill{position:absolute;top:0;bottom:0;border-radius:20px;background:linear-gradient(90deg,#36b982,#6af0b2);box-shadow:0 0 12px #43d99b44}
        .ve-trim-time{position:absolute;top:25px;color:#94b6a1;font-size:10px;font-variant-numeric:tabular-nums}
        .ve-trim-time.start{left:0}.ve-trim-time.end{right:0}
        .ve-trim-range-stack{position:absolute;left:0;right:0;top:3px;height:24px;inset-inline:0;pointer-events:none}
        .ve-trim-range{height:24px}
        .ve-trim-range::-webkit-slider-thumb{width:24px;height:24px;margin-top:-5px;border:3px solid #0b1c12;background:#63e8aa;box-shadow:0 0 0 3px #55dfa044}
        .ve-trim-range::-moz-range-thumb{width:18px;height:18px;border:3px solid #0b1c12;background:#63e8aa;box-shadow:0 0 0 3px #55dfa044}
        .ve-trim-values{gap:10px}
        .ve-trim-values>div{grid-template-columns:1fr;gap:9px;padding:12px;border-radius:13px;background:#08140d}
        .ve-trim-value-top{display:flex;align-items:center;justify-content:space-between;gap:6px}
        .ve-trim-values small{font-size:11px;color:#a4bcae}
        .ve-trim-values strong{grid-row:auto;font-size:20px}
        .ve-trim-values button{grid-column:auto;grid-row:auto;width:100%;max-width:none;min-height:38px;padding:8px 9px;font-size:10px}
        .ve-trim-summary{display:grid;grid-template-columns:1fr 1fr auto;align-items:center;gap:8px;padding:12px}
        .ve-trim-summary>div{display:grid;gap:4px}
        .ve-trim-summary>div small{color:#8fa99a;font-size:10px}
        .ve-trim-summary>div b{color:#68e4a5;font-size:15px;font-variant-numeric:tabular-nums}
        .ve-trim-summary>button{min-height:40px;padding:9px 11px;border:1px solid #3b9568;border-radius:10px;background:#17452e;color:#91efb8;font-size:10px;white-space:nowrap}
        .ve-clip-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}
        .ve-clip-actions button{min-height:42px!important;padding:10px!important;border:1px solid #ffffff15!important;border-radius:11px!important;background:#12251a!important;font-size:11px!important}
        .ve-timeline-empty{display:flex;align-items:center;gap:10px;padding:18px;border:1px dashed #ffffff20;border-radius:13px;color:#9bb5a4;font-size:12px}
        .ve-timeline-section-head>div>b{font-size:16px}
        .ve-trim-editor-head{align-items:center}
        .ve-trim-editor-head>div{display:grid;gap:6px}
        .ve-trim-editor-head small{font-size:11px;line-height:1.65}
        .ve-trim-editor-head>button{min-width:82px;justify-content:center;border:1px solid #ffffff18;border-radius:10px;background:#14271b;color:#b9d9c5}
        .ve-trim-values{grid-template-columns:1fr 1fr;gap:10px}
        .ve-trim-values>div{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:66px;padding:12px 14px;border:1px solid #ffffff12;border-radius:12px;background:#0a1710}
        .ve-trim-values>div small{font-size:11px;color:#9ab2a2}
        .ve-trim-values>div strong{font-size:19px;color:#65e3a3;font-variant-numeric:tabular-nums}
        .ve-trim-summary{grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px}
        .ve-trim-summary>div{display:flex;align-items:center;justify-content:space-between;gap:8px}
        .ve-trim-summary>button{min-height:44px;padding:10px 14px;font-size:11px}
        .ve-clip-actions{display:none!important}
        @media(max-width:420px){.ve-trim-editor-head{gap:8px}.ve-trim-editor-head small{max-width:225px}.ve-trim-values>div{min-height:60px;padding:10px}.ve-trim-values>div strong{font-size:17px}.ve-trim-summary{grid-template-columns:1fr}.ve-trim-summary>div{justify-content:space-between}.ve-trim-summary>button{width:100%}}
        @media(max-width:420px){.ve-timeline-section-head>div>b{font-size:13px}.ve-timeline-section-head .ve-add-clip{padding:9px 10px;font-size:10px}.ve-trim-editor{padding:11px}.ve-trim-editor-head small{max-width:190px}.ve-trim-values{grid-template-columns:1fr 1fr}.ve-trim-values>div{padding:9px}.ve-trim-values strong{font-size:17px}.ve-trim-summary{grid-template-columns:1fr 1fr}.ve-trim-summary>button{grid-column:1/-1;width:100%}.ve-clip-actions{grid-template-columns:1fr 1fr}}
        .ve-tool-dock{flex:0 0 auto;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px;padding:10px clamp(9px,2vw,22px);background:#09120d;border-top:1px solid #ffffff0b}
        .ve-tool-dock button{min-height:62px;gap:5px;border:1px solid #ffffff0d;border-radius:14px;background:linear-gradient(145deg,#17251c,#101a14);color:#9eb5a5;transition:transform .18s,border-color .18s,background .18s}
        .ve-tool-dock button:active{transform:scale(.97)}
        .ve-tool-icon{width:30px;height:29px;display:grid;place-items:center;color:#a9c8b4}
        .ve-tool-dock button span:last-child{font-size:9px;font-weight:750}
        .ve-tool-dock button.active{border-color:#4cda9a;background:linear-gradient(145deg,#17432d,#10291c);color:#8af0b3;box-shadow:inset 0 0 0 1px #4cda9a18,0 5px 16px #2bd17d12}
        .ve-tool-dock button.active .ve-tool-icon{color:#73e9a6}
        .ve-panel{max-height:28dvh;min-height:110px;margin:0 10px 8px;border:1px solid #ffffff13;border-radius:16px;background:linear-gradient(145deg,#122219,#0b160f);padding:13px 14px;gap:10px}
        .ve-panel h3{font-size:13px;color:#e5f6eb}.ve-panel h3 svg{color:#69e2a0}
        .ve-panel>label,.ve-actions label{border-color:#ffffff14;border-radius:11px;background:#0b1710;color:#b9d9c5}
        .ve-panel button{min-height:34px;border-radius:10px;background:#1b3023;color:#c7e3d0}
        .ve-panel button.active{border-color:#4bdc98;background:#17432d;color:#8bf0b3}
        .ve-panel input:not([type=range]):not([type=file]){border-radius:11px;padding:12px}
        .ve-panel audio{accent-color:#45d99d}
        .ve-panel.ve-tool-page{max-height:none!important;overflow:visible!important;min-height:0!important}
        .ve-audio-workspace{display:grid;gap:13px;width:100%;min-width:0}
        .ve-audio-intro{display:flex;align-items:center;gap:12px;padding:14px;border:1px solid #ffffff12;border-radius:15px;background:linear-gradient(120deg,#12291c,#0b1710)}
        .ve-audio-intro-icon,.ve-audio-source-icon{display:grid;place-items:center;flex:0 0 44px;width:44px;height:44px;border:1px solid #4bda9860;border-radius:13px;background:#17432d;color:#7ce8ae}
        .ve-audio-intro h3{margin:0 0 4px;font-size:16px;color:#effff4}.ve-audio-intro p{margin:0;color:#8eaa99;font-size:11px;line-height:1.6}
        .ve-audio-source-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}
        .ve-audio-source-card{position:relative;display:grid;justify-items:start;align-content:start;gap:7px;min-height:116px;padding:13px!important;border:1px solid #ffffff18!important;border-radius:14px!important;background:#0d1b13!important;color:#e6f5eb!important;text-align:right;overflow:hidden}
        .ve-audio-source-card b{font-size:12px}.ve-audio-source-card small{font-size:10px;color:#8da998;line-height:1.5}
        .ve-audio-source-card.ve-voice-record-card{grid-column:1/-1;grid-template-columns:48px minmax(0,1fr) auto;grid-template-rows:1fr;align-items:center;justify-items:stretch;column-gap:13px;row-gap:0;min-height:82px;padding:13px 15px!important;text-align:right}
        .ve-voice-record-card .ve-voice-mic-icon{grid-column:1;grid-row:1;width:48px;height:48px;flex-basis:48px;border-radius:15px}
        .ve-voice-record-copy{grid-column:2;grid-row:1;display:grid;gap:5px;min-width:0;align-self:center}
        .ve-voice-record-copy b{font-size:13px!important;line-height:1.45;white-space:nowrap;word-break:keep-all}
        .ve-voice-record-copy small{font-size:10px!important;line-height:1.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .ve-voice-record-action{grid-column:3;grid-row:1;display:inline-flex;align-items:center;justify-content:center;width:auto;min-width:82px;padding:9px 12px;border:1px solid #3b805b;border-radius:9px;background:#143b28;color:#83eab0;text-align:center;font-size:11px;font-weight:700;white-space:nowrap}
        .ve-voice-record-card.is-recording{border-color:#dc755b!important;background:linear-gradient(145deg,#2b1915,#17100d)!important}
        .ve-voice-record-card.is-recording .ve-voice-mic-icon{border-color:#d76b5570;background:#4b211a;color:#ff9b83}
        .ve-voice-record-card.is-recording .ve-voice-record-action{border-color:#b85b49;background:#4a211b;color:#ffad98}
        .ve-voice-recording-bars{display:flex;align-items:center;justify-content:center;gap:3px;height:22px}
        .ve-voice-recording-bars i{display:block;width:3px;border-radius:4px;background:#ff9d86;animation:ve-record-wave .65s ease-in-out infinite alternate}
        .ve-voice-recording-bars i:nth-child(1){height:9px;animation-delay:0s}.ve-voice-recording-bars i:nth-child(2){height:20px;animation-delay:.2s}.ve-voice-recording-bars i:nth-child(3){height:13px;animation-delay:.4s}
        @keyframes ve-record-wave{from{transform:scaleY(.45);opacity:.65}to{transform:scaleY(1);opacity:1}}
        @media(max-width:420px){.ve-audio-source-card.ve-voice-record-card{grid-template-columns:42px minmax(0,1fr) auto;min-height:74px;padding:10px!important;column-gap:8px}.ve-voice-record-card .ve-voice-mic-icon{width:42px;height:42px;flex-basis:42px}.ve-voice-record-copy b{font-size:12px!important}.ve-voice-record-copy small{font-size:9px!important}.ve-voice-record-action{min-width:66px;padding:8px 9px;font-size:10px}}
        .ve-audio-source-card input[type=file]{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
        .ve-audio-original-toggle{display:flex!important;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:62px;padding:12px 14px!important;border:1px solid #ffffff16!important;border-radius:13px!important;background:#102219!important}
        .ve-audio-original-toggle>span{display:flex;align-items:center;gap:10px;color:#79e7aa}
        .ve-audio-original-toggle>span>span{display:grid;gap:3px;text-align:right}.ve-audio-original-toggle b{font-size:12px;color:#e3f3e9}.ve-audio-original-toggle small{font-size:10px;color:#8ba695}
        .ve-audio-original-toggle>strong{padding:7px 10px;border:1px solid #3a805b;border-radius:9px;background:#143b28;color:#83eab0;font-size:10px;white-space:nowrap}
        .ve-audio-original-toggle.is-muted{border-color:#b77b4c55!important;background:#21170f!important}.ve-audio-original-toggle.is-muted>span{color:#e7ae78}.ve-audio-original-toggle.is-muted>strong{border-color:#91613c;background:#382416;color:#ffc28a}
        .ve-audio-track-card{display:grid;gap:10px;padding:13px;border:1px solid #ffffff16;border-radius:14px;background:#0b1710}
        .ve-audio-track-head{display:flex;align-items:center;justify-content:space-between;gap:10px}.ve-audio-track-head>div{display:grid;gap:3px}.ve-audio-track-head b{font-size:12px;color:#e8f7ed}.ve-audio-track-head small{font-size:10px;color:#8da797}
        .ve-audio-track-badge{padding:6px 9px;border-radius:8px;background:#173c2a;color:#80e9ad;font-size:10px}
        .ve-audio-track-card audio{width:100%;height:38px}
        .ve-custom-audio-player{display:flex;align-items:center;gap:11px;width:100%;min-width:0;padding:11px 12px;border:1px solid #ffffff14;border-radius:13px;background:linear-gradient(120deg,#13291d,#0b1710)}
        .ve-audio-play{display:grid!important;place-items:center;flex:0 0 40px;width:40px;height:40px;min-height:40px!important;padding:0!important;border:1px solid #4cdb9960!important;border-radius:50%!important;background:linear-gradient(145deg,#1c5839,#123b27)!important;color:#9af3bd!important}
        .ve-audio-player-main{display:grid;gap:6px;flex:1;min-width:0}
        .ve-audio-player-time{display:flex;justify-content:space-between;align-items:center;color:#8fa99a;font-size:10px;font-variant-numeric:tabular-nums}
        .ve-audio-player-time b{color:#7ce8ad;font-size:11px}
        .ve-audio-player-main input[type=range]{width:100%;height:22px;margin:0;accent-color:#4cdda0}
        .ve-audio-player-tag{flex-shrink:0;padding:6px 8px;border-radius:8px;background:#173a29;color:#7fe5ac;font-size:9px}
        .ve-audio-track-card{gap:12px}
        .ve-audio-track-card audio{display:none!important}
        .ve-audio-track-meta{display:flex;justify-content:space-between;color:#8da797;font-size:10px}.ve-audio-track-meta b{color:#74e4a6;font-variant-numeric:tabular-nums}
        .ve-audio-settings{display:grid;gap:11px;padding:14px;border:1px solid #ffffff15;border-radius:14px;background:#0c1911}
        .ve-audio-settings-title{display:grid;gap:4px;padding-bottom:9px;border-bottom:1px solid #ffffff12}.ve-audio-settings-title b{font-size:13px;color:#e7f6ec}.ve-audio-settings-title small{font-size:10px;color:#8da797}
        .ve-audio-settings>label{display:grid!important;gap:8px;width:100%;padding:0!important;border:0!important;background:transparent!important;color:#b9d4c2!important}
        .ve-audio-settings>label>span{display:flex;justify-content:space-between;gap:8px;font-size:11px}.ve-audio-settings>label b{color:#72e5a6;font-variant-numeric:tabular-nums}
        .ve-audio-settings input[type=range]{width:100%;accent-color:#45d99d}
        .ve-audio-note{margin:0;padding:10px 12px;border-radius:10px;background:#0a1710;color:#8fa999;font-size:10px;line-height:1.6}
        @media(max-width:420px){.ve-audio-source-card{min-height:108px;padding:10px!important}.ve-audio-source-card b{font-size:11px}.ve-audio-intro{padding:11px}.ve-audio-intro h3{font-size:14px}}
        .ve-audio-trim{display:grid;gap:13px;padding:15px;border:1px solid rgba(76,220,155,.28);border-radius:15px;background:linear-gradient(145deg,#10291c,#0a1710)}
        .ve-audio-trim-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:1px solid #ffffff14}
        .ve-audio-trim-heading>div{display:grid;gap:4px}.ve-audio-trim-heading>div b{font-size:15px;color:#eafff1}.ve-audio-trim-heading>div small{font-size:11px;color:#91ad9c}
        .ve-audio-trim-duration{flex-shrink:0;padding:7px 10px;border-radius:9px;background:#17452f;color:#75e9ad;font-size:14px;font-weight:800;font-variant-numeric:tabular-nums}
        .ve-audio-trim-step{display:grid;gap:8px;padding:11px;border:1px solid #ffffff12;border-radius:11px;background:#0a1710}
        .ve-audio-trim-label{display:flex;align-items:center;justify-content:space-between;gap:8px}.ve-audio-trim-label b{font-size:12px;color:#d9eee1}.ve-audio-trim-label strong{font-size:14px;color:#54dfa0;font-variant-numeric:tabular-nums}
        .ve-audio-trim-step input[type=range]{width:100%;height:28px;accent-color:#45d99d;touch-action:pan-y}
        .ve-audio-trim-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;color:#b2c8ba;font-size:11px}.ve-audio-trim-footer b{color:#68e6a7}
        .ve-audio-trim-footer button{min-height:38px!important;padding:8px 12px!important;border:1px solid #3c805e!important;background:#143d29!important;color:#8aefb8!important;font-size:11px!important}
        .ve-audio-trim+.ve-panel>label{width:100%}
        .ve-footer{flex:0 0 auto;display:flex;align-items:stretch;gap:8px;padding:9px clamp(8px,2vw,20px) calc(9px + env(safe-area-inset-bottom));background:rgba(7,15,10,.98);border-top:1px solid #ffffff12;box-shadow:0 -9px 28px #0003}
        .ve-footer button{min-height:44px;border-radius:12px;font-size:10px;font-weight:850}
        .ve-download-wrap{flex:1.1 1 0!important;gap:6px!important}
        .ve-footer .ve-download{border:1px solid #4cdb9650!important;background:linear-gradient(145deg,#17432d,#10291b);color:#8af0b3}
        .ve-download-status{min-width:42px;height:40px;border-radius:11px;background:#132b1d}
        .ve-save{border:1px solid #ffffff12!important;background:#17231b;color:#b8cbbd}
        .ve-next{background:linear-gradient(120deg,#52e5a0,#20b978);color:#042415;box-shadow:0 5px 18px #20b97825}
        .ve-footer.is-exporting{flex-wrap:wrap;gap:7px}
        .ve-download-progress-panel{flex:0 0 auto;display:grid;gap:7px;margin:0 10px 8px;padding:11px 13px;border:1px solid #45d99d35;border-radius:14px;background:linear-gradient(110deg,#10291b,#0b1911);box-shadow:0 5px 18px #0003,inset 0 1px #ffffff08}
        .ve-download-progress-head{display:flex;align-items:center;justify-content:space-between;gap:8px;color:#dff8e9;font-size:11px}
        .ve-download-progress-head>span{display:inline-flex;align-items:center;gap:8px;font-weight:850}
        .ve-download-progress-head strong{font-size:10px;color:#9bb9a7;font-weight:600;white-space:nowrap}
        .ve-download-progress-head strong b{margin-inline-start:4px;color:#75e8ac;font-size:13px;font-weight:900;font-variant-numeric:tabular-nums}
        .ve-download-progress-head>button{width:25px;height:25px;border-radius:8px;background:#ffffff0d;color:#a9cbb7;font-size:18px}
        .ve-download-progress-panel>small{color:#7fa58e;font-size:9px;text-align:right}
        .ve-download-progress-panel.done{border-color:#45d99d70;background:linear-gradient(110deg,#123c29,#0b2015)}
        .ve-download-progress-panel.error{border-color:#e08a6a70;background:linear-gradient(110deg,#382018,#1c100d)}
        .ve-download-progress-panel.error .ve-download-progress-head{color:#ffc0a7}
        .ve-export-progress{order:-1;flex:1 0 100%;display:grid;gap:6px;padding:9px 11px;border:1px solid #45d99d35;border-radius:13px;background:linear-gradient(110deg,#10291b,#0b1911);box-shadow:inset 0 1px #ffffff08}
        .ve-export-progress-head{display:flex;align-items:center;justify-content:space-between;gap:8px;color:#dff8e9;font-size:11px}
        .ve-export-progress-head>span{display:inline-flex;align-items:center;gap:7px;font-weight:800}
        .ve-export-live-dot{width:7px;height:7px;border-radius:50%;background:#4be2a0;box-shadow:0 0 0 4px #4be2a01c;animation:ve-export-pulse 1.4s ease-in-out infinite}
        .ve-export-progress-head strong{font-size:10px;color:#9bb9a7;font-weight:600;white-space:nowrap}
        .ve-export-progress-head strong b{margin-inline-start:4px;color:#75e8ac;font-size:13px;font-weight:900;font-variant-numeric:tabular-nums}
        .ve-export-progress-track{height:6px;overflow:hidden;border-radius:20px;background:#263c2e;box-shadow:inset 0 1px 2px #0008}
        .ve-export-progress-track span{display:block;height:100%;border-radius:20px;background:linear-gradient(90deg,#25b879,#63f0ad);box-shadow:0 0 12px #48e39a70;transition:width .25s linear}
        .ve-export-progress>small{color:#7fa58e;font-size:9px;text-align:left;direction:rtl}
        @keyframes ve-export-pulse{50%{opacity:.45;box-shadow:0 0 0 7px #4be2a00b}}
        .ve-next{min-width:0;flex:1.1 1 0}
        .ve-export-timer{display:none!important}

        .ve-next.is-exporting{display:flex;align-items:center;justify-content:center;gap:7px;font-size:12px;white-space:nowrap}
        .ve-export-timer{display:inline-flex;align-items:center;gap:4px;padding:4px 7px;border-radius:8px;background:#063d2b;color:#e5fff0;font-size:12px;font-weight:800;font-variant-numeric:tabular-nums;box-shadow:inset 0 0 0 1px #ffffff20}
        .ve-export-timer svg{flex-shrink:0}

        .ve-next:disabled{opacity:.4}
        .ve-story{background:#172a20;color:#82e7aa}
        .ve-toast{bottom:calc(85px + env(safe-area-inset-bottom));max-width:calc(100vw - 30px);text-align:center;border:1px solid #5cda9840;border-radius:13px;background:#143723;color:#eafff0}
        @media(min-width:800px){
          .ve-workspace{max-width:1120px;width:100%;align-self:center;padding:22px 24px 20px;gap:16px}
          .ve-stage-card{min-height:430px}
          .ve-preview{max-height:58dvh}
          .ve-preview-wrap{min-height:280px}
          .ve-timeline{padding:18px}
          .ve-tool-dock{max-width:1120px;width:100%;align-self:center;border:1px solid #ffffff10;border-radius:17px;margin-bottom:8px}
          .ve-tool-dock button{min-height:76px}
          .ve-panel{width:min(1080px,calc(100% - 40px));align-self:center;max-height:30dvh}
          .ve-footer{justify-content:center;padding-inline:calc((100vw - min(1080px,100vw - 40px))/2)}
          .ve-footer button{max-width:260px;min-width:150px}
          .ve-download-wrap{max-width:280px}
        }
        @media(max-width:600px){
          .ve-header{flex-basis:60px}
          .ve-workspace{gap:9px;padding:9px 9px 12px}
          .ve-stage-card{min-height:235px;border-radius:16px}
          .ve-preview-wrap{min-height:155px;padding:6px}
          .ve-preview{max-height:37dvh;min-height:140px}
          .ve-stage-controls{min-height:48px;padding:5px 7px;gap:5px}
          .ve-stage-controls>button{width:32px;height:32px;flex-basis:32px}
          .ve-stage-controls .ve-play-button{width:36px;height:36px;flex-basis:36px}
          .ve-timeline{padding:11px;border-radius:15px}
          .ve-tool-dock{grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;padding:8px 7px}.ve-tool-dock button{min-width:0;padding-inline:2px}.ve-tool-dock button span:last-child{font-size:clamp(7px,1.8vw,9px)}
          .ve-tool-dock button{min-height:58px;border-radius:11px}
          .ve-tool-icon{width:27px;height:26px}
          .ve-tool-dock button span:last-child{font-size:8px}
          .ve-panel{max-height:25dvh;margin:0 8px 6px;padding:11px}
          .ve-footer{gap:5px;padding:7px 7px calc(7px + env(safe-area-inset-bottom))}
          .ve-footer button{min-height:42px;padding-inline:4px;font-size:9px}
          .ve-download-status{min-width:37px;height:38px;padding-inline:5px;font-size:10px}
        }
        @media(max-width:370px){
          .ve-footer{gap:4px}.ve-footer button{font-size:8px}
          .ve-project-save{width:38px!important;height:38px!important}
          .ve-brand b{font-size:12px}
          .ve-tool-dock button span:last-child{font-size:7px}
        }
      `}
</style>

      <header className={`topbar ${activeConversation !== null ? "chat-mode-hidden" : ""}`}>
        {activePage === "profile" && !showSubAccountProfilePreview && (
          <button className="icon-button mobile-menu-button" onClick={() => changePage("settings")} aria-label={translateAppMessage(language, "الإعدادات", "Settings")} title={translateAppMessage(language, "الإعدادات", "Settings")} type="button">
            <Settings size={17}/>
          </button>
        )}

        <div className="top-actions top-actions-reordered">
          <button className="icon-button notification-button" onClick={() => changePage("notifications")} type="button" aria-label={t[3]}>
            <Bell size={20} />
            {unreadCount > 0 && <span className="notification-count">{unreadCount > 9 ? "9+" : unreadCount}</span>}
          </button>

          <div className="language-picker">
            <button className="language-picker-trigger" type="button" aria-label={language === "ar" ? "اختيار اللغة" : "Choose language"} aria-expanded={showLanguageMenu} onClick={() => setShowLanguageMenu(open => !open)}>
              <Globe size={17}/><span>{languages.find(item => item.code === language)?.name}</span><ChevronDown size={14} className={showLanguageMenu ? "language-chevron-open" : ""}/>
            </button>
            {showLanguageMenu && <>
              <button className="language-menu-dismiss" type="button" aria-label="Close language menu" onClick={() => setShowLanguageMenu(false)}/>
              <div className="language-menu" role="menu" aria-label={language === "ar" ? "اختر اللغة" : "Choose language"}>
                <div className="language-menu-heading"><Globe size={16}/><span>{translateAppMessage(language, "لغة التطبيق", "App language")}</span></div>
                {languages.map(item => <button key={item.code} type="button" role="menuitemradio" aria-checked={language === item.code} className={`language-menu-option ${language === item.code ? "active" : ""}`} onClick={() => { setLanguage(item.code); setShowLanguageMenu(false); }}><span>{item.name}</span>{language === item.code && <Check size={17}/>}</button>)}
              </div>
            </>}
          </div>

          <div style={{ position: "relative" }}>
            <button ref={accountMenuTriggerRef} className="pi-signin-button" onClick={() => piUser ? setShowAccountMenu(value => !value) : void signInWithPi()} type="button" disabled={!authReady || piLoginLoading} aria-expanded={showAccountMenu} title={piUser ? piUser.username : "Sign in with Pi"}>
              <span className="pi-signin-mark">π</span>
              <span>{!authReady ? (language === "ar" ? "تحميل..." : "Loading...") : piLoginLoading ? (language === "ar" ? "جارٍ الدخول..." : "Signing in...") : piUser ? piUser.username : language === "ar" ? "دخول Pi" : "Sign in with Pi"}</span>
              {piUser && <ChevronDown size={14}/>}
            </button>
            {showAccountMenu && piUser && createPortal(
              <>
                <button type="button" aria-label="Close account menu" onClick={() => setShowAccountMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 9997, border: 0, background: "transparent" }}/>
                <span aria-hidden="true" style={{ position: "fixed", top: "calc(env(safe-area-inset-top, 0px) + 51px)", left: 96, zIndex: 9999, width: 14, height: 14, transform: "rotate(45deg)", pointerEvents: "none", background: "linear-gradient(135deg,rgba(13,55,34,.98),rgba(5,25,15,.99))", borderTop: "1px solid rgba(105,246,165,.82)", borderLeft: "1px solid rgba(105,246,165,.82)", boxShadow: "-3px -3px 10px rgba(44,220,132,.20)" }}/>

                <div role="menu" aria-label={language === "ar" ? "الحسابات" : "Accounts"} dir={rtl ? "rtl" : "ltr"} style={{ position: "fixed", top: "calc(env(safe-area-inset-top, 0px) + 58px)", left: 18, zIndex: 9998, width: "min(400px, calc(100vw - 90px))", maxHeight: "min(330px, calc(68vh - 8px))", overflowY: "auto", boxSizing: "border-box", padding: 10, border: "1.5px solid rgba(75,235,146,.82)", borderRadius: 25, background: "radial-gradient(ellipse at 18% -8%,rgba(49,220,130,.20),transparent 42%),radial-gradient(ellipse at 100% 12%,rgba(18,112,64,.18),transparent 38%),linear-gradient(145deg,rgba(5,25,15,.985),rgba(2,12,8,.99) 72%)", boxShadow: "0 0 0 1px rgba(65,236,145,.18),0 0 12px rgba(48,220,132,.32),0 0 34px rgba(20,155,85,.22),0 24px 70px rgba(0,0,0,.72),inset 0 1px 0 rgba(205,255,220,.16),inset 0 -18px 36px rgba(0,0,0,.24)", backdropFilter: "blur(24px)" }}>
                  <div style={{ position: "absolute", pointerEvents: "none", top: 0, left: 18, width: "72%", height: 82, borderRadius: "0 0 90% 18%", background: "linear-gradient(155deg,rgba(67,231,145,.18),rgba(22,125,73,.08) 42%,transparent 76%)", filter: "blur(9px)", opacity: .9 }}/>
                  <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "row", direction: "ltr", alignItems: "center", gap: 9, padding: "0 2px 9px", borderBottom: "1px solid rgba(111,229,157,.20)" }}>
                    <button type="button" aria-label={language === "ar" ? "إغلاق" : "Close"} onClick={() => setShowAccountMenu(false)} style={{ width: 34, height: 34, flex: "0 0 34px", display: "grid", placeItems: "center", border: 0, borderRadius: 10, background: "transparent", color: "#d5f6e1", cursor: "pointer" }}><X size={21}/></button>
                    <div style={{ flex: 1, textAlign: "center", direction: rtl ? "rtl" : "ltr" }}>
                      <div style={{ color: "#f0fff5", fontSize: 16, lineHeight: 1.25, fontWeight: 950 }}>{language === "ar" ? "الحسابات" : "Accounts"}</div>
                      <div style={{ color: "#8ba998", fontSize: 10, marginTop: 3 }}>{language === "ar" ? "إدارة حساباتك على LIVORA" : "Manage your accounts on LIVORA"}</div>
                    </div>
                    <span style={{ position: "relative", isolation: "isolate", width: 38, height: 38, flex: "0 0 38px", display: "grid", placeItems: "center", borderRadius: 12, color: "#d5ffe5", background: "radial-gradient(circle at 50% 35%,rgba(112,255,174,.34),transparent 62%),linear-gradient(145deg,rgba(49,174,105,.52),rgba(8,57,33,.82))", border: "1px solid rgba(119,255,177,.68)", boxShadow: "0 0 0 1px rgba(64,235,139,.16),0 0 10px rgba(54,235,139,.38),0 0 23px rgba(31,184,101,.28),inset 0 1px 0 rgba(226,255,237,.25),inset 0 -7px 13px rgba(0,0,0,.22)" }}><span style={{ position: "absolute", zIndex: -1, inset: -7, borderRadius: 16, background: "radial-gradient(ellipse,rgba(49,226,130,.30),rgba(27,152,83,.13) 48%,transparent 74%)", filter: "blur(5px)" }}/><UserRound size={20} strokeWidth={2.1} fill="rgba(169,255,202,.30)"/></span>
                  </div>
                  <div style={{ display: "grid", gap: 6, marginTop: 9 }}>
                    {primaryPiAccount && <div role="button" tabIndex={0} aria-label={language === "ar" ? "الحساب الرئيسي" : "Primary account"} onClick={async () => {
                      if (isPrimaryPiAccountActive) return;
                      setShowAccountMenu(false); setAuthReady(false);
                      try { await activatePiAccount(primaryPiAccount.uid); }
                      catch (error) { setAuthReady(true); showMessage(error instanceof Error ? error.message : translateAppMessage(language, "تعذّر التبديل إلى الحساب الرئيسي.", "Could not switch to the primary account.")); }
                    }} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (!isPrimaryPiAccountActive) void activatePiAccount(primaryPiAccount.uid); } }} style={{ display: "flex", direction: "ltr", alignItems: "center", gap: 8, minHeight: 60, padding: "6px 8px", borderRadius: 15, border: isPrimaryPiAccountActive ? "1.5px solid rgba(84,238,153,.78)" : "1px solid rgba(151,201,169,.15)", background: isPrimaryPiAccountActive ? "linear-gradient(100deg,rgba(22,91,55,.46),rgba(11,39,24,.78))" : "linear-gradient(100deg,rgba(255,255,255,.045),rgba(255,255,255,.018))", boxShadow: isPrimaryPiAccountActive ? "0 0 22px rgba(52,219,133,.10)" : "none", cursor: isPrimaryPiAccountActive ? "default" : "pointer" }}>
                      <span style={{ width: 31, height: 31, flex: "0 0 31px", display: "grid", placeItems: "center", borderRadius: "50%", background: isPrimaryPiAccountActive ? "#45e895" : "transparent", color: "#062416", border: isPrimaryPiAccountActive ? "0" : "2px solid rgba(190,220,202,.62)" }}>{isPrimaryPiAccountActive && <Check size={19} strokeWidth={3.2}/>}</span>
                      <span style={{ width: 46, height: 46, flex: "0 0 46px", borderRadius: "50%", padding: 2, boxSizing: "border-box", border: "2px solid #58e99d", background: "#10281a", overflow: "hidden", display: "grid", placeItems: "center", color: "#b4ffd1", fontWeight: 900 }}>
                        {accountProfileMap[primaryPiAccount.userId]?.avatar_url ? <img src={accountProfileMap[primaryPiAccount.userId].avatar_url!} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }}/> : (primaryPiAccount.username || "L").slice(0,1).toUpperCase()}
                      </span>
                      <span style={{ flex: 1, minWidth: 0, textAlign: "right", direction: rtl ? "rtl" : "ltr" }}>
                        <strong style={{ display: "block", color: "#f0fff5", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis" }}>@{primaryPiAccount.username}</strong>
                        <small style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 3, color: "#9bd6b1", fontSize: 10 }}>{language === "ar" ? "الحساب الرئيسي" : "Primary account"} <span style={{ color: "#9af5bd" }}>♛</span></small>
                      </span>
                    </div>}
                    {linkedPiAccounts.map(account => <div key={account.uid} style={{ display: "flex", direction: "ltr", alignItems: "center", gap: 10, minHeight: 58, padding: "5px 8px", borderRadius: 15, border: "1px solid rgba(151,201,169,.15)", background: "linear-gradient(100deg,rgba(255,255,255,.045),rgba(255,255,255,.018))" }}>
                      <button type="button" role="menuitem" aria-label={language === "ar" ? "تبديل الحساب" : "Switch account"} onClick={async () => {
                        setShowAccountMenu(false); setAuthReady(false);
                        try {
                          if (account.uid.startsWith("sub:")) {
                            const { data: sessionResult, error: sessionRequestError } = await supabase.functions.invoke("livora-accounts", { body: { action: "session", userId: account.userId } });
                            if (sessionRequestError) throw sessionRequestError;
                            if (!sessionResult?.tokenHash) throw new Error(sessionResult?.error || "Could not start the linked account.");
                            const childClient = getPiAccountClient(account.uid);
                            const { data: childSession, error: childSessionError } = await childClient.auth.verifyOtp({ token_hash: sessionResult.tokenHash, type: "magiclink" });
                            if (childSessionError || !childSession.session) throw childSessionError || new Error("Could not establish the linked account session.");
                          }
                          await activatePiAccount(account.uid);
                        } catch (error) {
                          setAuthReady(true);
                          showMessage(error instanceof Error ? error.message : (translateAppMessage(language, "تعذّر التبديل بين الحسابات.", "Could not switch account.")));
                        }
                      }} style={{ width: 24, height: 34, flex: "0 0 24px", display: "grid", placeItems: "center", border: 0, background: "transparent", cursor: "pointer" }}><span style={{ width: 20, height: 20, borderRadius: "50%", border: account.uid === piUser.uid ? "0" : "2px solid rgba(190,220,202,.62)", background: account.uid === piUser.uid ? "#45e895" : "transparent", color: "#062416", display: "grid", placeItems: "center" }}>{account.uid === piUser.uid && <Check size={13} strokeWidth={3.2}/>}</span></button>
                      <span style={{ width: 44, height: 44, flex: "0 0 44px", borderRadius: "50%", padding: 2, boxSizing: "border-box", border: "1.5px solid rgba(130,235,170,.62)", background: "#10251a", overflow: "hidden", display: "grid", placeItems: "center", color: "#b4ffd1", fontSize: 14, fontWeight: 900 }}>
                        {accountProfileMap[account.userId]?.avatar_url ? <img src={accountProfileMap[account.userId].avatar_url!} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }}/> : (account.username || "L").slice(0,1).toUpperCase()}
                      </span>
                      <button type="button" role="menuitem" onClick={async () => {
                        setShowAccountMenu(false); setAuthReady(false);
                        try {
                          if (account.uid.startsWith("sub:")) {
                            const { data: sessionResult, error: sessionRequestError } = await supabase.functions.invoke("livora-accounts", { body: { action: "session", userId: account.userId } });
                            if (sessionRequestError) throw sessionRequestError;
                            if (!sessionResult?.tokenHash) throw new Error(sessionResult?.error || "Could not start the linked account.");
                            const childClient = getPiAccountClient(account.uid);
                            const { data: childSession, error: childSessionError } = await childClient.auth.verifyOtp({ token_hash: sessionResult.tokenHash, type: "magiclink" });
                            if (childSessionError || !childSession.session) throw childSessionError || new Error("Could not establish the linked account session.");
                          }
                          await activatePiAccount(account.uid);
                        } catch (error) {
                          setAuthReady(true);
                          showMessage(error instanceof Error ? error.message : (translateAppMessage(language, "تعذّر التبديل بين الحسابات.", "Could not switch account.")));
                        }
                      }} style={{ flex: 1, minWidth: 0, display: "block", padding: "5px 2px", border: 0, background: "transparent", color: "#f0fff5", textAlign: "start", cursor: "pointer" }}>
                        <strong style={{ display: "block", fontSize: 13, textAlign: "right", overflow: "hidden", textOverflow: "ellipsis" }}>@{account.username}</strong>
                        <small style={{ display: "block", marginTop: 3, color: "#829d8c", fontSize: 9 }}>{language === "ar" ? "حساب فرعي" : "Linked account"}</small>
                      </button>
                      {piUser.accountType !== "sub" && account.uid.startsWith("sub:") && <button type="button" aria-label={language === "ar" ? "إلغاء ربط الحساب" : "Revoke account"} disabled={revokingAccountId === account.userId} onClick={() => {
                        setShowAccountMenu(false);
                        if (window.confirm(language === "ar" ? "هل تريد إلغاء ربط الحساب @" + account.username + "؟" : "Revoke linked account @" + account.username + "?")) void revokeLinkedSubAccount(account);
                      }} style={{ width: 34, height: 38, flex: "0 0 34px", display: "grid", placeItems: "center", border: 0, borderRadius: 9, background: "transparent", color: "#d6e9dc", cursor: "pointer" }}><MoreHorizontal size={22}/></button>}
                    </div>)}
                  </div>
                  <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px solid rgba(111,229,157,.12)" }}>
                    {piUser.accountType !== "sub" && !piUser.uid.startsWith("sub:") && <button type="button" role="menuitem" onClick={() => { setShowAccountMenu(false); setShowSubAccountSetupPage(true); }} style={{ width: "100%", minHeight: 44, display: "flex", flexDirection: "row", direction: rtl ? "rtl" : "ltr", alignItems: "center", justifyContent: "center", gap: 9, textAlign: "center", padding: "7px 12px", border: "1px solid rgba(91,238,158,.72)", borderRadius: 13, background: "linear-gradient(100deg,rgba(20,94,56,.48),rgba(5,36,21,.72) 55%,rgba(18,83,49,.52))", color: "#c4ffda", fontSize: 14, fontWeight: 800, letterSpacing: ".005em", textShadow: "0 0 12px rgba(115,255,173,.22)", boxShadow: "0 0 0 1px rgba(69,230,143,.10),0 0 15px rgba(41,214,125,.20),inset 0 1px 0 rgba(218,255,231,.14),inset 0 -8px 18px rgba(0,0,0,.18)", cursor: "pointer" }}><Plus size={20} strokeWidth={2.2}/><span>{language === "ar" ? "إضافة حساب فرعي" : "Add linked account"}</span></button>}
                  </div>
                </div>
              </>,
              document.body
            )}
          </div>
        </div>
        <div className="topbar-wordmark" aria-label="LIVORA">LIVORA</div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <div className="sidebar-community">
            <div className="sidebar-logo">L</div>
            <div><strong>LIVORA</strong><small>GLOBAL COMMUNITY</small></div>
          </div>

          <div className="sidebar-label">{t[14]}</div>

          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.id} className={`nav-item ${activePage === item.id ? "selected" : ""}`} onClick={() => changePage(item.id)} type="button">
                <Icon size={21} />
                <span>{item.label}</span>
                {item.id === "notifications" && unreadCount > 0 && (
                  <span className="nav-notification-count">{unreadCount > 9 ? "9+" : unreadCount}</span>
                )}
                {item.id === "messages" && unreadMessagesCount > 0 && (
                  <span className="nav-notification-count message-count">{unreadMessagesCount > 9 ? "9+" : unreadMessagesCount}</span>
                )}
              </button>
            );
          })}

          <button className="primary-button sidebar-create" onClick={() => setShowCreate(true)} type="button">
            <Plus size={20} />
            {t[5]}
          </button>
          <button className="nav-item video-editor-launch" onClick={() => setShowVideoEditor(true)} type="button"><Film size={20}/><span>{language==="ar"?"إنشاء فيديو":"Create video"}</span></button>

          <div className="sidebar-bottom"><ShieldCheck size={17} /><span>LIVORA COMMUNITY</span></div>
        </aside>

        <main className="main-content">
          {activePage === "follow" ? (
            <section className="follow-page settings-page">
              <div className="settings-page-heading follow-page-heading">
                <div><span className="section-kicker">LIVORA COMMUNITY</span><h2>{language === "ar" ? "الأصدقاء والمتابعة" : "Connections"}</h2><p>{language === "ar" ? "تابع الأشخاص وتواصل مع مجتمع LIVORA." : "Follow people and connect with the LIVORA community."}</p></div>
                <button type="button" className="settings-back-button" onClick={() => changePage("profile")}><ArrowRight size={18}/>{translateAppMessage(language, "الملف الشخصي", "Profile")}</button>
              </div>
              <div className="follow-page-tabs" role="tablist" aria-label={language === "ar" ? "قوائم المتابعة" : "Follow lists"}>
                <button type="button" role="tab" aria-selected={followModal === "followers"} className={followModal === "followers" ? "active" : ""} onClick={() => void openFollowList("followers", viewedProfile?.id)}>{language === "ar" ? "المتابعون" : "Followers"} <span>{viewedProfile ? viewedFollowerCount : followerCount}</span></button>
                <button type="button" role="tab" aria-selected={followModal === "following"} className={followModal === "following" ? "active" : ""} onClick={() => void openFollowList("following", viewedProfile?.id)}>{translateAppMessage(language, "يتابع", "Following")} <span>{viewedProfile ? viewedFollowingCount : followingCount}</span></button>
                <button type="button" role="tab" aria-selected={followModal === "suggestions"} className={followModal === "suggestions" ? "active" : ""} onClick={() => void openFollowList("suggestions")}>{language === "ar" ? "اقتراحات" : "Suggestions"}</button>
              </div>
              <div className="follow-page-list">
                {followListLoading ? <div className="profile-empty">{language === "ar" ? "جارٍ تحميل القائمة..." : "Loading..."}</div> : followProfiles.length === 0 ? <div className="profile-empty">{followModal === "followers" ? (language === "ar" ? "لا يوجد متابعون حتى الآن." : "No followers yet.") : followModal === "following" ? (language === "ar" ? "لا تتابع أي شخص حتى الآن." : "You are not following anyone yet.") : (language === "ar" ? "لا توجد اقتراحات حالياً." : "No suggestions right now.")}</div> : followProfiles.map((profile) => {
                  const isFollowing = followingIds.includes(profile.id);
                  return <div className="follow-page-person" key={profile.id}>
                    <button type="button" className="follow-page-person-identity" onClick={() => void openMemberProfile(profile)} aria-label={translateAppMessage(language, "فتح الملف الشخصي", "Open profile")}><span className="follow-page-avatar">{profile.avatar_url ? <img src={profile.avatar_url} alt=""/> : (profile.display_name || profile.username).slice(0,1).toUpperCase()}</span>
                    <span className="follow-page-person-name"><strong>{profile.display_name || profile.username}</strong><small>@{profile.username}</small></span></button>
                    <button type="button" className={isFollowing ? "follow-page-action is-following" : "follow-page-action"} disabled={followActionBusyId === profile.id} onClick={() => void toggleFollowProfile(profile)}>{isFollowing ? (language === "ar" ? "إلغاء المتابعة" : "Unfollow") : (followModal === "followers" ? (language === "ar" ? "رد المتابعة" : "Follow back") : translateAppMessage(language, "متابعة", "Follow"))}</button>
                  </div>;
                })}
              </div>
            </section>
          ) : activePage === "live" ? (
            <Suspense fallback={<div className="profile-empty">{translateAppMessage(language, "جارٍ تحميل البث المباشر...", "Loading Live...")}</div>}>
              <LiveHub language={language} onNotice={showMessage} />
            </Suspense>
          ) : activePage === "privacy" ? (
            <section className="privacy-page">
              <div className="settings-page-heading">
                <div>
                  <span className="section-kicker">LIVORA · PRIVACY</span>
                  <h2>{language === "ar" ? "سياسة الخصوصية" : "Privacy Policy"}</h2>
                  <p>{language === "ar" ? "آخر تحديث: 15 ديسمبر 2026" : "Last updated: December 15, 2026"}</p>
                </div>
                <button type="button" className="settings-back-button" onClick={() => changePage("settings")}><ArrowRight size={18}/>{translateAppMessage(language, "الإعدادات", "Settings")}</button>
              </div>
              <div className="privacy-document" dir={language === "ar" ? "rtl" : "ltr"}>
                <p className="privacy-lead">{privacyPolicyContent[language][0]}</p>
                <h3>{privacyPolicyContent[language][1]}</h3>
                <ul>{privacyPolicyContent[language].slice(2, 7).map((item, index) => <li key={index}>{item}</li>)}</ul>
                <h3>{privacyPolicyContent[language][7]}</h3><p>{privacyPolicyContent[language][8]}</p>
                <h3>{privacyPolicyContent[language][9]}</h3><p>{privacyPolicyContent[language][10]}</p>
                <h3>{privacyPolicyContent[language][11]}</h3><p>{privacyPolicyContent[language][12]}</p>
                <h3>{privacyPolicyContent[language][13]}</h3><p>{privacyPolicyContent[language][14]}</p>
                <h3>{privacyPolicyContent[language][15]}</h3><p>{privacyPolicyContent[language][16]}</p>
                <h3>{privacyPolicyContent[language][17]}</h3><p>{privacyPolicyContent[language][18]}</p>
                <h3>{privacyPolicyContent[language][19]}</h3><p>{privacyPolicyContent[language][20]} <a href="mailto:livora.helpdesk@gmail.com">livora.helpdesk@gmail.com</a>.</p>
                <h3>{privacyPolicyContent[language][21]}</h3><p>{privacyPolicyContent[language][22]} <a href="mailto:livora.helpdesk@gmail.com">livora.helpdesk@gmail.com</a>.</p>
              </div>
            </section>
          ) : activePage === "moderation" ? (
            <section className="settings-page moderation-page">
              <div className="settings-page-heading">
                <div><span className="section-kicker">LIVORA · TRUST & SAFETY</span><h2>{translateAppMessage(language, "مراجعة البلاغات", "Report moderation")}</h2><p>{translateAppMessage(language, "راجع البلاغات الواردة وحدّث حالة كل بلاغ بعد اتخاذ القرار.", "Review incoming reports and update each case after a decision.")}</p></div>
                <button type="button" className="settings-back-button" onClick={() => void changePage("settings")}><ArrowRight size={18}/>{translateAppMessage(language, "الإعدادات", "Settings")}</button>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:9,margin:"8px 0 18px"}}>
                {[
                  {label:translateAppMessage(language, "جديد", "Pending"),value:adminReports.filter(report=>report.status==="pending").length},
                  {label:translateAppMessage(language, "قيد المراجعة", "Reviewing"),value:adminReports.filter(report=>report.status==="reviewing").length},
                  {label:translateAppMessage(language, "مغلق", "Closed"),value:adminReports.filter(report=>report.status==="resolved"||report.status==="dismissed").length},
                ].map(item=><div key={item.label} style={{padding:"13px 9px",borderRadius:16,textAlign:"center",background:"rgba(13,74,48,.45)",border:"1px solid rgba(72,220,145,.18)"}}><strong style={{display:"block",fontSize:22,color:"#a8f0c5"}}>{item.value}</strong><small style={{fontSize:11,opacity:.76}}>{item.label}</small></div>)}
              </div>
              {adminReportsLoading ? <div style={{padding:32,textAlign:"center",opacity:.75}}>{translateAppMessage(language, "جارٍ تحميل البلاغات...", "Loading reports...")}</div>
              : adminReports.length === 0 ? <div style={{padding:"42px 22px",textAlign:"center",border:"1px dashed rgba(72,220,145,.28)",borderRadius:22,background:"rgba(4,35,25,.34)"}}><div style={{width:68,height:68,borderRadius:22,margin:"0 auto 16px",display:"grid",placeItems:"center",color:"#8ce8b2",background:"rgba(49,190,117,.14)"}}><ShieldCheck size={32}/></div><h3 style={{margin:"0 0 8px",fontSize:19}}>{translateAppMessage(language, "لا توجد بلاغات", "No reports yet")}</h3><p style={{margin:0,opacity:.72}}>{translateAppMessage(language, "ستظهر البلاغات الجديدة هنا عند إرسالها.", "New reports will appear here when submitted.")}</p></div>
              : <div style={{display:"grid",gap:13}}>
                  {adminReports.map(report => (
                    <article key={report.id} style={{padding:16,borderRadius:20,border:"1px solid rgba(72,220,145,.18)",background:"linear-gradient(145deg,rgba(10,65,43,.48),rgba(5,22,18,.82))",display:"grid",gap:12}}>
                      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}><strong>{translateAppMessage(language, "بلاغ", "Report")} #{String(report.id).slice(0,8)}</strong><span style={{padding:"6px 10px",borderRadius:99,fontSize:11,fontWeight:800,background:report.status==="pending"?"rgba(245,158,11,.14)":report.status==="reviewing"?"rgba(59,130,246,.14)":"rgba(72,220,145,.13)",color:report.status==="pending"?"#fbbf24":report.status==="reviewing"?"#93c5fd":"#8be6b2"}}>{report.status==="pending"?translateAppMessage(language,"جديد","Pending"):report.status==="reviewing"?translateAppMessage(language,"قيد المراجعة","Reviewing"):report.status==="resolved"?translateAppMessage(language,"تمت المعالجة","Resolved"):translateAppMessage(language,"مرفوض","Dismissed")}</span></div>
                      <div style={{display:"grid",gap:6,fontSize:13}}>
                        <div><span style={{opacity:.65}}>{translateAppMessage(language, "المُبلّغ: ", "Reporter: ")}</span><strong>{report.reporterProfile?.display_name || report.reporterProfile?.username || String(report.reporter_id).slice(0,8)}</strong></div>
                        <div><span style={{opacity:.65}}>{translateAppMessage(language, "الحساب المُبلّغ عنه: ", "Reported account: ")}</span><strong>{report.reportedProfile?.display_name || report.reportedProfile?.username || String(report.reported_user_id).slice(0,8)}</strong></div>
                        <div><span style={{opacity:.65}}>{translateAppMessage(language, "السبب: ", "Reason: ")}</span><strong>{({spam:translateAppMessage(language,"محتوى مزعج","Spam"),harassment:translateAppMessage(language,"مضايقة أو تنمر","Harassment"),hate:translateAppMessage(language,"خطاب كراهية","Hate speech"),violence:translateAppMessage(language,"تهديد أو عنف","Threats or violence"),sexual_content:translateAppMessage(language,"محتوى جنسي غير مناسب","Sexual content"),scam:translateAppMessage(language,"احتيال","Scam"),impersonation:translateAppMessage(language,"انتحال شخصية","Impersonation"),other:translateAppMessage(language,"سبب آخر","Other")} as Record<string,string>)[report.reason] || report.reason}</strong></div>
                        {report.details && <p style={{margin:0,padding:11,borderRadius:12,background:"rgba(0,0,0,.18)",lineHeight:1.7}}>{report.details}</p>}
                        <small style={{opacity:.58}}>{new Date(report.created_at).toLocaleString(language==="ar"?"ar-JO":"en-US")}</small>
                      </div>
                      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                        <button type="button" className="profile-secondary-action" onClick={() => setExpandedAdminReportId(current => current === report.id ? null : report.id)}>
                          {expandedAdminReportId === report.id ? translateAppMessage(language,"إخفاء التفاصيل","Hide details") : translateAppMessage(language,"عرض تفاصيل المحتوى","View content details")}
                        </button>
                        {report.status==="pending" && <button type="button" className="profile-secondary-action" disabled={adminReportBusyId===report.id} onClick={()=>void updateAdminReportStatus(report.id,"reviewing")}>{translateAppMessage(language, "بدء المراجعة", "Start review")}</button>}
                        {(report.status==="pending"||report.status==="reviewing") && <><button type="button" className="profile-secondary-action" disabled={adminReportBusyId===report.id} onClick={()=>void updateAdminReportStatus(report.id,"resolved")}>{translateAppMessage(language, "تمت المعالجة", "Resolve")}</button><button type="button" className="profile-secondary-action" disabled={adminReportBusyId===report.id} onClick={()=>void updateAdminReportStatus(report.id,"dismissed")}>{translateAppMessage(language, "رفض البلاغ", "Dismiss")}</button></>}
                      </div>
                      {expandedAdminReportId === report.id && (
                        <div style={{padding:14,borderRadius:16,border:"1px solid rgba(72,220,145,.2)",background:"rgba(0,0,0,.2)",display:"grid",gap:12}}>
                          <strong style={{color:"#a8f0c5"}}>{translateAppMessage(language, "المحتوى المرتبط بهذا البلاغ", "Content linked to this report")}</strong>
                          {report.linkedComment && <div style={{padding:12,borderRadius:12,background:"rgba(255,255,255,.04)",display:"grid",gap:6}}><small style={{opacity:.7}}>{translateAppMessage(language, "التعليق المُبلّغ عنه", "Reported comment")}</small><p style={{margin:0,lineHeight:1.8,whiteSpace:"pre-wrap"}}>{report.linkedComment.content}</p><small style={{opacity:.55}}>{new Date(report.linkedComment.created_at).toLocaleString(language === "ar" ? "ar-JO" : "en-US")}</small></div>}
                          {report.linkedPost && <div style={{padding:12,borderRadius:12,background:"rgba(255,255,255,.04)",display:"grid",gap:8}}><small style={{opacity:.7}}>{translateAppMessage(language, "المنشور المرتبط", "Linked post")}</small>{report.linkedPost.content && <p style={{margin:0,lineHeight:1.8,whiteSpace:"pre-wrap"}}>{report.linkedPost.content}</p>}{report.linkedPost.media_url && (report.linkedPost.media_url.match(/\.(mp4|webm|mov)(\?|$)/i) ? <video src={report.linkedPost.media_url} controls playsInline style={{width:"100%",maxHeight:320,borderRadius:12,background:"#000"}}/> : <img src={report.linkedPost.media_url} alt="" style={{width:"100%",maxHeight:320,objectFit:"contain",borderRadius:12,background:"#000"}}/>)}<small style={{opacity:.55}}>{new Date(report.linkedPost.created_at).toLocaleString(language === "ar" ? "ar-JO" : "en-US")}</small></div>}
                          {!report.linkedPost && !report.linkedComment && <p style={{margin:0,lineHeight:1.8,opacity:.72}}>{translateAppMessage(language, "يتعلق هذا البلاغ بالحساب نفسه، ولم يُرفق به منشور أو تعليق.", "This report concerns the account itself; no post or comment was attached.")}</p>}
                        </div>
                      )}
                    </article>
                  ))}
                </div>}
            </section>
          ) : activePage === "blocked" ? (
            <section className="settings-page blocked-accounts-page">
              <div className="settings-page-heading">
                <div>
                  <span className="section-kicker">LIVORA · PRIVACY & SAFETY</span>
                  <h2>{translateAppMessage(language, "الحسابات المحظورة", "Blocked accounts")}</h2>
                  <p>{translateAppMessage(language, "يمكنك إدارة الحسابات التي حظرتها وإلغاء حظر أي حساب في أي وقت.", "Manage the people you've blocked. You can unblock an account at any time.")}</p>
                </div>
                <button type="button" className="settings-back-button" onClick={() => void changePage("settings")}><ArrowRight size={18}/>{translateAppMessage(language, "الإعدادات", "Settings")}</button>
              </div>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,margin:"8px 0 18px",padding:"16px 18px",borderRadius:20,border:"1px solid rgba(72,220,145,.2)",background:"linear-gradient(135deg,rgba(17,112,69,.24),rgba(4,25,20,.72))"}}>
                <div style={{display:"grid",gap:5}}>
                  <strong style={{fontSize:16}}>{translateAppMessage(language, "قائمة الحظر", "Your block list")}</strong>
                  <small style={{opacity:.72}}>{translateAppMessage(language, "الحسابات التي لا يمكنها مراسلتك أو التفاعل معك أثناء الحظر", "Accounts that cannot message or interact with you while blocked")}</small>
                </div>
                <span style={{minWidth:46,height:46,borderRadius:15,display:"grid",placeItems:"center",fontWeight:800,fontSize:18,color:"#a8f0c5",background:"rgba(49,190,117,.18)",border:"1px solid rgba(72,220,145,.24)"}}>{blockedUserIds.length}</span>
              </div>
              {blockedProfilesLoading ? (
                <div style={{padding:28,textAlign:"center",opacity:.75}}>{translateAppMessage(language, "جارٍ تحميل الحسابات المحظورة...", "Loading blocked accounts...")}</div>
              ) : blockedProfiles.length === 0 ? (
                <div style={{padding:"42px 22px",textAlign:"center",border:"1px dashed rgba(72,220,145,.28)",borderRadius:22,background:"rgba(4,35,25,.34)"}}>
                  <div style={{width:68,height:68,borderRadius:22,margin:"0 auto 16px",display:"grid",placeItems:"center",color:"#8ce8b2",background:"rgba(49,190,117,.14)"}}><ShieldCheck size={32}/></div>
                  <h3 style={{margin:"0 0 8px",fontSize:19}}>{translateAppMessage(language, "قائمة الحظر فارغة", "Your list is empty")}</h3>
                  <p style={{margin:"0 auto",maxWidth:320,lineHeight:1.8,opacity:.72}}>{translateAppMessage(language, "لم تحظر أي حساب حتى الآن. ستظهر الحسابات التي تحظرها هنا، ويمكنك إلغاء حظرها من هذه الصفحة.", "You haven't blocked anyone yet. Accounts you block will appear here, where you can unblock them.")}</p>
                </div>
              ) : (
                <div style={{display:"grid",gap:12}}>
                  {blockedProfiles.map(profile => (
                    <article key={profile.id} style={{display:"flex",alignItems:"center",gap:13,padding:"15px",borderRadius:20,border:"1px solid rgba(72,220,145,.16)",background:"linear-gradient(145deg,rgba(10,65,43,.55),rgba(5,22,18,.8))",boxShadow:"0 10px 28px rgba(0,0,0,.12)"}}>
                      <button type="button" onClick={() => void openMemberProfile(profile)} aria-label={language === "ar" ? "فتح الملف الشخصي" : "Open profile"} style={{width:54,height:54,flexShrink:0,padding:0,borderRadius:18,overflow:"hidden",border:"2px solid rgba(72,220,145,.42)",background:"rgba(49,190,117,.15)",color:"#a8f0c5",fontWeight:800,fontSize:20}}>
                        {profile.avatar_url ? <img src={profile.avatar_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/> : (profile.display_name || profile.username || "?").slice(0,1).toUpperCase()}
                      </button>
                      <button type="button" onClick={() => void openMemberProfile(profile)} style={{display:"grid",gap:4,flex:1,minWidth:0,textAlign:"start",background:"none",border:0,color:"inherit",padding:0}}>
                        <strong style={{fontSize:15,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{profile.display_name || profile.username}</strong>
                        <small style={{opacity:.68,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>@{profile.username}</small>
                        <small style={{color:"#9be7b8",fontSize:11}}>{translateAppMessage(language, "محظور", "Blocked")}</small>
                      </button>
                      <button type="button" className="profile-secondary-action" disabled={blockActionBusy} onClick={() => void toggleBlockProfile(profile)} style={{minWidth:104,borderRadius:13,fontWeight:700}}>
                        {blockActionBusy ? (translateAppMessage(language, "يرجى الانتظار...", "Please wait...")) : (translateAppMessage(language, "إلغاء الحظر", "Unblock"))}
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </section>
          ) : activePage === "accountPrivacy" ? (
            <section className="settings-page account-privacy-page">
              <div className="settings-page-heading">
                <div><span className="section-kicker">LIVORA ACCOUNT</span><h2>{translateAppMessage(language, "الحساب والخصوصية", "Account & privacy")}</h2><p>{translateAppMessage(language, "إدارة معلومات حسابك وخصوصيتك ونشاطك.", "Manage your account information, privacy and activity.")}</p></div>
                <button type="button" className="settings-back-button" onClick={() => void changePage("settings")}><ArrowRight size={18}/>{translateAppMessage(language, "الإعدادات", "Settings")}</button>
              </div>
              <div className="settings-page-list">
                <button type="button" className="settings-page-item" onClick={() => { void changePage("profile"); setProfileTab("about"); }}>
                  <span className="settings-page-icon"><UserRound size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "معلومات الحساب", "Account information")}</strong><small>{translateAppMessage(language, "عرض معلومات ملفك الشخصي وتعديلها", "View and edit your profile information")}</small></span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>
                <button type="button" className="settings-page-item settings-page-toggle-item" onClick={() => void updatePrivateAccount(!isPrivateAccount)} disabled={!piUser || privateAccountSaving} role="switch" aria-checked={isPrivateAccount} aria-label={translateAppMessage(language, "حساب خاص", "Private account")}>
                  <span className="settings-page-icon"><ShieldCheck size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "حساب خاص", "Private account")}</strong><small>{translateAppMessage(language, "لا يمكن رؤية منشوراتك وقصصك إلا للمتابعين الذين توافق عليهم", "Only approved followers can see your posts and stories")}</small></span><span className={"settings-toggle-switch " + (isPrivateAccount ? "is-on" : "")} aria-hidden="true"><i/></span>
                </button>
                {incomingFollowRequests.length > 0 && <div className="settings-page-item account-follow-requests" style={{display:"block",cursor:"default"}}>
                  <strong>{translateAppMessage(language, "طلبات المتابعة", "Follow requests")} ({incomingFollowRequests.length})</strong>
                  {incomingFollowRequests.map((request) => <div key={request.id} className="account-follow-request-row">
                    <span>{request.profile?.display_name || request.profile?.username || translateAppMessage(language, "مستخدم", "User")}</span>
                    <span className="account-follow-request-actions"><button type="button" onClick={() => void respondToFollowRequest(request.id,true)}>{translateAppMessage(language, "قبول", "Accept")}</button><button type="button" onClick={() => void respondToFollowRequest(request.id,false)}>{translateAppMessage(language, "رفض", "Decline")}</button></span>
                  </div>)}
                </div>}
                <button type="button" className="settings-page-item settings-page-toggle-item" onClick={() => void updateShowActivity(!showActivity)} disabled={!piUser || privacySaving} role="switch" aria-checked={showActivity} aria-label={translateAppMessage(language, "حالة النشاط", "Activity status")}>
                  <span className="settings-page-icon"><ShieldCheck size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "حالة النشاط", "Activity status")}</strong><small>{translateAppMessage(language, "التحكم في إمكانية رؤية الآخرين لحالة اتصالك.", "Manage whether others can see when you are online")}</small></span><span className={"settings-toggle-switch " + (showActivity ? "is-on" : "")} aria-hidden="true"><i/></span>
                </button>
                <button type="button" className="settings-page-item" onClick={() => void changePage("blocked")}>
                  <span className="settings-page-icon"><ShieldCheck size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "الحسابات المحظورة", "Blocked accounts")}</strong><small>{translateAppMessage(language, "إدارة الحسابات التي حظرتها", "Manage accounts you have blocked")}</small></span><span className="settings-page-value">{blockedUserIds.length}</span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>
                <button type="button" className="settings-page-item" onClick={() => void changePage("privacy")}>
                  <span className="settings-page-icon"><ShieldCheck size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "سياسة الخصوصية", "Privacy policy")}</strong><small>{translateAppMessage(language, "كيفية تعاملنا مع معلوماتك وبياناتك", "How we handle your information and data")}</small></span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>
                {piUser && <button type="button" className="settings-page-item account-delete-setting" onClick={() => setShowDeleteAccountConfirm(true)} disabled={accountDeleting}>
                  <span className="settings-page-icon"><Trash2 size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "طلب حذف الحساب", "Request account deletion")}</strong><small>{translateAppMessage(language, "تعليق الحساب لمدة 30 يوماً قبل الحذف النهائي", "30-day suspension before permanent deletion")}</small></span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>}
              </div>
            </section>
          ) : activePage === "settings" ? (
            <section className="settings-page">
              <div className="settings-page-heading">
                <div><span className="section-kicker">LIVORA ACCOUNT</span><h2>{translateAppMessage(language, "الإعدادات", "Settings")}</h2><p>{translateAppMessage(language, "إدارة حسابك وتفضيلاتك من مكان واحد.", "Manage your account and preferences in one place.")}</p></div>
                <button type="button" className="settings-back-button" onClick={() => changePage("profile")}><ArrowRight size={18}/>{translateAppMessage(language, "الملف الشخصي", "Profile")}</button>
              </div>
              <div className="settings-page-list">
                <button type="button" className="settings-page-item" onClick={() => void changePage("accountPrivacy")}>
                  <span className="settings-page-icon"><UserRound size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "الحساب والخصوصية", "Account & privacy")}</strong><small>{translateAppMessage(language, "معلومات الحساب وعناصر التحكم في الخصوصية", "Account information and privacy controls")}</small></span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>
                <button type="button" className="settings-page-item" onClick={() => void changePage("tokenWallet")}>
                  <span className="settings-page-icon" style={{color:"#9af3bd",background:"rgba(55,217,138,.12)"}}><Gift size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "محفظة التوكنات", "Token wallet")}</strong><small>{translateAppMessage(language, "رصيدك وسجل عمليات التوكنات", "Your token balance and transaction history")}</small></span><span className="settings-page-value">{tokenWalletBalance.toLocaleString()}</span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>
                <button type="button" className="settings-page-item" onClick={() => void changePage("premium")}>
                  <span className="settings-page-icon" style={{color:"#8cf0b4",background:"rgba(55,217,138,.12)"}}><ShieldCheck size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "الاشتراك والتوثيق", "Subscription & verification")}</strong><small>{translateAppMessage(language, "LIVORA Premium ومزايا المشتركين", "LIVORA Premium and member benefits")}</small></span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>
                <button type="button" className="settings-page-item" onClick={() => void changePage("notificationSettings")}>
                  <span className="settings-page-icon"><Bell size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "إعدادات الإشعارات", "Notification settings")}</strong><small>{translateAppMessage(language, "التحكم في أنواع التنبيهات التي تظهر لك", "Control which alerts appear for you")}</small></span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>
                <button type="button" className="settings-page-item" onClick={() => setShowAccountMenu(true)}>
                  <span className="settings-page-icon"><UserRound size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "إدارة الحسابات المرتبطة", "Manage linked accounts")}</strong><small>{translateAppMessage(language, "التبديل بين حسابات LIVORA وإدارتها", "Switch between and manage your LIVORA accounts")}</small></span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>
                <button type="button" className="settings-page-item" onClick={() => setShowLanguageMenu(true)}>
                  <span className="settings-page-icon"><Globe size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "لغة التطبيق", "App language")}</strong><small>{translateAppMessage(language, "تغيير لغة واجهة LIVORA", "Change the LIVORA interface language")}</small></span><span className="settings-page-value">{languages.find((item) => item.code === language)?.name}</span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>
                <button type="button" className="settings-page-item" onClick={() => { changePage("profile"); setProfileTab("likes"); }}>
                  <span className="settings-page-icon"><Heart size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "الإعجابات", "Likes")}</strong><small>{translateAppMessage(language, "المنشورات التي أعجبتك", "Posts you liked")}</small></span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>
                {isLivoraAdmin && (
                  <button type="button" className="settings-page-item" onClick={() => void changePage("moderation")}>
                    <span className="settings-page-icon"><ShieldCheck size={21}/></span>
                    <span className="settings-page-copy"><strong>{translateAppMessage(language, "مراجعة البلاغات", "Report moderation")}</strong><small>{translateAppMessage(language, "مراجعة البلاغات وإدارة حالاتها.", "Review reports and manage their status")}</small></span>
                    <span className="settings-page-value">{adminReports.filter(report => report.status === "pending").length}</span>
                    <ArrowRight size={18} className="settings-page-chevron"/>
                  </button>
                )}
                <button type="button" className="settings-page-item" onClick={() => void changePage("blocked")}>
                  <span className="settings-page-icon"><ShieldCheck size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "الحسابات المحظورة", "Blocked accounts")}</strong><small>{translateAppMessage(language, "إدارة الحسابات التي حظرتها", "Manage accounts you have blocked")}</small></span><span className="settings-page-value">{blockedUserIds.length}</span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>
                <button type="button" className="settings-page-item" onClick={() => { changePage("profile"); setProfileTab("saved"); }}>
                  <span className="settings-page-icon"><Bookmark size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "المنشورات المحفوظة", "Saved posts")}</strong><small>{translateAppMessage(language, "المنشورات التي حفظتها", "Posts you saved")}</small></span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>



                <button type="button" className="settings-page-item" onClick={() => changePage("privacy")}>
                  <span className="settings-page-icon"><ShieldCheck size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "سياسة الخصوصية", "Privacy policy")}</strong><small>{translateAppMessage(language, "كيفية تعاملنا مع معلوماتك وبياناتك", "How we handle your information and data")}</small></span><ArrowRight size={18} className="settings-page-chevron"/>
                </button>
                <button type="button" className="settings-page-item" onClick={() => changePage("notifications")}>
                  <span className="settings-page-icon"><Bell size={21}/></span><span className="settings-page-copy"><strong>{translateAppMessage(language, "الإشعارات", "Notifications")}</strong><small>{translateAppMessage(language, "عرض تنبيهاتك وإدارتها", "View and manage your alerts")}</small></span>{unreadCount > 0 && <span className="settings-page-value">{unreadCount}</span>}<ArrowRight size={18} className="settings-page-chevron"/>
                </button>

              </div>
            </section>

          ) : activePage === "tokenWallet" ? (
            <section className="settings-page token-wallet-page">
              <div className="settings-page-heading">
                <div><span className="section-kicker">LIVORA TOKENS</span><h2>{translateAppMessage(language, "محفظة التوكنات", "Token wallet")}</h2><p>{translateAppMessage(language, "رصيد مستقل لهذا الحساب، محفوظ بأمان.", "A separate balance for this account, securely stored.")}</p></div>
                <button type="button" className="settings-back-button" onClick={() => void changePage("settings")}><ArrowRight size={18}/>{translateAppMessage(language, "الإعدادات", "Settings")}</button>
              </div>
              {tokenWalletTab === "overview" && (
                <>
              <div className="token-wallet-hero">
                <div className="token-wallet-hero-copy"><span className="token-wallet-hero-kicker">LIVORA WALLET</span><strong>{translateAppMessage(language,"محفظة LIVORA","LIVORA Wallet")}</strong><p>{translateAppMessage(language,"إدارة التوكنات والهدايا، وشراء الرصيد بسهولة وأمان.","Manage tokens and gifts, and purchase balance with ease and security.")}</p></div>
                <img src="/livora-token.svg" alt="LIVORA L" width="104" height="104"/>
                <span className="token-wallet-hero-secure"><ShieldCheck size={14}/>{translateAppMessage(language,"آمنة ومحمية","Secure wallet")}</span>
              </div>
              <div className="token-wallet-dashboard-grid">
              <div className="token-wallet-balance-card">
                <div className="token-wallet-card-glow" aria-hidden="true"/>
                <div className="token-wallet-label"><span className="token-wallet-icon" style={{width:46,height:46,borderRadius:"50%",padding:0,overflow:"visible",background:"transparent",border:"none",boxShadow:"0 0 22px rgba(27,220,133,.22)"}}><img src="/livora-token.svg" alt="LIVORA L Token" width="46" height="46" style={{display:"block",filter:"drop-shadow(0 4px 9px rgba(0,0,0,.38))"}}/></span><div><strong>{translateAppMessage(language, "رصيد التوكنات", "Token balance")}</strong><small>{translateAppMessage(language, "محفظتك المستقلة على LIVORA", "Your personal LIVORA wallet")}</small></div><span className="token-wallet-secure"><ShieldCheck size={14}/>{translateAppMessage(language, "آمن", "Secure")}</span></div>
                <div className="token-wallet-balance" aria-live="polite">
                  <strong className="token-wallet-amount" dir="ltr">{tokenWalletLoading ? "—" : Number(tokenWalletBalance || 0).toLocaleString("en-US",{maximumFractionDigits:2})}</strong>
                  <span className="token-wallet-unit" style={{display:"inline-flex",alignItems:"center",gap:7}}><img src="/livora-token.svg" alt="" width="23" height="23" style={{display:"block"}}/>TOKENS</span>
                </div>
                <div className="token-wallet-balance-caption">{translateAppMessage(language, "الرصيد المتاح", "Available balance")}</div>
                <div className="token-wallet-price"><span>{translateAppMessage(language, "سعر الشراء الحالي", "Current purchase price")}</span><strong dir="ltr">100 TOKENS = {tokenPricePer100.toLocaleString("en-US",{maximumFractionDigits:8})} π</strong></div>
                {tokenWalletLoadError && <div className="token-wallet-inline-error" role="alert"><span>{translateAppMessage(language, "تعذر تحديث بيانات المحفظة.", "Wallet data could not be refreshed.")}</span><button type="button" onClick={() => setActiveClientRevision(value => value + 1)}>{translateAppMessage(language, "إعادة المحاولة", "Try again")}</button></div>}
              </div>
              <div className="token-wallet-panel" style={{borderColor:"rgba(255,190,95,.32)",background:"linear-gradient(135deg,rgba(93,58,20,.22),rgba(10,35,24,.82))"}}>
                <div className="token-wallet-panel-title"><span className="token-wallet-panel-icon"><Gift size={18}/></span><strong>{translateAppMessage(language, "محفظة الهدايا", "Gift wallet")}</strong><span className="token-wallet-coming-soon">{translateAppMessage(language, "رصيد مستقل", "Separate balance")}</span></div>
                <div style={{display:"flex",alignItems:"baseline",gap:8,margin:"12px 0"}}>
                  <strong style={{fontSize:32,color:"#f5c66b"}} dir="ltr">{tokenWalletLoading ? "—" : giftWalletBalance.toLocaleString("en-US")}</strong>
                  <span style={{fontWeight:800,color:"#f5c66b"}}>L</span>
                </div>
                <p>{translateAppMessage(language, "قيمة الهدايا التي استلمتها على الريلز. تبقى منفصلة عن رصيد التوكنات حتى تقرر تحويلها.", "Value of gifts received on your Reels. It stays separate from your token balance until you convert it.")}</p>
                <button type="button" disabled={giftConversionLoading || tokenWalletLoading || giftWalletBalance <= 0} onClick={() => void (async () => {
                  setGiftConversionLoading(true);
                  try {
                    const { data, error } = await supabase.rpc("convert_gift_balance_to_tokens", { p_request_id: crypto.randomUUID() });
                    if (error || !data || !["converted","already_converted"].includes(data.status)) throw error || new Error(data?.error || "Gift conversion failed.");
                    setActiveClientRevision(value => value + 1);
                    showMessage(language === "ar" ? `تم تحويل ${data.token_amount} توكن إلى محفظتك بنجاح.` : `${data.token_amount} tokens added to your wallet.`);
                  } catch (error) {
                    console.error("LIVORA gift conversion failed:", error);
                    const detail = error instanceof Error ? error.message : (typeof error === "object" && error !== null && "message" in error ? String((error as {message: unknown}).message) : String(error || ""));
                    const safeDetail = detail && detail.length <= 180 ? detail : "";
                    showMessage(safeDetail || translateAppMessage(language, "تعذر تحويل رصيد الهدايا. حاول مرة أخرى.", "Could not convert gift balance. Please try again."));
                  } finally { setGiftConversionLoading(false); }
                })()} style={{width:"100%",minHeight:46,borderRadius:12,border:"1px solid rgba(245,198,107,.42)",background:"linear-gradient(135deg,#d6a64d,#f0cb7a)",color:"#241707",fontWeight:900,opacity:giftWalletBalance>0?1:.48}}>
                  {giftConversionLoading ? translateAppMessage(language, "جارٍ التحويل...", "Converting...") : translateAppMessage(language, "تحويل رصيد الهدايا إلى توكنات", "Convert gift balance to tokens")}
                </button>
                <small style={{display:"block",marginTop:9,opacity:.72}}>{translateAppMessage(language, "التحويل الحالي 1:1 — كل 1 من رصيد الهدايا = 1 توكن.", "Current conversion: 1:1 — each 1 gift credit = 1 token.")}</small>
              </div>
              </div>
              {tokenWalletBalance === 0 && tokenWalletTransactions.length === 0 && (
                <div className="token-wallet-panel" style={{borderColor:"rgba(111,224,166,.3)"}}>
                  <strong>{translateAppMessage(language, "استعادة عملية شراء سابقة", "Recover a previous purchase")}</strong>
                  <p>{translateAppMessage(language, "إذا نجح دفع Pi ولم يظهر رصيد التوكنات، يمكنك إعادة التحقق من آخر عملية معلّقة دون دفع مرة أخرى.", "If Pi payment succeeded but tokens were not credited, recheck the latest pending payment without paying again.")}</p>
                  <button type="button" disabled={tokenPurchaseLoading || tokenWalletLoading} onClick={() => void (async () => {
                    setTokenPurchaseLoading(true);
                    try {
                      const { data, error } = await supabase.functions.invoke("livora-token-payments", { body:{ action:"recover" } });
                      if (error || data?.status !== "completed") throw error || new Error(data?.error || "Could not recover the previous payment.");
                      setActiveClientRevision(value => value + 1);
                      showMessage(translateAppMessage(language, "تم التحقق من الدفع وإضافة التوكنات.", "Payment verified and tokens credited."));
                    } catch (error) {
                      console.error("LIVORA token payment recovery failed:", error);
                      showMessage(error instanceof Error ? error.message : translateAppMessage(language, "تعذرت استعادة عملية الشراء.", "Could not recover the purchase."));
                    } finally {
                      setTokenPurchaseLoading(false);
                    }
                  })()} style={{width:"100%",minHeight:46,borderRadius:12,border:"1px solid rgba(111,224,166,.45)",background:"rgba(26,105,69,.28)",color:"#baf7d3",fontWeight:800}}>
                    {tokenPurchaseLoading ? translateAppMessage(language, "جارٍ التحقق...", "Verifying...") : translateAppMessage(language, "استعادة التوكنات المدفوعة", "Recover paid tokens")}
                  </button>
                </div>
              )}
              <div className="token-wallet-quick-actions">
                <button type="button" onClick={() => setTokenWalletTab("purchase")}><span><Coins size={23}/></span><strong>{translateAppMessage(language,"شراء توكنات","Buy tokens")}</strong></button>
                <button type="button" onClick={() => setTokenWalletTab("convert")}><span><Gift size={23}/></span><strong>{translateAppMessage(language,"تحويل الهدايا","Convert gifts")}</strong></button>
                <button type="button" onClick={() => setTokenWalletTab("history")}><span><FileClock size={23}/></span><strong>{translateAppMessage(language,"سجل العمليات","History")}</strong></button>
                <button type="button" onClick={() => setTokenWalletTab("earnings")}><span><ChartNoAxesColumnIncreasing size={23}/></span><strong>{translateAppMessage(language,"إحصائيات الأرباح","Earnings")}</strong></button>
              </div>
                </>
              )}
              {tokenWalletTab === "purchase" && (
                <>
                <div className="token-wallet-subpage-heading"><button type="button" onClick={() => setTokenWalletTab("overview")}><ArrowRight size={18}/>{translateAppMessage(language,"العودة للمحفظة","Back to wallet")}</button><strong>{translateAppMessage(language,"شراء التوكنات","Buy tokens")}</strong></div>
              <div className="token-wallet-panel token-wallet-purchase-panel">
                <div className="token-wallet-panel-title"><span className="token-wallet-panel-icon"><Gift size={18}/></span><strong>{translateAppMessage(language, "شراء التوكنات", "Buy tokens")}</strong><span className="token-wallet-coming-soon">{translateAppMessage(language, "Pi Testnet", "Pi Testnet")}</span></div>
                <p>{translateAppMessage(language, "اختر الباقة. سيظهر تأكيد الدفع داخل Pi Browser، ولن يضاف الرصيد إلا بعد تأكيد خادم Pi.", "Choose a package. Pi Browser will show the payment confirmation; tokens are credited only after Pi server confirmation.")}</p>
                <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:9}}>
                  {[{tokens:100,pi:0.5},{tokens:500,pi:2.5},{tokens:1000,pi:5}].map(pack => <button key={pack.tokens} type="button" disabled={tokenPurchaseLoading || tokenWalletLoading || !piUser || window.__piSdkReadyState !== "ready"} onClick={() => void (async () => {
                    setTokenPurchaseLoading(true);
                    try {
                      if (!window.Pi?.createPayment || !window.Pi?.authenticate) throw new Error("Pi payment SDK is unavailable. Open LIVORA in Pi Browser.");
                      // Existing Pi sessions may have been authenticated before the payments
                      // permission was requested. Re-request the required scope immediately
                      // from this user gesture before opening the payment dialog.
                      await window.Pi.authenticate(
                        ["username", "payments"],
                        (payment) => console.warn("LIVORA received an incomplete Pi payment:", payment)
                      );
                      const { data: intentData, error: intentError } = await supabase.functions.invoke("livora-token-payments", { body: { action:"create_intent", tokens:pack.tokens } });
                      if (intentError || !intentData?.intent?.id) throw intentError || new Error(intentData?.error || "Could not create token order.");
                      const intentId = String(intentData.intent.id);
                      window.Pi.createPayment({ amount:Number(intentData.intent.pi_amount), memo:`LIVORA ${pack.tokens} tokens`, metadata:{ livora_intent_id:intentId, product:"livora_tokens" } }, {
                        onReadyForServerApproval: async (paymentId:string) => {
                          const { data, error } = await supabase.functions.invoke("livora-token-payments", { body:{ action:"approve", intentId, paymentId } });
                          if (error || (data?.status !== "approved" && data?.status !== "completed")) {
                            console.error("LIVORA token approval failed:", error || data);
                            setTokenPurchaseLoading(false);
                            showMessage(translateAppMessage(language,"تعذرت الموافقة على الدفع. لم يُخصم الرصيد من المحفظة.","Payment approval failed. No tokens were credited."));
                          }
                        },
                        onReadyForServerCompletion: async (paymentId:string, txid:string) => {
                          const { data, error } = await supabase.functions.invoke("livora-token-payments", { body:{ action:"complete", intentId, paymentId, txid } });
                          if (error || data?.status !== "completed") {
                            console.error("LIVORA token completion failed:", error || data);
                            setTokenPurchaseLoading(false);
                            showMessage(translateAppMessage(language,"لم يكتمل تأكيد الدفع بعد. لم تتم إضافة التوكنات؛ أعد المحاولة لاحقاً.","Payment is not confirmed yet. No tokens were added; try again later."));
                            return;
                          }
                          setTokenPurchaseLoading(false);
                          setActiveClientRevision(value => value + 1);
                          showMessage(translateAppMessage(language,"تم تأكيد الدفع وإضافة التوكنات إلى محفظتك.","Payment confirmed. Tokens were added to your wallet."));
                        },
                        onCancel: async (paymentId:string) => {
                          try {
                            await supabase.functions.invoke("livora-token-payments", { body:{ action:"cancel", intentId, paymentId } });
                          } finally {
                            setTokenPurchaseLoading(false);
                          }
                          showMessage(translateAppMessage(language,"تم إلغاء عملية الشراء.","Purchase cancelled."));
                        },
                        onError: (error:Error) => {
                          console.error("LIVORA Pi token payment error:",error);
                          setTokenPurchaseLoading(false);
                          showMessage(translateAppMessage(language,"تعذر إكمال الدفع عبر Pi.","Pi payment could not be completed."));
                        }
                      });
                    } catch (error) {
                      console.error("LIVORA token purchase start failed:",error);
                      setTokenPurchaseLoading(false);
                      showMessage(error instanceof Error ? error.message : translateAppMessage(language,"تعذر بدء عملية الشراء.","Could not start purchase."));
                    }
                  })()} style={{minHeight:76,border:"1px solid rgba(211,168,76,.35)",borderRadius:14,background:"linear-gradient(145deg,rgba(47,34,12,.9),rgba(12,23,17,.96))",color:"#f4d58a",fontWeight:900,padding:8,opacity:tokenPurchaseLoading ? .65 : 1}}>
                    <strong style={{display:"block",fontSize:16}}>{pack.tokens.toLocaleString("en-US")} L</strong>
                    <span style={{display:"block",fontSize:12,marginTop:5}}>{pack.pi} Pi</span>
                  </button>)}
                </div>
                {tokenPurchaseLoading && <small>{translateAppMessage(language,"جارٍ تجهيز عملية الدفع...","Preparing payment...")}</small>}
                <small className="token-wallet-payment-note"><ShieldCheck size={14}/>{translateAppMessage(language, "لا تحويل بين المستخدمين. لن يُضاف أي رصيد إلا بعد تأكيد الدفع على الخادم.", "No user-to-user transfers. Tokens are credited only after server-side payment confirmation.")}</small>
              </div>
                </>
              )}
              {tokenWalletTab === "history" && (
                <>
                <div className="token-wallet-subpage-heading"><button type="button" onClick={() => setTokenWalletTab("overview")}><ArrowRight size={18}/>{translateAppMessage(language,"العودة للمحفظة","Back to wallet")}</button><strong>{translateAppMessage(language,"سجل العمليات","Transaction history")}</strong></div>
              <div className="token-wallet-panel token-wallet-history-panel">
                <div className="token-wallet-history-heading"><strong className="token-wallet-history-title">{translateAppMessage(language, "سجل العمليات", "Transaction history")}</strong><span>{tokenWalletLoading ? "…" : tokenWalletTransactions.length.toLocaleString("en-US")}</span></div>
                {tokenWalletLoading ? <div className="token-wallet-history-loading"><span className="token-wallet-spinner"/>{translateAppMessage(language, "جارٍ تحميل سجل المحفظة...", "Loading wallet history...")}</div>
                  : tokenWalletLoadError ? <p className="token-wallet-error">{translateAppMessage(language, "تعذر تحميل سجل العمليات. استخدم إعادة المحاولة أعلاه.", "Could not load transactions. Use the retry option above.")}</p>
                  : tokenWalletTransactions.length === 0 ? <div className="token-wallet-empty"><span className="token-wallet-empty-icon"><Gift size={23}/></span><strong>{translateAppMessage(language, "لا توجد عمليات حتى الآن", "No transactions yet")}</strong><p>{translateAppMessage(language, "ستظهر مشترياتك وهداياك وحركات رصيدك هنا.", "Your purchases, gifts and balance activity will appear here.")}</p></div>
                  : <>
                    <div className="token-wallet-history-controls">
                      <input value={walletHistorySearch} onChange={event=>setWalletHistorySearch(event.target.value)} placeholder={translateAppMessage(language,"ابحث في العمليات...","Search transactions...")} aria-label={translateAppMessage(language,"ابحث في العمليات","Search transactions")}/>
                      <div className="token-wallet-filter-chips">
                        {(["all","credit","debit"] as const).map(filter=><button type="button" key={filter} className={walletHistoryFilter===filter?"is-active":""} onClick={()=>setWalletHistoryFilter(filter)}>{filter==="all"?translateAppMessage(language,"الكل","All"):filter==="credit"?translateAppMessage(language,"الإضافات","Credits"):translateAppMessage(language,"الخصومات","Debits")}</button>)}
                      </div>
                    </div>
                    <div className="token-wallet-history-list">{tokenWalletTransactions.filter(tx=>(walletHistoryFilter==="all"||tx.direction===walletHistoryFilter)&&((tx.description||tx.reason||"").toLowerCase().includes(walletHistorySearch.toLowerCase())||new Date(tx.created_at).toLocaleDateString().includes(walletHistorySearch))).map(tx=><div key={tx.id} className="token-wallet-history-row">
                      <div><strong>{tx.description || (tx.reason === "purchase" ? translateAppMessage(language,"شراء توكنات","Token purchase") : tx.reason === "gift_sent" ? translateAppMessage(language,"إرسال هدية","Gift sent") : tx.reason === "gift_received" ? translateAppMessage(language,"استلام هدية","Gift received") : translateAppMessage(language,"تعديل رصيد","Balance adjustment"))}</strong><small>{new Date(tx.created_at).toLocaleString(language === "ar" ? "ar-JO" : "en-US")}</small></div>
                      <b className={tx.direction === "credit" ? "is-credit" : "is-debit"}>{tx.direction === "credit" ? "+" : "−"}{Number(tx.amount_tokens).toLocaleString("en-US")}</b>
                    </div>)}</div>
                    {tokenWalletTransactions.filter(tx=>(walletHistoryFilter==="all"||tx.direction===walletHistoryFilter)&&((tx.description||tx.reason||"").toLowerCase().includes(walletHistorySearch.toLowerCase())||new Date(tx.created_at).toLocaleDateString().includes(walletHistorySearch))).length===0&&<p className="token-wallet-empty">{translateAppMessage(language,"لا توجد عمليات تطابق البحث.","No transactions match your search.")}</p>}
                  </>}
              </div>
                </>
              )}
              {tokenWalletTab === "earnings" && (
                <>
                  <div className="token-wallet-subpage-heading"><button type="button" onClick={() => setTokenWalletTab("overview")}><ArrowRight size={18}/>{translateAppMessage(language,"العودة للمحفظة","Back to wallet")}</button><strong>{translateAppMessage(language,"إحصائيات الأرباح","Earnings statistics")}</strong></div>
                  <div className="token-wallet-panel token-wallet-earnings-panel">
                    <div className="token-wallet-history-heading"><strong>{translateAppMessage(language,"ملخص حركة التوكنات","Token activity summary")}</strong><ChartNoAxesColumnIncreasing size={22}/></div>
                    {tokenWalletLoading ? <div className="token-wallet-history-loading"><span className="token-wallet-spinner"/>{translateAppMessage(language,"جارٍ تحميل الإحصائيات...","Loading statistics...")}</div> : tokenWalletLoadError ? <p className="token-wallet-error">{translateAppMessage(language,"تعذر تحميل الإحصائيات.","Could not load statistics.")}</p> : <>
                      <div className="token-wallet-earnings-grid">
                        <div><span>{translateAppMessage(language,"إجمالي الإضافات","Total credits")}</span><strong>+{tokenWalletTransactions.filter(tx=>tx.direction==="credit").reduce((sum,tx)=>sum+Number(tx.amount_tokens||0),0).toLocaleString("en-US")} L</strong></div>
                        <div><span>{translateAppMessage(language,"إجمالي الخصومات","Total debits")}</span><strong>−{tokenWalletTransactions.filter(tx=>tx.direction==="debit").reduce((sum,tx)=>sum+Number(tx.amount_tokens||0),0).toLocaleString("en-US")} L</strong></div>
                        <div><span>{translateAppMessage(language,"عدد العمليات","Transactions")}</span><strong>{tokenWalletTransactions.length.toLocaleString("en-US")}</strong></div>
                        <div><span>{translateAppMessage(language,"الرصيد الحالي","Current balance")}</span><strong>{tokenWalletBalance.toLocaleString("en-US")} L</strong></div>
                      </div>
                      <p className="token-wallet-earnings-note">{translateAppMessage(language,"هذه إحصائيات لحركة رصيد التوكنات المسجلة، وليست أرباحًا نقدية قابلة للسحب.","These statistics summarize recorded token balance activity; they are not withdrawable cash earnings.")}</p>
                    </>}
                  </div>
                </>
              )}
              {tokenWalletTab === "convert" && (
                <>
                  <div className="token-wallet-subpage-heading"><button type="button" onClick={() => setTokenWalletTab("overview")}><ArrowRight size={18}/>{translateAppMessage(language,"العودة للمحفظة","Back to wallet")}</button><strong>{translateAppMessage(language,"تحويل رصيد الهدايا","Convert gift balance")}</strong></div>
                  <div className="token-wallet-panel token-wallet-convert-panel" style={{borderColor:"rgba(255,190,95,.34)",background:"linear-gradient(145deg,rgba(93,58,20,.2),rgba(5,35,22,.9))"}}>
                    <div className="token-wallet-panel-title"><span className="token-wallet-panel-icon"><Gift size={20}/></span><strong>{translateAppMessage(language,"محفظة الهدايا","Gift wallet")}</strong><span className="token-wallet-coming-soon">{translateAppMessage(language,"رصيد مستقل","Separate balance")}</span></div>
                    <div className="token-wallet-convert-balance"><strong dir="ltr">{tokenWalletLoading?"—":giftWalletBalance.toLocaleString("en-US")}</strong><span>L</span></div>
                    <p>{translateAppMessage(language,"هذا رصيد الهدايا التي استلمتها على الريلز، وهو منفصل عن رصيد التوكنات. يمكنك تحويل الرصيد المتاح إلى محفظة التوكنات عند رغبتك.","This is the value of gifts received on your Reels. It is separate from your token balance and can be converted whenever you choose.")}</p>
                    <div className="token-wallet-convert-rate"><span>{translateAppMessage(language,"سعر التحويل","Conversion rate")}</span><strong>1 L = 1 TOKEN</strong></div>
                    <button type="button" disabled={giftConversionLoading||tokenWalletLoading||giftWalletBalance<=0} onClick={() => void (async () => {
                      setGiftConversionLoading(true);
                      try {
                        const {data,error}=await supabase.rpc("convert_gift_balance_to_tokens",{p_request_id:crypto.randomUUID()});
                        if(error||!data||!["converted","already_converted"].includes(data.status)) throw error||new Error(data?.error||"Gift conversion failed.");
                        setActiveClientRevision(value=>value+1);
                        showMessage(language==="ar"?`تم تحويل ${data.token_amount} توكن إلى محفظتك بنجاح.`:`${data.token_amount} tokens added to your wallet.`);
                      } catch(error) {
                        console.error("LIVORA gift conversion failed:",error);
                        const detail=error instanceof Error?error.message:(typeof error==="object"&&error!==null&&"message" in error?String((error as {message:unknown}).message):String(error||""));
                        showMessage(detail&&detail.length<=180?detail:translateAppMessage(language,"تعذر تحويل رصيد الهدايا. حاول مرة أخرى.","Could not convert gift balance. Please try again."));
                      } finally {setGiftConversionLoading(false);}
                    })()} style={{width:"100%",minHeight:52,borderRadius:14,border:"1px solid rgba(245,198,107,.5)",background:"linear-gradient(135deg,#d6a64d,#f0cb7a)",color:"#241707",fontWeight:900,opacity:giftWalletBalance>0?1:.48}}>
                      {giftConversionLoading?translateAppMessage(language,"جارٍ التحويل...","Converting..."):translateAppMessage(language,"تأكيد تحويل الهدايا إلى توكنات","Convert gifts to tokens")}
                    </button>
                    {giftWalletBalance<=0&&!tokenWalletLoading&&<small className="token-wallet-convert-empty">{translateAppMessage(language,"لا يوجد رصيد هدايا متاح للتحويل حاليًا.","There is no gift balance available to convert right now.")}</small>}
                  </div>
                </>
              )}
              {tokenWalletTab === "security" && (
                <>
                  <div className="token-wallet-subpage-heading"><button type="button" onClick={() => setTokenWalletTab("overview")}><ArrowRight size={18}/>{translateAppMessage(language,"العودة للمحفظة","Back to wallet")}</button><strong>{translateAppMessage(language,"أمان المحفظة","Wallet security")}</strong></div>
                  <div className="token-wallet-panel token-wallet-security-panel">
                    <div className="token-wallet-security-status"><ShieldCheck size={30}/><div><strong>{translateAppMessage(language,"حماية المحفظة مفعّلة","Wallet protection active")}</strong><span>{translateAppMessage(language,"رصيدك مرتبط بحسابك ولا يمكن تحويله مباشرةً لمستخدم آخر.","Your balance is tied to your account and cannot be transferred directly to another user.")}</span></div></div>
                    <div className="token-wallet-security-item"><LockKeyhole size={20}/><div><strong>{translateAppMessage(language,"لا تشارك بيانات الدخول","Keep sign-in details private")}</strong><p>{translateAppMessage(language,"لا تشارك كلمة المرور أو رموز التحقق مع أي شخص.","Never share your password or verification codes.")}</p></div></div>
                    <div className="token-wallet-security-item"><ReceiptText size={20}/><div><strong>{translateAppMessage(language,"راجع سجل العمليات","Review transaction history")}</strong><p>{translateAppMessage(language,"تحقق من كل إضافة أو خصم، وتواصل مع الدعم إذا لاحظت عملية لا تعرفها.","Review every credit and debit, and contact support if you notice an unfamiliar transaction.")}</p></div></div>
                    <div className="token-wallet-security-item"><ShieldAlert size={20}/><div><strong>{translateAppMessage(language,"تأكيد الدفع","Payment confirmation")}</strong><p>{translateAppMessage(language,"لا يُضاف رصيد الشراء إلا بعد تأكيد الدفع من الخادم.","Purchased tokens are credited only after server-side payment confirmation.")}</p></div></div>
                    {tokenWalletTransactions[0]&&<div className="token-wallet-security-last"><span>{translateAppMessage(language,"آخر حركة مسجلة","Latest recorded activity")}</span><strong>{new Date(tokenWalletTransactions[0].created_at).toLocaleString(language==="ar"?"ar-JO":"en-US")}</strong></div>}
                  </div>
                </>
              )}
              {tokenWalletTab === "rewards" && (
                <>
                  <div className="token-wallet-subpage-heading"><button type="button" onClick={() => setTokenWalletTab("overview")}><ArrowRight size={18}/>{translateAppMessage(language,"العودة للمحفظة","Back to wallet")}</button><strong>{translateAppMessage(language,"مركز المكافآت","Rewards center")}</strong></div>
                  <div className="token-wallet-panel token-wallet-rewards-panel">
                    <div className="token-wallet-rewards-hero"><Award size={34}/><div><strong>{translateAppMessage(language,"إنجازات محفظتك","Your wallet milestones")}</strong><span>{translateAppMessage(language,"تابع نشاطك واكتشف محطاتك المميزة.","Track your activity and celebrate your milestones.")}</span></div></div>
                    <div className="token-wallet-reward-card"><span className="token-wallet-reward-icon"><Wallet size={22}/></span><div><strong>{translateAppMessage(language,"أول عملية","First transaction")}</strong><p>{translateAppMessage(language,"سجّل أول حركة في محفظتك.","Record your first wallet activity.")}</p></div><b>{tokenWalletTransactions.length>0?translateAppMessage(language,"مكتملة","Completed"):translateAppMessage(language,"قيد الانتظار","Pending")}</b></div>
                    <div className="token-wallet-reward-card"><span className="token-wallet-reward-icon"><Repeat2 size={22}/></span><div><strong>{translateAppMessage(language,"محفظة نشطة","Active wallet")}</strong><p>{translateAppMessage(language,"أكمل 5 عمليات في المحفظة.","Complete 5 wallet transactions.")}</p></div><b>{tokenWalletTransactions.length>=5?translateAppMessage(language,"مكتملة","Completed"):`${tokenWalletTransactions.length}/5`}</b></div>
                    <div className="token-wallet-reward-card"><span className="token-wallet-reward-icon"><Gift size={22}/></span><div><strong>{translateAppMessage(language,"مستقبل الهدايا","Gift receiver")}</strong><p>{translateAppMessage(language,"استقبل أول هدية على ريلزاتك.","Receive your first gift on your Reels.")}</p></div><b>{tokenWalletTransactions.some(tx=>tx.reason==="gift_received"||tx.reason==="gift_conversion")?translateAppMessage(language,"مكتملة","Completed"):translateAppMessage(language,"قيد الانتظار","Pending")}</b></div>
                    <p className="token-wallet-earnings-note">{translateAppMessage(language,"هذه إنجازات عرضية لا تمنح توكنات أو مكافآت مالية تلقائيًا.","These are informational milestones and do not automatically grant tokens or cash rewards.")}</p>
                  </div>
                </>
              )}
              <div className="token-wallet-footnote"><ShieldCheck size={15}/><span>{translateAppMessage(language, "التوكنات رصيد داخلي غير قابل للتحويل بين المستخدمين. لكل حساب محفظته المستقلة.", "Tokens are an internal balance and cannot be transferred between users. Each account has its own wallet.")}</span></div>
            </section>
          ) : activePage === "premium" ? (
            <section className="settings-page">
              <div className="settings-page-heading">
                <div><span className="section-kicker">LIVORA PREMIUM</span><h2>{translateAppMessage(language, "الاشتراك والتوثيق", "Subscription & verification")}</h2><p>{translateAppMessage(language, "مزايا حصرية تضيف لمسة مميزة لهويتك في LIVORA.", "Exclusive benefits that make your LIVORA identity stand out.")}</p></div>
                <button type="button" className="settings-back-button" onClick={() => void changePage("settings")}><ArrowRight size={18}/>{translateAppMessage(language, "الإعدادات", "Settings")}</button>
              </div>
              <div style={{position:"relative",overflow:"hidden",padding:"24px 20px",borderRadius:22,border:"1px solid rgba(91,232,157,.28)",background:"radial-gradient(circle at 85% 0%,rgba(46,213,127,.19),transparent 45%),linear-gradient(145deg,#10251b,#0b1511 72%)",boxShadow:"0 18px 48px rgba(0,0,0,.22)"}}>
                <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}><span style={{width:42,height:42,display:"grid",placeItems:"center",borderRadius:14,color:"#9af3bd",background:"rgba(70,220,137,.14)",border:"1px solid rgba(110,239,167,.22)"}}><ShieldCheck size={23}/></span><div><strong style={{display:"block",fontSize:18,color:"#eafff1"}}>LIVORA Premium</strong><small style={{color:"#9bc7aa"}}>{translateAppMessage(language, "هوية مميزة ومزايا حصرية", "A verified identity and exclusive benefits")}</small></div></div>
                <div style={{display:"flex",alignItems:"baseline",gap:7,margin:"8px 0 18px"}}><strong style={{fontSize:34,color:"#a2f5c0"}}>1 π</strong><span style={{color:"#9bb8a5",fontSize:13}}>{translateAppMessage(language, "شهرياً · Pi Testnet", "per month · Pi Testnet")}</span></div>
                <div style={{display:"grid",gap:12,color:"#d7eee0",fontSize:14}}>
                  {[
                    translateAppMessage(language,"علامة توثيق بجانب اسمك وصورتك","Verification badge beside your name and photo"),
                    translateAppMessage(language,"شارة مشترك بتوهج زمردي","Exclusive emerald subscriber badge"),
                    translateAppMessage(language,"إطار وتأثيرات حصرية للصورة الشخصية","Exclusive profile photo frames and effects"),
                    translateAppMessage(language,"تخصيصات إضافية للملف الشخصي","Additional profile customizations")
                  ].map((label,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:10}}><span style={{color:"#83e9aa",display:"flex"}}><CheckCircle2 size={17}/></span><span>{label}</span></div>)}
</div>
              </div>
              <div style={{marginTop:16,padding:17,borderRadius:17,border:"1px solid rgba(91,232,157,.2)",background:"rgba(10,24,17,.72)"}}>
                {piUser?.accountType === "sub" ? (
                  <div style={{marginTop:14,padding:15,borderRadius:13,border:"1px solid rgba(145,240,180,.25)",background:"rgba(57,217,138,.08)",color:"#bce9cb",fontSize:13,lineHeight:1.8}}>
                    {translateAppMessage(language,"حسابك مشمول باشتراك الحساب الأساسي. اشتراك واحد من محفظة Pi الرئيسية يفعّل LIVORA Premium لجميع الحسابات المرتبطة والفعّالة، ولا تحتاج إلى دفع مرة أخرى لكل حساب.","This account is covered by the primary account's subscription. One subscription from the primary Pi wallet activates LIVORA Premium for all active linked accounts. No separate payment is needed for each account.")}
                  </div>
                ) : premiumSubscription?.status === "active" ? (
                  <div style={{marginTop:14,padding:15,borderRadius:13,border:"1px solid rgba(145,240,180,.25)",background:"rgba(57,217,138,.08)",color:"#bce9cb",fontSize:13,lineHeight:1.8}}>
                    {translateAppMessage(language,"اشتراكك فعّال ويغطي حسابات LIVORA المرتبطة بهذا الحساب الأساسي.","Your subscription is active and covers the LIVORA accounts linked to this primary account.")}
                  </div>
                ) : (
                <>
                <label style={{display:"grid",gap:8,fontSize:13,color:"#d7eee0"}}>{translateAppMessage(language,"عنوان محفظتك الشخصية على Pi Testnet","Your personal Pi Testnet wallet address")}
                  <input dir="ltr" autoCapitalize="characters" autoCorrect="off" spellCheck={false} value={premiumWalletAddress} onChange={event=>{const value=event.target.value.toUpperCase();setPremiumWalletAddress(value);if(premiumStorageKey("wallet"))localStorage.setItem(premiumStorageKey("wallet")!,value);}} placeholder="G..." disabled={premiumSubmitting} style={{width:"100%",boxSizing:"border-box",padding:"13px 14px",borderRadius:12,border:"1px solid rgba(145,210,169,.25)",background:"#0b1510",color:"#eafff1",fontSize:14}}/>
                </label>
                <small style={{display:"block",marginTop:8,color:"#91aa99",lineHeight:1.6}}>{translateAppMessage(language,"انسخ عنوان محفظتك من Pi Wallet على Testnet. لا ترسل عبارة الاسترداد أو كلمة المرور.","Copy your wallet address from Pi Wallet on Testnet. Never share your passphrase or password.")}</small>
                <label style={{display:"grid",gap:8,marginTop:12,fontSize:13,color:"#d7eee0"}}>{translateAppMessage(language,"استعادة اشتراك تم دفعه مسبقاً (بدون دفع جديد)","Recover an existing subscription (no new payment)")}
                  <input dir="ltr" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={premiumTxHash} onChange={event=>{const value=event.target.value.trim();setPremiumTxHash(value);setPremiumTxStatus(value?"pending":"idle");if(premiumStorageKey("tx")){if(value)localStorage.setItem(premiumStorageKey("tx")!,value);else localStorage.removeItem(premiumStorageKey("tx")!);}}} placeholder="Transaction Hash (64 characters)" disabled={premiumSubmitting} style={{width:"100%",boxSizing:"border-box",padding:"13px 14px",borderRadius:12,border:"1px solid rgba(145,210,169,.25)",background:"#0b1510",color:"#eafff1",fontSize:13}}/>
                </label>
                <button type="button" disabled={premiumSubmitting || !piUser} onClick={()=>void startPremiumSubscription()} style={{width:"100%",marginTop:14,padding:"14px 16px",border:0,borderRadius:13,background:"linear-gradient(100deg,#9af7bd,#35d995)",color:"#062316",fontWeight:900,fontSize:14,opacity:premiumSubmitting ? 0.75 : 1}}>
                  {premiumSubmitting ? translateAppMessage(language,"جارٍ تجهيز الاشتراك...","Preparing subscription...") : translateAppMessage(language,"اشترك الآن · 1 Pi شهرياً","Subscribe now · 1 Pi monthly")}
                </button>
                {premiumTxHash && <button type="button" disabled={premiumSubmitting || !/^G[A-Z2-7]{55}$/.test(premiumWalletAddress.trim().toUpperCase()) || !/^[a-fA-F0-9]{64}$/.test(premiumTxHash.trim())} onClick={()=>void retryPremiumVerification()} style={{width:"100%",marginTop:10,padding:"12px 14px",borderRadius:12,border:"1px solid rgba(145,240,180,.35)",background:"rgba(57,217,138,.1)",color:"#aaf2c4",fontWeight:800,fontSize:13}}>{premiumSubmitting ? translateAppMessage(language,"جارٍ إعادة التحقق...","Retrying verification...") : translateAppMessage(language,"تحقق من معاملتي السابقة دون دفع","Verify my previous transaction — no payment")}</button>}
                {premiumTxHash && <div style={{marginTop:12,fontSize:12,color:"#a8d9ba",overflowWrap:"anywhere"}}>{translateAppMessage(language,"معرّف المعاملة:","Transaction hash:")} {premiumTxHash}<div>{premiumTxStatus==="pending"?translateAppMessage(language,"قيد التأكيد","Pending confirmation"):premiumTxStatus==="confirmed"?translateAppMessage(language,"مؤكدة على الشبكة، بانتظار التحقق الخلفي","Confirmed on-chain; awaiting server verification"):premiumTxStatus==="failed"?translateAppMessage(language,"فشلت المعاملة","Transaction failed"):""}</div></div>}
                </>
                )}
              </div>
              <div style={{marginTop:16,padding:17,borderRadius:17,border:"1px solid rgba(255,255,255,.09)",background:"rgba(255,255,255,.025)"}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}><strong>{translateAppMessage(language,"حالة الاشتراك","Subscription status")}</strong><span style={{padding:"6px 10px",borderRadius:20,fontSize:12,color:premiumSubscription?.status==="active"?"#9af3bd":"#d7c79b",background:premiumSubscription?.status==="active"?"rgba(57,217,138,.12)":"rgba(202,168,83,.12)",border:"1px solid rgba(202,168,83,.2)"}}>{premiumStatusLoading?translateAppMessage(language,"جارٍ التحقق...","Checking..."):premiumSubscription?.status==="active"?translateAppMessage(language,"مشترك وموثّق","Active · Verified"):translateAppMessage(language,"غير مشترك","Not subscribed")}</span></div>
                <p style={{margin:"10px 0 0",fontSize:13,lineHeight:1.7,color:"#9eaaa3"}}>{premiumSubscription?.status==="active"?translateAppMessage(language,"تم ربط محفظتك بحسابك والتحقق من معاملة الاشتراك على Pi Testnet.","Your wallet is linked to your account and the subscription transaction was verified on Pi Testnet."):translateAppMessage(language,"اشترك مقابل 1 Test-Pi شهرياً. لن تتفعّل علامة التوثيق إلا بعد التحقق من المعاملة وربطها بحسابك.","Subscribe for 1 Test-Pi monthly. Your verification badge activates only after the transaction is verified and linked to your account.")}</p>
              </div>
              <div style={{marginTop:14,padding:14,borderRadius:14,background:"rgba(57,217,138,.07)",border:"1px solid rgba(57,217,138,.16)"}}>
                <small style={{display:"block",color:"#a8d9ba"}}>{translateAppMessage(language,"رقم خدمة الاشتراك","Subscription service ID")}</small><strong style={{display:"block",marginTop:5,color:"#9af3bd",fontSize:18,letterSpacing:1}}>685</strong>
              </div>
              <p style={{margin:"14px 2px",fontSize:12,lineHeight:1.7,color:"#8c9c92"}}>{translateAppMessage(language,"هذه نسخة اختبار فقط. الاشتراك شهري بقيمة 1 Test-Pi، والتجديد حالياً يدوي إلى حين تجهيز آلية التجديد والتحقق من الخادم.","Test environment only. The plan is 1 Test-Pi monthly; renewal remains manual until server-side renewal and verification are implemented.")}</p>
            </section>
          ) : activePage === "notificationSettings" ? (
            <section className="settings-page notification-settings-page">
              <div className="settings-page-heading">
                <div><span className="section-kicker">LIVORA PREFERENCES</span><h2>{translateAppMessage(language, "إعدادات الإشعارات", "Notification settings")}</h2><p>{translateAppMessage(language, "اختر أنواع النشاط التي تريد إظهارها في مركز الإشعارات.", "Choose which activity appears in your notification center.")}</p></div>
                <button type="button" className="settings-back-button" onClick={() => void changePage("settings")}><ArrowRight size={18}/>{translateAppMessage(language, "الإعدادات", "Settings")}</button>
              </div>
              <div className="settings-preference-group">
                <div className="settings-preference-group-title"><Bell size={17}/>{translateAppMessage(language, "إشعارات النشاط", "Activity notifications")}</div>
                {([
                  { key: "likes", title: translateAppMessage(language, "الإعجابات", "Likes"), description: translateAppMessage(language, "عندما يُعجب أحدهم بمنشوراتك أو تعليقاتك.", "When someone likes your posts or comments.") },
                  { key: "comments", title: translateAppMessage(language, "التعليقات", "Comments"), description: translateAppMessage(language, "عندما يعلّق أحدهم على منشوراتك.", "When someone comments on your posts.") },
                  { key: "follows", title: translateAppMessage(language, "المتابعون الجدد", "New followers"), description: translateAppMessage(language, "عندما يبدأ شخص بمتابعتك.", "When someone starts following you.") },
                  { key: "stories", title: translateAppMessage(language, "تفاعلات القصص", "Story reactions"), description: translateAppMessage(language, "عندما يتفاعل أحدهم مع قصصك.", "When someone reacts to your stories.") },
                  { key: "system", title: translateAppMessage(language, "تحديثات LIVORA", "LIVORA updates"), description: translateAppMessage(language, "التنبيهات والتحديثات العامة من التطبيق.", "General notices and updates from the app.") },
                ] as { key: NotificationPreferenceKey; title: string; description: string }[]).map((item) => (
                  <button key={item.key} type="button" className="settings-page-item settings-page-toggle-item" role="switch" aria-checked={notificationPreferences[item.key]} aria-label={item.title} disabled={!piUser || notificationPreferenceSaving !== null} onClick={() => void updateNotificationPreference(item.key, !notificationPreferences[item.key])}>
                    <span className="settings-page-icon">{item.key === "likes" ? <Heart size={21}/> : item.key === "comments" ? <MessageCircle size={21}/> : item.key === "follows" ? <UserRound size={21}/> : item.key === "stories" ? <ImagePlus size={21}/> : <Bell size={21}/>}</span>
                    <span className="settings-page-copy"><strong>{item.title}</strong><small>{item.description}</small></span>
                    <span className={"settings-toggle-switch " + (notificationPreferences[item.key] ? "is-on" : "")} aria-hidden="true"><i/></span>
                  </button>
                ))}
              </div>
              <p className="settings-preference-note">{translateAppMessage(language, "إيقاف نوع من الإشعارات يخفيه من مركز الإشعارات، ولا يحذف سجلاته المحفوظة.", "Turning off a category hides it from the notification center without deleting its saved records.")}</p>
            </section>
          ) : activePage === "notifications" ? (
            <section className="notifications-page notifications-reference">
              <div className="notifications-reference-top">
                <div className="notifications-reference-heading">
                  <div className="notifications-reference-title"><h2>{t[3]}</h2><p>{translateAppMessage(language, "مركز إشعاراتك في LIVORA", "Your LIVORA notification center")}</p></div>
                  <div className="notifications-reference-actions">
                    <button type="button" onClick={() => void changePage("notificationSettings")}>{translateAppMessage(language, "إعدادات الإشعارات", "Notification settings")}</button>
                  </div>
                </div>
                <div className="notifications-reference-filters" role="tablist">
                  <button type="button" className={notificationFilter==="all"?"active":""} onClick={()=>setNotificationFilter("all")}>{translateAppMessage(language,"الكل","All")} <b>{visibleNotifications.length}</b></button>
                  <button type="button" className={notificationFilter==="unread"?"active":""} onClick={()=>setNotificationFilter("unread")}>{translateAppMessage(language,"غير المقروء","Unread")} <b>{unreadCount}</b></button>
                  <button type="button" className={notificationFilter==="likes"?"active":""} onClick={()=>setNotificationFilter("likes")}>{translateAppMessage(language,"الإعجابات","Likes")} {hasUnreadLikes && <i className="notification-filter-unread-dot" aria-label={translateAppMessage(language,"إشعارات إعجاب غير مقروءة","Unread likes")}/>} ♥</button>
                  <button type="button" className={notificationFilter==="comments"?"active":""} onClick={()=>setNotificationFilter("comments")}>{translateAppMessage(language,"التعليقات","Comments")} {hasUnreadComments && <i className="notification-filter-unread-dot" aria-label={translateAppMessage(language,"تعليقات غير مقروءة","Unread comments")}/>} <MessageCircle size={14}/></button>
                  <button type="button" className={notificationFilter==="followers"?"active":""} onClick={()=>setNotificationFilter("followers")}>{translateAppMessage(language,"المتابعون","Followers")} {hasUnreadFollowers && <i className="notification-filter-unread-dot" aria-label={translateAppMessage(language,"متابعون غير مقروءون","Unread followers")}/>} <UserRound size={14}/></button>
                  <button type="button" className={notificationFilter==="mentions"?"active":""} onClick={()=>setNotificationFilter("mentions")}>{translateAppMessage(language,"الإشارات","Mentions")} {hasUnreadMentions && <i className="notification-filter-unread-dot" aria-label={translateAppMessage(language,"إشارات غير مقروءة","Unread mentions")}/>} <AtSign size={14}/></button>
                  <button type="button" className={notificationFilter==="gifts"?"active":""} onClick={()=>setNotificationFilter("gifts")}>{translateAppMessage(language,"الهدايا","Gifts")} {hasUnreadGifts && <i className="notification-filter-unread-dot" aria-label={translateAppMessage(language,"هدايا غير مقروءة","Unread gifts")}/>} <Gift size={14}/></button>
                  <button type="button" className={notificationFilter==="live"?"active":""} onClick={()=>setNotificationFilter("live")}>{translateAppMessage(language,"البثوث","Live")} {hasUnreadLive && <i className="notification-filter-unread-dot" aria-label={translateAppMessage(language,"بثوث غير مقروءة","Unread live notifications")}/>} <Radio size={14}/></button>
                </div>
                <div className="notifications-reference-bulk">
                  <button type="button" onClick={clearNotifications} disabled={visibleNotifications.length===0}><Trash2 size={16}/>{translateAppMessage(language,"حذف الكل","Delete all")}</button>
                  <button type="button" onClick={selectAllVisibleNotifications} disabled={filteredNotifications.length===0}><CheckCheck size={17}/>{translateAppMessage(language,"تحديد الكل","Select all")}</button>
                </div>
              </div>
              {visibleNotifications.length===0 ? (
                <div className="empty-state notifications-empty"><div className="empty-icon"><Bell size={28}/></div><h3>{translateAppMessage(language,"لا توجد إشعارات حتى الآن","No notifications yet")}</h3><p>{translateAppMessage(language,"ستظهر هنا تحديثات نشاطك وتفاعلاتك في LIVORA.","Your LIVORA activity updates will appear here.")}</p></div>
              ) : (
                <>
                <div className="notifications-reference-list">
                  {notificationGroups.map((group) => (
                    <div className="notifications-reference-group" key={group.key}>
                      <div className="notifications-reference-day"><span>{group.label}</span><Clock3 size={17}/></div>
                      {group.items.map((cluster) => {
                        const item = cluster.items[0];
                        const clusterIds = cluster.items.map((entry) => String(entry.id));
                        const clusterSelected = clusterIds.every((id) => selectedNotificationIds.includes(id));
                        const clusterUnread = cluster.items.some((entry) => !entry.read);
                        const Icon = item.type === "comment" || item.type === "commentLike" ? MessageCircle
                          : item.type === "follow" ? UserRound
                          : item.type === "mention" ? AtSign
                          : item.type === "gift" ? Gift
                          : item.type === "live" ? Radio
                          : item.type === "system" ? Bell : Heart;
                        const groupedLikeMessage = cluster.items.length > 1
                          ? translateAppMessage(language, "{count} أشخاص أعجبوا بمنشورك", "{count} people liked your post").replace("{count}", String(cluster.items.length))
                          : item.message;
                        return <div className={`notification-reference-swipe-shell ${swipedNotificationId === String(item.id) ? "is-swiped" : ""}`} key={cluster.key}
                          onTouchStart={(event) => { const touch = event.changedTouches[0]; notificationTouchStartRef.current = { id: String(item.id), x: touch.clientX, y: touch.clientY }; }}
                          onTouchEnd={(event) => { const start = notificationTouchStartRef.current; const touch = event.changedTouches[0]; if (start && start.id === String(item.id)) { const dx = touch.clientX - start.x; const dy = touch.clientY - start.y; if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) { const isRtl = document.documentElement.dir === "rtl" || language === "ar"; const opensActions = isRtl ? dx > 0 : dx < 0; setSwipedNotificationId(opensActions ? String(item.id) : null); } } notificationTouchStartRef.current = null; }}>
                          <div className={`notification-reference-row ${clusterUnread ? "is-unread" : "is-read"} ${clusterSelected ? "is-selected" : ""}`}>
                            <span className="notification-reference-status">
                              <button className={`notification-reference-select ${clusterSelected ? "is-selected" : ""}`} type="button" aria-label={translateAppMessage(language,"تحديد الإشعار","Select notification")} aria-pressed={clusterSelected} onClick={() => toggleNotificationSelection(cluster.items)}>{clusterSelected && <Check size={13}/>}</button>
                              {clusterUnread && <i/>}
                            </span>
                            <button className={`notification-reference-preview ${clusterUnread ? "is-unread" : ""}`} type="button" onClick={() => void openNotificationGroup(cluster.items)} aria-label={translateAppMessage(language,"فتح الإشعار","Open notification")}><Icon size={20}/>{item.postPreview && <small>{item.postPreview.slice(0,34)}</small>}</button>
                            <button className="notification-reference-copy" type="button" onClick={() => void openNotificationGroup(cluster.items)}><span><strong>{cluster.items.length > 1 ? cluster.items.slice(0,2).map((entry) => entry.actorName || translateAppMessage(language,"عضو في LIVORA","LIVORA member")).join("، ") : (item.actorName || translateAppMessage(language,"عضو في LIVORA","LIVORA member"))}</strong> {groupedLikeMessage}{cluster.items.length > 2 ? ` +${cluster.items.length - 2}` : ""} {item.type === "like" ? "❤️" : item.type === "comment" ? "💬" : ""}</span><small>{item.createdAt}</small></button>
                            {item.type === "follow" && item.actorId && item.actorId !== piUser?.id && !followingIds.includes(item.actorId) && <button className="notification-follow-back" type="button" disabled={followActionBusyId === item.actorId} onClick={() => void toggleFollowProfile({ id: item.actorId!, username: item.actorUsername || "", display_name: item.actorName || null, avatar_url: item.actorAvatar || null, is_private: item.actorIsPrivate })}>{followActionBusyId === item.actorId ? translateAppMessage(language,"جارٍ...","Working...") : outgoingFollowRequestIds.includes(item.actorId) ? translateAppMessage(language,"تم إرسال الطلب","Requested") : translateAppMessage(language,"رد المتابعة","Follow back")}</button>}
                            <button className="notification-reference-avatar" type="button" onClick={() => void openNotificationGroup(cluster.items)} aria-label={item.actorName || "LIVORA"}>{item.actorAvatar ? <img src={item.actorAvatar} alt=""/> : <span>{(item.actorName || "L").slice(0,1).toUpperCase()}</span>}</button>
                          </div>
                          {swipedNotificationId === String(item.id) && <div className="notification-reference-swipe-actions">
                            <button type="button" onClick={() => { void markNotificationItemsRead(cluster.items); setSwipedNotificationId(null); }}><CheckCheck size={15}/>{translateAppMessage(language,"كمقروء","Mark read")}</button>
                            <button type="button" onClick={() => { void deleteOneNotification(item); setSwipedNotificationId(null); }}><Trash2 size={15}/>{translateAppMessage(language,"حذف","Delete")}</button>
                          </div>}
                        </div>;
                      })}
                    </div>
                  ))}
                  {filteredNotifications.length === 0 && <div className="notifications-reference-empty">{translateAppMessage(language,"لا توجد إشعارات في هذا التصنيف.","No notifications in this category.")}</div>}
                </div>
                {selectedNotificationIds.length > 0 && <div className="notifications-reference-selection-bar">
                  <button type="button" className="notifications-selection-close" onClick={clearNotificationSelection} aria-label={translateAppMessage(language,"إلغاء التحديد","Clear selection")}>×</button>
                  <strong>{translateAppMessage(language,"تم تحديد {count} إشعارات","{count} notifications selected").replace("{count}",String(selectedNotificationIds.length))}</strong>
                  <button type="button" onClick={() => void markSelectedNotificationsRead()}><CheckCheck size={16}/>{translateAppMessage(language,"كمقروءة","Mark read")}</button>
                  <button type="button" onClick={() => void deleteSelectedNotifications()}><Trash2 size={16}/>{translateAppMessage(language,"حذف","Delete")}</button>
                </div>}
                </>
              )}
            </section>
          ) : (
            <>
              {activePage === "home" && collaborationInvites.length > 0 && (
                <section className="post-collaboration-invites" style={{margin:"0 0 18px",padding:15,borderRadius:18,border:"1px solid rgba(110,220,160,.24)",background:"linear-gradient(135deg,rgba(12,55,36,.72),rgba(5,24,16,.82))"}}>
                  <div style={{fontWeight:800,color:"#a9efc7",marginBottom:10}}>{translateAppMessage(language, "دعوات التعاون على المنشورات", "Post collaboration invitations")} · {collaborationInvites.length}</div>
                  {collaborationInvites.map(invite => <div key={invite.id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderTop:"1px solid rgba(255,255,255,.07)"}}>
                    <div className="post-avatar">{invite.creatorAvatar ? <img src={invite.creatorAvatar} alt="" /> : invite.creatorName.slice(0,1).toUpperCase()}</div>
                    <div style={{flex:1,minWidth:0}}><strong>{invite.creatorName}</strong><small style={{display:"block",opacity:.7,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{invite.postPreview}</small></div>
                    <button type="button" disabled={collaborationRespondingId===invite.id} onClick={() => void respondToCollaboration(invite.id,true)} style={{border:0,borderRadius:10,padding:"8px 11px",background:"#58d99a",color:"#052114",fontWeight:800}}>{translateAppMessage(language, "قبول", "Accept")}</button>
                    <button type="button" disabled={collaborationRespondingId===invite.id} onClick={() => void respondToCollaboration(invite.id,false)} style={{border:"1px solid rgba(255,255,255,.16)",borderRadius:10,padding:"8px 10px",background:"transparent",color:"#d6e6dc"}}>{translateAppMessage(language, "رفض", "Decline")}</button>
                  </div>)}
                </section>
              )}
              {activePage === "home" && (
                <section className="stories-section stories-real">
                  <div className="stories-topline"><div><span className="section-kicker">LIVORA MOMENTS</span><h3>{t[12]}</h3><p>{translateAppMessage(language, "لحظات تختفي بعد 24 ساعة", "Moments that disappear after 24 hours")}</p></div><span className="live-indicator"><i />{translateAppMessage(language, "مباشر", "LIVE")}</span></div>
                  <div className="stories-row">
                    <button className="story story-add" type="button" onClick={() => { if (!piUser) { showMessage(language === "ar" ? "سجّل الدخول عبر Pi أولاً." : "Sign in with Pi first."); return; } setShowStoryCreate(true); }}>
                      <span className="story-ring"><span className="story-add-inner"><Plus size={24}/></span></span><small>{translateAppMessage(language, "إضافة قصة", "Add story")}</small>
                    </button>
                    {orderedStoryGroups.map((group) => {
                      const story = group.stories.find((item) => !seenStoryIds.has(item.id)) || group.stories[0];
                      const groupSeen = group.userId !== piUser?.id && group.stories.every((item) => seenStoryIds.has(item.id));
                      return (
                        <button className={`story ${groupSeen ? "story-seen" : "story-unseen"}`} key={group.userId} type="button" onClick={() => { setStoryNavigationMode("community"); setStoryMediaReady(false); setStoryPaused(false); setActiveStory(story); try { document.querySelectorAll<HTMLVideoElement>(".post-media-image, .reel-video").forEach((video) => video.pause()); } catch (error) { console.warn("Could not pause background videos:", error); } try { storyAudioRef.current?.pause(); } catch (error) { console.warn("Could not stop previous story audio:", error); } storyAudioRef.current = null; }}>
                          <span className="story-ring story-photo-ring"><span>{story.avatar_url ? <img src={story.avatar_url} alt=""/> : <b>{(story.username || "P").slice(0,1).toUpperCase()}</b>}</span></span>
                          <small>{group.userId === piUser?.id ? (translateAppMessage(language, "قصتك", "Your story")) : (story.display_name || story.username)}{group.stories.length > 1 ? <span className="story-count">{group.stories.length}</span> : null}</small>
                        </button>
                      );
                    })}
                    {stories.length === 0 && <div className="stories-empty">{translateAppMessage(language, "لا توجد قصص حتى الآن. شارك اللحظة الأولى!", "No stories yet — share the first moment!")}</div>}
                  </div>
                </section>
              )}

              {activePage === "reels" ? (
                showReelDiscovery ? (
                  <section className="reel-discovery-page reel-discovery-reference">
                    <div className="reel-discovery-header"><button type="button" className="reel-discovery-back" onClick={() => setShowReelDiscovery(false)}><ArrowRight size={25}/></button><label className="reel-discovery-search"><input autoFocus value={reelSearchQuery} onChange={(event) => setReelSearchQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); saveReelSearch(reelSearchQuery); } }} placeholder={translateAppMessage(language, "ابحث عن محتوى...", "Search content...")}/>{reelSearchQuery && <button type="button" onClick={() => { setReelSearchQuery(""); setReelSearchSettled(""); setReelPeopleResults([]); }}><X size={18}/></button>}<Search size={20}/></label></div>
                    <nav className="reel-discovery-tabs" aria-label={translateAppMessage(language, "فئات البحث", "Search categories")}>
                      <button type="button" className={reelDiscoveryTab === "tags" ? "active" : ""} onClick={() => setReelDiscoveryTab("tags")} aria-label={translateAppMessage(language, "الوسوم", "Hashtags")}><Hash size={29}/></button>
                      <button type="button" className={reelDiscoveryTab === "music" ? "active" : ""} onClick={() => setReelDiscoveryTab("music")} aria-label={translateAppMessage(language, "الموسيقى", "Music")}><Music2 size={29}/></button>
                      <button type="button" className={reelDiscoveryTab === "people" ? "active" : ""} onClick={() => setReelDiscoveryTab("people")} aria-label={translateAppMessage(language, "الأشخاص", "People")}><UserRound size={29}/></button>
                      <button type="button" className={reelDiscoveryTab === "more" ? "active" : ""} onClick={() => setReelDiscoveryTab("more")} aria-label={translateAppMessage(language, "المزيد", "More")}><Menu size={29}/></button>
                    </nav>
                    {reelDiscoveryTab === "more" && <section className="reel-discovery-more"><h3>{translateAppMessage(language, "استكشف", "Explore")}</h3><div>{[{label:translateAppMessage(language, "الأحدث", "Latest"),value:"latest"},{label:translateAppMessage(language, "الأكثر مشاهدة", "Most viewed"),value:"popular"},{label:translateAppMessage(language, "وسوم المجتمع", "Community hashtags"),value:"tags"}].map((item) => <button type="button" key={item.value} onClick={() => { setReelDiscoverySort(item.value === "popular" ? "popular" : "latest"); setReelDiscoveryTab("tags"); if(item.value === "latest") setReelSearchQuery(""); }}>{item.label}</button>)}</div></section>}
                    {!reelSearchQuery.trim() && reelDiscoveryTab === "tags" && <>
                      {reelSearchHistory.length > 0 && <section className="reel-search-history"><div className="reel-search-history-heading"><h3><Clock3 size={16}/>{translateAppMessage(language, "عمليات البحث الأخيرة", "Recent searches")}</h3><button type="button" onClick={clearReelSearchHistory}>{language === "ar" ? "مسح الكل" : "Clear all"}</button></div><div className="reel-search-history-list">{reelSearchHistory.map((item) => <div className="reel-search-history-item" key={item}><button type="button" className="reel-search-history-query" onClick={() => setReelSearchQuery(item)}><Clock3 size={15}/><span>{item}</span></button><button type="button" className="reel-search-history-remove" aria-label={translateAppMessage(language, "حذف عملية البحث", "Remove search")} onClick={() => removeReelSearchHistoryItem(item)}><X size={16}/></button></div>)}</div></section>}
                      <section className="reel-trending-tags"><h3>{translateAppMessage(language, "وسوم المجتمع", "Community hashtags")}</h3><div>{Array.from(new Set(posts.flatMap((post) => post.text.match(/#[\p{L}\p{N}_]+/gu) || []))).slice(0,12).map((tag) => <button type="button" key={tag} onClick={() => { setReelSearchQuery(tag); saveReelSearch(tag); }}>{tag}</button>)}</div></section>
                    </>}
                    {reelSearchQuery.trim() && reelSearchSettled !== reelSearchQuery.trim() ? <div className="reel-discovery-wait" aria-live="polite"/> : reelDiscoveryTab === "people" ? <div className="reel-discovery-people">{reelPeopleLoading ? <p>{translateAppMessage(language, "جارٍ البحث...", "Searching...")}</p> : reelPeopleResults.length ? reelPeopleResults.map((person) => <button type="button" key={person.id} onClick={() => { setShowReelDiscovery(false); void openMemberProfile(person); }}><span className="reel-discovery-person-avatar">{person.avatar_url ? <img src={person.avatar_url} alt=""/> : <UserRound size={22}/>}</span><span><strong>{person.display_name || person.username}</strong><small>@{person.username}</small></span><ArrowRight size={18}/></button>) : <p>{translateAppMessage(language, "أدخل الاسم أو اسم المستخدم، ثم ابدأ البحث.", "Enter a name or username, then search.")}</p>}</div> : reelDiscoveryTab !== "more" && <div className="reel-discovery-results"><div className="reel-discovery-grid">{sortedReelDiscoveryPosts.map((post) => <button type="button" className="reel-discovery-tile" key={post.id} onClick={() => setShowReelDiscovery(false)}><video src={post.mediaUrl || undefined} muted playsInline preload="none"/><span>{post.text || post.name}</span></button>)}</div>{!reelDiscoveryPosts.length && <div className="reels-empty"><Search size={30}/><h3>{translateAppMessage(language, "لم نعثر على نتائج", "No results found")}</h3><p>{reelDiscoveryTab === "music" ? (translateAppMessage(language, "لا توجد مقاطع موسومة بالموسيقى حالياً.", "No music-tagged videos found yet.")) : (translateAppMessage(language, "جرّب كلمة مفتاحية أو وسماً آخر.", "Try another keyword or hashtag."))}</p></div>}</div>}
                  </section>
                ) : (
                  <section className="reels-page"><nav className="reels-topline reels-topline-tabs" aria-label={translateAppMessage(language, "التنقل بين مقاطع الريلز", "Reels navigation")}><button className="reels-create-button" type="button" onClick={() => setShowVideoEditor(true)} aria-label={translateAppMessage(language, "إنشاء ريلز", "Create Reel")}><Plus size={22}/></button><button className="reels-search-button" type="button" onClick={() => setShowReelDiscovery(true)} aria-label={translateAppMessage(language, "البحث في الريلز", "Search Reels")}><Search size={19}/></button><button className="reels-top-tab reels-current-tab" type="button" aria-current="page"><Clapperboard size={22}/><span>{language === "ar" ? "ريلز" : "Reels"}</span></button></nav>
                  <div className="reels-list">
                    {filteredReelPosts.map((post) => (
                      <article data-reel-post-id={String(post.id)} className={`reel-card ${fullscreenReelId === post.id ? "reel-fullscreen-active" : ""}`} key={post.id}>
                        <div className="reel-media-stage">
                          <video className="reel-video" style={fullscreenReelId === post.id ? { transform: `translate3d(${reelZoom.x}px, ${reelZoom.y}px, 0) scale(${reelZoom.scale})`, transformOrigin: "center center" } : undefined} onTouchStart={(event) => { if (fullscreenReelId !== post.id) return; if (event.touches.length >= 2) { event.preventDefault(); const a = event.touches[0], b = event.touches[1]; const dx = b.clientX - a.clientX, dy = b.clientY - a.clientY; reelGestureRef.current = { mode: "pinch", startDistance: Math.hypot(dx, dy), startScale: reelZoom.scale, startX: reelZoom.x, startY: reelZoom.y, startMidX: (a.clientX + b.clientX) / 2, startMidY: (a.clientY + b.clientY) / 2 }; } else if (reelZoom.scale > 1) { const t = event.touches[0]; reelGestureRef.current = { mode: "pan", startDistance: 0, startScale: reelZoom.scale, startX: reelZoom.x, startY: reelZoom.y, startMidX: t.clientX, startMidY: t.clientY }; } else { const t = event.touches[0]; reelGestureRef.current = { mode: "swipe", startDistance: 0, startScale: 1, startX: 0, startY: 0, startMidX: t.clientX, startMidY: t.clientY }; } }} onTouchMove={(event) => { if (fullscreenReelId !== post.id || !reelGestureRef.current) return; const g = reelGestureRef.current; if (event.touches.length >= 2 && g.mode === "pinch") { event.preventDefault(); const a = event.touches[0], b = event.touches[1]; const dx = b.clientX - a.clientX, dy = b.clientY - a.clientY; const distance = Math.hypot(dx, dy); const scale = Math.max(1, Math.min(4, g.startScale * distance / Math.max(1, g.startDistance))); const midX = (a.clientX + b.clientX) / 2, midY = (a.clientY + b.clientY) / 2; setReelZoom({ scale, x: g.startX + (midX - g.startMidX), y: g.startY + (midY - g.startMidY) }); } else if (event.touches.length === 1 && g.mode === "pan" && g.startScale > 1) { event.preventDefault(); const t = event.touches[0]; setReelZoom({ scale: g.startScale, x: g.startX + (t.clientX - g.startMidX), y: g.startY + (t.clientY - g.startMidY) }); } }} onTouchEnd={(event) => { if (event.touches.length < 2 && reelGestureRef.current?.mode === "pinch") { const t = event.changedTouches[0]; reelGestureRef.current = event.touches.length === 1 && reelZoom.scale > 1 ? { mode: "pan", startDistance: 0, startScale: reelZoom.scale, startX: reelZoom.x, startY: reelZoom.y, startMidX: t?.clientX ?? 0, startMidY: t?.clientY ?? 0 } : null; } else if (event.touches.length === 0) { const gesture = reelGestureRef.current; reelGestureRef.current = null; if (gesture?.mode === "swipe" && fullscreenReelId === post.id) { const touch = event.changedTouches[0]; const deltaY = touch ? touch.clientY - gesture.startMidY : 0; if (Math.abs(deltaY) > 65) { const card = event.currentTarget.closest(".reel-card"); const targetCard = deltaY < 0 ? card?.nextElementSibling : card?.previousElementSibling; if (targetCard instanceof HTMLElement && targetCard.classList.contains("reel-card")) { event.currentTarget.pause(); setFullscreenReelId(null); setReelZoom({ scale: 1, x: 0, y: 0 }); window.setTimeout(() => targetCard.scrollIntoView({ behavior: "smooth", block: "start" }), 40); } } } } if (reelZoom.scale <= 1.02) setReelZoom({ scale: 1, x: 0, y: 0 }); }} data-reel-src={post.mediaUrl || ""} muted={!reelSoundOn} playsInline loop preload="none" onClick={(event) => { const video = event.currentTarget; if (reelClickTimerRef.current !== null) window.clearTimeout(reelClickTimerRef.current); reelClickTimerRef.current = window.setTimeout(() => { if (video.paused) { void video.play(); } else { const list = video.closest(".reels-list"); const visibleVideos = Array.from(list?.querySelectorAll<HTMLVideoElement>(".reel-video") || []); const active = visibleVideos.find((item) => { const r = item.getBoundingClientRect(); const root = list?.getBoundingClientRect(); return !!root && Math.max(0, Math.min(r.bottom, root.bottom) - Math.max(r.top, root.top)) / Math.max(1, r.height) >= 0.55; }); if (active === video) { userPausedVideoRef.current = video; video.pause(); } } reelClickTimerRef.current = null; }, 320); }} onDoubleClick={(event) => { event.preventDefault(); event.stopPropagation(); if (reelClickTimerRef.current !== null) { window.clearTimeout(reelClickTimerRef.current); reelClickTimerRef.current = null; } if (!post.liked) void togglePost(post.id, "liked"); setDoubleTapHeartIds((current) => new Set(current).add(post.id)); window.setTimeout(() => setDoubleTapHeartIds((current) => { const next = new Set(current); next.delete(post.id); return next; }), 850); }} onPlay={(event) => { void recordReelView(post); setPausedReelIds((current) => { const next = new Set(current); next.delete(post.id); return next; }); const list = event.currentTarget.closest(".reels-list"); list?.querySelectorAll("video").forEach((video) => { if (video !== event.currentTarget) video.pause(); }); }} onTimeUpdate={(event) => { const video = event.currentTarget; const seekInput = video.parentElement?.querySelector<HTMLInputElement>(".reel-seek-input"); if (seekInput && !video.seeking && Number.isFinite(video.duration) && video.duration > 0) seekInput.value = String(Math.round((video.currentTime / video.duration) * 1000)); }} onPause={() => setPausedReelIds((current) => new Set(current).add(post.id))} />
                          {fullscreenReelId === post.id && <button type="button" className="reel-fullscreen-exit-button" aria-label={translateAppMessage(language, "الخروج من وضع ملء الشاشة", "Exit full screen")} title={language === "ar" ? "الخروج من ملء الشاشة" : "Exit full screen"} onClick={(event) => { event.preventDefault(); event.stopPropagation(); setReelZoom({ scale: 1, x: 0, y: 0 }); reelGestureRef.current = null; setFullscreenReelId(null); }} style={{ position: "absolute", top: "calc(env(safe-area-inset-top, 0px) + 16px)", right: "16px", zIndex: 100020, width: "46px", height: "46px", display: "grid", placeItems: "center", border: "1px solid rgba(255,255,255,.28)", borderRadius: "50%", background: "rgba(5,18,11,.82)", color: "#fff", boxShadow: "0 4px 18px rgba(0,0,0,.45)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", cursor: "pointer", touchAction: "manipulation" }}><X size={23}/></button>}
                          <div className="reel-seek-bar" onClick={(event) => event.stopPropagation()} onTouchStart={(event) => { event.stopPropagation(); const touch = event.touches[0]; const bar = event.currentTarget; const input = bar.querySelector<HTMLInputElement>(".reel-seek-input"); const video = bar.closest(".reel-media-stage")?.querySelector("video"); if (touch && input && video && Number.isFinite(video.duration) && video.duration > 0) { const rect = bar.getBoundingClientRect(); const value = Math.max(0, Math.min(1000, ((touch.clientX - rect.left) / Math.max(1, rect.width)) * 1000)); input.value = String(value); video.currentTime = (value / 1000) * video.duration; } }} onTouchMove={(event) => { event.preventDefault(); event.stopPropagation(); const touch = event.touches[0]; const bar = event.currentTarget; const input = bar.querySelector<HTMLInputElement>(".reel-seek-input"); const video = bar.closest(".reel-media-stage")?.querySelector("video"); if (touch && input && video && Number.isFinite(video.duration) && video.duration > 0) { const rect = bar.getBoundingClientRect(); const value = Math.max(0, Math.min(1000, ((touch.clientX - rect.left) / Math.max(1, rect.width)) * 1000)); input.value = String(value); video.currentTime = (value / 1000) * video.duration; } }}>
                            <input className="reel-seek-input" type="range" min="0" max="1000" step="1" defaultValue="0" aria-label={translateAppMessage(language, "شريط تمرير الفيديو", "Video seek bar")} onChange={(event) => { event.stopPropagation(); const input = event.currentTarget; const video = input.closest(".reel-media-stage")?.querySelector("video"); if (video && Number.isFinite(video.duration) && video.duration > 0) video.currentTime = (Number(input.value) / 1000) * video.duration; }} />
                          </div>
                          <div className="reel-overlay-shade"/>
                          {doubleTapHeartIds.has(post.id) && <div className="reel-double-tap-heart" aria-hidden="true"><Heart size={92} fill="white" stroke="white"/></div>}
                          {pausedReelIds.has(post.id) && (
                            <div className="reel-center-controls">
                              <button className="reel-mute-button" type="button" aria-label={reelSoundOn ? (translateAppMessage(language, "كتم الصوت", "Mute audio")) : (translateAppMessage(language, "تشغيل الصوت", "Enable audio"))} onClick={(event) => { event.stopPropagation(); const nextSoundOn = !reelSoundOn; document.querySelectorAll<HTMLVideoElement>(".reels-list .reel-video").forEach((video) => { video.muted = !nextSoundOn; }); setReelSoundOn(nextSoundOn); }}>{reelSoundOn ? <Volume2 size={19}/> : <VolumeX size={19}/>}</button>
                              <button className="reel-play-button" type="button" aria-label={translateAppMessage(language, "تشغيل الفيديو", "Play video")} onClick={(event) => { event.stopPropagation(); const video = event.currentTarget.closest(".reel-media-stage")?.querySelector("video"); if (video) void video.play(); }}><Play size={29} fill="currentColor"/></button>
                            </div>
                          )}
                          <div className="reel-overlay-author"><div className="reel-avatar-stack"><button className="reel-avatar" type="button" aria-label={language === "ar" ? `فتح الملف الشخصي لـ ${post.name}` : `Open ${post.name} profile`} onClick={() => { if (post.ownerId) void openMemberProfile({ id: post.ownerId, username: post.handle.replace(/^@/, ""), display_name: post.name, avatar_url: post.avatarUrl || null }); }}><>{post.avatarUrl ? <img src={post.avatarUrl} alt={post.name} /> : post.avatar}</></button><div className="reel-overlay-caption">{post.text.trim() && <p>{(() => { let hashtagCount = 0; let seenHashtag = false; const totalHashtags = (post.text.match(/#[\p{L}\p{N}_]+/gu) || []).length; const expanded = false; const parts = post.text.split(/(#[\p{L}\p{N}_]+)/gu); return parts.map((part, index) => { if (!part.startsWith("#")) { if (seenHashtag) return null; const longPlainCaption = totalHashtags === 0 && part.trim().length > 110; const preview = longPlainCaption && !expanded ? `${part.trim().slice(0, 110).trimEnd()}…` : part; return <span key={`${post.id}-caption-${index}`}>{preview}{longPlainCaption && !expanded && <button type="button" className="reel-caption-more reel-caption-more-inline" onClick={(event) => { event.preventDefault(); event.stopPropagation(); void openComments(post.id); }}>{translateAppMessage(language, "عرض المزيد", "More")}</button>}</span>; } seenHashtag = true; hashtagCount += 1; if (hashtagCount > 3) return null; return <span key={`${post.id}-tag-${index}`} className="reel-hashtag-group"><button type="button" className="reel-hashtag" onClick={(event) => { event.preventDefault(); event.stopPropagation(); setReelSearchQuery(part.replace(/^#/, "")); saveReelSearch(part); setShowReelDiscovery(true); }} aria-label={`${translateAppMessage(language, "البحث عن الوسم", "Search hashtag")} ${part}`}>{part}</button>{hashtagCount === 3 && totalHashtags > 3 && <button type="button" className="reel-caption-more reel-caption-more-inline" onClick={(event) => { event.preventDefault(); event.stopPropagation(); void openComments(post.id); }}>{language === "ar" ? "عرض المزيد" : "More"}</button>}</span>; }); })()}</p>}</div></div><div className="reel-author-details"><strong>{post.name}</strong><small>{post.handle} · {post.time}</small></div></div>
                          <div className="reel-overlay-actions">
                            <button className={`reel-action-button reel-like-action ${post.liked ? "liked" : ""}`} type="button" aria-label={translateAppMessage(language, "إعجاب", "Like")} onClick={() => void togglePost(post.id, "liked")}><span className="reel-action-icon"><Heart size={21} fill={post.liked ? "currentColor" : "none"}/></span><span className="reel-action-label">{post.likes.toLocaleString()}</span></button>
                            <button className="reel-action-button reel-comment-action" type="button" aria-label={translateAppMessage(language, "التعليقات", "Comments")} onClick={() => void openComments(post.id)}><span className="reel-action-icon"><MessageCircle size={21}/></span><span className="reel-action-label">{post.comments.toLocaleString()}</span></button>

                            <button className={`reel-action-button reel-repost-action ${post.reposted ? "reposted" : ""}`} type="button" aria-label={translateAppMessage(language, "إعادة النشر", "Repost")} onClick={() => void toggleRepost(post)}><span className="reel-action-icon"><Repeat2 size={21}/></span><span className="reel-action-label">{language === "ar" ? "إعادة" : "Repost"}</span><span className="reel-repost-count">{(post.reposts || 0).toLocaleString()}</span></button>
                            <button type="button" className="reel-action-button reel-share-friends-action" aria-label={language === "ar" ? "مشاركة المقطع مع الأصدقاء" : "Share video with friends"} onClick={() => { setShareReelPost(post); setSelectedReelRecipients([]); setReelShareMessage(""); setReelFriendSearch(""); if (!chatConversations.length) void loadChatConversations(); }}><span className="reel-action-icon reel-share-icon"><Send size={20}/></span><span className="reel-action-label reel-share-label">{translateAppMessage(language, "الأصدقاء", "Friends")}</span><span className="reel-repost-count reel-share-count">{(post.shares || 0).toLocaleString()}</span></button>
                            <div className="reel-more-native">
                              <button type="button" className="reel-more-trigger" aria-label={translateAppMessage(language, "خيارات الفيديو", "Video options")} aria-expanded="false" onTouchStart={(event) => { event.stopPropagation(); const root = event.currentTarget.parentElement; document.querySelectorAll(".reel-more-native.is-open").forEach((menu) => { if (menu !== root) { menu.classList.remove("is-open"); menu.querySelector(".reel-more-trigger")?.setAttribute("aria-expanded", "false"); } }); root?.classList.add("is-open"); event.currentTarget.setAttribute("aria-expanded", "true"); }} onPointerDown={(event) => { if (event.pointerType === "mouse" && event.button !== 0) return; event.stopPropagation(); const root = event.currentTarget.parentElement; document.querySelectorAll(".reel-more-native.is-open").forEach((menu) => { if (menu !== root) { menu.classList.remove("is-open"); menu.querySelector(".reel-more-trigger")?.setAttribute("aria-expanded", "false"); } }); root?.classList.add("is-open"); event.currentTarget.setAttribute("aria-expanded", "true"); }} onClick={(event) => { event.stopPropagation(); if (event.detail === 0) { const root = event.currentTarget.parentElement; root?.classList.add("is-open"); event.currentTarget.setAttribute("aria-expanded", "true"); } }}>
                                <span className="reel-action-icon"><MoreHorizontal size={21}/></span>
                                <span className="reel-action-label">{language === "ar" ? "المزيد" : "More"}</span>
                              </button>
                              <div className="reel-more-menu" role="menu" onClick={(event) => { const target = event.target as HTMLElement; if (target.closest("button")) { const root = event.currentTarget.parentElement; root?.classList.remove("is-open"); root?.querySelector(".reel-more-trigger")?.setAttribute("aria-expanded", "false"); } }}>
                                <button type="button" role="menuitem" onClick={() => { void copyReelLink(post); }}><Copy size={18}/><span>{translateAppMessage(language, "نسخ الرابط", "Copy link")}</span></button>
                                <button type="button" role="menuitem" onClick={() => { void addReelToStory(post); }}><Plus size={18}/><span>{translateAppMessage(language, "إضافة إلى قصتي", "Add to my story")}</span></button>


                                <button type="button" role="menuitem" onClick={() => { setReelZoom({ scale: 1, x: 0, y: 0 }); reelGestureRef.current = null; setFullscreenReelId((current) => current === post.id ? null : post.id); }}><Maximize size={18}/><span>{fullscreenReelId === post.id ? (language === "ar" ? "الخروج من ملء الشاشة" : "Exit full screen") : (translateAppMessage(language, "ملء الشاشة", "Full screen"))}</span></button>
                                {piUser && post.ownerId && post.ownerId !== piUser.id && <button type="button" role="menuitem" onClick={() => { setReportTarget({ id: post.ownerId!, username: post.handle.replace(/^@/, ""), display_name: post.name, avatar_url: post.avatarUrl || null, postId: post.id, contentLabel: language === "ar" ? `ريلز @${post.handle.replace(/^@/, "")}` : `Reel by @${post.handle.replace(/^@/, "")}` }); setReportReason("spam"); setReportDetails(""); }}><Flag size={18}/><span>{translateAppMessage(language, "الإبلاغ عن الريلز", "Report reel")}</span></button>}
                                <button type="button" role="menuitem" disabled={downloadingReelId === post.id} onClick={() => { void downloadReelVideo(post); }}><Download size={18}/><span>{downloadingReelId === post.id ? (translateAppMessage(language, "جارٍ التنزيل...", "Downloading...")) : (translateAppMessage(language, "تنزيل الفيديو", "Download video"))}</span></button>
                                <button type="button" role="menuitem" className={post.saved ? "saved" : ""} onClick={() => { void togglePost(post.id, "saved"); }}><Bookmark size={18} fill={post.saved ? "currentColor" : "none"}/><span>{post.saved ? (translateAppMessage(language, "إزالة الفيديو من المحفوظات", "Unsave video")) : (translateAppMessage(language, "حفظ الفيديو", "Save video"))}</span></button>
                                {piUser && post.ownerId === piUser.id && <button type="button" role="menuitem" onClick={() => { void togglePinnedReel(post); }}><Pin size={18}/><span>{profilePinnedReelIds.includes(String(post.id)) ? translateAppMessage(language, "إلغاء التثبيت من الملف الشخصي", "Unpin from profile") : translateAppMessage(language, "تثبيت في الملف الشخصي", "Pin to profile")}</span></button>}
                                {piUser && post.ownerId === piUser.id && <button type="button" role="menuitem" onClick={() => { setProfileReelCaptionDraft(post.text || ""); setProfileReelManagePost(post); }}><Pencil size={18}/><span>{translateAppMessage(language, "تعديل الوصف", "Edit caption")}</span></button>}
                                {piUser && post.ownerId === piUser.id && <button type="button" role="menuitem" className="reel-delete-menu-item" onClick={() => { void deleteOwnPost(post); }}><Trash2 size={18}/><span>{translateAppMessage(language, "حذف الفيديو", "Delete video")}</span></button>}
                              </div>
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                    {filteredReelPosts.length === 0 && (
                      <div className="reels-empty"><Film size={34}/><h3>{reelSearchQuery.trim() ? (translateAppMessage(language, "لم نعثر على مقاطع ريلز مطابقة", "No matching reels found")) : (translateAppMessage(language, "لا توجد مقاطع ريلز حتى الآن", "No reels yet"))}</h3><p>{reelSearchQuery.trim() ? (language === "ar" ? `لا توجد مقاطع تطابق ${reelSearchQuery.startsWith("#") ? reelSearchQuery : `#${reelSearchQuery}`} حالياً. يُرجى تجربة وسم آخر.` : `No videos match “${reelSearchQuery}”. Try another hashtag or keyword.`) : (translateAppMessage(language, "كن أول من يشارك مقطع فيديو قصيراً على LIVORA.", "Be the first to share a short video on LIVORA."))}</p>{!reelSearchQuery.trim() && <button className="primary-button" type="button" onClick={() => setShowVideoEditor(true)}><Plus size={18}/>{translateAppMessage(language, "أنشئ أول مقطع ريلز", "Create the first reel")}</button>}</div>
                    )}
                  </div>
                  </section>
                )
              ) : activePage === "trending" ? (
                <section className="trending-page">
                  <header className="trending-page-header">
                    <button type="button" className="trending-page-back" onClick={() => setActivePage("home")}><ArrowRight size={19}/>{language === "ar" ? "الرئيسية" : "Home"}</button>
                    <div className="trending-page-title-row"><div><span className="section-kicker">LIVORA TRENDING</span><h2>{language === "ar" ? "الأكثر رواجاً" : "Trending"}</h2><p>{language === "ar" ? "ما يتفاعل معه مجتمع LIVORA الآن" : "What the LIVORA community is engaging with"}</p></div><span className="trending-page-flame"><Flame size={25}/></span></div>
                    <div className="trending-page-summary"><span><strong>{trendingTextPosts.length}</strong>{language === "ar" ? " منشورات رائجة" : " trending posts"}</span><span>{language === "ar" ? "مرتبة حسب التفاعل" : "Ranked by engagement"}</span></div>
                  </header>
                  <section className="trending-page-feed">
                    {trendingTextPosts.map((post,index) => (
                      <article className="trending-premium-card" data-feed-post-id={String(post.id)} key={post.id}>
                        <div className="trending-card-topline"><span className="trending-rank-pill"><Flame size={13}/> {language === "ar" ? "الأكثر تفاعلاً" : "TRENDING"}</span><span className="trending-card-number">#{index+1}</span></div>
                        <div className="trending-card-author">
                          <div className="post-avatar">{post.avatarUrl ? <img src={post.avatarUrl} alt={post.name} loading="lazy"/> : post.avatar}</div>
                          <div><strong>{post.name}</strong><small>{post.time}</small></div>
                        </div>
                        <div className="trending-card-copy">{post.text}</div>
                        <div className="trending-card-footer"><span><Heart size={16} fill="currentColor"/> {post.likes} {language === "ar" ? "إعجاب" : "likes"}</span><span><MessageCircle size={16}/> {post.comments} {language === "ar" ? "تعليق" : "comments"}</span><button type="button" onClick={() => { setActivePage("home"); window.setTimeout(() => { const target=document.querySelector('[data-feed-post-id="'+String(post.id)+'"]'); target?.scrollIntoView({behavior:"smooth",block:"center"}); target?.classList.add("shared-post-highlight"); },180); }}>{language === "ar" ? "عرض الأصلي" : "View original"}<ArrowRight size={15}/></button></div>
                      </article>
                    ))}
                    {!trendingTextPosts.length && <div className="trending-empty"><span><Flame size={25}/></span><h3>{language === "ar" ? "لا توجد منشورات رائجة حتى الآن" : "Nothing trending yet"}</h3><p>{language === "ar" ? "عندما يبدأ أفراد المجتمع بالتفاعل، ستظهر هنا المنشورات الأكثر رواجاً." : "Popular community posts will appear here as people engage."}</p></div>}
                  </section>
                </section>
              ) : activePage === "home" ? (
                <>
                  <section className="feed-heading">
                    <div>
                      {returnToChatAfterSharedPost && <button type="button" className="return-to-chat-button" onClick={() => { setReturnToChatAfterSharedPost(false); setActivePage("messages"); }}><ArrowRight size={18}/>{language === "ar" ? "العودة إلى المحادثة" : "Back to conversation"}</button>}
                      <span className="section-kicker">YOUR COMMUNITY</span>
                      <h2>{t[6]}</h2>
                      <p>{t[16]}</p>
                    </div>
                    <button className="primary-button" onClick={() => setShowCreate(true)} type="button">
                      <Plus size={19} />{t[5]}
                    </button>
                  </section>

                  {trendingTextPosts.length > 0 && !search.trim() && (
                    <button className="trending-entry" type="button" onClick={() => setActivePage("trending")}>
                      <span className="trending-entry-icon">🔥</span>
                      <span className="trending-entry-copy"><strong>{language === "ar" ? "المنشورات الأكثر رواجاً" : "Trending posts"}</strong><small>{language === "ar" ? "اكتشف أكثر المنشورات تفاعلاً في المجتمع" : "Discover the most engaging community posts"}</small></span>
                      <ArrowRight size={20} className="trending-entry-arrow"/>
                    </button>
                  )}

                  <section className="feed">
                    {postsLoading && filteredPosts.length === 0 && <div className="empty-state"><span className="feed-loading-spinner"/><p>{language === "ar" ? "جارٍ تحميل المنشورات..." : "Loading posts..."}</p></div>}
                    {filteredPosts.map((post) => (
                      <article className="post-card" data-feed-post-id={String(post.id)} key={post.id}>
                        <div className="post-header">
                          <div className="post-user">
                            <div className={"post-avatar" + ((post.coauthors?.length || post.coauthorName) ? " post-avatar-collab post-avatar-collab-count-" + (post.coauthors?.length ? post.coauthors.length + 1 : 2) : "")} role="button" tabIndex={0} aria-label={post.coauthors?.length ? (language === "ar" ? "عرض أصحاب المنشور" : "View post collaborators") : (language === "ar" ? "فتح الملف الشخصي لصاحب المنشور" : "Open post author's profile")} onClick={() => { if (post.coauthors?.length || post.coauthorName) setSelectedCollaborativePost(post); else if (post.ownerId) void openMemberProfile({id:post.ownerId,username:post.handle.replace(/^@/, ""),display_name:post.name,avatar_url:post.avatarUrl || null}); }} onKeyDown={event => {if(event.key === "Enter" || event.key === " "){event.preventDefault();if(post.coauthors?.length || post.coauthorName)setSelectedCollaborativePost(post);else if(post.ownerId)void openMemberProfile({id:post.ownerId,username:post.handle.replace(/^@/, ""),display_name:post.name,avatar_url:post.avatarUrl || null});}}} style={post.coauthors?.length || post.coauthorName ? {position:"relative",overflow:"visible",width:(post.coauthors?.length ? post.coauthors.length+1 : post.coauthorName ? 2 : 1)===1?40:(post.coauthors?.length ? post.coauthors.length+1 : post.coauthorName ? 2 : 1)===2?56:(post.coauthors?.length ? post.coauthors.length+1 : post.coauthorName ? 2 : 1)===3?66:(post.coauthors?.length ? post.coauthors.length+1 : post.coauthorName ? 2 : 1)===4?70:88,minWidth:(post.coauthors?.length || 1)===1?40:(post.coauthors?.length || 1)===2?56:(post.coauthors?.length || 1)===3?66:(post.coauthors?.length || 1)===4?70:88,flex:"0 0 auto",height:56,background:"transparent",borderRadius:0,display:"block",cursor:"pointer"} : {cursor:"pointer"}}>{(post.coauthors?.length || post.coauthorName ? [{id:post.ownerId || "owner",name:post.name,avatarUrl:post.avatarUrl || null},...(post.coauthors?.length ? post.coauthors : (post.coauthorName ? [{id:post.coauthorId || "legacy-coauthor",name:post.coauthorName,avatarUrl:post.coauthorAvatarUrl || null}] : []))] : []).slice(0,5).map((person,index,all)=>{const diameter=all.length===1?40:all.length===2?36:all.length===3?34:all.length===4?30:26;const positions=all.length===1?[[0,8]]:all.length===2?[[0,5],[22,18]]:all.length===3?[[16,0],[0,20],[32,20]]:all.length===4?[[0,0],[30,0],[10,24],[40,24]]:[[15,0],[45,0],[0,24],[30,24],[60,24]];const [left,top]=positions[index];return <span key={person.id} style={{position:"absolute",left,top,width:diameter,height:diameter,boxSizing:"border-box",borderRadius:"50%",border:"2px solid #39d98a",background:"#102b20",boxShadow:"0 2px 7px rgba(0,0,0,.3)",overflow:"hidden",display:"grid",placeItems:"center",zIndex:index+1,fontSize:Math.max(10,diameter*.36),fontWeight:800,color:"#d9ffe7"}}>{person.avatarUrl ? <img src={person.avatarUrl} alt={person.name} loading="lazy" style={{display:"block",width:"100%",height:"100%",objectFit:"cover",borderRadius:"50%"}}/> : person.name.slice(0,1).toUpperCase()}</span>})}{!post.coauthors?.length && !post.coauthorName && (post.avatarUrl ? <img src={post.avatarUrl} alt={post.name} loading="lazy"/> : post.avatar)}</div>
                            <div className="post-user-info">
                              <strong>{post.coauthors?.length ? post.name + " & " + post.coauthors.map(person => person.name).join("، ") : post.coauthorName ? `${post.name} & ${post.coauthorName}` : post.name}</strong>
                              {(post.coauthors?.length || post.coauthorName) && <small style={{display:"block",color:"#8ee8b3",fontSize:10}}>{translateAppMessage(language, "منشور مشترك", "Collaborative post")}</small>}
                              <small><span className="post-timestamp">{post.time}</span></small>
                            </div>
                          </div>
                          {piUser && post.ownerId === piUser.id && (
                            <button className="icon-button more-button delete-content-button" type="button" aria-label={language === "ar" ? "حذف المنشور" : "Delete post"} title={language === "ar" ? "حذف المنشور" : "Delete post"} onClick={() => void deleteOwnPost(post)}>
                              <Trash2 size={18} />
                            </button>
                          )}
                        </div>

                        <div className="post-text-wrap"><span className="post-type-label"><FileText size={12}/>{language === "ar" ? "منشور نصي" : "TEXT POST"}</span><p className="post-text">{post.text}</p></div>
                        {post.mediaUrl && (/\.(mp4|webm|mov|m4v)(?:[?#].*)?$/i.test(post.mediaUrl) ? (
                          <video className="post-media-image" src={post.mediaUrl} controls playsInline preload="none" style={{ objectFit: "contain", background: "#020805" }} aria-label={language === "ar" ? "فيديو المنشور" : "Post video"} />
                        ) : (
                          <img className="post-media-image" src={post.mediaUrl} alt={language === "ar" ? "صورة المنشور" : "Post image"} loading="lazy"/>
                        ))}

                        <div className="post-stats">
                          <div className="post-reaction-preview">
                            {!!post.likerAvatars?.length && <div className="post-liker-avatars">{post.likerAvatars.map((liker) => <span className="post-liker-avatar" key={liker.id}>{liker.url ? <img src={liker.url} alt="" loading="lazy"/> : liker.initial}</span>)}</div>}
                            <span className="post-like-total"><Heart size={14} fill="currentColor"/>{post.likes.toLocaleString()}</span>
                          </div>
                          <button type="button" className="post-comment-total" onClick={() => void openComments(post.id)}>
                            <MessageCircle size={14}/>{post.comments.toLocaleString()} {t[10]}
                          </button>
                        </div>

                        <div className="post-actions">
                          <button className={post.liked ? "liked" : ""} onClick={() => void togglePost(post.id, "liked")} type="button" aria-label={t[9]} title={t[9]}>
                            <Heart size={21} fill={post.liked ? "currentColor" : "none"} />
                          </button>
                          <button onClick={() => setActiveCommentPost(post.id)} type="button" aria-label={t[10]} title={t[10]}>
                            <MessageCircle size={21} />
                          </button>
                          <button onClick={() => { setShareReelPost(post); setSelectedReelRecipients([]); setReelShareMessage(""); setReelFriendSearch(""); if (!chatConversations.length) void loadChatConversations(); }} type="button" aria-label={t[11]} title={t[11]}>
                            <Send size={21} />
                          </button>
                          <button className={post.reposted ? "reposted" : ""} onClick={() => void toggleRepost(post)} type="button" aria-label={language === "ar" ? "إعادة النشر" : "Repost"} title={language === "ar" ? "إعادة النشر" : "Repost"}>
                            <Repeat2 size={21}/>
                            <span className="feed-repost-count">{(post.reposts || 0).toLocaleString()}</span>
                          </button>
                          <button className={post.saved ? "saved" : ""} onClick={() => void togglePost(post.id, "saved")} type="button" aria-label={t[21]} title={t[21]}>
                            <Bookmark size={21} fill={post.saved ? "currentColor" : "none"} />
                          </button>
                          {piUser && post.ownerId && post.ownerId !== piUser.id && <button type="button" onClick={() => { setReportTarget({ id: post.ownerId!, username: post.handle.replace(/^@/, ""), display_name: post.name, avatar_url: post.avatarUrl || null, postId: post.id, contentLabel: language === "ar" ? `منشور @${post.handle.replace(/^@/, "")}` : `Post by @${post.handle.replace(/^@/, "")}` }); setReportReason("spam"); setReportDetails(""); }} aria-label={language === "ar" ? "إبلاغ عن المنشور" : "Report post"} title={language === "ar" ? "إبلاغ عن المنشور" : "Report post"}><Flag size={21}/></button>}
                        </div>
                      </article>
                    ))}

                    {feedLoadingMore && <div className="empty-state"><span className="feed-loading-spinner"/><p>{language === "ar" ? "جارٍ تحميل المزيد..." : "Loading more posts..."}</p></div>}
                    {!feedHasMore && filteredPosts.length > 0 && <div className="feed-end-note">{language === "ar" ? "وصلت إلى أحدث المنشورات المتاحة." : "You are all caught up."}</div>}
                    {filteredPosts.length === 0 && !postsLoading && (
                      <div className="empty-state"><Search size={30} /><h3>{language === "ar" ? (search.trim() ? "لا توجد منشورات مطابقة لبحثك." : "لا توجد منشورات نصية حتى الآن. كن أول من يشارك منشورًا!") : language === "en" ? (search.trim() ? "No posts match your search." : "No text posts yet. Be the first to share one!") : t[19]}</h3></div>
                    )}
                  </section>
                </>
              ) : activePage === "messages" ? (
                <section className={`chat-page ${activeConversation ? "chat-page-conversation" : ""}`}>
                  {!piUser ? (
                    <div className="chat-empty"><MessageCircle size={30}/><h3>{translateAppMessage(language, "سجّل الدخول أولاً", "Sign in first")}</h3><p>{translateAppMessage(language, "سجّل الدخول بحساب Pi لبدء المحادثات.", "Sign in with Pi to start messaging.")}</p></div>
                  ) : activeConversation ? (
                    <div className="chat-window">
                      <div className="chat-contact"><button className="chat-back-button chat-contact-back" type="button" onClick={() => { persistActiveChatScroll(); setChatUnreadDivider(null); setChatSelectionMode(false); setSelectedChatMessageIds([]); setActiveConversation(null); }} aria-label={translateAppMessage(language, "الرجوع إلى المحادثات", "Back to conversations")}><ArrowRight size={19}/></button><span className="chat-contact-avatar">{activeConversation.other.avatar_url ? <img src={activeConversation.other.avatar_url} alt="" /> : (activeConversation.other.display_name || activeConversation.other.username).slice(0,1).toUpperCase()}</span><button type="button" className="chat-contact-identity" onClick={() => setShowChatInfo(true)} style={{appearance:"none",border:0,background:"transparent",color:"inherit",textAlign:"start",cursor:"pointer",padding:0}}><strong>{activeConversation.other.display_name || activeConversation.other.username}</strong><small>@{activeConversation.other.username}</small><small className={otherUserTyping ? "chat-typing-status" : (isUserOnline(activeConversation.other.id) ? "chat-presence-online" : "chat-presence-offline")}>{otherUserTyping ? <><span>{translateAppMessage(language, "يكتب الآن", "Typing")}</span><span className="chat-typing-dots" aria-hidden="true"><i/><i/><i/></span></> : <><i/>{isUserOnline(activeConversation.other.id) ? (translateAppMessage(language, "نشط الآن", "Active now")) : (translateAppMessage(language, "غير نشط", "Offline"))}</>}</small></button><div className="chat-call-actions" style={{display:"flex",alignItems:"center",gap:8,marginInlineStart:"auto",flexShrink:0}}><button type="button" aria-label={translateAppMessage(language, "اتصال صوتي", "Voice call")} title={translateAppMessage(language, "قريباً", "Coming soon")} style={{width:40,height:40,borderRadius:13,border:"1px solid rgba(134,239,172,.22)",background:"rgba(34,197,94,.10)",color:"#a7f3c5",display:"grid",placeItems:"center",padding:0}}><Phone size={19}/></button><button type="button" aria-label={translateAppMessage(language, "اتصال فيديو", "Video call")} title={translateAppMessage(language, "قريباً", "Coming soon")} style={{width:40,height:40,borderRadius:13,border:"1px solid rgba(134,239,172,.22)",background:"rgba(34,197,94,.10)",color:"#a7f3c5",display:"grid",placeItems:"center",padding:0}}><Video size={19}/></button></div></div>
                      {chatSelectionMode && <div className="chat-selection-toolbar">
                        <button type="button" className="chat-selection-cancel" onClick={() => { setChatSelectionMode(false); setSelectedChatMessageIds([]); }}>{translateAppMessage(language, "إلغاء", "Cancel")}</button>
                        <strong>{language === "ar" ? `تم تحديد ${selectedChatMessageIds.length}` : `${selectedChatMessageIds.length} selected`}</strong>
                        <button type="button" onClick={() => { const visible = chatMessages.filter(message => !hiddenChatMessageIds.includes(message.id)).map(message => message.id); setSelectedChatMessageIds(selectedChatMessageIds.length === visible.length ? [] : visible); }}>{selectedChatMessageIds.length === chatMessages.filter(message => !hiddenChatMessageIds.includes(message.id)).length ? (language === "ar" ? "إلغاء الكل" : "Deselect all") : (language === "ar" ? "تحديد الكل" : "Select all")}</button>
                        <button type="button" className="chat-selection-delete" disabled={!selectedChatMessageIds.length || chatBulkDeleting} onClick={() => void deleteSelectedChatMessages("me")}>{chatBulkDeleting ? (language === "ar" ? "جارٍ الحذف..." : "Deleting...") : <><Trash2 size={16}/>{language === "ar" ? "حذف المحدد" : "Delete selected"}</>}</button>
                        {selectedChatMessageIds.length > 0 && chatMessages.filter(message => selectedChatMessageIds.includes(message.id)).every(message => message.sender_id === piUser.id) && <button type="button" className="chat-selection-delete-everyone" disabled={chatBulkDeleting} onClick={() => void deleteSelectedChatMessages("everyone")}>{language === "ar" ? "لدى الجميع" : "For everyone"}</button>}
                      </div>}
{(showChatInfo || showChatGallery) && activeConversation && <div onClick={() => {setShowChatInfo(false);setShowChatGallery(false);}} style={{position:"fixed",inset:0,zIndex:1200,display:"flex",alignItems:"center",justifyContent:"center",padding:16,background:"rgba(0,8,4,.8)",backdropFilter:"blur(8px)"}}>
                        <section role="dialog" aria-modal="true" onClick={event => event.stopPropagation()} style={{width:"min(100%,520px)",maxHeight:"min(82dvh,760px)",overflowY:"auto",borderRadius:28,border:"1px solid rgba(134,239,172,.24)",background:"linear-gradient(155deg,rgba(13,43,29,.98),rgba(4,18,12,.99))",boxShadow:"0 24px 80px rgba(0,0,0,.48)",padding:22,color:"#e8f5ec"}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}><strong style={{fontSize:18}}>{showChatInfo ? (translateAppMessage(language, "معلومات المحادثة", "Conversation information")) : (translateAppMessage(language, "الوسائط المتبادلة", "Shared media"))}</strong><button type="button" onClick={()=>{setShowChatInfo(false);setShowChatGallery(false);}} style={{width:36,height:36,borderRadius:12,background:"rgba(134,239,172,.08)",border:"1px solid rgba(134,239,172,.2)",color:"#a7e9bf",fontSize:22}}>×</button></div>
                          {showChatInfo ? <>
                            <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:9,padding:"18px 12px 22px",borderRadius:22,background:"linear-gradient(145deg,rgba(34,197,94,.12),rgba(255,255,255,.025))",border:"1px solid rgba(134,239,172,.12)",marginBottom:16}}><span className="chat-contact-avatar" style={{width:86,height:86}}>{activeConversation.other.avatar_url?<img src={activeConversation.other.avatar_url} alt=""/>:(activeConversation.other.display_name||activeConversation.other.username).slice(0,1).toUpperCase()}</span><strong style={{fontSize:20}}>{activeConversation.other.display_name||activeConversation.other.username}</strong><span style={{opacity:.7}}>@{activeConversation.other.username}</span><span style={{fontSize:12,color:isUserOnline(activeConversation.other.id)?"#86efac":"#9ca3af"}}>{isUserOnline(activeConversation.other.id)?(translateAppMessage(language, "نشط الآن", "Active now")):(translateAppMessage(language, "غير نشط", "Offline"))}</span></div>
                            {activeConversation.other.bio&&<p style={{textAlign:"center",lineHeight:1.7}}>{activeConversation.other.bio}</p>}
                            {activeConversation.other.location&&<p style={{textAlign:"center",opacity:.75}}>⌖ {activeConversation.other.location}</p>}
                            {activeConversation.other.website&&<p style={{textAlign:"center",overflowWrap:"anywhere"}}>{activeConversation.other.website}</p>}
                            <button type="button" onClick={()=>{setShowChatInfo(false);setChatGalleryTab("all");setShowChatGallery(true);}} style={{width:"100%",minHeight:54,marginTop:12,borderRadius:16,border:"1px solid rgba(134,239,172,.28)",background:"linear-gradient(110deg,rgba(22,120,67,.38),rgba(22,80,52,.22))",color:"#c8f7d8",fontWeight:750,boxShadow:"inset 0 1px rgba(255,255,255,.05)"}}>{translateAppMessage(language, "عرض الصور والفيديوهات والملفات والروابط", "View shared media, files and links")}</button>
                            <button type="button" disabled={blockActionBusy} onClick={()=>void toggleBlockProfile(activeConversation.other)} style={{width:"100%",minHeight:46,marginTop:10,borderRadius:14,border:"1px solid rgba(248,113,113,.2)",background:"rgba(127,29,29,.18)",color:"#fca5a5",fontWeight:700}}>{blockedUserIds.includes(activeConversation.other.id)?(translateAppMessage(language, "إلغاء حظر المستخدم", "Unblock user")):(translateAppMessage(language, "حظر المستخدم", "Block user"))}</button>
                          </> : <>
                            <div style={{display:"flex",gap:6,overflowX:"auto",paddingBottom:12}}>{(["all","photos","videos","files","links"] as const).map(tab=><button key={tab} type="button" onClick={()=>setChatGalleryTab(tab)} style={{padding:"9px 12px",borderRadius:12,border:chatGalleryTab===tab?"1px solid #4ade80":"1px solid rgba(134,239,172,.15)",background:chatGalleryTab===tab?"rgba(34,197,94,.2)":"rgba(255,255,255,.03)",color:"#b8f3ce",fontSize:12}}>{({all:translateAppMessage(language, "الكل", "All"),photos:translateAppMessage(language, "الصور", "Photos"),videos:translateAppMessage(language, "الفيديو", "Videos"),files:translateAppMessage(language, "الملفات", "Files"),links:translateAppMessage(language, "الروابط", "Links")})[tab]}</button>)}</div>
                            <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:9}}>{chatMessages.filter(m=>!hiddenChatMessageIds.includes(m.id)).flatMap<{message:ChatMessage;payload:ChatMediaPayload|null;category:string;url:string|null}>(message=>{if(message.content.startsWith("LIVORA_CHAT_MEDIA::")){try{const payload=JSON.parse(message.content.slice("LIVORA_CHAT_MEDIA::".length)) as ChatMediaPayload;const mediaMime=String(payload.mime||"").toLowerCase();const mediaName=String(payload.name||payload.path||"").toLowerCase();const isVideo=payload.kind==="video"||mediaMime.startsWith("video/")||/\.(mp4|webm|mov|m4v|ogv|mkv)(?:$|\?)/i.test(mediaName);const isImage=payload.kind==="image"||mediaMime.startsWith("image/")||/\.(jpe?g|png|gif|webp|avif)(?:$|\?)/i.test(mediaName);const category=isImage?"photos":isVideo?"videos":"files";return chatGalleryTab==="all"||chatGalleryTab===category?[{message,payload,category,url:chatMediaUrls[message.id]}]:[];}catch{return[];}}if(message.content.startsWith("LIVORA_REEL_SHARE::")){try{const shared=JSON.parse(message.content.slice("LIVORA_REEL_SHARE::".length)) as {videoUrl?:string};return shared.videoUrl&&(chatGalleryTab==="all"||chatGalleryTab==="videos")?[{message,payload:null,category:"videos",url:shared.videoUrl}]:[];}catch{return[];}}const urls=message.content.match(/https?:\/\/[^\s]+/g)||[];return urls.map(url=>{const cleanUrl=url.replace(/[),]+$/,"");const path=cleanUrl.split("?")[0].toLowerCase();const category=/\.(?:jpe?g|png|gif|webp|avif)(?:$)/i.test(path)?"photos":/\.(?:mp4|webm|mov|m4v)(?:$)/i.test(path)?"videos":"links";return {message,payload:null,category,url:cleanUrl};}).filter(item=>chatGalleryTab==="all"||chatGalleryTab===item.category);}).sort((a,b)=>new Date(b.message.created_at).getTime()-new Date(a.message.created_at).getTime()).map((item,index)=><div key={item.message.id+"-"+index} style={{aspectRatio:"1",borderRadius:15,overflow:"hidden",border:"1px solid rgba(134,239,172,.18)",background:"linear-gradient(145deg,rgba(18,55,37,.9),rgba(3,16,10,.98))",display:"flex",alignItems:"center",justifyContent:"center",minWidth:0,position:"relative"}}>{item.category==="photos"&&item.url?<img src={item.url} alt={item.payload?.name||""} loading="lazy" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:item.category==="videos"&&item.url?<button type="button" aria-label={language==="ar"?"تشغيل الفيديو":"Play video"} onClick={()=>setSelectedChatGalleryVideo(item.url!)} style={{position:"absolute",inset:0,width:"100%",height:"100%",padding:0,border:0,background:"#020905",cursor:"pointer"}}>{chatMediaUrls[item.message.id+":poster"]?<img src={chatMediaUrls[item.message.id+":poster"]} alt={item.payload?.name||""} loading="lazy" style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}/>:<video src={item.url} muted playsInline preload="auto" onLoadedMetadata={(event)=>{const video=event.currentTarget;if(Number.isFinite(video.duration)&&video.duration>0.25){try{video.currentTime=Math.min(0.8,Math.max(0.15,video.duration/5));}catch(error){console.warn("LIVORA gallery video preview seek failed:",error);}}}} onSeeked={(event)=>{const video=event.currentTarget;video.pause();video.classList.add("has-gallery-preview");}} onLoadedData={(event)=>{const video=event.currentTarget;if(video.currentTime===0&&Number.isFinite(video.duration)&&video.duration>0.25){try{video.currentTime=Math.min(0.8,Math.max(0.15,video.duration/5));}catch{video.classList.add("has-gallery-preview");}}}} style={{width:"100%",height:"100%",objectFit:"cover",display:"block",pointerEvents:"none"}}/>}<span style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",background:"linear-gradient(0deg,rgba(0,0,0,.35),transparent 55%)"}}><span style={{width:44,height:44,borderRadius:99,display:"grid",placeItems:"center",background:"rgba(0,0,0,.58)",border:"1px solid rgba(255,255,255,.72)",color:"#fff",fontSize:20,paddingInlineStart:3}}>▶</span></span></button>:<div style={{padding:8,textAlign:"center",fontSize:12,overflowWrap:"anywhere",width:"100%"}}><span style={{fontSize:28}}>{item.category==="links"?"🔗":"📄"}</span><p style={{fontSize:11,margin:"8px 0",color:"#d1e9d9"}}>{item.payload?.name||(item.category==="links"?( (()=>{try{return new URL(item.url||"").hostname.replace(/^www\./,"")}catch{return translateAppMessage(language, "رابط مشترك", "Shared link")}})()):(translateAppMessage(language, "ملف مشترك", "Shared file")))}</p>{item.category==="files"&&item.payload&&<button type="button" onClick={()=>void downloadChatMediaFile(item.payload!.path,item.payload!.name).catch(()=>showMessage(language==="ar"?"تعذر التنزيل":"Download failed"))}>{translateAppMessage(language, "تنزيل", "Download")}</button>}{item.category==="links"&&<button type="button" onClick={()=>window.open(item.url!,"_blank","noopener,noreferrer")}>{translateAppMessage(language, "فتح", "Open")}</button>}</div>}</div>)}</div>
                            {chatMessages.length===0&&<p style={{textAlign:"center",opacity:.65,padding:20}}>{translateAppMessage(language, "لا توجد وسائط أو روابط بعد.", "No shared media or links yet.")}</p>}
                          </>}
                        </section>
                      </div>}
                      {selectedChatGalleryVideo && <div role="dialog" aria-modal="true" aria-label={translateAppMessage(language, "مشغل الفيديو", "Video player")} onClick={()=>setSelectedChatGalleryVideo(null)} style={{position:"fixed",inset:0,zIndex:1400,background:"#000",display:"flex",alignItems:"center",justifyContent:"center",padding:"env(safe-area-inset-top) 0 env(safe-area-inset-bottom)"}}>
                        <button type="button" aria-label={translateAppMessage(language, "رجوع إلى الوسائط", "Back to shared media")} onClick={()=>setSelectedChatGalleryVideo(null)} style={{position:"absolute",top:"max(16px,env(safe-area-inset-top))",left:16,zIndex:2,width:46,height:46,borderRadius:99,border:"1px solid rgba(255,255,255,.35)",background:"rgba(20,20,20,.72)",color:"#fff",fontSize:28,display:"grid",placeItems:"center"}}>‹</button>
                        <video src={selectedChatGalleryVideo} controls autoPlay playsInline onClick={event=>event.stopPropagation()} style={{width:"100%",height:"100%",maxHeight:"100dvh",objectFit:"contain",background:"#000"}}/>
                      </div>}
                      <div className="chat-message-list" ref={chatListRef} onScroll={(event) => {
                        if (activeConversation && chatScrollRestoreReadyRef.current === activeConversation.id) {
                          const top = event.currentTarget.scrollTop;
                          chatScrollPositions.current[activeConversation.id] = top;
                          const key = "livora-chat-scroll-v2-" + piUser?.id + "-" + activeConversation.id;
                          try { localStorage.setItem(key, String(top)); } catch (error) { console.warn("Could not persist chat scroll position:", error); }
                          try { sessionStorage.setItem("livora-chat-scroll-" + activeConversation.id, String(top)); } catch { /* localStorage is the persistent source */ }
                        }
                      }}>
                        {returnToChatMessageId && <button type="button" className="chat-return-to-reply" onClick={() => { const id = returnToChatMessageId; setReturnToChatMessageId(null); jumpToQuotedChatMessage(id); }}><span aria-hidden="true">↩</span>{translateAppMessage(language, "العودة إلى رسالتك", "Back to your message")}</button>}
                        {chatMessagesLoading ? <div className="chat-empty-inline">{translateAppMessage(language, "جارٍ تحميل الرسائل...", "Loading messages...")}</div> : chatMessages.filter((message) => !hiddenChatMessageIds.includes(message.id) && !message.content.startsWith("LIVORA_STORY_REACTION::")).length === 0 ? <div className="chat-empty-inline">{translateAppMessage(language, "ابدأ المحادثة برسالة لطيفة 💚", "Start the conversation with a friendly message 💚")}</div> : chatMessages.filter((message) => !hiddenChatMessageIds.includes(message.id) && !message.content.startsWith("LIVORA_STORY_REACTION::")).map((message) => {
                          const isChatMedia = message.content.startsWith("LIVORA_CHAT_MEDIA::");
                          let chatMedia: ChatMediaPayload | null = null;
                          if (isChatMedia) { try { chatMedia = JSON.parse(message.content.slice("LIVORA_CHAT_MEDIA::".length)); } catch { chatMedia = null; } }
                          const chatMediaUrl = chatMediaUrls[message.id];
                          const isStructuredReelShare = message.content.startsWith("LIVORA_REEL_SHARE::");
                          const isStructuredPostShare = message.content.startsWith("LIVORA_POST_SHARE::");
                          const isStoryReply = message.content.startsWith("LIVORA_STORY_REPLY::");
                          const isStoryReaction = message.content.startsWith("LIVORA_STORY_REACTION::");
                          let storyMessageData: { storyId?: string; storyOwnerId?: string; message?: string; storyCaption?: string; reaction?: string; storyMediaUrl?: string; storyMediaType?: "image" | "video" } | null = null;
                          if (isStoryReply || isStoryReaction) {
                            try { storyMessageData = JSON.parse(message.content.slice(isStoryReply ? "LIVORA_STORY_REPLY::".length : "LIVORA_STORY_REACTION::".length)); } catch { storyMessageData = null; }
                          }
                          const linkedStory = storyMessageData?.storyId ? stories.find((story) => story.id === storyMessageData?.storyId && new Date(story.expires_at).getTime() > Date.now()) : undefined;
                          let postShareData: { message?: string; content?: string; postId?: string | number; title?: string } | null = null;
                          if (isStructuredPostShare) {
                            try { postShareData = JSON.parse(message.content.slice("LIVORA_POST_SHARE::".length)); } catch { postShareData = null; }
                          }
                          let reelShareData: { message?: string; caption?: string; videoUrl?: string; postId?: string | number; title?: string } | null = null;
                          if (isStructuredReelShare) {
                            try { reelShareData = JSON.parse(message.content.slice("LIVORA_REEL_SHARE::".length)); } catch { reelShareData = null; }
                          }
                          const sharedVideoUrl = reelShareData?.videoUrl || message.content.match(/https?:\/\/[^\s]+\.(?:mp4|webm|mov)(?:\?[^\s]*)?/i)?.[0]?.replace(/[),]+$/, "");
                          const messageText = sharedVideoUrl ? message.content.replace(sharedVideoUrl, "").trim() : message.content;
                          const sharedPersonalMessage = reelShareData?.message || postShareData?.message || "";
                          const sharedVideoCaption = reelShareData?.caption || (isStructuredReelShare ? "" : messageText.split("\n").slice(1).join("\n").trim());
                          return (
                            <Fragment key={message.id}>
                            {chatUnreadDivider?.conversationId === activeConversation.id && chatUnreadDivider.firstMessageId === message.id && (
                              <div className="chat-unread-divider" role="separator" aria-label={language === "ar" ? `${chatUnreadDivider.count} رسائل جديدة` : `${chatUnreadDivider.count} new messages`}>
                                <span>{language === "ar" ? `${chatUnreadDivider.count} رسائل جديدة` : `${chatUnreadDivider.count} new messages`}</span>
                              </div>
                            )}
                            <div id={`chat-message-${message.id}`} className={`chat-bubble-row ${message.sender_id === piUser.id ? "mine" : "theirs"} ${selectedChatMessageIds.includes(message.id) ? "chat-message-selected" : ""}`} onClickCapture={(event) => { if (chatSelectionMode) { event.preventDefault(); event.stopPropagation(); chatSelectionScrollTopRef.current=chatListRef.current?.scrollTop ?? chatSelectionScrollTopRef.current; setSelectedChatMessageIds(current => current.includes(message.id) ? current.filter(id => id !== message.id) : [...current, message.id]); } }} onPointerDown={(event) => { if (event.pointerType === "mouse" && event.button !== 0) return; chatLongPressStartRef.current = {x:event.clientX,y:event.clientY}; if (chatLongPressTimerRef.current) clearTimeout(chatLongPressTimerRef.current); chatLongPressTimerRef.current = setTimeout(() => { setOpenChatMessageMenuId(message.id); chatLongPressTimerRef.current = null; }, 550); }} onPointerMove={(event) => { const start=chatLongPressStartRef.current; if(start && Math.hypot(event.clientX-start.x,event.clientY-start.y)>12){ if(chatLongPressTimerRef.current) clearTimeout(chatLongPressTimerRef.current); chatLongPressTimerRef.current=null; chatLongPressStartRef.current=null; } }} onPointerUp={() => { if(chatLongPressTimerRef.current) clearTimeout(chatLongPressTimerRef.current); chatLongPressTimerRef.current=null; chatLongPressStartRef.current=null; }} onPointerCancel={() => { if(chatLongPressTimerRef.current) clearTimeout(chatLongPressTimerRef.current); chatLongPressTimerRef.current=null; chatLongPressStartRef.current=null; }} onContextMenu={(event) => { event.preventDefault(); setOpenChatMessageMenuId(message.id); }} onTouchStart={(event) => { const touch = event.touches[0]; chatSwipeStart.current = { x: touch.clientX, y: touch.clientY, row: event.currentTarget, dragging: false }; }} onTouchMove={(event) => { const start = chatSwipeStart.current; if (!start?.row) return; const touch = event.touches[0]; const deltaX = touch.clientX - start.x; const deltaY = touch.clientY - start.y; if (deltaX < -8 && Math.abs(deltaX) > Math.abs(deltaY) * 1.15) { start.dragging = true; const bubble = start.row.querySelector(".chat-bubble") as HTMLDivElement | null; if (bubble) { bubble.style.transition = "none"; bubble.style.transform = "translateX(" + Math.max(-88, deltaX) + "px)"; } } }} onTouchEnd={(event) => { const start = chatSwipeStart.current; chatSwipeStart.current = null; if (!start) return; const touch = event.changedTouches[0]; const deltaX = touch.clientX - start.x; const deltaY = touch.clientY - start.y; const bubble = start.row?.querySelector(".chat-bubble") as HTMLDivElement | null; if (bubble) { bubble.style.transition = "transform .2s ease"; bubble.style.transform = "translateX(0)"; } if (deltaX < -65 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) setReplyingToMessage(message); }} onTouchCancel={() => { const start = chatSwipeStart.current; const bubble = start?.row?.querySelector(".chat-bubble") as HTMLDivElement | null; if (bubble) { bubble.style.transition = "transform .2s ease"; bubble.style.transform = "translateX(0)"; } chatSwipeStart.current = null; }}>
                              <div className={`chat-bubble ${sharedVideoUrl ? "chat-video-share-bubble" : isStructuredPostShare ? "chat-post-share-bubble" : ""}`} style={{position:"relative"}}>{openChatMessageMenuId === message.id && <div role="menu" style={{position:"absolute",zIndex:80,top:-8,left:message.sender_id===piUser.id?8:undefined,right:message.sender_id===piUser.id?undefined:8,transform:"translateY(-100%)",minWidth:154,padding:6,borderRadius:14,background:"#09251a",border:"1px solid rgba(116,220,165,.28)",boxShadow:"0 12px 32px rgba(0,0,0,.4)",display:"grid",gap:4}} onPointerDown={(event)=>event.stopPropagation()}><button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(message.content);showMessage(language==="ar"?"تم نسخ الرسالة":"Message copied");}catch{showMessage(translateAppMessage(language, "تعذر نسخ الرسالة", "Could not copy message"));}setOpenChatMessageMenuId(null);}} style={{padding:"10px 12px",border:0,borderRadius:9,background:"transparent",color:"#d9f5e5",textAlign:"start"}}>{language==="ar"?"نسخ الرسالة":"Copy message"}</button><button type="button" onClick={()=>{chatSelectionScrollTopRef.current=chatListRef.current?.scrollTop ?? chatScrollPositions.current[activeConversation.id] ?? 0;setChatSelectionMode(true);setSelectedChatMessageIds([message.id]);setOpenChatMessageMenuId(null);}} style={{padding:"10px 12px",border:0,borderRadius:9,background:"transparent",color:"#d9f5e5",textAlign:"start"}}>{translateAppMessage(language, "تحديد الرسائل", "Select messages")}</button>{message.sender_id===piUser.id && !isChatMedia && !isStructuredReelShare && !isStructuredPostShare && <button type="button" onClick={()=>{setEditingChatMessageId(message.id);setEditingChatMessageDraft(message.content);setOpenChatMessageMenuId(null);}} style={{padding:"10px 12px",border:0,borderRadius:9,background:"transparent",color:"#d9f5e5",textAlign:"start"}}>{translateAppMessage(language, "تعديل الرسالة", "Edit message")}</button>}<button type="button" onClick={()=>{setChatDeleteTarget(message);setOpenChatMessageMenuId(null);}} style={{padding:"10px 12px",border:0,borderRadius:9,background:"transparent",color:"#ffb5ad",textAlign:"start"}}>{translateAppMessage(language, "حذف الرسالة", "Delete message")}</button><button type="button" onClick={()=>setOpenChatMessageMenuId(null)} style={{padding:"8px 12px",border:0,borderRadius:9,background:"transparent",color:"#9cb8a8",textAlign:"start"}}>{translateAppMessage(language, "إغلاق", "Close")}</button></div>}
                                
                                {message.reply_to_message_id && (() => { const quoted = chatMessages.find((item) => item.id === message.reply_to_message_id); return quoted ? <button type="button" className="chat-quoted-message" onClick={() => { setReturnToChatMessageId(message.id); jumpToQuotedChatMessage(quoted.id); }} aria-label={translateAppMessage(language, "الانتقال إلى الرسالة الأصلية", "Jump to original message")}><strong>{quoted.sender_id === piUser.id ? (translateAppMessage(language, "أنت", "You")) : (activeConversation.other.display_name || activeConversation.other.username)}</strong><span>{getChatReplyPreviewText(quoted.content)}</span><small>{translateAppMessage(language, "اضغط للانتقال إلى الرسالة", "Tap to view original message")}</small></button> : <div className="chat-quoted-message"><strong>{translateAppMessage(language, "رسالة", "Message")}</strong><span>{translateAppMessage(language, "تم الرد على رسالة سابقة", "Reply to an earlier message")}</span></div>; })()}
                                {isStructuredPostShare && postShareData ? (
                                  <div className="chat-shared-post">
                                    <div className="chat-shared-post-heading"><FileText size={18}/><strong>{postShareData.title || (translateAppMessage(language, "منشور من LIVORA", "Post from LIVORA"))}</strong><span>{language === "ar" ? "منشور" : "POST"}</span></div>
                                    {sharedPersonalMessage && <div className="chat-shared-personal-message"><small>{translateAppMessage(language, "رسالة من صديقك", "A message for you")}</small><p>{sharedPersonalMessage}</p></div>}
                                    <button type="button" className="chat-shared-post-content chat-shared-post-open" onClick={() => { if (postShareData?.postId) openSharedPostInFeed(postShareData.postId); }} aria-label={translateAppMessage(language, "الانتقال إلى المنشور", "Open original post")}>{postShareData.content}</button>
                                    <div className="chat-shared-post-footer"><span><Sparkles size={14}/> LIVORA</span><small>{translateAppMessage(language, "منشور نصي", "Text post")}</small></div>
                                  </div>
                                ) : sharedVideoUrl ? (
                                  <div className="chat-shared-video">
                                    <div className="chat-shared-video-heading"><Film size={17}/><strong>{reelShareData?.title || (translateAppMessage(language, "مقطع من LIVORA", "Video from LIVORA"))}</strong><span>{language === "ar" ? "ريلز" : "REEL"}</span></div>
                                    {sharedPersonalMessage && <div className="chat-shared-personal-message"><small>{translateAppMessage(language, "رسالة من صديقك", "A message for you")}</small><p>{sharedPersonalMessage}</p></div>}
                                    {sharedVideoCaption && <p className="chat-shared-video-caption">{sharedVideoCaption}</p>}
                                    <div className="chat-shared-video-player" role="button" tabIndex={0} aria-label={translateAppMessage(language, "افتح الريلز", "Open Reel")} onClick={() => { if (reelShareData?.postId) openSharedReelInFeed(reelShareData.postId); }} onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && reelShareData?.postId) { event.preventDefault(); openSharedReelInFeed(reelShareData.postId); } }}>
                                      <video src={sharedVideoUrl} playsInline preload="auto" onPlay={(event) => { const activeVideo = event.currentTarget; document.querySelectorAll(".chat-shared-video-player video").forEach((video) => { if (video !== activeVideo) (video as HTMLVideoElement).pause(); }); }} onLoadedMetadata={(event) => { const video = event.currentTarget; if (Number.isFinite(video.duration) && video.duration > 0) video.currentTime = Math.min(0.8, video.duration * 0.05); }} onLoadedData={(event) => { event.currentTarget.classList.add("has-preview"); }} />
                                      <button type="button" className="chat-shared-video-play" aria-label={translateAppMessage(language, "تشغيل الفيديو", "Play video")} onClick={(event) => { event.stopPropagation(); if (reelShareData?.postId) openSharedReelInFeed(reelShareData.postId); }}><Play size={28} fill="currentColor"/></button>
                                      <span className="chat-shared-video-hint">{translateAppMessage(language, "اضغط لمشاهدة المقطع", "Tap to watch")}</span>
                                    </div>
                                  </div>
                                ) : (isStoryReply || isStoryReaction) && storyMessageData ? (
                                   <div className="chat-story-reply-message">
                                     {linkedStory ? (
                                       <button type="button" className="chat-story-reply-preview chat-story-reply-preview-button" onClick={() => {
                                         if (new Date(linkedStory.expires_at).getTime() <= Date.now()) return;
                                         storyAudioRef.current?.pause();
                                         storyAudioRef.current = null;
                                         setActiveStory(linkedStory);
                                       }} aria-label={translateAppMessage(language, "فتح القصة الأصلية", "Open original story")}>
                                         {storyMessageData.storyMediaUrl && <img src={storyMessageData.storyMediaUrl} alt="" loading="lazy"/>}
                                         <div className="chat-story-reply-preview-shade"/>
                                         <span>{translateAppMessage(language, "عرض القصة", "VIEW STORY")}</span>
                                       </button>
                                     ) : (
                                       <div className="chat-story-reply-unavailable" aria-label={translateAppMessage(language, "القصة غير متوفرة", "Story unavailable")}>
                                         <Clock3 size={22}/>
                                         <strong>{translateAppMessage(language, "القصة غير متوفرة", "Story unavailable")}</strong>
                                         <small>{translateAppMessage(language, "انتهت صلاحية القصة أو تم حذفها", "This story expired or was deleted")}</small>
                                       </div>
                                     )}
                                     <div className="chat-story-reply-content">
                                       <div className="chat-story-reply-label">{isStoryReaction ? (translateAppMessage(language, "تفاعل مع القصة", "Reacted to story")) : (translateAppMessage(language, "رد على القصة", "Replied to story"))}</div>
                                       {storyMessageData.storyCaption && <small className="chat-story-reply-caption">{storyMessageData.storyCaption}</small>}
                                       <p>{isStoryReaction ? (storyMessageData.reaction || "❤️") : storyMessageData.message}</p>
                                     </div>
                                   </div>
                                 ) : isChatMedia && chatMedia ? (
                                  <div className="chat-media-message">
                                    {chatMedia.kind === "image" && chatMediaUrl ? <button type="button" className="chat-image-preview-trigger" onClick={() => setChatImagePreview({ url: chatMediaUrl, path: chatMedia.path, name: chatMedia.name })} aria-label={translateAppMessage(language, "عرض الصورة بالحجم الكامل", "View image full size")}><img src={chatMediaUrl} alt={chatMedia.name}/></button> : null}
                                    {chatMedia.kind === "audio" && chatMediaUrl ? <ChatVoicePlayer src={chatMediaUrl} language={language}/> : null}
                                    {(chatMedia.kind === "video" || chatMedia.mime?.startsWith("video/") || /\\.(mp4|webm|mov|m4v|ogv)$/i.test(chatMedia.name)) && chatMediaUrl ? <div className="chat-video-attachment-wrap"><video className="chat-video-attachment" src={chatMediaUrl} controls playsInline preload="metadata" aria-label={chatMedia.name}/><button type="button" className="chat-video-download" onPointerDown={(event) => event.stopPropagation()} onTouchStart={(event) => event.stopPropagation()} onClick={async (event) => { event.preventDefault(); event.stopPropagation(); showMessage(translateAppMessage(language, "جارٍ تجهيز الفيديو للحفظ...", "Preparing video download...")); try { await downloadChatMediaFile(chatMedia.path, chatMedia.name); showMessage(translateAppMessage(language, "تم تجهيز الفيديو. تحقق من التنزيلات.", "Video download prepared. Check your downloads.")); } catch (error) { console.error("LIVORA video download failed:", error); showMessage(translateAppMessage(language, "تعذر حفظ الفيديو. حاول مرة أخرى.", "Could not save video. Please try again.")); } }}><Download size={16}/><span>{translateAppMessage(language, "حفظ الفيديو", "Save video")}</span></button></div> : null}
                                    {chatMedia.kind === "file" && !chatMedia.mime?.startsWith("video/") && !/\\.(mp4|webm|mov|m4v|ogv)$/i.test(chatMedia.name) && chatMediaUrl ? <a className="chat-file-download" href={chatMediaUrl} target="_blank" rel="noreferrer"><Paperclip size={17}/><span>{chatMedia.name}</span><small>{(chatMedia.size / 1024 / 1024).toFixed(2)} MB</small></a> : null}
                                    {!chatMediaUrl && <span className="chat-media-pending">{translateAppMessage(language, "جارٍ تحميل المرفق...", "Loading attachment...")}</span>}
                                  </div>
                                ) : editingChatMessageId === message.id ? (
                                  <form className="chat-message-edit-form" onSubmit={(event) => { event.preventDefault(); void saveEditedChatMessage(message); }}>
                                    <textarea value={editingChatMessageDraft} onChange={(event) => setEditingChatMessageDraft(event.target.value)} maxLength={5000} autoFocus aria-label={translateAppMessage(language, "تعديل نص الرسالة", "Edit message text")} />
                                    <div><button type="button" disabled={chatMessageSaving} onClick={() => { setEditingChatMessageId(null); setEditingChatMessageDraft(""); }}>{translateAppMessage(language, "إلغاء", "Cancel")}</button><button type="submit" disabled={chatMessageSaving || !editingChatMessageDraft.trim()}>{chatMessageSaving ? (translateAppMessage(language, "جارٍ الحفظ...", "Saving...")) : (translateAppMessage(language, "حفظ", "Save"))}</button></div>
                                  </form>
                                ) : <p>{message.content}</p>}
                                <small>{new Date(message.created_at).toLocaleTimeString(language === "ar" ? "ar" : language, { hour: "2-digit", minute: "2-digit" })}{message.sender_id === piUser.id && <span>{message.read_at ? " · ✓✓" : " · ✓"}</span>}{message.edited_at && <span className="chat-message-edited">{translateAppMessage(language, " · تم التعديل", " · edited")}</span>}</small>
                                <div style={{display:"flex",alignItems:"center",gap:5,marginTop:7,flexWrap:"wrap"}}>
                                  {privateReactionEmojis.map(emoji => {
                                    const matching = privateChatReactions.filter(item => item.message_id === message.id && item.emoji === emoji);
                                    const selectedByMe = matching.some(item => item.user_id === piUser.id);
                                    return <button key={emoji} type="button" aria-pressed={selectedByMe} onClick={() => void togglePrivateChatReaction(message,emoji)} style={{appearance:"none",position:"relative",display:"inline-flex",alignItems:"center",justifyContent:"center",width:30,height:30,minWidth:30,padding:0,borderRadius:8,border:selectedByMe?"1px solid rgba(74,222,128,.85)":"1px solid rgba(190,230,202,.14)",background:selectedByMe?"rgba(34,197,94,.28)":"rgba(3,18,10,.38)",fontSize:15,lineHeight:1,cursor:"pointer"}}>{emoji}{matching.length>0&&<small style={{position:"absolute",bottom:-5,insetInlineEnd:-4,minWidth:11,height:11,padding:"0 2px",borderRadius:7,background:"#14532d",color:"#dcfce7",fontSize:8,lineHeight:"11px"}}>{matching.length}</small>}</button>;
                                  })}
                                  <button type="button" aria-label={translateAppMessage(language, "إيموجيات إضافية", "More reactions")} onClick={() => setExpandedPrivateReactionPicker(current => current === message.id ? null : message.id)} style={{appearance:"none",width:30,height:30,minWidth:30,padding:0,borderRadius:8,border:"1px solid rgba(134,239,172,.28)",background:"rgba(20,65,42,.7)",color:"#a7e9bf",fontSize:19,lineHeight:1,cursor:"pointer"}}>+</button>
                                </div>
                                {expandedPrivateReactionPicker === message.id && <div style={{display:"grid",gridTemplateColumns:"repeat(6,30px)",gap:6,width:"max-content",maxWidth:"100%",marginTop:7,padding:8,borderRadius:12,border:"1px solid rgba(134,239,172,.18)",background:"rgba(3,18,10,.96)"}}>
                                  {extraPrivateReactionEmojis.map(emoji => <button key={emoji} type="button" onClick={() => {setExpandedPrivateReactionPicker(null);void togglePrivateChatReaction(message,emoji);}} style={{appearance:"none",display:"inline-flex",alignItems:"center",justifyContent:"center",width:30,height:30,minWidth:30,padding:0,borderRadius:8,border:"1px solid rgba(190,230,202,.12)",background:"rgba(20,50,35,.72)",fontSize:16,lineHeight:1,cursor:"pointer"}}>{emoji}</button>)}
                                </div>}
                              </div>
                            </div>
                            </Fragment>
                          );
                        })}
                      </div>
                      {(blockedUserIds.includes(activeConversation.other.id) || blockedByUserIds.includes(activeConversation.other.id)) ? (
                        <div className="chat-composer chat-blocked-notice" role="status" style={{display:"flex",alignItems:"center",justifyContent:"center",gap:10,padding:16,textAlign:"center",color:"#a8f0c5"}}>
                          <ShieldCheck size={20}/>
                          <span>{translateAppMessage(language, "ستظل هذه المحادثة محفوظة، لكن إرسال الرسائل متوقف بسبب الحظر.", "This conversation is kept, but messaging is disabled because of a block.")}</span>
                        </div>
                      ) : (
                        <form className="chat-composer" onSubmit={(event) => { event.preventDefault(); void sendChatMessage(); }}>
                          {replyingToMessage && <div className="chat-reply-preview"><div><strong>{language === "ar" ? ("الرد على " + (replyingToMessage.sender_id === piUser.id ? "رسالتك" : (activeConversation.other.display_name || activeConversation.other.username))) : ("Replying to " + (replyingToMessage.sender_id === piUser.id ? "yourself" : (activeConversation.other.display_name || activeConversation.other.username)))}</strong><span>{getChatReplyPreviewText(replyingToMessage.content)}</span></div><button type="button" onClick={() => setReplyingToMessage(null)} aria-label={translateAppMessage(language, "إلغاء الرد", "Cancel reply")}><X size={17}/></button></div>}
                          {chatAttachment && <div className="chat-reply-preview chat-attachment-preview"><div><strong>{translateAppMessage(language, "المرفق جاهز للإرسال", "Attachment ready")}</strong><span>{chatAttachment.name}</span></div><button type="button" onClick={() => setChatAttachment(null)} aria-label={translateAppMessage(language, "إزالة المرفق", "Remove attachment")}><X size={17}/></button></div>}
                          <div className="chat-composer-tools">
                            <input ref={chatFileInputRef} type="file" accept="image/*,audio/*,video/mp4,video/webm,application/pdf,text/plain" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) setChatAttachment(file); event.currentTarget.value = ""; }}/>
                            <button type="button" className="chat-tool-button" onClick={() => chatFileInputRef.current?.click()} disabled={chatAttachmentUploading || chatSending} aria-label={translateAppMessage(language, "إرفاق صورة أو ملف", "Attach image or file")}><Paperclip size={18}/></button>
                            <button type="button" className={chatRecording ? "chat-tool-button recording" : "chat-tool-button"} onClick={() => void toggleChatRecording()} disabled={chatAttachmentUploading || chatSending} aria-label={chatRecording ? (language === "ar" ? "إيقاف التسجيل" : "Stop recording") : (language === "ar" ? "تسجيل رسالة صوتية" : "Record voice message")}><Mic size={18}/></button>
                          </div>
                          <MentionComposer as="input" value={chatDraft} onChange={handleChatDraftChange} onBlur={stopChatTypingBroadcast} maxLength={5000} placeholder={chatRecording ? (language === "ar" ? "جارٍ تسجيل رسالة صوتية..." : "Recording voice message...") : (language === "ar" ? "اكتب رسالتك..." : "Write a message...")} ariaLabel={translateAppMessage(language, "نص الرسالة", "Message text")} disabled={chatRecording || chatAttachmentUploading}/>
                          {chatAttachment ? <button type="button" disabled={chatAttachmentUploading} onClick={() => void uploadChatAttachment(chatAttachment, chatAttachment.type.startsWith("image/") ? "image" : chatAttachment.type.startsWith("audio/") ? "audio" : chatAttachment.type.startsWith("video/") || ["mp4","webm","mov","m4v","ogv","mkv"].includes(chatAttachment.name.split(".").pop()?.toLowerCase()||"") ? "video" : "file")}>{chatAttachmentUploading ? <RotateCw size={18}/> : <Send size={19}/>}</button> : <button type="submit" disabled={!chatDraft.trim() || chatSending || chatAttachmentUploading}><Send size={19}/></button>}
                        </form>
                      )}
                    </div>
                  ) : (
                    <div className="chat-layout">
                      <div id="chat-groups-create-top" style={{ display: "flex", justifyContent: "flex-start", marginBottom: 12 }} />
                      <div className="chat-search-box"><Search size={18}/><input value={chatSearch} onChange={(event) => void searchChatUsers(event.target.value)} placeholder={translateAppMessage(language, "ابحث عن مستخدم بالاسم...", "Search users by username...")}/></div>
                      {chatResults.length > 0 && <div className="chat-search-results">{chatResults.map((profile) => <button key={profile.id} type="button" onClick={() => void startChatWith(profile)}><span className="chat-avatar">{profile.avatar_url ? <img src={profile.avatar_url} alt="" /> : (profile.display_name || profile.username).slice(0,1).toUpperCase()}</span><span><strong>{profile.display_name || profile.username}</strong><small>@{profile.username}</small><small className={isUserOnline(profile.id) ? "chat-presence-online" : "chat-presence-offline"}><i/>{isUserOnline(profile.id) ? (translateAppMessage(language, "نشط الآن", "Active now")) : (translateAppMessage(language, "غير نشط", "Offline"))}</small></span><MessageCircle size={17}/></button>)}</div>}
                      <div className="chat-list-heading"><strong>{translateAppMessage(language, "محادثاتك", "Your conversations")}</strong><span>{chatConversations.length}</span></div>
                      <div className="chat-list-tabs" role="tablist" aria-label={translateAppMessage(language, "تصفية المحادثات", "Filter conversations")}>
                        <button type="button" className={chatListFilter === "all" ? "active" : ""} onClick={() => setChatListFilter("all")}>{language === "ar" ? "الكل" : "All"}</button>
                        <button type="button" className={chatListFilter === "unread" ? "active" : ""} onClick={() => setChatListFilter("unread")}>{language === "ar" ? "غير المقروءة" : "Unread"}</button>
                        <button type="button" className={chatListFilter === "requests" ? "active" : ""} onClick={() => setChatListFilter("requests")}>{translateAppMessage(language, "الطلبات", "Requests")}{chatRequestConversationIds.length > 0 && <i>{chatRequestConversationIds.length}</i>}</button>
                        <button type="button" className={chatListFilter === "archived" ? "active" : ""} onClick={() => setChatListFilter("archived")}>{translateAppMessage(language, "الأرشيف", "Archived")}</button>
                      </div>
                      {chatLoading ? <div className="chat-empty-inline">{translateAppMessage(language, "جارٍ تحميل المحادثات...", "Loading conversations...")}</div> : (() => {
                        const visibleConversations = chatConversations
                          .filter((conversation) => {
                            const settings = chatSettings[conversation.id];
                            if (chatListFilter === "archived") return !!settings?.is_archived;
                            if (settings?.is_archived) return false;
                            if (chatListFilter === "unread") return (chatUnreadByConversation[conversation.id] || 0) > 0;
                            if (chatListFilter === "requests") return chatRequestConversationIds.includes(conversation.id);
                            if (chatListFilter === "all" && chatRequestConversationIds.includes(conversation.id)) return false;
                            return true;
                          })
                          .sort((a, b) => {
                            // New activity always wins; pinning only breaks ties.
                            const activityDiff = new Date(chatLastMessages[b.id]?.created_at || b.updated_at).getTime() - new Date(chatLastMessages[a.id]?.created_at || a.updated_at).getTime();
                            if (activityDiff) return activityDiff;
                            return Number(!!chatSettings[b.id]?.is_pinned) - Number(!!chatSettings[a.id]?.is_pinned);
                          });
                        return <div className="chat-conversation-list">{visibleConversations.length ? <>{visibleConversations.map((conversation) => {
                          const settings = chatSettings[conversation.id] || { is_pinned: false, is_muted: false, is_archived: false };
                          const last = chatLastMessages[conversation.id];
                          const unread = chatUnreadByConversation[conversation.id] || 0;
                          const preview = last ? (last.content.startsWith("LIVORA_REEL_SHARE::") ? (language === "ar" ? "🎬 تمت مشاركة مقطع" : "🎬 Shared a reel") : last.content.startsWith("LIVORA_CHAT_MEDIA::") ? (language === "ar" ? "📎 مرفق" : "📎 Attachment") : last.content.startsWith("LIVORA_STORY_REPLY::") ? (language === "ar" ? "↩ رد على قصتك" : "↩ Replied to your story") : last.content.startsWith("LIVORA_STORY_REACTION::") ? (language === "ar" ? "ابدأ المحادثة الآن" : "Start chatting") : last.content) : (language === "ar" ? "ابدأ المحادثة الآن" : "Start chatting");
                          return <div className={`chat-conversation-item ${unread ? "has-unread" : ""} ${settings.is_pinned ? "is-pinned" : ""}`} key={conversation.id}>
                            <button className="chat-conversation-open" type="button" onClick={() => void startChatWith(conversation.other)}>
                              <span className="chat-avatar">{conversation.other.avatar_url ? <img src={conversation.other.avatar_url} alt="" /> : (conversation.other.display_name || conversation.other.username).slice(0,1).toUpperCase()}</span>
                              <span className="chat-conversation-meta">
                                <strong>{conversation.other.display_name || conversation.other.username}{settings.is_pinned && <Pin size={12} fill="currentColor"/>}{settings.is_muted && <VolumeX size={12}/>}</strong>
                                <small className="chat-last-message-preview" title={preview} style={{display:"block",maxWidth:"100%",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",opacity:unread?1:.72,fontWeight:unread?700:400}}>{last?.sender_id === piUser?.id ? <><span style={{color:last.read_at?"#75dca5":"#8b9b91",marginInlineEnd:4}}>{last.read_at?"✓✓":"✓"}</span>{translateAppMessage(language, "أنت: ", "You: ")}</> : ""}{preview}</small>
                                <small className={isUserOnline(conversation.other.id) ? "chat-presence-online" : "chat-presence-offline"}><i/>{isUserOnline(conversation.other.id) ? (translateAppMessage(language, "نشط الآن", "Active now")) : (translateAppMessage(language, "غير نشط", "Offline"))}</small>
                              </span>
                              <span className="chat-conversation-side">{last && <time>{formatChatListTime(last.created_at)}</time>}{unread > 0 && <b>{unread > 99 ? "99+" : unread}</b>}</span>
                            </button>
                            <button type="button" className="chat-conversation-menu-trigger" aria-label={translateAppMessage(language, "خيارات المحادثة", "Conversation options")} onClick={() => setChatActionMenu(chatActionMenu === conversation.id ? null : conversation.id)}><MoreHorizontal size={20}/></button>
                            {chatActionMenu === conversation.id && <div className="chat-conversation-actions">
                              <button type="button" onClick={() => void updateChatSetting(conversation.id, { is_pinned: !settings.is_pinned })}><Pin size={15}/>{settings.is_pinned ? (language === "ar" ? "إلغاء التثبيت" : "Unpin") : (language === "ar" ? "تثبيت" : "Pin")}</button>
                              <button type="button" onClick={() => void updateChatSetting(conversation.id, { is_muted: !settings.is_muted })}><VolumeX size={15}/>{settings.is_muted ? (language === "ar" ? "إلغاء الكتم" : "Unmute") : (language === "ar" ? "كتم" : "Mute")}</button>
                              <button type="button" onClick={() => void updateChatSetting(conversation.id, { is_archived: !settings.is_archived })}><Archive size={15}/>{settings.is_archived ? (language === "ar" ? "إلغاء الأرشفة" : "Unarchive") : (language === "ar" ? "أرشفة" : "Archive")}</button>
                              <button type="button" className="chat-conversation-delete-trigger" onClick={() => { setChatConversationDeleteTarget(conversation.id); setChatActionMenu(null); }}><Trash2 size={15}/>{translateAppMessage(language, "حذف المحادثة", "Delete conversation")}</button>
                            </div>}
                          </div>;
                        })}</> : <div className="chat-empty"><MessageCircle size={30}/><h3>{chatListFilter === "unread" ? (language === "ar" ? "لا توجد رسائل غير مقروءة" : "No unread messages") : chatListFilter === "requests" ? (language === "ar" ? "لا توجد طلبات مراسلة" : "No message requests") : chatListFilter === "archived" ? (language === "ar" ? "الأرشيف فارغ" : "Archive is empty") : (language === "ar" ? "لا توجد لديك محادثات حتى الآن" : "No conversations yet")}</h3><p>{translateAppMessage(language, "ابحث عن اسم مستخدم بالأعلى لبدء محادثة.", "Search for a username above to start a conversation.")}</p></div>}<Suspense fallback={<div className="profile-empty">{translateAppMessage(language, "جارٍ تحميل القروبات...", "Loading groups...")}</div>}><ChatGroups userId={piUser.id} language={language} isArabic={language === "ar"} createButtonTargetId="chat-groups-create-top" /></Suspense></div>;
                      })()}
                    </div>
                  )}
                </section>
              ) : activePage === "profile" ? (
                <section className={`profile-page ${viewedProfile?.is_private && !followingIds.includes(viewedProfile.id) ? "is-private-locked" : ""}`}>
                  {viewedProfile && <div className="viewed-profile-nav"><button type="button" onClick={() => { setViewedProfile(null); setProfileTab("posts"); setActivePage(profileReturnPage === "profile" ? "profile" : profileReturnPage); }} aria-label={translateAppMessage(language, "الرجوع", "Back")}><ArrowRight size={20}/><span>{translateAppMessage(language, "رجوع", "Back")}</span></button></div>}
                  {showSubAccountProfilePreview && <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,padding:"12px 15px",marginBottom:12,borderRadius:15,border:"1px solid rgba(132,235,172,.2)",background:"rgba(22,63,40,.72)"}}><div><strong style={{display:"block",fontSize:13,color:"#a3f2c1"}}>{translateAppMessage(language, "معاينة حساب تجريبي", "Draft account preview")}</strong><small style={{display:"block",marginTop:4,color:"#9bb9a6",fontSize:11}}>{translateAppMessage(language, "لن يتم حفظ أي تغييرات حتى إنشاء الحساب.", "Nothing is saved until you create the account.")}</small></div><button type="button" onClick={() => { setShowSubAccountProfilePreview(false); setShowSubAccountSetupPage(true); }} style={{border:0,borderRadius:12,padding:"10px 13px",background:"linear-gradient(100deg,#9af7bd,#35d995)",color:"#052315",fontSize:12,fontWeight:950,whiteSpace:"nowrap"}}>{translateAppMessage(language, "رجوع للتعديل", "Back to edit")}</button></div>}
                  <div className="profile-header-card profile-header-pro">
                    <div className="profile-identity profile-identity-pro">
                      <div
                        className={`profile-avatar-wrap profile-avatar-pro ${!showSubAccountProfilePreview && stories.some(story => story.user_id === (viewedProfile?.id || piUser?.id) && new Date(story.expires_at).getTime() > Date.now()) ? "has-active-story" : ""} ${viewedProfile && viewedProfile.id !== piUser?.id && stories.filter(story => story.user_id === viewedProfile.id && new Date(story.expires_at).getTime() > Date.now()).length > 0 && stories.filter(story => story.user_id === viewedProfile.id && new Date(story.expires_at).getTime() > Date.now()).every(story => seenStoryIds.has(story.id)) ? "story-seen" : ""}`}
                        role="button"
                        tabIndex={0}
                        aria-label={translateAppMessage(language, "فتح القصة", "Open story")}
                        onPointerDown={() => {
                          const ownerId = viewedProfile?.id || piUser?.id;
                          const hasStory = !showSubAccountProfilePreview && stories.some(story => story.user_id === ownerId && new Date(story.expires_at).getTime() > Date.now());
                          if (!hasStory) startProfileImagePress(showSubAccountProfilePreview ? subAccountAvatarPreview : viewedProfile ? viewedProfile.avatar_url : profileAvatarUrl);
                        }}
                        onPointerUp={cancelProfileImagePress}
                        onPointerLeave={cancelProfileImagePress}
                        onPointerCancel={cancelProfileImagePress}
                        onClick={() => {
                          if (showSubAccountProfilePreview) return;
                          const ownerId = viewedProfile?.id || piUser?.id;
                          const profileStory = stories.filter(story => story.user_id === ownerId && new Date(story.expires_at).getTime() > Date.now()).sort((a,b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())[0];
                          if (profileStory) {
                            cancelProfileImagePress();
                            setStoryNavigationMode("profile");
                            setActiveStory(profileStory);
                          } else if (!viewedProfile && piUser) {
                            cancelProfileImagePress();
                            setShowStoryCreate(true);
                          }
                        }}
                        onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); (event.currentTarget as HTMLDivElement).click(); } }}
                        onContextMenu={(event) => event.preventDefault()}
                      >
                        {(showSubAccountProfilePreview ? subAccountAvatarPreview : viewedProfile ? viewedProfile.avatar_url : profileAvatarUrl) ? <img src={(showSubAccountProfilePreview ? subAccountAvatarPreview : viewedProfile ? viewedProfile.avatar_url : profileAvatarUrl) as string} alt="Profile" className="profile-avatar-image" draggable={false} /> : <span className="profile-avatar-letter">{(showSubAccountProfilePreview ? (subAccountDisplayName.trim() || subAccountUsername) : viewedProfile?.username || piUser?.username || "L").slice(0,1).toUpperCase()}</span>}
                        {!viewedProfile && !showSubAccountProfilePreview && showActivity && <i className="profile-online-dot" />}
                        {!viewedProfile && !showSubAccountProfilePreview && !stories.some(story => story.user_id === piUser?.id && new Date(story.expires_at).getTime() > Date.now()) && <i className="profile-story-add-badge"><Plus size={15}/></i>}
                      </div>
                      {profileImagePreview && createPortal(<div className="profile-image-preview-overlay" role="dialog" aria-modal="true" aria-label={translateAppMessage(language, "صورة الملف الشخصي", "Profile picture")} onClick={() => setProfileImagePreview(null)}>
                        <div className="profile-image-preview-content" onClick={(event) => event.stopPropagation()}>
                          <button type="button" className="profile-image-preview-close" onClick={() => setProfileImagePreview(null)} aria-label={translateAppMessage(language, "إغلاق", "Close dialog")}><X size={22}/></button>
                          <div className="profile-image-preview-photo-wrap" onPointerDown={onProfilePhotoPointerDown} onPointerMove={onProfilePhotoPointerMove} onPointerUp={onProfilePhotoPointerUp} onPointerCancel={onProfilePhotoPointerUp} onLostPointerCapture={onProfilePhotoPointerUp}><img className="profile-image-preview-backdrop" src={profileImagePreview} alt="" aria-hidden="true" draggable={false} /><img className="profile-image-preview-foreground" src={profileImagePreview} alt={translateAppMessage(language, "صورة الملف الشخصي", "Profile picture")} draggable={false} style={{ transform: `translate3d(${profilePhotoOffset.x}px, ${profilePhotoOffset.y}px, 0) scale(${profilePhotoScale})` }} /></div>
                          {!viewedProfile && <button type="button" className="profile-image-preview-edit" onClick={() => { setProfileImagePreview(null); setShowProfileEditor(true); }} aria-label={translateAppMessage(language, "تعديل صورة الملف الشخصي", "Edit profile picture")}><Pencil size={21}/></button>}
                          <div className="profile-image-preview-actions">
                            <button type="button" onClick={() => { setProfileImagePreview(null); setShowStoryCreate(true); }}><span><Sparkles size={23}/></span><strong>{translateAppMessage(language, "إضافة قصة", "Add to story")}</strong></button>
                            <button type="button" onClick={() => setProfileQrOpen(true)}><span><QrCode size={23}/></span><strong>{translateAppMessage(language, "رمز QR", "QR code")}</strong></button>
                            <button type="button" onClick={() => { const url = getProfileShareUrl(viewedProfile?.username || piUser?.username); if (navigator.share) void navigator.share({ title: "LIVORA", text: `${translateAppMessage(language, "شاهد الملف الشخصي على LIVORA", "Profile sharing message")} · ${viewedProfile?.display_name || viewedProfile?.username || piUser?.username}`, url }).catch((error) => { if (error?.name !== "AbortError") showMessage(language === "ar" ? "تعذرت المشاركة حالياً" : "Sharing is unavailable right now"); }); else void navigator.clipboard?.writeText(url).then(() => showMessage(language === "ar" ? "تم نسخ رابط الملف الشخصي للمشاركة" : "Profile link copied to share")); }}><span><Send size={23}/></span><strong>{translateAppMessage(language, "مشاركة الملف الشخصي", "Share profile")}</strong></button>
                          </div>
                        </div>
                      </div>, document.body)}
                      {profileQrOpen && createPortal(<div className="profile-qr-overlay" role="dialog" aria-modal="true" onClick={() => setProfileQrOpen(false)}><div className="profile-qr-card" onClick={(event) => event.stopPropagation()}><button type="button" className="profile-image-preview-close" onClick={() => setProfileQrOpen(false)} aria-label={language === "ar" ? "إغلاق" : "Close"}><X size={22}/></button><h3>{translateAppMessage(language, "رمز QR للملف الشخصي", "Profile QR code")}</h3><img src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(getProfileShareUrl(viewedProfile?.username || piUser?.username))}`} alt="Profile QR code"/><p>{translateAppMessage(language, "امسح الرمز لفتح الملف الشخصي", "Scan to open this profile")}</p></div></div>, document.body)}
                      <div className="profile-stats-row profile-stats-pro">
                        <button type="button" onClick={() => setProfileTab("posts")}><strong>{showSubAccountProfilePreview ? 0 : profileAuthoredPostCount}</strong><span>{translateAppMessage(language, "منشور", "Posts")}</span></button>
                        <button type="button" onClick={() => void openFollowList("followers", viewedProfile?.id)}><strong>{showSubAccountProfilePreview ? "0" : new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.max(0, Number.isFinite(Number(viewedProfile ? viewedFollowerCount : followerCount)) ? Number(viewedProfile ? viewedFollowerCount : followerCount) : 0))}</strong><span>{translateAppMessage(language, "متابع", "Followers")}</span></button>
                        <button type="button" onClick={() => void openFollowList("following", viewedProfile?.id)}><strong>{showSubAccountProfilePreview ? "0" : new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.max(0, Number.isFinite(Number(viewedProfile ? viewedFollowingCount : followingCount)) ? Number(viewedProfile ? viewedFollowingCount : followingCount) : 0))}</strong><span>{translateAppMessage(language, "يتابع", "Following count")}</span></button>
                      </div>
                    </div>
                    <div className="profile-name-block profile-name-pro">
                      <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap"}}><h2>{showSubAccountProfilePreview ? (subAccountDisplayName.trim() || translateAppMessage(language, "اسمك الظاهر", "Your display name")) : viewedProfile?.display_name || viewedProfile?.username || profileDisplayName || piUser?.username || translateAppMessage(language, "عضو LIVORA", "LIVORA Member")}</h2>{!showSubAccountProfilePreview && (viewedProfile ? !!viewedProfile.is_premium_verified : premiumSubscription?.status === "active") && <span title={translateAppMessage(language,"مشترك LIVORA Premium موثّق","Verified LIVORA Premium subscriber")} aria-label={translateAppMessage(language,"مشترك موثّق","Verified subscriber")} style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:21,height:21,borderRadius:"50%",background:"linear-gradient(145deg,#a6ffd0,#22c77b)",color:"#07351f",boxShadow:"0 0 12px rgba(66,231,145,.38)"}}><ShieldCheck size={14} strokeWidth={2.8}/></span>}</div>
                      <span dir="ltr" style={showSubAccountProfilePreview ? {unicodeBidi:"isolate"} : undefined}>@{showSubAccountProfilePreview ? subAccountUsername : viewedProfile?.username || profileUsername || piUser?.username || "pioneer"}</span>
                    </div>
                     {(() => { const bioText = showSubAccountProfilePreview ? (subAccountBio || translateAppMessage(language, "أضف نبذة تعريفية عن نفسك 💚", "Add a bio about yourself 💚")) : viewedProfile ? (viewedProfile.bio || translateAppMessage(language, "لا توجد نبذة تعريفية.", "No bio yet.")) : (profileBio || translateAppMessage(language, "أضف نبذة تعريفية عن نفسك 💚", "Add a bio about yourself 💚")); const bioIsLong = bioText.length > 110 || bioText.split("\n").length > 3; return <><p className="profile-bio profile-bio-pro" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", display: profileBioExpanded && bioIsLong ? "block" : "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: profileBioExpanded ? "unset" : 3, overflow: profileBioExpanded ? "visible" : "hidden" }}><MentionText text={bioText} onMentionClick={(username) => { void openMentionedProfile(username); }}/></p>{bioIsLong && <button type="button" className="profile-bio-more" onClick={() => setProfileBioExpanded(value => !value)}>{profileBioExpanded ? translateAppMessage(language, "أقل", "Less") : translateAppMessage(language, "المزيد", "More")}</button>}</>; })()}
                    {!showSubAccountProfilePreview && ((viewedProfile?.location || profileLocation) || (viewedProfile?.website || profileWebsite)) && <div className="profile-extra-info profile-extra-pro">{(viewedProfile?.location || profileLocation) && <span><MapPin size={15}/>{viewedProfile?.location || profileLocation}</span>}{(viewedProfile?.website || profileWebsite) && <a href={String(viewedProfile?.website || profileWebsite).startsWith("http") ? String(viewedProfile?.website || profileWebsite) : "https://" + (viewedProfile?.website || profileWebsite)} target="_blank" rel="noreferrer"><Link2 size={15}/>{viewedProfile?.website || profileWebsite}</a>}</div>}
                    <div className="profile-action-buttons profile-actions-pro">
                      {viewedProfile ? <>
                        <button className={`profile-primary-action profile-relationship-action ${followingIds.includes(viewedProfile.id) ? "is-following" : ""}`} type="button" disabled={followActionBusyId === viewedProfile.id} onClick={() => void toggleFollowProfile(viewedProfile)}>{followingIds.includes(viewedProfile.id) ? (viewedFollowsMe ? translateAppMessage(language, "أصدقاء", "Friends") : translateAppMessage(language, "متابع", "Following")) : viewedProfile.is_private && outgoingFollowRequestIds.includes(viewedProfile.id) ? translateAppMessage(language, "تم إرسال الطلب", "Requested") : viewedProfile.is_private ? translateAppMessage(language, "طلب متابعة", "Follow request") : viewedFollowsMe ? translateAppMessage(language, "رد المتابعة", "Follow back") : translateAppMessage(language, "متابعة", "Follow action")}</button>
                        <button className="profile-secondary-action profile-message-action" type="button" onClick={() => { setActivePage("messages"); void startChatWith(viewedProfile); }}><MessageCircle size={17}/>{translateAppMessage(language, "مراسلة", "Message")}</button>
                      </> : <button className="profile-primary-action" type="button" onClick={() => showSubAccountProfilePreview ? (setShowSubAccountProfilePreview(false), setShowSubAccountSetupPage(true)) : setShowProfileEditor(true)}>{showSubAccountProfilePreview ? <ArrowRight size={18}/> : <UserRound size={18}/>}{showSubAccountProfilePreview ? translateAppMessage(language, "رجوع للتعديل", "Back to edit") : translateAppMessage(language, "تعديل الملف الشخصي", "Edit profile")}</button>}

                      {piUser && !showSubAccountProfilePreview && <div className="profile-safety-menu-wrap">
                        <button className="profile-safety-menu-trigger" type="button" aria-label={translateAppMessage(language, "المزيد من الخيارات", "More options")} aria-expanded={profileSafetyMenuOpen} onClick={() => setProfileSafetyMenuOpen(open => !open)}><MoreHorizontal size={22}/></button>
                        {profileSafetyMenuOpen && <>
                          <button className="profile-safety-menu-dismiss" type="button" aria-label={translateAppMessage(language, "إغلاق القائمة", "Close menu")} onClick={() => setProfileSafetyMenuOpen(false)}/>
                          <div className="profile-safety-menu" role="menu">
                            <button type="button" role="menuitem" onClick={() => { setProfileSafetyMenuOpen(false); const url = getProfileShareUrl(viewedProfile?.username || piUser?.username); void navigator.clipboard?.writeText(url).then(() => showMessage(language === "ar" ? "تم نسخ رابط الملف الشخصي" : "Profile link copied")).catch(() => showMessage(language === "ar" ? "تعذر نسخ الرابط" : "Could not copy link")); }}><Copy size={17}/>{translateAppMessage(language, "نسخ رابط الملف الشخصي", "Copy profile link")}</button>
                            <button type="button" role="menuitem" onClick={() => { setProfileSafetyMenuOpen(false); const url = getProfileShareUrl(viewedProfile?.username || piUser?.username); if (navigator.share) void navigator.share({ title: "LIVORA", text: language === "ar" ? `شاهد الملف الشخصي لـ ${viewedProfile?.display_name || viewedProfile?.username || piUser?.username} على LIVORA` : `View ${viewedProfile?.display_name || viewedProfile?.username || piUser?.username} on LIVORA`, url }).catch((error) => { if (error?.name !== "AbortError") showMessage(language === "ar" ? "تعذرت المشاركة حالياً" : "Sharing is unavailable right now"); }); else void navigator.clipboard?.writeText(url).then(() => showMessage(language === "ar" ? "تم نسخ رابط الملف الشخصي للمشاركة" : "Profile link copied to share")); }}><Send size={17}/>{translateAppMessage(language, "مشاركة الملف الشخصي", "Share profile action")}</button>
                            {viewedProfile && <button type="button" role="menuitem" onClick={() => { setProfileSafetyMenuOpen(false); setReportTarget(viewedProfile); }}><ShieldCheck size={17}/>{translateAppMessage(language, "إبلاغ عن الحساب", "Report account")}</button>}
                            {viewedProfile && <button type="button" role="menuitem" disabled={blockActionBusy} onClick={() => { setProfileSafetyMenuOpen(false); void toggleBlockProfile(viewedProfile); }}><ShieldCheck size={17}/>{blockedUserIds.includes(viewedProfile.id) ? (translateAppMessage(language, "إلغاء الحظر", "Unblock")) : (translateAppMessage(language, "حظر الحساب", "Block account"))}</button>}
                          </div>
                        </>}
                      </div>}
                    </div>
                  </div>
                  {viewedProfile?.is_private && !followingIds.includes(viewedProfile.id) && <div className="private-profile-notice" role="status">
                    <div className="private-profile-lock-icon"><ShieldCheck size={30}/></div>
                    <strong>{translateAppMessage(language, "هذا الحساب خاص", "This account is private")}</strong>
                    <p>{translateAppMessage(language, "المنشورات والقصص والريلز متاحة للمتابعين الذين يوافق عليهم صاحب الحساب فقط.", "Posts, stories and Reels are visible only to followers approved by this account.")}</p>
                    <small>{outgoingFollowRequestIds.includes(viewedProfile.id) ? translateAppMessage(language, "تم إرسال طلب المتابعة. ستتمكن من مشاهدة المحتوى بعد الموافقة عليه.", "Your follow request is pending. You can view content after it is approved.") : translateAppMessage(language, "أرسل طلب متابعة للوصول إلى محتوى هذا الحساب.", "Send a follow request to access this account content.")}</small>
                  </div>}
                  {!viewedProfile?.is_private || followingIds.includes(viewedProfile.id) ? <>
                    {!showSubAccountProfilePreview && <Suspense fallback={<div className="profile-empty">{translateAppMessage(language, "جارٍ تحميل القصص...", "Loading stories...")}</div>}><StoryHighlights ownerId={viewedProfile?.id || piUser?.id || ""} viewerId={piUser?.id || ""} stories={stories} isOwner={!viewedProfile && !!piUser} language={language} translate={(arabic, english) => translateAppMessage(language, arabic, english)} /></Suspense>}
                  <div className="profile-tabs profile-tabs-expanded profile-tabs-pro">
                    <button className={profileTab === "posts" ? "active" : ""} onClick={() => setProfileTab("posts")} type="button">{translateAppMessage(language, "المنشورات", "Posts")}</button>
                    <button className={profileTab === "media" ? "active" : ""} onClick={() => setProfileTab("media")} type="button">{translateAppMessage(language, "الصور", "Photos")}</button>
                    <button className={profileTab === "reels" ? "active" : ""} onClick={() => setProfileTab("reels")} type="button"><Clapperboard size={15}/>{translateAppMessage(language, "ريلز", "Reels")}</button>
                    {!viewedProfile && !showSubAccountProfilePreview && <button className={profileTab === "reposts" ? "active" : ""} onClick={() => setProfileTab("reposts")} type="button"><Repeat2 size={15}/>{translateAppMessage(language, "إعادة النشر", "Reposts")}</button>}
                  </div>
                  {profileTab === "posts" || (!viewedProfile && (profileTab === "likes" || profileTab === "saved" || profileTab === "reposts")) ? (
                    <div className="profile-posts-list">
                      {(showSubAccountProfilePreview ? [] : profileTab === "posts" ? profileWrittenPosts : profileTab === "likes" ? posts.filter((post) => post.liked) : profileTab === "saved" ? posts.filter((post) => post.saved) : posts.filter((post) => profileRepostedIds.includes(String(post.id)))).length === 0 ? (
                        <div className="profile-empty"><Heart size={30}/><strong>{profileTab === "posts" ? translateAppMessage(language, "لم تنشر أي محتوى حتى الآن", "No posts yet") : profileTab === "likes" ? translateAppMessage(language, "لا توجد إعجابات حتى الآن", "No liked posts yet") : profileTab === "saved" ? translateAppMessage(language, "لا توجد منشورات محفوظة", "No saved posts") : translateAppMessage(language, "لا توجد منشورات معاد نشرها حتى الآن", "No reposts yet")}</strong><span>{translateAppMessage(language, "ستظهر منشوراتك هنا عند التفاعل معها.", "Posts will appear here as you interact with them.")}</span></div>
                      ) : null}
                      {(showSubAccountProfilePreview ? [] : profileTab === "posts" ? profileWrittenPosts : profileTab === "likes" ? posts.filter((post) => post.liked) : profileTab === "saved" ? posts.filter((post) => post.saved) : posts.filter((post) => profileRepostedIds.includes(String(post.id)))).map((post) => (
                        <article className="profile-post-card" key={post.id}>
                          <div className="profile-post-meta"><span className="profile-post-avatar" role={post.coauthorName ? "button" : undefined} tabIndex={post.coauthorName ? 0 : undefined} aria-label={post.coauthorName ? (language === "ar" ? "عرض حسابَي المنشور المشترك" : "View collaborative post profiles") : undefined} onClick={post.coauthorName ? () => setSelectedCollaborativePost(post) : undefined} onKeyDown={post.coauthorName ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedCollaborativePost(post); } } : undefined} style={post.coauthorName ? {position:"relative",overflow:"visible",width:46,flex:"0 0 46px",height:38,background:"transparent",cursor:"pointer"} : undefined}>{post.avatarUrl ? <img src={post.avatarUrl} alt={post.name} style={post.coauthorName ? {position:"absolute",left:0,top:2,width:36,height:36,borderRadius:"50%",border:"2px solid #39d98a",boxShadow:"0 2px 9px rgba(0,0,0,.35)",objectFit:"cover",zIndex:1} : {width:"100%",height:"100%",objectFit:"cover",borderRadius:"50%"}} loading="lazy"/> : (post.name || "L").slice(0,1).toUpperCase()}{post.coauthorName && <span style={{position:"absolute",right:0,top:4,width:32,height:32,boxSizing:"border-box",borderRadius:"50%",border:"2px solid #39d98a",background:"#102b20",boxShadow:"0 2px 9px rgba(0,0,0,.4)",overflow:"hidden",display:"grid",placeItems:"center",zIndex:2,fontSize:11}}>{post.coauthorAvatarUrl ? <img src={post.coauthorAvatarUrl} alt={post.coauthorName} style={{display:"block",width:28,height:28,minWidth:28,minHeight:28,borderRadius:"50%",objectFit:"cover"}} loading="lazy"/> : post.coauthorName.slice(0,1).toUpperCase()}</span>}</span><div><strong>{post.coauthorName ? `${post.name} & ${post.coauthorName}` : (post.name || viewedProfile?.display_name || viewedProfile?.username || profileDisplayName || piUser?.username)}</strong>{post.coauthorName && <small className="profile-post-collaboration-label">{language === "ar" ? "منشور مشترك" : "Collaborative post"}</small>}<small>{post.time}</small></div><MoreHorizontal size={20}/></div>
                          <p>{post.text}</p>
                          {post.mediaUrl && (/\.(mp4|webm|mov|m4v)(?:[?#].*)?$/i.test(post.mediaUrl) ? <video className="profile-post-media" src={post.mediaUrl} controls playsInline preload="metadata"/> : <img className="profile-post-media" src={post.mediaUrl} alt={post.text || "Post media"} loading="lazy"/>)}
                          <div className="profile-post-stats"><span><Heart size={16}/>{post.likes}</span><span><MessageCircle size={16}/>{post.comments}</span><button type="button" className="profile-repost-button" onClick={() => void toggleProfileRepost(post.id)}><Repeat2 size={15}/>{profileRepostedIds.includes(String(post.id)) ? translateAppMessage(language, "إلغاء إعادة النشر", "Undo repost") : translateAppMessage(language, "إعادة نشر", "Repost")} <span className="profile-repost-count">{(post.reposts || 0).toLocaleString()}</span></button></div>
                        </article>
                      ))}
                    </div>
                  ) : profileTab === "media" ? (
                    <div className="profile-media-grid">
                      {(showSubAccountProfilePreview ? [] : profileOwnerPosts.filter((post) => post.mediaUrl && !isVideoPost(post))).length === 0 ? (
                        <div className="profile-empty"><ImagePlus size={30}/><strong>{language === "ar" ? "لا توجد صور حتى الآن" : "No photos yet"}</strong><span>{translateAppMessage(language, "ستظهر هنا تلقائياً أي صورة أو مقطع فيديو تنشره.", "Photos and videos you publish will appear here.")}</span></div>
                      ) : (showSubAccountProfilePreview ? [] : profileOwnerPosts.filter((post) => post.mediaUrl && !isVideoPost(post))).map((post) => {
                        const mediaUrl = post.mediaUrl || "";
                        const isVideo = /\.(mp4|webm|mov|m4v)(?:[?#].*)?$/i.test(mediaUrl);
                        return (
                          <a className="profile-media-tile" href={mediaUrl} target="_blank" rel="noreferrer" key={post.id} aria-label={post.text || (isVideo ? translateAppMessage(language, "فيديو", "Video") : translateAppMessage(language, "صورة", "Photo"))}>
                            {isVideo ? <video src={mediaUrl} muted playsInline preload="metadata"/> : <img src={mediaUrl} alt={post.text || "LIVORA media"} loading="lazy"/>}
                            {isVideo && <span className="profile-media-video"><Clapperboard size={17}/></span>}
                          </a>
                        );
                      })}
                    </div>
                  ) : profileTab === "reels" ? (
                    <div className="profile-media-grid profile-reels-grid">
                      {showSubAccountProfilePreview || profileReelPosts.length === 0 ? (
                        <div className="profile-empty"><Clapperboard size={30}/><strong>{translateAppMessage(language, "لا توجد مقاطع ريلز حتى الآن", "No Reels yet")}</strong><span>{translateAppMessage(language, "ستظهر مقاطع الفيديو التي تنشرها هنا.", "Videos you publish will appear here.")}</span></div>
                      ) : sortedProfileReelPosts.map((post) => (
                        <button className="profile-media-tile profile-reel-tile" type="button" key={post.id} onClick={() => setProfileReelViewerIndex(sortedProfileReelPosts.findIndex((item) => item.id === post.id))}>
                          <ProfileReelThumbnail src={post.mediaUrl || ""} views={profileReelViewCounts[String(post.id)] || 0} pinned={profilePinnedReelIds.includes(String(post.id))} durationLabel=""/>
                          <span className="profile-media-video"><Clapperboard size={17}/></span>
                          {piUser && post.ownerId === piUser.id && <span className="profile-reel-manage" role="button" tabIndex={0} aria-label={language === "ar" ? "إدارة الريلز" : "Manage Reel"} onClick={(event) => { event.stopPropagation(); setProfileReelCaptionDraft(post.text || ""); setProfileReelManagePost(post); }} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); setProfileReelCaptionDraft(post.text || ""); setProfileReelManagePost(post); } }}><MoreHorizontal size={17}/></span>}
                        </button>
                      ))}
                      {profileReelViewerIndex !== null && sortedProfileReelPosts[profileReelViewerIndex] && createPortal((() => {
                        const post = sortedProfileReelPosts[profileReelViewerIndex];
                        const moveProfileReel = (direction: -1 | 1) => setProfileReelViewerIndex((current) => {
                          if (current === null) return null;
                          const next = current + direction;
                          return next < 0 || next >= sortedProfileReelPosts.length ? current : next;
                        });
                        return (
                          <div className="profile-reel-viewer" role="dialog" aria-modal="true" aria-label={language === "ar" ? "مشغل الريلز" : "Reels viewer"} onTouchStart={(event) => { if (event.touches.length === 1) profileReelTouchStartYRef.current = event.touches[0].clientY; }} onTouchEnd={(event) => { const start = profileReelTouchStartYRef.current; profileReelTouchStartYRef.current = null; if (start === null || !event.changedTouches.length) return; const delta = start - event.changedTouches[0].clientY; if (Math.abs(delta) > 55) moveProfileReel(delta > 0 ? 1 : -1); }} style={{position:"fixed",inset:0,zIndex:100500,background:"#030805",color:"#fff",display:"flex",flexDirection:"column",overflow:"hidden",touchAction:"pan-x"}}>
                            <nav className="profile-reel-topbar" aria-label={language === "ar" ? "التنقل بين الريلز" : "Reels navigation"}>
                              <button type="button" aria-label={language === "ar" ? "البحث" : "Search"} onClick={() => { setProfileReelViewerIndex(null); setShowReelDiscovery(true); }}><Search size={23}/></button>
                              <div className="profile-reel-active-tab"><Clapperboard size={22}/><span>{language === "ar" ? "ريلز" : "Reels"}</span></div>
                              <button type="button" aria-label={language === "ar" ? "إنشاء ريلز" : "Create Reel"} onClick={() => { setProfileReelViewerIndex(null); setShowVideoEditor(true); }}><Plus size={25}/></button>
                            </nav>
                            <div className="profile-reel-stage">
                              <video key={String(post.id)} src={post.mediaUrl || undefined} autoPlay muted={!reelSoundOn} playsInline loop controls={false} preload="auto" onClick={(event) => { const video = event.currentTarget; if (video.paused) void video.play().catch(() => showMessage(language === "ar" ? "اضغط لتشغيل الفيديو." : "Tap to play the video.")); else video.pause(); }} onTimeUpdate={(event) => { const video=event.currentTarget; const bar=video.parentElement?.querySelector<HTMLInputElement>(".profile-reel-progress-input"); if(bar && Number.isFinite(video.duration) && video.duration>0) bar.value=String(Math.round(video.currentTime/video.duration*1000)); }} onError={() => showMessage(language === "ar" ? "تعذر تحميل هذا الريلز. حاول مرة أخرى." : "Could not load this Reel. Please try again.")} style={{width:"100%",height:"100%",objectFit:"contain",background:"#000"}} />
                              <div className="profile-reel-side-actions">
                                <button type="button" onClick={() => void togglePost(post.id,"liked")} aria-label={language === "ar" ? "إعجاب" : "Like"} className={post.liked ? "is-liked" : ""}><Heart size={29} fill={post.liked?"currentColor":"none"}/><small>{post.likes.toLocaleString()}</small></button>
                                <button type="button" onClick={() => setReelSoundOn((current) => !current)} aria-label={reelSoundOn ? (language === "ar" ? "كتم الصوت" : "Mute") : (language === "ar" ? "تشغيل الصوت" : "Enable sound")}>{reelSoundOn ? <Volume2 size={28}/> : <VolumeX size={28}/>}<small>{language === "ar" ? "الصوت" : "Sound"}</small></button>
                                <button type="button" onClick={() => void openComments(post.id)} aria-label={language === "ar" ? "التعليقات" : "Comments"}><MessageCircle size={29}/><small>{post.comments.toLocaleString()}</small></button>
                                <button type="button" onClick={() => void toggleRepost(post)} aria-label={language === "ar" ? "إعادة النشر" : "Repost"} className={post.reposted ? "is-reposted" : ""}><Repeat2 size={27}/><small>{language === "ar" ? "إعادة" : "Repost"}</small><small>{(post.reposts || 0).toLocaleString()}</small></button>
                                <button type="button" onClick={() => { setShareReelPost(post); setSelectedReelRecipients([]); setReelShareMessage(""); setReelFriendSearch(""); if (!chatConversations.length) void loadChatConversations(); }} aria-label={language === "ar" ? "مشاركة" : "Share"}><Send size={27}/><small>{language === "ar" ? "الأصدقاء" : "Friends"}</small><small>{(post.shares || 0).toLocaleString()}</small></button>
                                <div className="profile-reel-more">
                                  <button type="button" aria-label={language === "ar" ? "المزيد من الخيارات" : "More options"} onClick={(event) => { event.stopPropagation(); event.currentTarget.parentElement?.classList.toggle("is-open"); }}><MoreHorizontal size={27}/><small>{language === "ar" ? "المزيد" : "More"}</small></button>
                                  <div className="profile-reel-more-menu">
                                    <button type="button" onClick={() => void copyReelLink(post)}><Copy size={18}/>{translateAppMessage(language,"نسخ الرابط","Copy link")}</button>
                                    <button type="button" onClick={() => void addReelToStory(post)}><Plus size={18}/>{translateAppMessage(language,"إضافة إلى قصتي","Add to my story")}</button>
                                    <button type="button" disabled={downloadingReelId===post.id} onClick={() => void downloadReelVideo(post)}><Download size={18}/>{downloadingReelId===post.id?translateAppMessage(language,"جارٍ التنزيل...","Downloading..."):translateAppMessage(language,"تنزيل الفيديو","Download video")}</button>
                                    <button type="button" onClick={() => void togglePost(post.id,"saved")}><Bookmark size={18}/>{post.saved?translateAppMessage(language,"إزالة من المحفوظات","Unsave"):translateAppMessage(language,"حفظ الفيديو","Save video")}</button>
                                    {piUser && post.ownerId && post.ownerId!==piUser.id && <button type="button" onClick={() => { setReportTarget({id:post.ownerId!,username:post.handle.replace(/^@/,""),display_name:post.name,avatar_url:post.avatarUrl||null,postId:post.id,contentLabel:language==="ar"?`ريلز @${post.handle.replace(/^@/,"")}`:`Reel by @${post.handle.replace(/^@/,"")}`});setReportReason("spam");setReportDetails(""); }}><Flag size={18}/>{translateAppMessage(language,"الإبلاغ عن الريلز","Report reel")}</button>}
                                    {piUser && post.ownerId===piUser.id && <button type="button" onClick={() => void togglePinnedReel(post)}><Pin size={18}/>{profilePinnedReelIds.includes(String(post.id))?translateAppMessage(language,"إلغاء التثبيت","Unpin"):translateAppMessage(language,"تثبيت في الملف الشخصي","Pin to profile")}</button>}
                                    {piUser && post.ownerId===piUser.id && <button type="button" onClick={() => {setProfileReelCaptionDraft(post.text||"");setProfileReelManagePost(post);}}><Pencil size={18}/>{translateAppMessage(language,"تعديل الوصف","Edit caption")}</button>}
                                    {piUser && post.ownerId===piUser.id && <button type="button" className="is-danger" onClick={() => void deleteOwnPost(post)}><Trash2 size={18}/>{translateAppMessage(language,"حذف الفيديو","Delete video")}</button>}
                                  </div>
                                </div>
                              </div>
                              <div className="profile-reel-author">
                                <div className="profile-reel-author-row"><strong>{post.name}</strong><span>{post.handle}</span></div>
                                {post.text.trim() && <p>{post.text}</p>}
                                <small>{profileReelViewerIndex+1} / {sortedProfileReelPosts.length}</small>
                              </div>
                              <div className="profile-reel-progress"><input className="profile-reel-progress-input" type="range" min="0" max="1000" step="1" defaultValue="0" aria-label={language==="ar"?"تقدم الفيديو":"Video progress"} onClick={(event)=>event.stopPropagation()} onChange={(event)=>{const video=event.currentTarget.closest(".profile-reel-stage")?.querySelector("video");if(video&&Number.isFinite(video.duration)&&video.duration>0)video.currentTime=Number(event.currentTarget.value)/1000*video.duration;}} /></div>
                              <div className="profile-reel-swipe-hint" aria-hidden="true">{profileReelViewerIndex+1} / {sortedProfileReelPosts.length}</div>
                              <div className="profile-reel-arrows"><button type="button" disabled={profileReelViewerIndex===0} onClick={() => moveProfileReel(-1)} aria-label={language==="ar"?"الريلز السابق":"Previous Reel"}><ChevronLeft size={22}/></button><button type="button" disabled={profileReelViewerIndex===sortedProfileReelPosts.length-1} onClick={() => moveProfileReel(1)} aria-label={language==="ar"?"الريلز التالي":"Next Reel"}><ChevronRight size={22}/></button></div>
                            </div>
                          </div>
                        );
                      })(), document.body)}
                      {profileReelManagePost && (
                        <div className="reel-manage-backdrop" role="presentation" onClick={() => setProfileReelManagePost(null)}>
                          <section className="reel-manage-dialog" dir={language === "ar" ? "rtl" : "ltr"} role="dialog" aria-modal="true" aria-labelledby="reel-manage-title" onClick={(event) => event.stopPropagation()}>
                            <div className="reel-manage-heading">
                              <div className="reel-manage-title-group">
                                <span className="reel-manage-mark"><Clapperboard size={31}/><Play className="reel-manage-mark-play" size={11} fill="currentColor"/></span>
                                <div className="reel-manage-title-copy"><span className="reel-manage-kicker">{language === "ar" ? "إدارة المحتوى" : "CONTENT MANAGEMENT"}</span><h3 id="reel-manage-title">{language === "ar" ? "إدارة الريلز" : "Manage Reel"}</h3><p>{language === "ar" ? "تحكّم في تفاصيل الريل الخاص بك" : "Control the details of your reel"}</p></div>
                              </div>
                              <button type="button" className="reel-manage-close" aria-label={language === "ar" ? "إغلاق" : "Close"} onClick={() => setProfileReelManagePost(null)}><X size={23}/></button>
                            </div>
                            <div className="reel-manage-section-divider" />
                            <label className="reel-manage-caption-label" htmlFor="profile-reel-caption"><FileText size={20}/>{language === "ar" ? "وصف المقطع" : "Reel caption"}</label>
                            <div className="reel-manage-caption-wrap">
                              <textarea id="profile-reel-caption" className="reel-manage-caption" value={profileReelCaptionDraft} onChange={(event) => setProfileReelCaptionDraft(event.target.value)} rows={3} maxLength={2200} />
                              <span className="reel-manage-char-count" dir="ltr">{Array.from(profileReelCaptionDraft.trim()).length.toLocaleString("en-US")} / 2,200</span>
                            </div>
                            <button type="button" className="reel-manage-save" onClick={() => void editOwnReelCaption(profileReelManagePost, profileReelCaptionDraft)}>{language === "ar" ? "حفظ الوصف" : "Save caption"}<span className="reel-manage-save-icon"><CheckCircle2 size={23}/></span></button>
                            <div className="reel-manage-actions">
                              <button type="button" onClick={() => { const target = profileReelManagePost; setProfileReelManagePost(null); void togglePinnedReel(target); }}><Pin size={23}/><span>{profilePinnedReelIds.includes(String(profileReelManagePost.id)) ? (language === "ar" ? "إلغاء التثبيت" : "Unpin") : (language === "ar" ? "تثبيت في الملف الشخصي" : "Pin to profile")}</span><ChevronRight className="reel-manage-action-chevron" size={20}/></button>
                              <button type="button" onClick={() => { const target = profileReelManagePost; setProfileReelManagePost(null); void copyReelLink(target); }}><Copy size={23}/><span>{language === "ar" ? "نسخ رابط الريلز" : "Copy Reel link"}</span><ChevronRight className="reel-manage-action-chevron" size={20}/></button>
                              <button type="button" className="reel-manage-delete" onClick={() => { const target = profileReelManagePost; setProfileReelManagePost(null); void deleteOwnPost(target); }}><Trash2 size={23}/><span>{language === "ar" ? "حذف الريلز" : "Delete Reel"}</span><ChevronRight className="reel-manage-action-chevron" size={20}/></button>
                            </div>
                          </section>
                        </div>
                      )}
                    </div>
                  ) : null}
                  </> : null}
                </section>              ) : (
                <section className="empty-state page-empty">
                  <div className="empty-icon"><Sparkles size={27} /></div>
                  <h3>{navigation.find((item) => item.id === activePage)?.label}</h3>
                  <p>{language === "ar" ? "هذه الصفحة قيد التطوير. سنضيف وظائفها الحقيقية ونختبرها قبل الإطلاق." : "This page is under development. Its features will be built and tested before launch."}</p>
                  <button className="primary-button" type="button" onClick={() => changePage("home")}>
                    <House size={18} />{t[0]}
                  </button>
                </section>
              )}
            </>
          )}
        </main>

        <aside className="right-rail">
          <div className="rail-card profile-rail">
            <div className="rail-cover" />
            <div className="rail-avatar">L</div>
            <strong>LIVORA</strong>
            <small>@livora · GLOBAL COMMUNITY</small>
            <p>{t[16]}</p>
            <div className="rail-divider" />
            <div className="rail-stat"><span>Community</span><strong>∞</strong></div>
          </div>

          <div className="rail-card trends-card">
            <div className="rail-heading"><TrendingUp size={18} /><strong>{t[17]}</strong></div>
            {["LIVORA", "Pi Network", "Community", "Technology"].map((tag, index) => (
              <button key={tag} className="trend-item" onClick={() => { setSearch(tag); changePage("explore"); }} type="button">
                <span><small>#{index + 1} TRENDING</small><strong>{tag}</strong></span>
                <TrendingUp size={17} />
              </button>
            ))}
          </div>

          <div className="rail-card">
            <div className="rail-heading"><Settings size={18} /><strong>{t[20]}</strong></div>
            <button className="trend-item" type="button" onClick={() => setLanguage("ar")}>
              <span><strong>العربية</strong></span><Globe size={17} />
            </button>
          </div>

          <div className="rail-footer">
            <span>{t[18]}</span><button className="privacy-footer-link" type="button" onClick={() => changePage("privacy")}>{language === "ar" ? "سياسة الخصوصية" : "Privacy Policy"}</button><small>© 2026 LIVORA</small>
          </div>
        </aside>
      </div>

      <nav className={`mobile-nav ${activeConversation !== null ? "chat-mode-hidden" : ""}`}>
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} className={activePage === item.id ? "mobile-selected" : ""} onClick={() => changePage(item.id)} type="button">
              <span className="mobile-nav-icon">
                <Icon size={21} />
                {item.id === "notifications" && unreadCount > 0 && <i className="mobile-notification-dot" />}
                {item.id === "messages" && unreadMessagesCount > 0 && <i className="mobile-message-count">{unreadMessagesCount > 9 ? "9+" : unreadMessagesCount}</i>}
              </span>
              <small>{item.label}</small>
            </button>
          );
        })}
      </nav>

      {showDeleteAccountConfirm && (
        <div className="modal-backdrop account-delete-confirm-backdrop" onClick={() => !accountDeleting && setShowDeleteAccountConfirm(false)}>
          <section className="create-modal account-delete-confirm" role="alertdialog" aria-modal="true" aria-labelledby="account-delete-confirm-title" dir={rtl ? "rtl" : "ltr"} onClick={(event) => event.stopPropagation()}>
            <div className="account-delete-confirm-icon"><Trash2 size={25}/></div>
            <span className="account-delete-eyebrow">{translateAppMessage(language, "أمان الحساب", "Account security")}</span>
            <h2 id="account-delete-confirm-title">{translateAppMessage(language, "تأكيد طلب حذف الحساب", "Confirm account deletion")}</h2>
            <p>{translateAppMessage(language, "سيُعلّق حسابك لمدة 30 يوماً قبل حذفه نهائياً. خلال هذه المدة، يمكنك تسجيل الدخول وإلغاء الطلب لاستعادة حسابك.", "Your account will be suspended for 30 days before permanent deletion. During this period, you can sign in and cancel the request to restore your account.")}</p>
            <div className="account-delete-notice"><ShieldCheck size={18}/><span>{translateAppMessage(language, "لن يُحذف حسابك فوراً؛ لديك 30 يوماً للتراجع عن الطلب.", "Your account will not be deleted immediately; you have 30 days to change your mind.")}</span></div>
            <div className="account-delete-confirm-actions">
              <button type="button" className="account-delete-cancel" disabled={accountDeleting} onClick={() => setShowDeleteAccountConfirm(false)}>{translateAppMessage(language, "إلغاء", "Cancel")}</button>
              <button type="button" className="account-delete-submit" disabled={accountDeleting} onClick={() => void deleteMyAccount()}>{accountDeleting ? (language === "ar" ? "جارٍ إرسال الطلب..." : "Submitting...") : (language === "ar" ? "تأكيد طلب الحذف" : "Confirm deletion request")}</button>
            </div>
          </section>
        </div>
      )}

      {accountDeletionRequest && (
        <div className="modal-backdrop" style={{ zIndex: 5000 }}>
          <section className="create-modal" role="alertdialog" aria-modal="true" dir={rtl ? "rtl" : "ltr"} style={{ width: "min(92vw, 480px)", padding: "28px", textAlign: "center" }}>
            <div style={{ width: 62, height: 62, margin: "0 auto 16px", borderRadius: "50%", display: "grid", placeItems: "center", background: "rgba(239,68,68,.12)", color: "#ef4444" }}><Trash2 size={28}/></div>
            <h2 style={{ margin: "0 0 10px", color: "#f3fff7" }}>{translateAppMessage(language, "حسابك بانتظار الحذف", "Your account is pending deletion")}</h2>
            <p style={{ color: "#b7c9be", lineHeight: 1.8 }}>{language === "ar" ? "حسابك غير متاح حالياً. سيتم حذفه نهائياً بعد انتهاء مهلة 30 يوماً، ويمكنك إلغاء الطلب الآن لاستعادة حسابك." : "Your account is currently unavailable. It will be permanently deleted after the 30-day waiting period. You can cancel the request now to restore your account."}</p>
            <p style={{ color: "#79e5aa", fontWeight: 700 }}>{translateAppMessage(language, "موعد الحذف النهائي المتوقع:", "Scheduled deletion date:")}<br/>{new Date(accountDeletionRequest.scheduled_for).toLocaleString(language === "ar" ? "ar-JO" : "en-US")}</p>
            <button type="button" disabled={accountDeleting} onClick={() => void cancelAccountDeletion()} style={{ width: "100%", minHeight: 48, border: 0, borderRadius: 14, background: "#35d995", color: "#052216", fontWeight: 800, marginTop: 14, cursor: "pointer" }}>{accountDeleting ? (language === "ar" ? "جارٍ الاستعادة..." : "Restoring...") : (language === "ar" ? "إلغاء طلب الحذف واستعادة حسابي" : "Cancel deletion and restore my account")}</button>
            <button type="button" onClick={() => void supabase.auth.signOut()} style={{ marginTop: 12, border: 0, background: "transparent", color: "#a9bdb1", padding: 10, cursor: "pointer" }}>{translateAppMessage(language, "تسجيل الخروج", "Sign out")}</button>
          </section>
        </div>
      )}

      {reportTarget && (
        <div className="modal-backdrop" style={{ zIndex: 2000 }} onClick={() => { if (!reportSubmitting) setReportTarget(null); }}>
          <section className="create-modal" onClick={event => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="report-user-title">
            <div className="modal-header"><div><span className="section-kicker">LIVORA SAFETY</span><h3 id="report-user-title">{reportTarget.postId || reportTarget.commentId ? translateAppMessage(language, "الإبلاغ عن المحتوى", "Report content") : translateAppMessage(language, "الإبلاغ عن المستخدم", "Report user")}</h3></div><button className="icon-button" type="button" disabled={reportSubmitting} onClick={() => setReportTarget(null)} aria-label="Close"><X size={20}/></button></div>
            <p style={{color:"#9bb5a5",fontSize:13,margin:"0 0 14px"}}>{translateAppMessage(language, "سيتم إرسال بلاغك بسرية إلى فريق المراجعة.", "Your report will be sent privately to the moderation team.")} <strong style={{color:"#eafff1"}}>{reportTarget.contentLabel || `@${reportTarget.username}`}</strong></p>
            <label className="profile-editor-label">{translateAppMessage(language, "سبب البلاغ", "Reason")}
              <select value={reportReason} onChange={event => setReportReason(event.target.value)} disabled={reportSubmitting}>
                <option value="spam">{translateAppMessage(language, "رسائل أو محتوى مزعج", "Spam")}</option>
                <option value="harassment">{translateAppMessage(language, "مضايقة أو تنمر", "Harassment or bullying")}</option>
                <option value="hate">{translateAppMessage(language, "خطاب كراهية", "Hate speech")}</option>
                <option value="violence">{translateAppMessage(language, "تهديد أو عنف", "Threats or violence")}</option>
                <option value="sexual_content">{translateAppMessage(language, "محتوى جنسي غير مناسب", "Inappropriate sexual content")}</option>
                <option value="scam">{translateAppMessage(language, "احتيال أو انتحال مالي", "Scam or fraud")}</option>
                <option value="impersonation">{translateAppMessage(language, "انتحال شخصية", "Impersonation")}</option>
                <option value="other">{translateAppMessage(language, "سبب آخر", "Other")}</option>
              </select>
            </label>
            <label className="profile-editor-label">{translateAppMessage(language, "تفاصيل إضافية (اختياري)", "Additional details (optional)")}
              <textarea rows={4} maxLength={1000} value={reportDetails} onChange={event => setReportDetails(event.target.value)} placeholder={translateAppMessage(language, "اشرح المشكلة باختصار...", "Briefly describe the issue...")}/>
            </label>
            <div className="modal-footer"><span>{translateAppMessage(language, "البلاغات الكيدية قد تؤثر على المجتمع.", "Please submit accurate reports.")}</span><button className="primary-button" type="button" disabled={reportSubmitting} onClick={() => void submitUserReport()}>{reportSubmitting ? translateAppMessage(language, "جارٍ الإرسال...", "Submitting...") : translateAppMessage(language, "إرسال البلاغ", "Submit report")}</button></div>
          </section>
        </div>
      )}

      {showProfileEditor && (
        <div className="modal-backdrop" onClick={() => setShowProfileEditor(false)}>
          <section className="create-modal profile-editor-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="profile-editor-title">
            <div className="modal-header"><div><span className="section-kicker">YOUR IDENTITY</span><h3 id="profile-editor-title">{language === "ar" ? "تعديل الملف الشخصي" : "Edit profile"}</h3></div><button className="icon-button" type="button" onClick={() => setShowProfileEditor(false)} aria-label="Close"><X size={20}/></button></div>
            <label className="profile-editor-hero-avatar">
              <span className="profile-editor-hero-photo">{profileAvatarUrl ? <img src={profileAvatarUrl} alt="Profile preview"/> : <UserRound size={34}/>}</span>
              <span className="profile-editor-camera"><ImagePlus size={18}/></span>
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const file=e.target.files?.[0]; if(file) void uploadProfileImage(file,"avatar"); e.currentTarget.value=""; }}/>
            </label>
            <label className="profile-editor-label">{language === "ar" ? "الاسم" : "Name"}<span className="profile-editor-input-icon"><UserRound size={18}/><input maxLength={40} value={profileDisplayName} onChange={(e) => setProfileDisplayName(e.target.value)} placeholder={piUser?.username}/></span></label>
            <label className="profile-editor-label">{language === "ar" ? "اسم المستخدم" : "Username"}<span className="profile-editor-input-icon"><strong>@</strong><input dir="ltr" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={24} value={profileUsername} onChange={(e) => setProfileUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g,""))} placeholder="username"/></span><small>{language === "ar" ? "3–24 حرفاً: الإنجليزية أو الأرقام أو _" : "3–24 characters: letters, numbers or _"}</small></label>
            <label className="profile-editor-label">{language === "ar" ? "السيرة الذاتية" : "Bio"}<MentionComposer maxLength={180} rows={3} value={profileBio} onChange={setProfileBio} placeholder={language === "ar" ? "احكِ للناس عن نفسك... واكتب @ لمنشن حساب" : "Tell people about yourself... type @ to mention an account"}/><small>{profileBio.length}/180</small></label>
            <label className="profile-editor-label">{language === "ar" ? "الموقع" : "Location"}<span className="profile-editor-input-icon"><MapPin size={18}/><input maxLength={80} value={profileLocation} onChange={(e) => setProfileLocation(e.target.value)} placeholder={language === "ar" ? "مثلاً: الأردن" : "e.g. Jordan"}/></span></label>
            <label className="profile-editor-label">{language === "ar" ? "رابط الموقع أو حساباتك" : "Website or social links"}<span className="profile-editor-input-icon"><Link2 size={18}/><input dir="ltr" maxLength={180} value={profileWebsite} onChange={(e) => setProfileWebsite(e.target.value)} placeholder="https://..."/></span></label>
            <div className="modal-footer"><span>{language === "ar" ? "تظهر التغييرات على ملفك" : "Changes appear on your profile"}</span><button className="primary-button" type="button" disabled={profileSaving} onClick={() => void saveProfileDetails()}>{profileSaving ? (translateAppMessage(language, "جارٍ الحفظ...", "Saving...")) : (language === "ar" ? "حفظ التغييرات" : "Save changes")}</button></div>
          </section>
        </div>
      )}

      {showVideoEditor && <Suspense fallback={<div className="profile-empty">{translateAppMessage(language, "جارٍ تجهيز محرر الفيديو...", "Preparing video editor...")}</div>}><VideoEditor language={language} onClose={()=>setShowVideoEditor(false)} onPublishAsReel={(file)=>{setReelFile(file);setReelCaption("");setShowVideoEditor(false);}} onUseAsStory={(file)=>{setStoryFile(file);setStoryCaption("");setShowVideoEditor(false);setShowStoryCreate(true);}} /></Suspense>}

      {reelFile && (
        <div className="modal-backdrop reel-publish-backdrop" onClick={() => { if (!reelPublishing) setReelFile(null); }}>
          <section className="create-modal reel-publish-modal" onClick={event => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="reel-publish-title">
            <div className="modal-header">
              <div><span className="section-kicker">LIVORA REELS</span><h3 id="reel-publish-title">{translateAppMessage(language, "نشر ريلز جديد", "Publish a new reel")}</h3></div>
              <button className="icon-button" type="button" disabled={reelPublishing} onClick={() => setReelFile(null)} aria-label="Close"><X size={20}/></button>
            </div>
            {reelPreviewUrl && <video className="reel-publish-preview" src={reelPreviewUrl} controls playsInline />}
            <label className="profile-editor-label">{translateAppMessage(language, "اكتب وصفاً للريلز", "Write a caption")}<MentionComposer rows={3} maxLength={500} value={reelCaption} onChange={setReelCaption} placeholder={translateAppMessage(language, "شارك فكرتك... وأضف وسوماً مثل #ضحك #الأردن", "Share your video... add hashtags like #fun #jordan")} disabled={reelPublishing}/><small className="reel-hashtag-hint">{translateAppMessage(language, "أضف # قبل الكلمة لإنشاء وسم. مثال: #ضحك #سيارات #الأردن", "Add # before a word to create a hashtag. Example: #fun #cars #jordan")}</small></label>
            {reelPublishing && <div className="reel-publish-progress"><div><span>{translateAppMessage(language, "جارٍ رفع ونشر الفيديو", "Uploading and publishing video")}</span><strong>{reelUploadProgress}%</strong></div><span><i style={{width: reelUploadProgress + "%"}}/></span></div>}
            <div className="modal-footer"><span>{translateAppMessage(language, "سيظهر الفيديو في صفحة الريلز والمنشورات.", "Your video will appear in Reels and posts.")}</span><button className="primary-button" type="button" disabled={reelPublishing} onClick={() => void publishReel()}>{reelPublishing ? translateAppMessage(language, "جارٍ النشر...", "Publishing...") : translateAppMessage(language, "نشر الريلز", "Publish reel")}<Film size={17}/></button></div>
          </section>
        </div>
      )}

      {showStoryCreate && (
        <div className="modal-backdrop story-modal-backdrop" onClick={() => { if (!storyUploading) setShowStoryCreate(false); }}>
          <section className={`story-create-modal story-create-pro ${storyFile ? "is-editing" : ""}`} onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="story-create-title">
            <div className="story-modal-top">
              <div className="story-modal-heading"><span className="story-modal-mark"><Sparkles size={17}/></span><div><span className="section-kicker">LIVORA MOMENTS</span><h3 id="story-create-title">{translateAppMessage(language, "شارك لحظتك", "Share a moment")}</h3><p>{translateAppMessage(language, "صورة أو فيديو يبقى لمدة 24 ساعة", "A photo or video that lasts 24 hours")}</p></div></div>
              <button className="story-modal-close" type="button" aria-label={translateAppMessage(language, "إغلاق", "Close")} onClick={() => setShowStoryCreate(false)}><X size={20}/></button>
            </div>
            {!storyFile && <div className="story-picker-grid">
              <label className="story-picker-option"><ImagePlus size={25}/><strong>{translateAppMessage(language, "اختيار صورة", "Choose photo")}</strong><small>{translateAppMessage(language, "JPG · PNG · WebP", "JPG · PNG · WebP")}</small><input type="file" accept="image/*" onChange={(event) => { const file=event.target.files?.[0]; if(file){ if(!file.type.startsWith("image/")) showMessage(translateAppMessage(language, "الملف المختار ليس صورة مدعومة.", "Please choose a supported image.")); else if(file.size>10*1024*1024) showMessage(translateAppMessage(language, "حجم الصورة يجب ألا يتجاوز 10MB.", "Photo must be 10MB or less.")); else { setStoryFile(file); setStoryImageFilter("original"); setStoryImageRotation(0); setStoryImageZoom(1); setStoryImageBrightness(100); setStoryImageContrast(100); setStoryImageSaturation(100); setStoryImageFlip(false); setStoryCropAspect("free"); setStoryCropX(50); setStoryCropY(50); setStoryCropBox({x:8,y:8,w:84,h:84}); setStoryOverlayText(""); setStoryTextColor("#ffffff"); setStoryTextSize(6.5); setStoryTextY(76); setStoryOverlayFrame("none"); setStoryReviewStep(false); } } event.currentTarget.value=""; }}/></label>
              <label className="story-picker-option"><Film size={25}/><strong>{translateAppMessage(language, "اختيار فيديو", "Choose video")}</strong><small>{translateAppMessage(language, "MP4 · WebM · MOV · حتى 50MB", "MP4 · WebM · MOV · up to 50MB")}</small><input type="file" accept="video/*,.mp4,.m4v,.webm,.mov" onChange={(event) => { const file=event.target.files?.[0]; if(file){ const ext=file.name.split(".").pop()?.toLowerCase(); if(!file.type.startsWith("video/") && !["mp4","m4v","webm","mov"].includes(ext || "")) showMessage(translateAppMessage(language, "اختر فيديو بصيغة MP4 أو WebM أو MOV.", "Choose an MP4, WebM or MOV video.")); else if(file.size>50*1024*1024) showMessage(translateAppMessage(language, "حجم الفيديو يجب ألا يتجاوز 50MB.", "Video must be 50MB or less.")); else setStoryFile(file); } event.currentTarget.value=""; }}/></label>
            </div>}
            {!storyFile && <button type="button" className="story-advanced-editor" onClick={()=>{setShowStoryCreate(false);setShowVideoEditor(true);}}><Film size={19}/>{translateAppMessage(language, "فتح محرر الفيديو المتقدم", "Open advanced video editor")}<ArrowRight size={16}/></button>}
            {storyFile && <div className="story-editor-stage">
              <div className="story-editor-toolbar"><strong>{language === "ar" ? (storyIsVideo ? "معاينة الفيديو" : "تعديل الصورة") : (storyIsVideo ? translateAppMessage(language, "معاينة الفيديو", "Video preview") : translateAppMessage(language, "تعديل الصورة", "Edit photo"))}</strong><button type="button" onClick={() => setStoryFile(null)}>{translateAppMessage(language, "تغيير الملف", "Change file")}</button></div>
              <div className="story-editor-canvas" onPointerDown={event=>{if(storyEditorTool!=="ratio")return;const r=event.currentTarget.getBoundingClientRect();const x=Math.max(0,Math.min(100,(event.clientX-r.left)/r.width*100));const y=Math.max(0,Math.min(100,(event.clientY-r.top)/r.height*100));setStoryCropBox({x,y,w:Math.max(8,100-x),h:Math.max(8,100-y)});setStoryCropDragging(true);}} onPointerMove={event=>{if(!storyCropDragging)return;const r=event.currentTarget.getBoundingClientRect();const x=Math.max(0,Math.min(100,(event.clientX-r.left)/r.width*100));const y=Math.max(0,Math.min(100,(event.clientY-r.top)/r.height*100));setStoryCropBox(b=>({...b,w:Math.max(8,x-b.x),h:Math.max(8,y-b.y)}));}} onPointerUp={()=>setStoryCropDragging(false)} onPointerCancel={()=>setStoryCropDragging(false)}>
                {storyIsVideo ? <video className="story-upload-preview" src={storyPreviewUrl || undefined} muted={storyMuteOriginalAudio} controls playsInline preload="metadata" onError={() => showMessage(translateAppMessage(language, "تعذر تشغيل معاينة الفيديو. جرّب فيديو MP4 بترميز H.264.", "Video preview failed. Try an MP4 encoded with H.264."))} /> : <img className="story-upload-preview" src={storyPreviewUrl || undefined} alt="Story preview" style={{filter:`${storyImageFilter==="warm"?"sepia(.28)":storyImageFilter==="mono"?"grayscale(1)":storyImageFilter==="vivid"?"saturate(1.25)":""} brightness(${storyImageBrightness}%) contrast(${storyImageContrast}%) saturate(${storyImageSaturation}%)`,transform:`rotate(${storyImageRotation}deg) scale(${storyImageZoom}) scaleX(${storyImageFlip?-1:1})`,...(storyCropAspect!=="free"?{width:"100%",height:"100%",maxHeight:"46dvh",aspectRatio:storyCropAspect.replace(":"," / "),objectFit:"cover" as const,objectPosition:`${storyCropX}% ${storyCropY}%`}:{})}}/>}
                {!storyIsVideo && storyEditorTool==="ratio" && <div className="story-crop-selection" style={{left:storyCropBox.x+"%",top:storyCropBox.y+"%",width:storyCropBox.w+"%",height:storyCropBox.h+"%"}}><span>{translateAppMessage(language, "اسحب لتحديد الجزء", "Drag to select")}</span></div>}
                {!storyIsVideo && !!storyOverlayText && <div className={`story-image-text-preview story-text-${storyOverlayFrame}`} style={{top:storyTextY+"%",color:storyTextColor,fontSize:`${storyTextSize}vw`}}>{storyOverlayText}</div>}
              </div>
              {!storyIsVideo && <div className="story-editor-controls">
                {storyEditorTool === "ratio" && <div className="story-crop-tools"><strong>{translateAppMessage(language, "النسبة والقص اليدوي", "Ratio & manual crop")}</strong><div className="story-crop-ratios">{(["free","1:1","4:5","9:16"] as const).map((ratio)=><button type="button" key={ratio} className={storyCropAspect===ratio?"active":""} onClick={()=>setStoryCropAspect(ratio)}>{ratio==="free"?(language==="ar"?"حر":"Free"):ratio}</button>)}</div><small>{translateAppMessage(language, "اسحب بإصبعك على الصورة لتحديد الجزء الذي تريد قصّه، ثم اضغط إعادة التحديد عند الحاجة.", "Drag on the image to select the crop area. Reset to start again.")}</small><button type="button" onClick={()=>setStoryCropBox({x:8,y:8,w:84,h:84})}>{translateAppMessage(language, "إعادة التحديد", "Reset selection")}</button></div>}
                
                {storyEditorTool === "filter" && <div className="story-editor-filter-row"><button type="button" className={storyImageFilter==="original"?"active":""} onClick={()=>setStoryImageFilter("original")}>{translateAppMessage(language, "أصلية", "Original")}</button><button type="button" className={storyImageFilter==="warm"?"active":""} onClick={()=>setStoryImageFilter("warm")}>{translateAppMessage(language, "دافئة", "Warm")}</button><button type="button" className={storyImageFilter==="mono"?"active":""} onClick={()=>setStoryImageFilter("mono")}>{translateAppMessage(language, "أبيض وأسود", "Mono")}</button><button type="button" className={storyImageFilter==="vivid"?"active":""} onClick={()=>setStoryImageFilter("vivid")}>{translateAppMessage(language, "حيوية", "Vivid")}</button></div>}
                {storyEditorTool === "adjust" && <div className="story-editor-adjust"><button type="button" onClick={()=>setStoryImageRotation(v=>(v+270)%360)}><RotateCw size={17}/>{translateAppMessage(language, "تدوير", "Rotate")}</button><button type="button" onClick={()=>setStoryImageFlip(v=>!v)}>{translateAppMessage(language, "قلب الصورة", "Flip")}</button></div>}
                {storyEditorTool === "overlays" && <div className="story-crop-tools"><strong>{translateAppMessage(language, "التراكيب", "Overlays")}</strong><div className="story-crop-ratios">{([{id:"none",ar:"بدون",en:"None"},{id:"soft",ar:"ناعم",en:"Soft"},{id:"cinema",ar:"سينمائي",en:"Cinema"},{id:"border",ar:"إطار",en:"Frame"}] as const).map(item=><button type="button" key={item.id} className={storyOverlayFrame===item.id?"active":""} onClick={()=>setStoryOverlayFrame(item.id)}>{translateAppMessage(language, ({none:"بدون",soft:"ناعم",cinema:"سينمائي",border:"إطار"} as const)[item.id], item.en)}</button>)}</div></div>}
                {storyEditorTool === "text" && <div className="story-crop-tools story-text-controls"><strong>{translateAppMessage(language, "الكتابة على الصورة", "Text on photo")}</strong><input value={storyOverlayText} maxLength={100} onChange={e=>setStoryOverlayText(e.target.value)} placeholder={translateAppMessage(language, "اكتب النص هنا...", "Type text here...")}/><div className="story-text-colors">{["#ffffff","#111111","#44dfa0","#ffd166","#ff6b6b","#69b7ff"].map(color=><button key={color} type="button" aria-label={color} className={storyTextColor===color?"active":""} style={{background:color}} onClick={()=>setStoryTextColor(color)}/>)}</div><label>{translateAppMessage(language, "حجم النص", "Text size")}<input type="range" min="3" max="10" step=".5" value={storyTextSize} onChange={e=>setStoryTextSize(Number(e.target.value))}/></label><label>{translateAppMessage(language, "مكان النص", "Text position")}<input type="range" min="10" max="90" value={storyTextY} onChange={e=>setStoryTextY(Number(e.target.value))}/></label></div>}
                
              </div>}
              {storyEditorTool === "audio" && <div className="story-crop-tools story-audio-panel"><strong>{translateAppMessage(language, "إعدادات صوت القصة", "Story audio settings")}</strong>{storyIsVideo && <label style={{display:"flex",alignItems:"center",gap:10,padding:"11px 12px",marginBottom:10,border:"1px solid rgba(63,220,153,.25)",borderRadius:10,background:storyMuteOriginalAudio?"rgba(39,190,125,.13)":"rgba(255,255,255,.035)",color:"#dff8e9",fontSize:12,cursor:"pointer"}}><input type="checkbox" checked={storyMuteOriginalAudio} onChange={e=>setStoryMuteOriginalAudio(e.target.checked)} style={{width:18,height:18,accentColor:"#38d995"}}/><span>{translateAppMessage(language, "كتم صوت الفيديو الأصلي", "Mute original video sound")}</span></label>}<label className="story-audio-picker"><Music2 size={19}/><span>{storyAudioFile ? storyAudioFile.name : translateAppMessage(language, "اختيار ملف صوتي", "Choose audio file")}</span><input type="file" accept="audio/mpeg,audio/mp4,audio/aac,audio/wav,audio/ogg,audio/webm" onChange={event=>{const file=event.target.files?.[0];if(file){if(file.size>20*1024*1024)showMessage(language==="ar"?"حجم الصوت يجب ألا يتجاوز 20MB":"Audio must be 20MB or less");else setStoryAudioFile(file);}event.currentTarget.value="";}}/></label>{storyAudioPreviewUrl && <><audio className="story-audio-preview" src={storyAudioPreviewUrl} controls preload="metadata"/><button type="button" className="story-audio-remove" onClick={()=>setStoryAudioFile(null)}>{translateAppMessage(language, "إزالة الصوت", "Remove audio")}</button></>}<small>{translateAppMessage(language, "الصيغ المدعومة: MP3 وWAV وAAC وOGG · حتى 20MB", "Supported audio: MP3, WAV, AAC and OGG · up to 20MB")}</small></div>}
            </div>}
            {storyFile && <nav className="story-editor-dock" aria-label={translateAppMessage(language, "أدوات تعديل القصة", "Story editing tools")}>
              <button type="button" className={storyEditorTool==="ratio"?"active":""} onClick={()=>setStoryEditorTool("ratio")}><Crop size={22}/><span>{translateAppMessage(language, "قص", "Crop")}</span></button>
              <button type="button" className={storyEditorTool==="adjust"?"active":""} onClick={()=>setStoryEditorTool("adjust")}><RotateCw size={22}/><span>{translateAppMessage(language, "تدوير", "Rotate")}</span></button>
              <button type="button" className={storyEditorTool==="text"?"active":""} onClick={()=>setStoryEditorTool("text")}><Type size={22}/><span>{translateAppMessage(language, "نص", "Text")}</span></button>
              {storyIsVideo && <button type="button" className={storyEditorTool==="audio"?"active":""} onClick={()=>setStoryEditorTool("audio")}><Music2 size={22}/><span>{translateAppMessage(language, "صوت", "Audio")}</span></button>}
            </nav>}
            <label className="story-caption-wrap"><span>{translateAppMessage(language, "الوصف", "Caption")} <small>{translateAppMessage(language, "اختياري", "OPTIONAL")}</small></span><MentionComposer as="input" className="story-caption-input" value={storyCaption} maxLength={180} onChange={setStoryCaption} placeholder={translateAppMessage(language, "اكتب شيئاً عن هذه اللحظة...", "Say something about this moment...")}/><small className="story-caption-count">{storyCaption.length}/180</small></label>
            {storyUploading && <div className="story-upload-progress" role="status" aria-live="polite"><div className="story-upload-progress-heading"><span>{storyUploadProgress < 85 ? translateAppMessage(language, "جارٍ رفع ملف القصة", "Uploading story media") : storyUploadProgress < 97 ? translateAppMessage(language, "جارٍ رفع الصوت", "Uploading audio") : translateAppMessage(language, "جارٍ حفظ القصة", "Saving story")}</span><strong>{storyUploadProgress}%</strong></div><div className="story-upload-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={storyUploadProgress}><span style={{width: storyUploadProgress + "%"}}/></div><small>{translateAppMessage(language, "يرجى إبقاء هذه النافذة مفتوحة حتى يكتمل النشر", "Keep this window open until publishing is complete")}</small></div>}
            <div className="story-modal-footer"><span><Clock3 size={15}/>{translateAppMessage(language, "تختفي القصة تلقائياً بعد 24 ساعة", "Story disappears after 24 hours")}</span><label className="story-add-media" aria-label={translateAppMessage(language, "تغيير الصورة", "Change photo")}><Plus size={22}/><input type="file" accept="image/*,video/*" onChange={event=>{const file=event.target.files?.[0];if(file){setStoryFile(file);setStoryReviewStep(false);}}}/></label><button className="primary-button" type="button" disabled={!storyFile || storyUploading} onClick={() => storyReviewStep ? void publishStory() : setStoryReviewStep(true)}>{storyUploading ? translateAppMessage(language, `جارٍ الرفع ${storyUploadProgress}%`, `Uploading ${storyUploadProgress}%`) : <>{storyReviewStep ? translateAppMessage(language, "نشر القصة", "Share story") : translateAppMessage(language, "التالي", "Next")}<ArrowRight size={17}/></>}</button></div>
          </section>
        </div>
      )}
      {activeStory && (
        <div className="story-viewer-backdrop" onClick={() => { storyAudioRef.current?.pause(); storyAudioRef.current = null; setActiveStory(null); }}>
          <section
            className={`story-viewer ${storyPaused ? "is-paused" : ""}`}
            dir={rtl ? "rtl" : "ltr"}
            onClick={(event) => {
              if (storyHoldTriggered.current) return;
              const target = event.target as HTMLElement;
              if (target.closest("header, button, input, textarea, form, .story-options, .story-viewers-backdrop, .story-viewers-sheet, .story-viewer-progress")) return;
              const bounds = event.currentTarget.getBoundingClientRect();
              const isRightHalf = event.clientX >= bounds.left + bounds.width / 2;
              navigateAcrossStories(isRightHalf ? -1 : 1);
            }}
            onTouchStart={(event) => {
              if ((event.target as HTMLElement).closest("header button, input, textarea")) return;
              storyHoldTriggered.current = false;
              if (storyHoldTimer.current !== null) window.clearTimeout(storyHoldTimer.current);
              const viewer = event.currentTarget;
              storyHoldTimer.current = window.setTimeout(() => {
                storyHoldTriggered.current = true;
                setStoryPaused(true);
                const video = viewer.querySelector("video");
                if (video && !video.paused) video.pause();
              }, 250);
            }}
            onTouchEnd={(event) => {
              if (storyHoldTimer.current !== null) {
                window.clearTimeout(storyHoldTimer.current);
                storyHoldTimer.current = null;
              }
              if (storyHoldTriggered.current) {
                event.preventDefault();
                event.stopPropagation();
                // Keep the hold flag until click-capture consumes the synthetic tap.
                setStoryPaused(false);
                const video = event.currentTarget.querySelector("video");
                if (video && video.paused && !video.ended) void video.play().catch(() => undefined);
              }
            }}
            onTouchCancel={(event) => {
              if (storyHoldTimer.current !== null) window.clearTimeout(storyHoldTimer.current);
              storyHoldTimer.current = null;
              if (storyHoldTriggered.current) {
                storyHoldTriggered.current = false;
                setStoryPaused(false);
                const video = event.currentTarget.querySelector("video");
                if (video && video.paused && !video.ended) void video.play().catch(() => undefined);
              }
            }}
            onMouseDown={(event) => {
              if (event.button !== 0 || (event.target as HTMLElement).closest("header button, input, textarea")) return;
              storyHoldTriggered.current = false;
              if (storyHoldTimer.current !== null) window.clearTimeout(storyHoldTimer.current);
              const viewer = event.currentTarget;
              storyHoldTimer.current = window.setTimeout(() => {
                storyHoldTriggered.current = true;
                setStoryPaused(true);
                const video = viewer.querySelector("video");
                if (video && !video.paused) video.pause();
              }, 250);
            }}
            onMouseUp={(event) => {
              if (storyHoldTimer.current !== null) {
                window.clearTimeout(storyHoldTimer.current);
                storyHoldTimer.current = null;
              }
              if (storyHoldTriggered.current) {
                // Keep the hold flag until click-capture consumes the synthetic click.
                setStoryPaused(false);
                const video = event.currentTarget.querySelector("video");
                if (video && video.paused && !video.ended) void video.play().catch(() => undefined);
              }
            }}
            onMouseLeave={() => {
              if (storyHoldTimer.current !== null) window.clearTimeout(storyHoldTimer.current);
              storyHoldTimer.current = null;
              if (storyHoldTriggered.current) {
                storyHoldTriggered.current = false;
                setStoryPaused(false);
              }
            }}
            onClickCapture={(event) => {
              if (storyHoldTriggered.current) {
                event.preventDefault();
                event.stopPropagation();
                storyHoldTriggered.current = false;
              }
            }}
          >            <div className="story-viewer-progress" aria-label={translateAppMessage(language, "تقدم القصص", "Story progress")}>
              {[...activeUserStories].reverse().map((story, index) => {
                const reversedActiveIndex = activeUserStories.length - 1 - activeStoryIndex;
                return (
                  <span className="story-viewer-progress-segment" key={story.id}>
                    <i
                      key={activeStory.id === story.id ? story.id : "idle"}
                      className={index < reversedActiveIndex ? "is-complete" : index === reversedActiveIndex ? (activeStory.media_type === "video" ? "is-video" : "is-current") : "is-upcoming"}
                      style={index === reversedActiveIndex && activeStory.media_type === "video" ? { width: `${storyVideoProgress}%` } : undefined}
                    />
                  </span>
                );
              })}
            </div>
            <header>
              <div className="story-viewer-avatar">{activeStory.avatar_url ? <img src={activeStory.avatar_url} alt=""/> : (activeStory.username || "P").slice(0,1).toUpperCase()}</div>
              <div className="story-viewer-identity"><strong>{activeStory.display_name || activeStory.username}</strong><small>{formatStoryRelativeTime(activeStory.created_at)}</small></div>{activeStory.user_id === piUser?.id && <button type="button" className="story-view-count" onClick={() => void openStoryViewers()}><Eye size={17}/><strong>{storyViewerCount}</strong></button>}
              {activeStory.user_id === piUser?.id && (
                <div className="story-options">
                  <button
                    type="button"
                    className="story-options-trigger"
                    onClick={() => setShowStoryMenu((open) => !open)}
                    aria-label={translateAppMessage(language, "خيارات القصة", "Story options")}
                    aria-haspopup="menu"
                    aria-expanded={showStoryMenu}
                    title={translateAppMessage(language, "خيارات القصة", "Story options")}
                  >
                    <MoreHorizontal size={21}/>
                  </button>
                  {showStoryViewers && <div className="story-viewers-backdrop" onClick={() => setShowStoryViewers(false)}><section className="story-viewers-sheet" dir={language === "ar" ? "rtl" : "ltr"} onClick={(event) => event.stopPropagation()}><div className="story-viewers-handle" /><div className="story-viewers-topbar"><div className="story-viewers-heading"><strong>{translateAppMessage(language, "مشاهدو القصة", "Story viewers")}</strong><small>{storyViewerCount} {translateAppMessage(language, "مشاهدة", "views")}</small></div><div className="story-viewers-actions"><button type="button" onClick={() => setShowStoryViewers(false)} aria-label={language === "ar" ? "إغلاق" : "Close"}><X size={19}/></button><button type="button" onClick={() => void openStoryViewers()} disabled={storyViewersLoading} aria-label={translateAppMessage(language, "تحديث المشاهدات", "Refresh viewers")} title={translateAppMessage(language, "تحديث", "Refresh")}><RotateCw size={18} className={storyViewersLoading ? "story-viewers-refreshing" : ""}/></button></div></div>{storyViewersLoading ? <p className="story-viewers-empty">{translateAppMessage(language, "جارٍ تحميل المشاهدين...", "Loading viewers...")}</p> : storyViewerList.length ? storyViewerList.map((viewer) => <div className="story-viewer-person" key={viewer.id}>{viewer.avatar_url ? <img src={viewer.avatar_url} alt=""/> : <span>{viewer.display_name.slice(0,1).toUpperCase()}</span>}<div className="story-viewer-names"><strong><span>{viewer.display_name}</span>{storyReactionViewerIds.has(viewer.id) && <span className="story-viewer-reaction-heart" title={translateAppMessage(language, "تفاعل مع القصة", "Reacted to story")} aria-label={translateAppMessage(language, "تفاعل مع القصة", "Reacted to story")}>❤️</span>}</strong><small>@{viewer.username}</small><time>{new Date(viewer.viewed_at).toLocaleTimeString(language === "ar" ? "ar" : undefined,{hour:"2-digit",minute:"2-digit"})}</time></div></div>) : <p className="story-viewers-empty">{translateAppMessage(language, "لا توجد مشاهدات بعد.", "No views yet.")}</p>}</section></div>}{showStoryMenu && (
                    <div className="story-options-menu" role="menu">
                      <button
                        type="button"
                        role="menuitem"
                        className="story-options-delete"
                        disabled={storyDeleting}
                        onClick={() => { setShowStoryMenu(false); requestDeleteActiveStory(); }}
                      >
                        {storyDeleting ? <span className="story-delete-spinner"/> : <Trash2 size={17}/>}
                        <span>{translateAppMessage(language, "حذف القصة", "Delete story")}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button type="button" onClick={() => { storyAudioRef.current?.pause(); storyAudioRef.current = null; setActiveStory(null); }} aria-label={translateAppMessage(language, "إغلاق القصة", "Close story")}><X size={21}/></button>
            </header>
            {activeStory.media_type === "video"
              ? <video key={activeStory.id} className="story-viewer-image" src={activeStory.media_url} muted={activeStory.mute_original_audio === true} autoPlay playsInline webkit-playsinline="true" preload="auto" onLoadStart={() => setStoryMediaReady(false)} onLoadedData={() => { setStoryMediaReady(true); void recordStoryView(activeStory); }} onClick={(event) => { const video = event.currentTarget; if (video.paused) void video.play().catch((error) => console.warn("Story video playback failed:", error)); }} onLoadedMetadata={(event) => { const video = event.currentTarget; video.muted = activeStory.mute_original_audio === true; void video.play().catch((error) => console.warn("Story video autoplay was blocked by the browser:", error)); }} onError={(event) => { const video = event.currentTarget; console.error("LIVORA story video failed to load:", { src: video.currentSrc, error: video.error?.code, message: video.error?.message }); }} onTimeUpdate={(event) => { const video = event.currentTarget; if (video.duration > 0) { const progress = Math.min(100, Math.floor((video.currentTime / video.duration) * 100)); setStoryVideoProgress((previous) => previous === progress ? previous : progress); } }} onEnded={() => { navigateAcrossStories(1); }}/>
              : <img key={activeStory.id} className="story-viewer-image" src={activeStory.media_url} alt={activeStory.caption || "LIVORA story"} onLoad={() => { setStoryMediaReady(true); void recordStoryView(activeStory); }} onError={() => setStoryMediaReady(false)}/>}
            {!storyMediaReady && <div className="story-media-loading" role="status"><span className="story-media-spinner"/><small>{translateAppMessage(language, "جاري تحميل القصة...", "Loading story...")}</small></div>}
            
            {activeStory.caption && <p className="story-viewer-caption">{activeStory.caption}</p>}
            {activeStory.user_id !== piUser?.id && (
  <form className="story-reply-bar" dir={rtl ? "rtl" : "ltr"} onSubmit={async (event) => {
    event.preventDefault();
    const reply = storyReplyDraft.trim();
    if (storyReplySending) return;
    if (!reply || !piUser) { if (!piUser) showMessage(translateAppMessage(language, "سجّل الدخول عبر Pi للرد على القصة.", "Sign in with Pi to reply.")); return; }
    setStoryReplySending(true);
    try {
      const [participant_1, participant_2] = [piUser.id, activeStory.user_id].sort();
      let { data: conversation, error: conversationError } = await supabase.from("conversations").select("id").eq("participant_1", participant_1).eq("participant_2", participant_2).maybeSingle();
      if (conversationError) throw conversationError;
      if (!conversation) {
        const created = await supabase.from("conversations").insert({ participant_1, participant_2 }).select("id").single();
        if (created.error) throw created.error;
        conversation = created.data;
      }
      const { error } = await supabase.from("messages").insert({ conversation_id: conversation.id, sender_id: piUser.id, content: "LIVORA_STORY_REPLY::" + JSON.stringify({ storyId: activeStory.id, storyOwnerId: activeStory.user_id, storyCaption: activeStory.caption || "", storyMediaUrl: activeStory.media_url, storyMediaType: activeStory.media_type, message: reply }) });
      if (error) throw error;
      await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversation.id);
      setStoryReplyDraft("");
      showMessage(translateAppMessage(language, "تم إرسال ردك على القصة.", "Story reply sent."));
    } catch (error) { console.error("Story reply failed:", error); showMessage(translateAppMessage(language, "تعذر إرسال الرد. حاول مرة ثانية.", "Could not send reply. Try again.")); }
    finally {
      setStoryReplySending(false);
      setStoryPaused(false);
      const video = document.querySelector<HTMLVideoElement>(".story-viewer video.story-viewer-image");
      if (storyReplyWasVideoPlayingRef.current && video && !video.ended) void video.play().catch(() => undefined);
      storyReplyWasVideoPlayingRef.current = false;
    }
  }}>
    <input value={storyReplyDraft} onChange={(event) => setStoryReplyDraft(event.target.value)} onFocus={() => { const video = document.querySelector<HTMLVideoElement>(".story-viewer video.story-viewer-image"); storyReplyWasVideoPlayingRef.current = Boolean(video && !video.paused && !video.ended); setStoryPaused(true); video?.pause(); }} onBlur={(event) => { if (event.currentTarget.form?.contains(event.relatedTarget as Node | null)) return; setStoryPaused(false); const video = document.querySelector<HTMLVideoElement>(".story-viewer video.story-viewer-image"); if (storyReplyWasVideoPlayingRef.current && video && !video.ended) void video.play().catch(() => undefined); storyReplyWasVideoPlayingRef.current = false; }} placeholder={translateAppMessage(language, "الرد على القصة...", "Reply to story...")} aria-label={language === "ar" ? "الرد على القصة" : "Reply to story"} />
    <button className={`story-reply-heart ${storyHeartSentIds.has(activeStory.id) ? "is-reacted" : ""}`} type="button" aria-label={translateAppMessage(language, "إرسال قلب", "Send heart")} aria-pressed={storyHeartSentIds.has(activeStory.id)} disabled={storyHeartSending || storyHeartSentIds.has(activeStory.id)} onClick={async (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!piUser) { showMessage(translateAppMessage(language, "سجّل الدخول عبر Pi للتفاعل.", "Sign in with Pi to react.")); return; }
      if (storyHeartSending || storyHeartSentIds.has(activeStory.id)) return;
      setStoryHeartSending(true);
      try {
        const { error } = await supabase.rpc("notify_story_reaction", { p_story_id: activeStory.id });
        if (error) throw error;
        setStoryHeartSentIds((current) => new Set(current).add(activeStory.id));
        showMessage(translateAppMessage(language, "أرسلت ❤️ على القصة.", "❤️ sent to story."));
      } catch (error) { console.error("Story reaction failed:", error); showMessage(translateAppMessage(language, "تعذر إرسال التفاعل. حاول مرة ثانية.", "Could not send reaction. Try again.")); }
      finally { setStoryHeartSending(false); }
    }}><Heart size={21} fill={storyHeartSentIds.has(activeStory.id) ? "currentColor" : "none"} strokeWidth={2.2}/></button>
    <button className="story-reply-send" type="submit" disabled={!storyReplyDraft.trim() || storyReplySending} aria-label={translateAppMessage(language, "إرسال الرد", "Send reply")} onClick={(event) => { event.stopPropagation(); }}>{storyReplySending ? <span className="story-reply-spinner"/> : <Send size={18}/>}</button>
  </form>
)}
<button className="story-viewer-nav story-viewer-nav-previous" type="button" aria-label={translateAppMessage(language, "القصة السابقة", "Previous story")} onClick={(event) => { event.stopPropagation(); if (!storyHoldTriggered.current) navigateAcrossStories(-1); }} style={{position:"absolute",top:64,bottom:76,right:0,width:"35%",zIndex:5,padding:0,border:0,background:"transparent",cursor:"pointer"}}/>
            <button className="story-viewer-nav story-viewer-nav-next" type="button" aria-label={translateAppMessage(language, "القصة التالية", "Next story")} onClick={(event) => { event.stopPropagation(); if (!storyHoldTriggered.current) navigateAcrossStories(1); }} style={{position:"absolute",top:64,bottom:76,left:0,width:"35%",zIndex:5,padding:0,border:0,background:"transparent",cursor:"pointer"}}/>
          </section>
        </div>
      )}

      {showCreate && (
        <div className="modal-backdrop create-post-backdrop" onClick={() => setShowCreate(false)}>
          <section className="create-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="create-title">
            <div className="modal-header">
              <div><span className="section-kicker">SHARE WITH THE WORLD</span><h3 id="create-title">{t[5]}</h3></div>
              <button className="icon-button" type="button" onClick={() => setShowCreate(false)} aria-label="Close"><X size={20} /></button>
            </div>

            <div className="composer-user">
              <div className="post-avatar">{(piUser?.username || "L").slice(0,1).toUpperCase()}</div>
              <div><strong>{profileDisplayName || piUser?.username || "LIVORA Member"}</strong><small>@{piUser?.username || "you"}</small></div>
              <span className="composer-privacy"><ShieldCheck size={14}/>{language === "ar" ? "منشور عام" : "Public post"}</span>
            </div>
            <MentionComposer value={draft} onChange={setDraft} placeholder={t[7]} maxLength={5000} rows={5} autoFocus />
            <div className="post-collaboration-picker" style={{margin:"16px 0",padding:16,border:"1px solid rgba(110,220,160,.22)",borderRadius:20,background:"linear-gradient(145deg,rgba(13,55,37,.48),rgba(5,20,12,.72))",boxShadow:"0 12px 32px rgba(0,0,0,.16)"}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,marginBottom:12}}>
                <div><div style={{fontWeight:850,color:"#c4f5d5",fontSize:14}}>{language === "ar" ? "🤝 منشور مشترك" : "🤝 Collaborative post"}</div><small style={{display:"block",marginTop:4,color:"#8eaa98",fontSize:11}}>{language === "ar" ? "اختر حتى 5 أصدقاء للمشاركة في هذا المنشور" : "Choose up to 5 friends to co-author this post"}</small></div>
                <span style={{padding:"7px 10px",borderRadius:30,background:"rgba(83,220,143,.12)",border:"1px solid rgba(83,220,143,.24)",color:"#8af0b2",fontSize:11,fontWeight:900}}>{selectedPostCollaboratorIds.length}/5</span>
              </div>
              <div style={{position:"relative",marginBottom:12}}>
                <Search size={17} style={{position:"absolute",insetInlineStart:13,top:"50%",transform:"translateY(-50%)",color:"#83b99a"}}/>
                <input value={collaborationSearch} onChange={(event) => setCollaborationSearch(event.target.value)} placeholder={language === "ar" ? "ابحث عن صديق بالاسم أو اسم المستخدم..." : "Search friends by name or username..."} disabled={collaborationCandidatesLoading} style={{width:"100%",height:46,boxSizing:"border-box",padding:"0 42px",borderRadius:14,border:"1px solid rgba(110,220,160,.22)",outline:"none",background:"#07170f",color:"#effff4",fontSize:13}}/>
              </div>
              {selectedPostCollaboratorIds.length > 0 && <div style={{display:"flex",flexWrap:"wrap",gap:7,marginBottom:12}}>
                {collaborationCandidates.filter(person => selectedPostCollaboratorIds.includes(person.id)).map(person => <button key={person.id} type="button" onClick={() => setSelectedPostCollaboratorIds(current => current.filter(id => id !== person.id))} style={{display:"inline-flex",alignItems:"center",gap:7,padding:"6px 9px 6px 6px",borderRadius:30,border:"1px solid rgba(96,226,150,.34)",background:"rgba(50,155,91,.16)",color:"#c9f8d9",fontSize:11,fontWeight:800}}>
                  <span style={{width:25,height:25,borderRadius:"50%",overflow:"hidden",display:"grid",placeItems:"center",background:"#1d5437",fontSize:10}}>{person.avatar_url ? <img src={person.avatar_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/> : (person.display_name || person.username || "L").slice(0,1).toUpperCase()}</span>{person.display_name || person.username}<X size={13}/>
                </button>)}
              </div>}
              <div style={{display:"flex",flexDirection:"column",gap:6,maxHeight:220,overflowY:"auto",paddingInlineEnd:2}}>
                {collaborationCandidatesLoading ? <div style={{padding:18,textAlign:"center",color:"#91ad9b",fontSize:12}}>{language === "ar" ? "جارٍ تحميل الأصدقاء..." : "Loading friends..."}</div> :
                  collaborationCandidates.filter(person => (person.display_name || "").toLowerCase().includes(collaborationSearch.trim().replace(/^@/,"").toLowerCase()) || (person.username || "").toLowerCase().includes(collaborationSearch.trim().replace(/^@/,"").toLowerCase())).map(person => {
                    const selected = selectedPostCollaboratorIds.includes(person.id);
                    const disabled = !selected && selectedPostCollaboratorIds.length >= 5;
                    return <button key={person.id} type="button" disabled={disabled} onClick={() => setSelectedPostCollaboratorIds(current => selected ? current.filter(id => id !== person.id) : current.length < 5 ? [...current,person.id] : current)} style={{display:"flex",alignItems:"center",gap:11,width:"100%",padding:"9px 10px",borderRadius:13,border:selected ? "1px solid rgba(91,226,145,.48)" : "1px solid rgba(145,190,157,.09)",background:selected ? "rgba(51,151,88,.18)" : "rgba(255,255,255,.025)",color:"#eafff0",textAlign:"start",opacity:disabled ? .4 : 1,cursor:disabled ? "not-allowed" : "pointer"}}>
                      <span style={{width:39,height:39,flex:"0 0 39px",borderRadius:"50%",overflow:"hidden",display:"grid",placeItems:"center",background:"linear-gradient(145deg,#a6ffcb,#34c981)",color:"#062316",fontWeight:900}}>{person.avatar_url ? <img src={person.avatar_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/> : (person.display_name || person.username || "L").slice(0,1).toUpperCase()}</span>
                      <span style={{flex:1,minWidth:0}}><strong style={{display:"block",fontSize:12,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{person.display_name || person.username || "LIVORA member"}</strong><small style={{display:"block",marginTop:3,color:"#8ca797",fontSize:10}}>@{person.username}</small></span>
                      <span style={{width:22,height:22,flex:"0 0 22px",borderRadius:7,border:selected ? "1px solid #6de6a1" : "1px solid rgba(177,211,188,.35)",background:selected ? "linear-gradient(145deg,#8cf2b4,#35c982)" : "transparent",display:"grid",placeItems:"center",color:"#062316"}}>{selected && <Check size={15}/>}</span>
                    </button>;
                  })}
                {!collaborationCandidatesLoading && collaborationCandidates.filter(person => (person.display_name || "").toLowerCase().includes(collaborationSearch.trim().replace(/^@/,"").toLowerCase()) || (person.username || "").toLowerCase().includes(collaborationSearch.trim().replace(/^@/,"").toLowerCase())).length === 0 && <div style={{padding:18,textAlign:"center",color:"#8ca797",fontSize:12}}>{language === "ar" ? "لا توجد نتائج مطابقة في قائمة الأصدقاء." : "No matching friends found."}</div>}
              </div>
              <small style={{display:"block",marginTop:11,color:"#8fa997",fontSize:10,lineHeight:1.7}}>{language === "ar" ? "ستُرسل دعوة لكل صديق تختاره. لن يظهر المنشور في ملفه إلا بعد موافقته." : "Each selected friend receives an invitation. The post appears on their profile only after they accept."}</small>
            </div>
            <div className="modal-footer">
              <span><Sparkles size={17}/> LIVORA</span>
              <button className="primary-button" disabled={!draft.trim() || publishing} onClick={() => void publishPost()} type="button">
                <Plus size={17} />{publishing ? (language === "ar" ? "جارٍ النشر..." : "Publishing...") : t[8]}
              </button>
            </div>
          </section>
        </div>
      )}

      {activeCommentPost !== null && selectedCommentPost && (
        <div
          className="comments-overlay"
          onClick={() => setActiveCommentPost(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.72)",
            backdropFilter: "blur(7px)",
            WebkitBackdropFilter: "blur(7px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <section
            className="comments-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={t[10]}
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "520px",
              height: "min(680px, 82dvh)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              border: "1px solid rgba(111,238,177,0.22)",
              borderRadius: "22px",
              background: "#07130e",
              boxShadow: "0 20px 80px rgba(0,0,0,0.55)",
              color: "#f2fff7",
            }}
          >
            <div className="comments-sheet-handle" aria-hidden="true"><span /></div>
            <header className="comments-dialog-header" style={{
              minHeight: "62px",
              padding: "0 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: "1px solid rgba(255,255,255,0.09)",
            }}>
              <span style={{ width: 36 }} />
              <strong style={{ fontSize: "17px" }}>{t[10]} <span className="comments-header-count">{(commentsByPost[activeCommentPost] || []).length}</span></strong>
              <button
                type="button"
                onClick={() => setActiveCommentPost(null)}
                aria-label="Close comments"
                style={{
                  width: 36,
                  height: 36,
                  border: 0,
                  borderRadius: "50%",
                  background: "rgba(255,255,255,0.07)",
                  color: "white",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <X size={19} />
              </button>
            </header>

            <div className="comments-post-preview" dir="rtl">
              <div className="post-avatar comments-post-avatar" aria-label={selectedCommentPost.name}>
                {selectedCommentPost.avatarUrl
                  ? <img src={selectedCommentPost.avatarUrl} alt={selectedCommentPost.name} />
                  : <span>{selectedCommentPost.avatar}</span>}
              </div>
              <div className="comments-post-preview-copy">
                <strong>{selectedCommentPost.name}</strong>
                <p>{selectedCommentPost.text.split(/(#[\p{L}\p{N}_]+)/gu).map((part, index) => part.startsWith("#") ? <span key={`comment-post-tag-${index}`} className="comments-post-hashtag">{part}</span> : <span key={`comment-post-text-${index}`}>{part}</span>)}</p>
              </div>
            </div>

            <div className="comments-list-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "18px" }}>
              {(commentsByPost[activeCommentPost] || []).length === 0 ? (
                <div className="comments-empty-state" style={{
                  height: "100%",
                  minHeight: "160px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  gap: "10px",
                  color: "#9aada2",
                }}>
                  <MessageCircle size={35} />
                  <strong style={{ color: "#e8fff1" }}>
                    {language === "ar" ? "ابدأ المحادثة" : "Start the conversation"}
                  </strong>
                  <span style={{ fontSize: "13px" }}>
                    {language === "ar" ? "كن أول من يكتب تعليقاً على هذا المنشور." : "Be the first to comment on this post."}
                  </span>
                </div>
              ) : (
                <div className="comments-items">
                  {(commentsByPost[activeCommentPost] || []).map((comment) => (
                    <div className="comment-item" key={comment.id}
                      onPointerDown={(event) => {
                        if (event.pointerType === "mouse" && event.button !== 0) return;
                        if ((event.target as HTMLElement).closest("button,a,input,textarea,select,[role='menu']")) return;
                        commentLongPressTriggeredRef.current = false;
                        commentLongPressStartRef.current = { x: event.clientX, y: event.clientY };
                        if (commentLongPressTimerRef.current) clearTimeout(commentLongPressTimerRef.current);
                        commentLongPressTimerRef.current = setTimeout(() => {
                          commentLongPressTriggeredRef.current = true;
                          setOpenCommentMenuId(comment.id);
                        }, 550);
                      }}
                      onPointerUp={() => { if (commentLongPressTimerRef.current) clearTimeout(commentLongPressTimerRef.current); commentLongPressTimerRef.current = null; commentLongPressStartRef.current = null; }}
                      onPointerMove={(event) => {
                        const start = commentLongPressStartRef.current;
                        if (!start) return;
                        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) {
                          if (commentLongPressTimerRef.current) clearTimeout(commentLongPressTimerRef.current);
                          commentLongPressTimerRef.current = null;
                          commentLongPressStartRef.current = null;
                        }
                      }}
                      onPointerLeave={() => { if (commentLongPressTimerRef.current) clearTimeout(commentLongPressTimerRef.current); commentLongPressTimerRef.current = null; }}
                      onPointerCancel={() => { if (commentLongPressTimerRef.current) clearTimeout(commentLongPressTimerRef.current); commentLongPressTimerRef.current = null; }}
                      onContextMenu={(event) => { event.preventDefault(); setOpenCommentMenuId(comment.id); }}>
                      <button type="button" className="post-avatar comment-author-avatar" style={{ flexShrink: 0, padding: 0, overflow: "hidden", cursor: comment.userId ? "pointer" : "default" }} onClick={() => { if (comment.userId) void openMemberProfile({ id: comment.userId, username: comment.authorUsername || comment.author, display_name: comment.author, avatar_url: comment.avatarUrl || null }); }} aria-label={language === "ar" ? `فتح الملف الشخصي لـ ${comment.author}` : `Open ${comment.author} profile`}>{comment.avatarUrl ? <img src={comment.avatarUrl} alt={comment.author} /> : <span>{(comment.author || "L").trim().slice(0, 1).toUpperCase()}</span>}</button>
                      <div className="comment-content" style={{ minWidth: 0, flex: 1 }}>
                        <div className="comment-meta" style={{ display: "flex", alignItems: "center", gap: "9px", flexWrap: "wrap" }}>
                          <strong style={{ fontSize: "13px" }}>{comment.author}</strong>
                          {comment.userId && comment.userId === activeCommentPostOwnerId && <span className="comment-author-badge">{language === "ar" ? "الكاتب" : "Author"}</span>}
                          {comment.creatorLiked && <span className="comment-creator-liked" title={language === "ar" ? "أعجب صاحب المنشور بهذا التعليق" : "Liked by the post author"} aria-label={language === "ar" ? "إعجاب صاحب المنشور" : "Post author liked this comment"}><Heart size={13} fill="currentColor"/></span>}
                          {comment.isPinned && <span className="comment-pinned-badge"><Pin size={11} />{language === "ar" ? "تعليق مثبّت" : "Pinned"}</span>}
                          <small style={{ color: "#80968a" }}>{comment.time}</small>
                        </div>
                        {editingCommentId === comment.id ? (
                          <div className="comment-edit-inline">
                            <textarea value={editingCommentDraft} onChange={(event) => setEditingCommentDraft(event.target.value)} maxLength={2000} rows={3} />
                            <div>
                              <button type="button" onClick={() => { setEditingCommentId(null); setEditingCommentDraft(""); }}>{translateAppMessage(language, "إلغاء", "Cancel")}</button>
                              <button type="button" disabled={!editingCommentDraft.trim()} onClick={() => void saveEditedComment(activeCommentPost, comment)}>{translateAppMessage(language, "حفظ", "Save")}</button>
                            </div>
                          </div>
                        ) : <p style={{
                          margin: "5px 0 0",
                          lineHeight: 1.65,
                          color: "#e0ebe4",
                          overflowWrap: "anywhere",
                          fontSize: "14px",
                        }}><MentionText text={comment.text} onMentionClick={(username) => { void openMentionedProfile(username); }}/></p>}
                        {comment.gifts && comment.gifts.length > 0 && (
                          <div className="comment-gift-summary" aria-label={language === "ar" ? "الهدايا المرسلة لهذا التعليق" : "Gifts sent to this comment"} style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 9 }}>
                            {comment.gifts.map((gift) => {
                              const emoji: Record<string, string> = { rose: "🌹", heart: "💖", diamond: "💎", sunflower: "🌻", star: "⭐", crown: "👑", rocket: "🚀", trophy: "🏆" };
                              return <span key={gift.giftKey} title={`${gift.giftKey}: ${gift.count}`} style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 9px", borderRadius: 999, border: "1px solid rgba(240,201,120,.28)", background: "rgba(240,201,120,.09)", color: "#f5d58e", fontSize: 12, fontWeight: 800 }}>{emoji[gift.giftKey] || "🎁"} <b>{gift.count}</b></span>;
                            })}
                          </div>
                        )}
                        <button
                          type="button"
                          className="comment-reply-trigger"
                          onClick={() => setReplyingToCommentId((current) => current === comment.id ? null : comment.id)}
                        >
                          <MessageCircle size={13} />
                          {language === "ar" ? "رد" : "Reply"}
                          {(comment.replies || []).length > 0 && <span>({comment.replies!.length})</span>}
                        </button>
                        {replyingToCommentId === comment.id && (
                          <form
                            className="comment-reply-composer"
                            onSubmit={(event) => { event.preventDefault(); void addCommentReply(activeCommentPost, comment); }}
                          >
                            <MentionComposer
                              as="input"
                              value={replyDrafts[String(comment.id)] || ""}
                              onChange={(value) => setReplyDrafts((current) => ({ ...current, [String(comment.id)]: value }))}
                              placeholder={language === "ar" ? "اكتب ردك..." : "Write a reply..."}
                              maxLength={2000}
                              className="comment-mention-input"
                            />
                            <button type="submit" disabled={!(replyDrafts[String(comment.id)] || "").trim()}>
                              <Send size={14} />
                            </button>
                          </form>
                        )}
                        {(comment.replies || []).length > 0 && (
                          <div className="comment-replies-list">
                            {comment.replies!.map((reply) => (
                              <div className="comment-reply-item" key={reply.id}>
                                <button
                                  type="button"
                                  className="comment-reply-avatar"
                                  onClick={() => { if (reply.userId) void openMemberProfile({ id: reply.userId, username: reply.authorUsername || reply.author, display_name: reply.author, avatar_url: reply.avatarUrl || null }); }}
                                  aria-label={language === "ar" ? `فتح الملف الشخصي لـ ${reply.author}` : `Open ${reply.author} profile`}
                                >
                                  {reply.avatarUrl ? <img src={reply.avatarUrl} alt={reply.author} /> : (reply.author || "L").slice(0,1).toUpperCase()}
                                </button>
                                <div className="comment-reply-body">
                                  <div className="comment-reply-meta">
                                    <strong>{reply.author}</strong>
                                    {reply.userId && reply.userId === activeCommentPostOwnerId && <span className="comment-author-badge">{language === "ar" ? "الكاتب" : "Author"}</span>}
                                    {reply.creatorLiked && <span className="comment-creator-liked" title={language === "ar" ? "أعجب صاحب المنشور بهذا الرد" : "Liked by the post author"} aria-label={language === "ar" ? "إعجاب صاحب المنشور" : "Post author liked this reply"}><Heart size={12} fill="currentColor"/></span>}
                                    <small>{reply.time}</small>
                                  </div>
                                  <p>{reply.text}</p>
                                  <div className="comment-reply-actions">
                                    <button type="button" onClick={() => void toggleCommentLike(activeCommentPost, reply.id)} aria-pressed={reply.liked}>
                                      <Heart size={13} fill={reply.liked ? "currentColor" : "none"} />
                                      <span>{reply.likes}</span>
                                    </button>
                                    {piUser && (reply.userId === piUser.id || isActivePostOwner) && (
                                      <button type="button" className="comment-reply-delete" onClick={() => void deleteOwnComment(activeCommentPost, reply)}>
                                        <Trash2 size={13} />
                                        <span>{language === "ar" ? "حذف" : "Delete"}</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="comment-side-actions">
                        <div className="comment-options-wrap">
                          {piUser && (
                            <button
                              type="button"
                              className="comment-options-trigger"
                              onClick={() => setOpenCommentMenuId((current) => current === comment.id ? null : comment.id)}
                              aria-label={language === "ar" ? "خيارات التعليق" : "Comment options"}
                              aria-haspopup="menu"
                              aria-expanded={openCommentMenuId === comment.id}
                              title={language === "ar" ? "خيارات التعليق" : "Comment options"}
                            >
                              <MoreHorizontal size={19} />
                            </button>
                          )}
                          {openCommentMenuId === comment.id && piUser && (
                            <div className="comment-options-menu" role="menu">
                              <button type="button" role="menuitem" onClick={() => { setOpenCommentMenuId(null); void navigator.clipboard?.writeText(comment.text).then(() => showMessage(language === "ar" ? "تم نسخ التعليق." : "Comment copied." )).catch(() => showMessage(language === "ar" ? "تعذر نسخ التعليق." : "Could not copy comment.")); }}><Copy size={16}/><span>{language === "ar" ? "نسخ التعليق" : "Copy comment"}</span></button>
                              {comment.userId === piUser.id && <button type="button" role="menuitem" onClick={() => { setOpenCommentMenuId(null); setEditingCommentId(comment.id); setEditingCommentDraft(comment.text); }}><Pencil size={16}/><span>{language === "ar" ? "تعديل التعليق" : "Edit comment"}</span></button>}
                              {comment.userId && comment.userId !== piUser.id && <button type="button" role="menuitem" onClick={() => { setOpenCommentMenuId(null); setReportTarget({ id: comment.userId!, username: comment.authorUsername || comment.author, display_name: comment.author, avatar_url: comment.avatarUrl || null, postId: activeCommentPost, commentId: comment.id, contentLabel: language === "ar" ? `تعليق من @${comment.authorUsername || comment.author}` : `Comment by @${comment.authorUsername || comment.author}` }); setReportReason("harassment"); setReportDetails(""); }}><Flag size={16}/><span>{language === "ar" ? "الإبلاغ عن التعليق" : "Report comment"}</span></button>}
                              {isActivePostOwner && (
                                <button type="button" role="menuitem" className="comment-menu-pin" onClick={() => { setOpenCommentMenuId(null); void toggleCommentPin(activeCommentPost, comment); }}>
                                  <Pin size={16} />
                                  <span>{comment.isPinned ? (language === "ar" ? "إلغاء التثبيت" : "Unpin comment") : (language === "ar" ? "تثبيت التعليق" : "Pin comment")}</span>
                                </button>
                              )}
                              {(comment.userId === piUser.id || isActivePostOwner) && <button type="button" role="menuitem" className="comment-menu-delete" onClick={() => { setOpenCommentMenuId(null); void deleteOwnComment(activeCommentPost, comment); }}>
                                <Trash2 size={16} />
                                <span>{language === "ar" ? "حذف التعليق" : "Delete comment"}</span>
                              </button>}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCommentLike(activeCommentPost, comment.id)}
                          className="comment-like-action"
                          aria-label={comment.liked ? "Unlike comment" : "Like comment"}
                          aria-pressed={comment.liked}
                        >
                          <Heart size={19} fill={comment.liked ? "currentColor" : "none"} />
                          <span style={{ fontSize: "11px" }}>{comment.likes}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              className="comments-composer"
              onSubmit={(event) => {
                event.preventDefault();
                addComment();
              }}
              style={{
                padding: "13px 15px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                borderTop: "1px solid rgba(255,255,255,0.1)",
                background: "#091810",
              }}
            >
              <div className="post-avatar comments-current-user-avatar" style={{ flexShrink: 0 }} aria-label={piUser?.username || "Profile"}>{profileAvatarUrl ? <img src={profileAvatarUrl} alt={piUser?.username || "Profile"} /> : (piUser?.username || "Y").slice(0, 1).toUpperCase()}</div>
              <MentionComposer
                as="input"
                value={commentDrafts[activeCommentPost] || ""}
                onChange={(value) => setCommentDrafts((current) => ({ ...current, [activeCommentPost]: value }))}
                placeholder={language === "ar" ? "أضف تعليقاً..." : "Add a comment..."}
                ariaLabel={language === "ar" ? "أضف تعليقاً" : "Add a comment"}
                className="comment-mention-input"
                maxLength={2000}
              />

              <button
                type="button"
                className="comment-gift-button"
                disabled={!piUser || !activeCommentPostOwnerId || activeCommentPostOwnerId === piUser.id}
                aria-label={translateAppMessage(language, "اختيار هدية", "Choose a gift")}
                title={translateAppMessage(language, "اختيار هدية للتعليق", "Choose a gift for this comment")}
                onClick={() => {
                  if (!piUser) { showMessage(translateAppMessage(language, "سجّل الدخول أولاً لإرسال هدية.", "Sign in to send a gift.")); return; }
                  if (!activeCommentPostOwnerId || activeCommentPostOwnerId === piUser.id) { showMessage(translateAppMessage(language, "يمكنك إرسال هدية لصاحب ريلز مستخدم آخر فقط.", "You can only gift another user's Reel.")); return; }
                  setSelectedReelGift(pendingCommentGift || "rose");
                  setReelGiftPickerOpen(true);
                }}
                style={{ width: "42px", height: "42px", flexShrink: 0, display: "grid", placeItems: "center", border: "1px solid rgba(90,220,145,.3)", borderRadius: "50%", background: "rgba(45,160,95,.14)", color: "#7ff0ad", opacity: (!piUser || !activeCommentPostOwnerId || activeCommentPostOwnerId === piUser.id) ? .45 : 1 }}
              ><Gift size={20}/></button>

              <button
                type="submit"
                disabled={!(commentDrafts[activeCommentPost] || "").trim()}
                aria-label={language === "ar" ? "إرسال" : "Send"}
                style={{
                  width: "42px",
                  height: "42px",
                  flexShrink: 0,
                  border: 0,
                  borderRadius: "50%",
                  background: "#38d995",
                  color: "#042113",
                  display: "grid",
                  placeItems: "center",
                  opacity: (commentDrafts[activeCommentPost] || "").trim() ? 1 : 0.4,
                  cursor: "pointer",
                }}
              >
                <Send size={18} />
              </button>
            </form>
          </section>
        </div>
      )}

      {reelGiftPickerOpen && activeCommentPost !== null && (
        <div className="delete-confirm-backdrop" onClick={() => setReelGiftPickerOpen(false)}>
          <section className="delete-confirm-modal reel-gift-premium-modal" role="dialog" aria-modal="true" aria-label={language === "ar" ? "اختيار هدية" : "Choose a gift"} onClick={(event) => event.stopPropagation()}>
            <div className="reel-gift-modal-heading">
              <div className="reel-gift-heading-copy"><span className="reel-gift-eyebrow">LIVORA • GIFTS</span><h3>{language === "ar" ? "اختر هديتك" : "Choose your gift"}</h3></div>
              <button type="button" onClick={() => setReelGiftPickerOpen(false)} aria-label={language === "ar" ? "إغلاق" : "Close"} className="reel-gift-close">×</button>
            </div>
            <p className="reel-gift-subtitle">{language === "ar" ? "اختر هديتك ثم اضغط تحديد. ستُنشر مع تعليقك ولن يُخصم الرصيد إلا عند نشره." : "Choose a gift and tap Select. It will be posted with your comment; tokens are deducted only when you post."}</p>
            <div className="reel-gift-options">
              {([{ code: "rose", emoji: "🌹", ar: "وردة", en: "Rose", price: 10 }, { code: "heart", emoji: "💖", ar: "قلب", en: "Heart", price: 25 }, { code: "diamond", emoji: "💎", ar: "ماسة", en: "Diamond", price: 100 }, { code: "sunflower", emoji: "🌻", ar: "عباد الشمس", en: "Sunflower", price: 50 }, { code: "star", emoji: "⭐", ar: "نجمة", en: "Star", price: 75 }, { code: "crown", emoji: "👑", ar: "تاج", en: "Crown", price: 150 }, { code: "rocket", emoji: "🚀", ar: "صاروخ", en: "Rocket", price: 250 }, { code: "trophy", emoji: "🏆", ar: "كأس", en: "Trophy", price: 500 }] as const).map((gift) => (
                <button key={gift.code} type="button" onClick={() => setSelectedReelGift(gift.code)} aria-pressed={selectedReelGift === gift.code} className={`reel-gift-option ${selectedReelGift === gift.code ? "is-selected" : ""}`}>
                  <span className="reel-gift-emoji">{gift.emoji}</span>
                  <strong>{language === "ar" ? gift.ar : gift.en}</strong>
                  <small><b>{gift.price}</b> L</small>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => void (async () => {
              setPendingCommentGift(selectedReelGift);
              setReelGiftPickerOpen(false);
              showMessage(translateAppMessage(language, "تم تحديد الهدية. اكتب تعليقك ثم اضغط نشر.", "Gift selected. Write your comment, then tap Post."));
            })()} className="reel-gift-confirm">
              {language === "ar" ? "تحديد الهدية" : "Select gift"}
            </button>
          </section>
        </div>
      )}

      {chatConversationDeleteTarget && (
        <div className="delete-confirm-backdrop" onClick={() => !chatDeleting && setChatConversationDeleteTarget(null)}>
          <section className="delete-confirm-modal chat-delete-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <div className="delete-confirm-icon"><Trash2 size={25}/></div>
            <h3>{translateAppMessage(language, "حذف المحادثة", "Delete conversation")}</h3>
            <p>{language === "ar" ? "اختر كيف تريد حذف هذه المحادثة." : "Choose how you want to delete this conversation."}</p>
            <div className="chat-delete-options">
              <button type="button" className="chat-delete-me" disabled={chatDeleting} onClick={() => void deleteChatConversation(chatConversationDeleteTarget, "me")}>{chatDeleting ? (language === "ar" ? "جارٍ الحذف..." : "Deleting...") : (language === "ar" ? "حذف لدي فقط" : "Delete for me only")}</button>
              <button type="button" className="chat-delete-everyone" disabled={chatDeleting} onClick={() => void deleteChatConversation(chatConversationDeleteTarget, "everyone")}>{chatDeleting ? (language === "ar" ? "جارٍ الحذف..." : "Deleting...") : (language === "ar" ? "حذف لدى الجميع" : "Delete for everyone")}</button>
              <button type="button" className="delete-cancel-button" disabled={chatDeleting} onClick={() => setChatConversationDeleteTarget(null)}>{translateAppMessage(language, "إلغاء", "Cancel")}</button>
            </div>
          </section>
        </div>
      )}

      {chatDeleteTarget && (
        <div className="delete-confirm-backdrop" onClick={() => !chatDeleting && setChatDeleteTarget(null)}>
          <section className="delete-confirm-modal chat-delete-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <div className="delete-confirm-icon"><Trash2 size={25}/></div>
            <h3>{language === "ar" ? "حذف الرسالة" : "Delete message"}</h3>
            <p>{language === "ar" ? "اختر ما إذا كنت تريد حذف الرسالة من طرفك فقط أم من المحادثة لدى الطرفين." : "Choose whether to remove this message only for you or for everyone in the conversation."}</p>
            <div className="chat-delete-options">
              {chatDeleteTarget.sender_id === piUser?.id && <button type="button" className="chat-delete-everyone" disabled={chatDeleting} onClick={() => void deleteChatMessage(chatDeleteTarget, "everyone")}>
                {chatDeleting ? (language === "ar" ? "جارٍ الحذف..." : "Deleting...") : (language === "ar" ? "الحذف لدى الجميع" : "Delete for everyone")}
              </button>}
              <button type="button" className="chat-delete-me" disabled={chatDeleting} onClick={() => void deleteChatMessage(chatDeleteTarget, "me")}>
                {language === "ar" ? "الحذف لديك فقط" : "Delete for me"}
              </button>
              <button type="button" className="delete-cancel-button" disabled={chatDeleting} onClick={() => setChatDeleteTarget(null)}>{translateAppMessage(language, "إلغاء", "Cancel")}</button>
            </div>
          </section>
        </div>
      )}

      {deleteConfirmation && (
        <div className="delete-confirm-backdrop" onClick={() => !deleting && setDeleteConfirmation(null)}>
          <section
            className="delete-confirm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-confirm-title"
            aria-describedby="delete-confirm-description"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="delete-confirm-icon"><Trash2 size={25} /></div>
            <h3 id="delete-confirm-title">{deleteConfirmation.title}</h3>
            <p id="delete-confirm-description">{deleteConfirmation.description}</p>
            <div className="delete-confirm-actions">
              <button
                type="button"
                className="delete-cancel-button"
                disabled={deleting}
                onClick={() => setDeleteConfirmation(null)}
              >
                {translateAppMessage(language, "إلغاء", "Cancel")}
              </button>
              <button
                type="button"
                className="delete-accept-button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await deleteConfirmation.action();
                    setDeleteConfirmation(null);
                  } finally {
                    setDeleting(false);
                  }
                }}
              >
                {deleting ? (language === "ar" ? "جارٍ الحذف..." : "Deleting...") : (language === "ar" ? "حذف نهائياً" : "Delete permanently")}
              </button>
            </div>
          </section>
        </div>
      )}



      {shareReelPost && createPortal(
        <div className="reel-friends-share-backdrop" onClick={() => { if (!sharingReelTo) setShareReelPost(null); }}>
          <section className="reel-friends-share-modal" dir={rtl ? "rtl" : "ltr"} onClick={(event) => event.stopPropagation()}>
            <header className="reel-share-header">
              <div className="reel-share-heading-icon"><Send size={21}/></div>
              <div><strong>{shareReelPost.mediaUrl ? (language === "ar" ? "مشاركة المقطع" : "Share video") : (language === "ar" ? "مشاركة المنشور" : "Share post")}</strong><small>{language === "ar" ? "اختر صديقاً أو أكثر لإرسال المنشور" : "Select one or more friends to send this post"}</small></div>
              <button type="button" aria-label={language === "ar" ? "إغلاق" : "Close"} onClick={() => { if (!sharingReelTo) { setShareReelPost(null); setSelectedReelRecipients([]); setReelShareMessage(""); } }}><X size={20}/></button>
            </header>
            <div className="reel-share-compose">
              <label>{shareReelPost.mediaUrl ? (language === "ar" ? "رسالة مع المقطع" : "Message with video") : (language === "ar" ? "رسالة مع المنشور" : "Message with post")}</label>
              <textarea value={reelShareMessage} onChange={(event) => setReelShareMessage(event.target.value)} placeholder={language === "ar" ? "اكتب رسالة... (اختياري)" : "Write a message... (optional)"} rows={2} disabled={!!sharingReelTo}/>
              <div className="reel-share-selection-line"><strong>{language === "ar" ? "الأصدقاء" : "Friends"}</strong><span>{selectedReelRecipients.length} {language === "ar" ? "محدد" : "selected"}</span></div>
            </div>
            <div className="reel-friend-search">
              <Search size={18}/>
              <input
                type="search"
                value={reelFriendSearch}
                onChange={(event) => setReelFriendSearch(event.target.value)}
                placeholder={language === "ar" ? "ابحث عن صديق بالاسم أو اسم المستخدم..." : "Search friends by name or username..."}
                aria-label={language === "ar" ? "البحث عن صديق" : "Search friends"}
                disabled={!!sharingReelTo}
              />
              {reelFriendSearch && <button type="button" aria-label={language === "ar" ? "مسح البحث" : "Clear search"} onClick={() => setReelFriendSearch("")}><X size={15}/></button>}
            </div>
            <div className="reel-friends-share-list">
              {chatLoading ? <p>{language === "ar" ? "جارٍ تحميل الأصدقاء..." : "Loading friends..."}</p> : chatConversations.length ? (() => {
                const query = reelFriendSearch.trim().toLocaleLowerCase();
                const filteredFriends = chatConversations.filter((conversation) =>
                  (conversation.other.display_name || "").toLocaleLowerCase().includes(query) ||
                  (conversation.other.username || "").toLocaleLowerCase().includes(query)
                );
                return filteredFriends.length ? filteredFriends.map((conversation) => {
                  const selected = selectedReelRecipients.includes(conversation.id);
                  return <button type="button" className={selected ? "selected" : ""} key={conversation.id} disabled={!!sharingReelTo} aria-pressed={selected} onClick={() => setSelectedReelRecipients((current) => selected ? current.filter((id) => id !== conversation.id) : [...current, conversation.id])}>
                    <span className={`reel-friend-check ${selected ? "checked" : ""}`}>{selected ? <Check size={15}/> : null}</span>
                    <span className="reel-friend-avatar">{conversation.other.avatar_url ? <img src={conversation.other.avatar_url} alt=""/> : (conversation.other.display_name || conversation.other.username).slice(0,1).toUpperCase()}</span>
                    <span className="reel-friend-name"><strong>{conversation.other.display_name || conversation.other.username}</strong><small>@{conversation.other.username}</small></span>
                  </button>;
                }) : <p>{language === "ar" ? "لم يتم العثور على صديق بهذا الاسم." : "No friends found."}</p>;
              })() : <p>{language === "ar" ? "لا توجد لديك محادثات بعد. ابدأ محادثة مع أحد أصدقائك." : "No conversations yet. Start a chat with a friend first."}</p>}
            </div>
            <footer className="reel-share-footer">
              <button type="button" disabled={!selectedReelRecipients.length || !!sharingReelTo} onClick={() => void shareReelWithFriends()}><Send size={17}/>{sharingReelTo ? (language === "ar" ? "جارٍ الإرسال..." : "Sending...") : (language === "ar" ? `إرسال إلى ${selectedReelRecipients.length || ""} ${selectedReelRecipients.length ? "أصدقاء" : ""}` : `Send to ${selectedReelRecipients.length || ""} ${selectedReelRecipients.length ? "people" : ""}`)}</button>
            </footer>
          </section>
        </div>,
        document.body
      )}

      {chatImagePreview && (
        <div className="chat-image-lightbox" role="dialog" aria-modal="true" aria-label={language === "ar" ? "عرض الصورة" : "Image preview"} onClick={() => setChatImagePreview(null)}>
          <button type="button" className="chat-image-lightbox-close" onClick={(event) => { event.stopPropagation(); setChatImagePreview(null); }} aria-label={language === "ar" ? "إغلاق الصورة" : "Close image"}><X size={24}/></button>
          <div
            className="chat-image-zoom-viewport"
            onClick={(event) => event.stopPropagation()}
            onTouchStart={(event: ReactTouchEvent<HTMLDivElement>) => {
              if (event.touches.length === 2) {
                event.preventDefault();
                const a = event.touches[0], b = event.touches[1];
                const distance = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
                chatImageGestureRef.current = { mode: "pinch", startDistance: distance, startScale: chatImageZoom.scale, startX: chatImageZoom.x, startY: chatImageZoom.y, lastX: 0, lastY: 0 };
              } else if (event.touches.length === 1 && chatImageZoom.scale > 1) {
                const touch = event.touches[0];
                chatImageGestureRef.current = { mode: "pan", startDistance: 0, startScale: chatImageZoom.scale, startX: chatImageZoom.x, startY: chatImageZoom.y, lastX: touch.clientX, lastY: touch.clientY };
              }
            }}
            onTouchMove={(event: ReactTouchEvent<HTMLDivElement>) => {
              const gesture = chatImageGestureRef.current;
              if (!gesture) return;
              if (event.touches.length === 2 && gesture.mode === "pinch") {
                event.preventDefault();
                const a = event.touches[0], b = event.touches[1];
                const distance = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
                const scale = Math.max(1, Math.min(4, gesture.startScale * distance / Math.max(1, gesture.startDistance)));
                setChatImageZoom(current => ({ ...current, scale, ...(scale === 1 ? { x: 0, y: 0 } : {}) }));
              } else if (event.touches.length === 1 && gesture.mode === "pan" && chatImageZoom.scale > 1) {
                event.preventDefault();
                const touch = event.touches[0];
                const dx = touch.clientX - gesture.lastX;
                const dy = touch.clientY - gesture.lastY;
                gesture.lastX = touch.clientX;
                gesture.lastY = touch.clientY;
                setChatImageZoom(current => ({ ...current, x: current.x + dx, y: current.y + dy }));
              }
            }}
            onTouchEnd={(event: ReactTouchEvent<HTMLDivElement>) => {
              if (event.touches.length === 0) chatImageGestureRef.current = null;
              else if (event.touches.length === 1 && chatImageZoom.scale > 1) {
                const touch = event.touches[0];
                chatImageGestureRef.current = { mode: "pan", startDistance: 0, startScale: chatImageZoom.scale, startX: chatImageZoom.x, startY: chatImageZoom.y, lastX: touch.clientX, lastY: touch.clientY };
              }
            }}
            onDoubleClick={() => setChatImageZoom(current => current.scale > 1 ? { scale: 1, x: 0, y: 0 } : { scale: 2, x: 0, y: 0 })}
          >
            <img
              className="chat-image-zoom-target"
              src={chatImagePreview.url}
              alt={language === "ar" ? "صورة مرفقة" : "Chat attachment"}
              draggable={false}
              style={{ transform: `translate3d(${chatImageZoom.x}px, ${chatImageZoom.y}px, 0) scale(${chatImageZoom.scale})` }}
            />
          </div>
          <button type="button" className="chat-image-lightbox-download" disabled={chatImageDownloading} onClick={async (event) => { event.stopPropagation(); setChatImageDownloading(true); try { await downloadChatMediaFile(chatImagePreview.path, chatImagePreview.name); showMessage(language === "ar" ? "تم تجهيز الصورة للحفظ. تحقق من التنزيلات." : "Image download prepared. Check your downloads."); } catch (error) { console.error("LIVORA chat image download failed:", error); showMessage(language === "ar" ? "تعذر حفظ الصورة. حاول مرة أخرى." : "Could not save image. Please try again."); } finally { setChatImageDownloading(false); } }}><Download size={18}/><span>{chatImageDownloading ? (translateAppMessage(language, "جارٍ الحفظ...", "Saving...")) : (language === "ar" ? "حفظ الصورة" : "Save image")}</span></button>
        </div>
      )}

      {selectedCollaborativePost && (
        <div className="chat-image-lightbox" role="dialog" aria-modal="true" aria-label={language === "ar" ? "حسابات المنشور المشترك" : "Collaborative post profiles"} onClick={() => setSelectedCollaborativePost(null)}>
          <section onClick={(event) => event.stopPropagation()} style={{width:"min(92vw,390px)",padding:22,borderRadius:24,border:"1px solid rgba(105,230,158,.3)",background:"linear-gradient(155deg,#10291d,#06140e)",boxShadow:"0 24px 80px rgba(0,0,0,.55)",color:"#e8f5ec",direction:language === "ar" ? "rtl" : "ltr"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18}}>
              <strong style={{fontSize:17}}>{language === "ar" ? "أصحاب المنشور" : "Post collaborators"}</strong>
              <button type="button" onClick={() => setSelectedCollaborativePost(null)} aria-label={language === "ar" ? "إغلاق" : "Close"} style={{border:0,background:"rgba(255,255,255,.08)",color:"#fff",borderRadius:12,width:36,height:36,fontSize:22}}>×</button>
            </div>
            {[{id:selectedCollaborativePost.ownerId || "",username:selectedCollaborativePost.handle.replace(/^@/,""),display_name:selectedCollaborativePost.name,avatar_url:selectedCollaborativePost.avatarUrl || null},...(selectedCollaborativePost.coauthors || (selectedCollaborativePost.coauthorId ? [{id:selectedCollaborativePost.coauthorId,name:selectedCollaborativePost.coauthorName || "",username:"",avatarUrl:selectedCollaborativePost.coauthorAvatarUrl || null}] : [])).map(person=>({id:person.id,username:person.username || "",display_name:person.name,avatar_url:person.avatarUrl || null}))].filter(profile=>profile.id).map(profile=>(
              <button key={profile.id} type="button" onClick={() => { setSelectedCollaborativePost(null); void openMemberProfile(profile as ChatProfile); }} style={{width:"100%",display:"flex",alignItems:"center",gap:13,padding:12,marginTop:9,borderRadius:16,border:"1px solid rgba(126,220,163,.16)",background:"rgba(255,255,255,.045)",color:"#fff",textAlign:"start",cursor:"pointer"}}>
                <span style={{width:52,height:52,flex:"0 0 52px",borderRadius:"50%",overflow:"hidden",display:"grid",placeItems:"center",background:"linear-gradient(145deg,#a6ffcb,#34c981)",color:"#062316",fontWeight:900}}>
                  {profile.avatar_url ? <img src={profile.avatar_url} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/> : (profile.display_name || profile.username || "L").slice(0,1).toUpperCase()}
                </span>
                <span style={{flex:1,minWidth:0}}><strong style={{display:"block"}}>{profile.display_name || profile.username}</strong><small style={{display:"block",marginTop:4,color:"#91b49e"}}>@{profile.username}</small></span>
                <span style={{color:"#83e8ae",fontSize:13,fontWeight:800}}>{language === "ar" ? "زيارة الملف" : "View profile"} ›</span>
              </button>
            ))}
          </section>
        </div>
      )}


      {showSubAccountSetupPage && piUser && (
        <div role="dialog" aria-modal="true" aria-labelledby="sub-account-setup-title" dir={rtl ? "rtl" : "ltr"} style={{position:"fixed",inset:0,zIndex:10050,overflowY:"auto",background:"radial-gradient(ellipse at 50% -15%,rgba(47,210,137,.22),transparent 48%),linear-gradient(160deg,#07150e,#030a07 58%,#06140d)",color:"#effff5",padding:"max(18px,env(safe-area-inset-top)) 18px max(28px,env(safe-area-inset-bottom))",boxSizing:"border-box"}}>
          <div style={{width:"min(100%,680px)",margin:"0 auto"}}>
            <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,padding:"8px 0 22px",borderBottom:"1px solid rgba(151,235,183,.12)"}}>
              <button type="button" onClick={() => setShowSubAccountSetupPage(false)} aria-label={translateAppMessage(language, "رجوع", "Back")} style={{width:44,height:44,borderRadius:15,border:"1px solid rgba(151,235,183,.18)",background:"rgba(255,255,255,.045)",color:"#dfffea",display:"grid",placeItems:"center"}}><ArrowRight size={20}/></button>
              <div style={{textAlign:"center",flex:1}}><div style={{fontSize:12,fontWeight:900,letterSpacing:".22em",color:"#80e8ae"}}>LIVORA</div><div style={{fontSize:11,color:"#789887",marginTop:4}}>{language === "ar" ? "إعداد حساب جديد" : "NEW ACCOUNT SETUP"}</div></div>
              <Sparkles size={22} color="#83efb2"/>
            </header>
            <section style={{padding:"30px 4px 22px",textAlign:"center"}}>
              <div style={{width:76,height:76,margin:"0 auto 18px",borderRadius:25,display:"grid",placeItems:"center",background:"linear-gradient(145deg,#a4ffd0,#35d994)",color:"#062416",boxShadow:"0 12px 40px rgba(44,220,137,.2)"}}><UserRound size={34}/></div>
              <div style={{fontSize:11,fontWeight:900,letterSpacing:".16em",color:"#72dca2",marginBottom:9}}>{language === "ar" ? "مساحة جديدة • هوية مستقلة" : "A NEW SPACE • YOUR OWN IDENTITY"}</div>
              <h2 id="sub-account-setup-title" style={{fontSize:"clamp(25px,6vw,34px)",lineHeight:1.25,margin:"0 0 10px",fontWeight:950}}>{language === "ar" ? "أنشئ هويتك الجديدة" : "Create your new identity"}</h2>
              <p style={{maxWidth:470,margin:"0 auto",fontSize:14,lineHeight:1.9,color:"#9ab4a4"}}>{language === "ar" ? "اختر اسماً يعبّر عنك. سيكون لهذا الحساب ملفه الشخصي ومساحته الخاصة داخل LIVORA." : "Choose a name that represents you. This account gets its own profile and space on LIVORA."}</p>
            </section>
            <section style={{border:"1px solid rgba(132,235,172,.18)",borderRadius:24,padding:18,background:"linear-gradient(145deg,rgba(20,54,36,.78),rgba(8,22,14,.92))",boxShadow:"0 20px 55px rgba(0,0,0,.22)"}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,marginBottom:17}}><strong style={{fontSize:15}}>{language === "ar" ? "معلومات الحساب" : "Account details"}</strong><span style={{fontSize:11,color:"#85e8ae",background:"rgba(74,218,143,.1)",padding:"7px 10px",borderRadius:30}}>{language === "ar" ? `الحسابات ${subAccountCount}/5` : `ACCOUNTS ${subAccountCount}/5`}</span></div>
              <label style={{display:"block",fontSize:12,fontWeight:800,color:"#a9c7b4",marginBottom:8}}>{language === "ar" ? "اسم المستخدم" : "USERNAME"}</label>
              <div style={{display:"flex",alignItems:"center",gap:9,border:`1px solid ${subAccountUsernameStatus === "available" ? "rgba(80,230,150,.55)" : subAccountUsernameStatus === "taken" ? "rgba(255,110,110,.55)" : "rgba(135,225,166,.22)"}`,borderRadius:15,background:"#091a11",padding:"0 14px",marginBottom:7}}><span style={{fontSize:16,color:"#78e7a8",fontWeight:900}}>@</span><input value={subAccountUsername} onChange={event => setSubAccountUsername(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g,""))} placeholder="my_new_account" autoComplete="off" maxLength={24} style={{width:"100%",height:53,border:0,outline:0,background:"transparent",color:"#f2fff6",fontSize:15}}/>{subAccountUsernameStatus === "checking" ? <span style={{fontSize:11,color:"#a9c7b4",whiteSpace:"nowrap"}}>{language === "ar" ? "يفحص..." : "Checking..."}</span> : subAccountUsernameStatus === "available" ? <Check size={18} color="#6ce5a0"/> : subAccountUsernameStatus === "taken" ? <X size={18} color="#ff8585"/> : null}</div>
              <div style={{fontSize:11,color:subAccountUsernameStatus === "available" ? "#6ce5a0" : subAccountUsernameStatus === "taken" ? "#ff8585" : "#789888",marginBottom:19}}>{subAccountUsernameStatus === "available" ? (language === "ar" ? "اسم المستخدم متاح ✓" : "Username is available ✓") : subAccountUsernameStatus === "taken" ? (language === "ar" ? "هذا الاسم مستخدم، جرّب اسماً آخر." : "Username is taken. Try another.") : subAccountUsernameStatus === "error" ? (language === "ar" ? "تعذر فحص الاسم حالياً؛ سيُعاد التحقق عند الإنشاء." : "Could not check availability; it will be verified on creation.") : language === "ar" ? "3–24 حرفاً، أحرف إنجليزية أو أرقام أو _" : "3–24 characters, letters, numbers or _"}</div>
              <label style={{display:"block",fontSize:12,fontWeight:800,color:"#a9c7b4",marginBottom:8}}>{language === "ar" ? "الاسم الظاهر" : "DISPLAY NAME"}</label>
              <input value={subAccountDisplayName} onChange={event => setSubAccountDisplayName(event.target.value)} placeholder={language === "ar" ? "كيف تريد أن يراك الآخرون؟" : "How should people see you?"} autoComplete="off" maxLength={40} style={{width:"100%",height:53,boxSizing:"border-box",border:"1px solid rgba(135,225,166,.22)",borderRadius:15,padding:"0 15px",outline:0,background:"#091a11",color:"#f2fff6",fontSize:15,marginBottom:20}}/>
              <label style={{display:"block",fontSize:12,fontWeight:800,color:"#a9c7b4",marginBottom:9}}>{language === "ar" ? "الصورة الشخصية" : "PROFILE PHOTO"}</label>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif" style={{display:"none"}} id="sub-account-avatar-picker" onChange={event => { const file = event.target.files?.[0]; if (!file) return; if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) { showMessage(language === "ar" ? "اختر صورة لا يتجاوز حجمها 8 ميغابايت." : "Choose an image smaller than 8 MB."); event.target.value = ""; return; } if (subAccountAvatarPreview) URL.revokeObjectURL(subAccountAvatarPreview); setSubAccountAvatarFile(file); setSubAccountAvatarPreview(URL.createObjectURL(file)); }}/>
              <label htmlFor="sub-account-avatar-picker" style={{display:"flex",alignItems:"center",gap:14,padding:14,borderRadius:17,border:"1px dashed rgba(129,232,168,.32)",background:"rgba(2,12,7,.32)",cursor:"pointer",marginBottom:20}}>
                <span style={{width:64,height:64,flex:"0 0 64px",borderRadius:"50%",overflow:"hidden",display:"grid",placeItems:"center",background:"linear-gradient(145deg,#a5ffd0,#36ce8b)",color:"#062416",fontWeight:900,fontSize:22}}>{subAccountAvatarPreview ? <img src={subAccountAvatarPreview} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/> : <ImagePlus size={25}/>}</span>
                <span style={{minWidth:0}}><strong style={{display:"block",fontSize:13,color:"#eafff1"}}>{subAccountAvatarFile ? subAccountAvatarFile.name : language === "ar" ? "أضف صورة تميز حسابك" : "Add a photo for your account"}</strong><small style={{display:"block",fontSize:11,color:"#86a694",marginTop:5}}>{language === "ar" ? "JPG أو PNG أو WEBP • حتى 8 MB" : "JPG, PNG or WEBP • up to 8 MB"}</small></span>
                <span style={{marginInlineStart:"auto",fontSize:11,fontWeight:900,color:"#7ce6a9"}}>{language === "ar" ? "اختيار" : "Choose"}</span>
              </label>

              <label style={{display:"block",fontSize:12,fontWeight:800,color:"#a9c7b4",marginBottom:8}}>{language === "ar" ? "نبذة تعريفية" : "BIO"} <span style={{fontWeight:500,color:"#789888"}}>({subAccountBio.length}/160)</span></label>
              <textarea value={subAccountBio} onChange={event => setSubAccountBio(event.target.value.slice(0,160))} maxLength={160} rows={3} placeholder={language === "ar" ? "عرّف الآخرين بنفسك باختصار..." : "Tell people a little about yourself..."} style={{width:"100%",boxSizing:"border-box",resize:"vertical",minHeight:88,border:"1px solid rgba(135,225,166,.22)",borderRadius:15,padding:14,outline:0,background:"#091a11",color:"#f2fff6",fontSize:14,lineHeight:1.7,marginBottom:18}}/>

              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:14,padding:14,border:"1px solid rgba(129,232,168,.15)",borderRadius:16,background:"rgba(2,12,7,.3)",marginBottom:20}}>
                <div style={{minWidth:0}}><strong style={{display:"block",fontSize:13}}>{language === "ar" ? "حساب خاص" : "Private account"}</strong><small style={{display:"block",fontSize:11,color:"#86a694",marginTop:5,lineHeight:1.6}}>{language === "ar" ? "يمكنك تغيير الخصوصية لاحقاً من الإعدادات." : "You can change this later in settings."}</small></div>
                <button type="button" role="switch" aria-checked={subAccountPrivate} onClick={() => setSubAccountPrivate(value => !value)} style={{width:54,height:31,flex:"0 0 54px",padding:3,border:0,borderRadius:30,background:subAccountPrivate ? "#39d995" : "#294235",display:"flex",alignItems:"center",justifyContent:subAccountPrivate ? "flex-end" : "flex-start",cursor:"pointer"}}><span style={{width:25,height:25,borderRadius:"50%",background:"#f2fff6",boxShadow:"0 2px 8px rgba(0,0,0,.25)"}}/></button>
              </div>
              <div style={{border:"1px solid rgba(129,232,168,.14)",borderRadius:18,padding:14,background:"rgba(2,12,7,.42)"}}>
                <button type="button" onClick={() => { setShowSubAccountProfilePreview(true); setShowSubAccountSetupPage(false); setViewedProfile(null); setProfileTab("posts"); setActivePage("profile"); }} style={{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:0,margin:0,marginBottom:12,border:0,background:"transparent",color:"#79dca4",fontSize:11,fontWeight:950,letterSpacing:".08em",textAlign:"start",cursor:"pointer"}}><span>{language === "ar" ? "معاينة ملفك الشخصي" : "PROFILE PREVIEW"}</span><span style={{display:"inline-flex",alignItems:"center",gap:6,color:"#b6f5d0",letterSpacing:0,fontSize:11}}>{language === "ar" ? "عرض كامل" : "Full preview"} <Eye size={15}/></span></button>
                <div style={{display:"flex",alignItems:"center",gap:12}}><div style={{width:54,height:54,flex:"0 0 54px",borderRadius:"50%",overflow:"hidden",display:"grid",placeItems:"center",background:"linear-gradient(145deg,#a5ffd0,#36ce8b)",color:"#062416",fontSize:21,fontWeight:950}}>{subAccountAvatarPreview ? <img src={subAccountAvatarPreview} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/> : (subAccountDisplayName.trim() || subAccountUsername.trim() || "L").slice(0,1).toUpperCase()}</div><div style={{minWidth:0}}><strong style={{display:"block",fontSize:15}}>{subAccountDisplayName.trim() || (language === "ar" ? "اسمك الظاهر" : "Your display name")}</strong><span style={{display:"block",fontSize:12,color:"#8eaa99",marginTop:5}}>@{subAccountUsername.trim() || "username"}</span>{subAccountBio.trim() && <small style={{display:"block",fontSize:11,color:"#9bb8a6",marginTop:6,whiteSpace:"pre-wrap"}}>{subAccountBio.trim()}</small>}</div><span style={{marginInlineStart:"auto",fontSize:10,color:"#7ce6a9",border:"1px solid rgba(124,230,169,.22)",borderRadius:30,padding:"6px 9px"}}>LIVORA</span></div>
              </div>
            </section>
            <div style={{display:"flex",alignItems:"flex-start",gap:10,padding:"15px 4px 20px",color:"#91ad9b",fontSize:12,lineHeight:1.8}}><ShieldCheck size={18} color="#75e4a5"/><span>{language === "ar" ? "سيتم التحقق من ملكية الحساب عبر Pi Browser. لن نطلب منك أبداً عبارة استرداد المحفظة أو كلمة مرورها." : "Account ownership is verified through Pi Browser. We will never ask for your wallet passphrase or recovery phrase."}</span></div>
            <button type="button" disabled={subAccountSaving || piLoginLoading || subAccountCount >= 5 || subAccountUsernameStatus === "taken" || subAccountUsernameStatus === "checking" || subAccountUsernameStatus === "idle"} onClick={() => void createLinkedSubAccount()} style={{width:"100%",minHeight:58,border:0,borderRadius:17,background:"linear-gradient(100deg,#9af7bd,#35d995)",color:"#052315",fontSize:16,fontWeight:950,boxShadow:"0 12px 32px rgba(44,220,137,.18)",opacity:subAccountSaving || piLoginLoading ? .65 : 1}}>{subAccountCount >= 5 ? (language === "ar" ? "وصلت للحد الأقصى • 5 حسابات" : "Account limit reached • 5 accounts") : subAccountSaving || piLoginLoading ? (language === "ar" ? "جارٍ التحقق وإنشاء الحساب..." : "Verifying and creating account...") : (language === "ar" ? "إنشاء الحساب والانتقال إليه" : "Create account and switch to it")}</button>
            <button type="button" onClick={() => setShowSubAccountSetupPage(false)} style={{width:"100%",minHeight:48,marginTop:9,border:0,background:"transparent",color:"#8eaa99",fontSize:13,fontWeight:800}}>{language === "ar" ? "العودة لاحقاً" : "Maybe later"}</button>
          </div>
        </div>
      )}

      {notice && (
        <div className="toast-message" role="status">
          <ShieldCheck size={18} />
          {notice}
        </div>
      )}
    </div>
  );
}
