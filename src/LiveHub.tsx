import { useMemo, useState } from "react";
import {
  Radio, Search, Gamepad2, Trophy, Music2, MessageCircle, LayoutGrid,
  Eye, Heart, Share2, Gift, MoreHorizontal, Send, ChevronLeft, Volume2,
  Maximize2, Crown, Play, ShieldCheck, Mic, Camera, Sparkles, Aperture, Coins
} from "lucide-react";

type LiveCategory = "all" | "chat" | "games" | "music" | "sports";

type LiveStream = {
  id: number;
  creator: string;
  title: string;
  category: Exclude<LiveCategory, "all">;
  viewers: string;
  avatar: string;
  scene: string;
  tag: string;
};

type LiveHubProps = {
  language: string;
  onNotice?: (message: string) => void;
};

const streams: LiveStream[] = [
  { id: 1, creator: "gaming_pro", title: "بث ألعاب مباشر 🔥 وتحديات", category: "games", viewers: "3.2K", avatar: "avatar-green", scene: "scene-gaming", tag: "VALORANT" },
  { id: 2, creator: "livora_user", title: "دردشة مسائية معكم 💚", category: "chat", viewers: "1.8K", avatar: "avatar-purple", scene: "scene-camp", tag: "JUST CHATTING" },
  { id: 3, creator: "pi_artist", title: "جلسة موسيقية ومناقشة 🎶", category: "music", viewers: "924", avatar: "avatar-blue", scene: "scene-music", tag: "MUSIC" },
  { id: 4, creator: "gamer_pi", title: "بطولة جماعية ⚔️", category: "games", viewers: "1.1K", avatar: "avatar-gold", scene: "scene-arena", tag: "GAMING" },
];

const creators = [
  { name: "ha173h", avatar: "avatar-mint", viewers: "12.4K" },
  { name: "music_live", avatar: "avatar-pink", viewers: "2.1K" },
  { name: "wdf342", avatar: "avatar-green", viewers: "1.8K" },
  { name: "livora_tv", avatar: "avatar-purple", viewers: "980" },
  { name: "pi_gamer", avatar: "avatar-blue", viewers: "760" },
];

const copy = {
  ar: {
    title: "البث المباشر", subtitle: "شاهد البثوث المباشرة وتفاعل مع المبدعين في الوقت الحقيقي",
    start: "ابدأ بثاً مباشراً", all: "الكل", chat: "دردشة", games: "الألعاب", music: "الموسيقى", sports: "الرياضة",
    now: "البثوث المباشرة الآن", seeAll: "عرض الكل", creators: "المبدعون المباشرون",
    live: "بث مباشر", watching: "مشاهدة", follow: "متابعة", comments: "الدردشة المباشرة",
    comment: "اكتب تعليقاً...", send: "إرسال", like: "إعجاب", share: "مشاركة", gift: "هدية",
    close: "إغلاق", sound: "الصوت", full: "ملء الشاشة", more: "المزيد",
    soon: "ستتوفر ميزة البث المباشر قريباً. هذه معاينة للتصميم فقط.",
    giftSoon: "الهدايا ستتوفر عند إطلاق نظام البث.",
    copied: "يمكنك مشاركة البث عند تفعيل الميزة.",
    empty: "لا توجد بثوث في هذا التصنيف حالياً.",
    sample1: "أهلاً بالجميع! نبدأ التحدي اليوم 🔥",
    sample2: "جودة البث ممتازة 💚",
    sample3: "من معنا من الأردن؟ 🇯🇴",
    sample4: "استمر يا بطل 💚",
    preview: "معاينة واجهة البث",
    audio: "الصوت", camera: "الكاميرا", effects: "التأثيرات", filters: "الفلاتر", gifts: "الهدايا", earnings: "الربح"
  },
  en: {
    title: "Live streaming", subtitle: "Discover live streams and connect with creators in real time",
    start: "Go live", all: "All", chat: "Chat", games: "Gaming", music: "Music", sports: "Sports",
    now: "Live now", seeAll: "See all", creators: "Live creators",
    live: "LIVE", watching: "Watching", follow: "Follow", comments: "Live chat",
    comment: "Write a comment...", send: "Send", like: "Like", share: "Share", gift: "Gift",
    close: "Close", sound: "Sound", full: "Fullscreen", more: "More",
    soon: "Live streaming will be available soon. This is a design preview only.",
    giftSoon: "Gifts will be available when streaming launches.",
    copied: "Stream sharing will be available when this feature launches.",
    empty: "No streams in this category yet.",
    sample1: "Welcome everyone! Let's start today's challenge 🔥",
    sample2: "Stream quality looks amazing 💚",
    sample3: "Who's watching from Jordan? 🇯🇴",
    sample4: "Keep it up, legend! 💚",
    preview: "Live room preview",
    audio: "Audio", camera: "Camera", effects: "Effects", filters: "Filters", gifts: "Gifts", earnings: "Earnings"
  },
  es: {
    title: "Transmisiones en directo", subtitle: "Descubre directos y conecta con creadores en tiempo real",
    start: "Empezar directo", all: "Todo", chat: "Chat", games: "Videojuegos", music: "Música", sports: "Deportes",
    now: "En directo ahora", seeAll: "Ver todo", creators: "Creadores en directo",
    live: "EN VIVO", watching: "Espectadores", follow: "Seguir", comments: "Chat en directo",
    comment: "Escribe un comentario...", send: "Enviar", like: "Me gusta", share: "Compartir", gift: "Regalo",
    close: "Cerrar", sound: "Sonido", full: "Pantalla completa", more: "Más",
    soon: "Las transmisiones en directo estarán disponibles pronto. Esta es solo una vista previa del diseño.",
    giftSoon: "Los regalos estarán disponibles cuando se lance la transmisión.",
    copied: "La opción para compartir estará disponible cuando se lance esta función.",
    empty: "Todavía no hay directos en esta categoría.",
    sample1: "¡Bienvenidos! Empezamos el reto de hoy 🔥",
    sample2: "¡La calidad del directo es increíble! 💚",
    sample3: "¿Quién nos ve desde Jordania? 🇯🇴",
    sample4: "¡Sigue así, campeón! 💚",
    preview: "Vista previa de la sala en directo",
    audio: "Audio", camera: "Cámara", effects: "Efectos", filters: "Filtros", gifts: "Regalos", earnings: "Ingresos"
  },
  fr: {
    title: "Diffusion en direct", subtitle: "Découvrez des directs et échangez avec les créateurs en temps réel",
    start: "Lancer un direct", all: "Tout", chat: "Discussion", games: "Jeux", music: "Musique", sports: "Sports",
    now: "En direct maintenant", seeAll: "Tout voir", creators: "Créateurs en direct",
    live: "EN DIRECT", watching: "Spectateurs", follow: "Suivre", comments: "Discussion en direct",
    comment: "Écrire un commentaire...", send: "Envoyer", like: "J’aime", share: "Partager", gift: "Cadeau",
    close: "Fermer", sound: "Son", full: "Plein écran", more: "Plus",
    soon: "La diffusion en direct sera bientôt disponible. Ceci est uniquement un aperçu du design.",
    giftSoon: "Les cadeaux seront disponibles au lancement de la diffusion.",
    copied: "Le partage du direct sera disponible au lancement de cette fonctionnalité.",
    empty: "Aucun direct dans cette catégorie pour le moment.",
    sample1: "Bienvenue à tous ! Le défi du jour commence 🔥",
    sample2: "La qualité du direct est excellente 💚",
    sample3: "Qui regarde depuis la Jordanie ? 🇯🇴",
    sample4: "Continue comme ça, champion ! 💚",
    preview: "Aperçu de la salle en direct",
    audio: "Audio", camera: "Caméra", effects: "Effets", filters: "Filtres", gifts: "Cadeaux", earnings: "Revenus"
  },
  zh: {
    title: "直播", subtitle: "发现精彩直播，与创作者实时互动",
    start: "开始直播", all: "全部", chat: "聊天", games: "游戏", music: "音乐", sports: "体育",
    now: "正在直播", seeAll: "查看全部", creators: "正在直播的创作者",
    live: "直播中", watching: "观看中", follow: "关注", comments: "实时聊天",
    comment: "输入评论...", send: "发送", like: "点赞", share: "分享", gift: "礼物",
    close: "关闭", sound: "声音", full: "全屏", more: "更多",
    soon: "直播功能即将推出。目前仅为界面设计预览。",
    giftSoon: "直播功能上线后即可赠送礼物。",
    copied: "此功能上线后即可分享直播。",
    empty: "此分类暂时没有直播。",
    sample1: "欢迎大家！今天的挑战开始啦 🔥",
    sample2: "直播画质真棒 💚",
    sample3: "有来自约旦的朋友吗？🇯🇴",
    sample4: "继续加油！💚",
    preview: "直播间界面预览",
    audio: "声音", camera: "摄像头", effects: "特效", filters: "滤镜", gifts: "礼物", earnings: "收益"
  },
  ja: {
    title: "ライブ配信", subtitle: "ライブ配信を見つけて、クリエイターとリアルタイムで交流しましょう",
    start: "配信を開始", all: "すべて", chat: "チャット", games: "ゲーム", music: "音楽", sports: "スポーツ",
    now: "配信中", seeAll: "すべて見る", creators: "配信中のクリエイター",
    live: "配信中", watching: "視聴中", follow: "フォロー", comments: "ライブチャット",
    comment: "コメントを書く...", send: "送信", like: "いいね", share: "共有", gift: "ギフト",
    close: "閉じる", sound: "音声", full: "全画面", more: "その他",
    soon: "ライブ配信機能は近日公開予定です。現在はデザインのプレビューです。",
    giftSoon: "配信機能の公開後にギフトを利用できます。",
    copied: "この機能の公開後に配信を共有できます。",
    empty: "このカテゴリーにはまだ配信がありません。",
    sample1: "皆さん、ようこそ！今日のチャレンジを始めましょう 🔥",
    sample2: "配信の画質がとてもきれいです 💚",
    sample3: "ヨルダンから見ている人はいますか？🇯🇴",
    sample4: "その調子！💚",
    preview: "ライブ画面のプレビュー",
    audio: "音声", camera: "カメラ", effects: "エフェクト", filters: "フィルター", gifts: "ギフト", earnings: "収益"
  },
  pt: {
    title: "Transmissões ao vivo", subtitle: "Descubra lives e interaja com criadores em tempo real",
    start: "Iniciar transmissão", all: "Tudo", chat: "Bate-papo", games: "Jogos", music: "Música", sports: "Esportes",
    now: "Ao vivo agora", seeAll: "Ver tudo", creators: "Criadores ao vivo",
    live: "AO VIVO", watching: "Assistindo", follow: "Seguir", comments: "Chat ao vivo",
    comment: "Escreva um comentário...", send: "Enviar", like: "Curtir", share: "Compartilhar", gift: "Presente",
    close: "Fechar", sound: "Som", full: "Tela cheia", more: "Mais",
    soon: "As transmissões ao vivo estarão disponíveis em breve. Esta é apenas uma prévia do design.",
    giftSoon: "Os presentes estarão disponíveis quando as transmissões forem lançadas.",
    copied: "O compartilhamento estará disponível quando este recurso for lançado.",
    empty: "Ainda não há transmissões nesta categoria.",
    sample1: "Boas-vindas a todos! Vamos começar o desafio de hoje 🔥",
    sample2: "A qualidade da transmissão está ótima 💚",
    sample3: "Quem está assistindo da Jordânia? 🇯🇴",
    sample4: "Continue assim, campeão! 💚",
    preview: "Prévia da sala ao vivo",
    audio: "Áudio", camera: "Câmera", effects: "Efeitos", filters: "Filtros", gifts: "Presentes", earnings: "Ganhos"
  },
  ko: {
    title: "라이브 방송", subtitle: "라이브 방송을 발견하고 크리에이터와 실시간으로 소통하세요",
    start: "라이브 시작", all: "전체", chat: "채팅", games: "게임", music: "음악", sports: "스포츠",
    now: "현재 라이브", seeAll: "모두 보기", creators: "라이브 크리에이터",
    live: "LIVE", watching: "시청 중", follow: "팔로우", comments: "실시간 채팅",
    comment: "댓글을 입력하세요...", send: "보내기", like: "좋아요", share: "공유", gift: "선물",
    close: "닫기", sound: "소리", full: "전체 화면", more: "더보기",
    soon: "라이브 방송 기능이 곧 제공됩니다. 현재는 디자인 미리보기입니다.",
    giftSoon: "방송 기능 출시 후 선물을 이용할 수 있습니다.",
    copied: "이 기능이 출시되면 방송을 공유할 수 있습니다.",
    empty: "이 카테고리에는 아직 방송이 없습니다.",
    sample1: "여러분 환영합니다! 오늘의 도전을 시작해요 🔥",
    sample2: "방송 화질이 정말 좋아요 💚",
    sample3: "요르단에서 보고 계신 분 있나요? 🇯🇴",
    sample4: "계속 힘내세요! 💚",
    preview: "라이브 룸 미리보기",
    audio: "오디오", camera: "카메라", effects: "효과", filters: "필터", gifts: "선물", earnings: "수익"
  },
  tr: {
    title: "Canlı yayın", subtitle: "Canlı yayınları keşfet ve içerik üreticileriyle gerçek zamanlı etkileşim kur",
    start: "Canlı yayın başlat", all: "Tümü", chat: "Sohbet", games: "Oyunlar", music: "Müzik", sports: "Spor",
    now: "Şu anda canlı", seeAll: "Tümünü gör", creators: "Canlı yayın yapanlar",
    live: "CANLI", watching: "İzleniyor", follow: "Takip et", comments: "Canlı sohbet",
    comment: "Yorum yaz...", send: "Gönder", like: "Beğen", share: "Paylaş", gift: "Hediye",
    close: "Kapat", sound: "Ses", full: "Tam ekran", more: "Daha fazla",
    soon: "Canlı yayın özelliği yakında kullanıma sunulacak. Bu yalnızca tasarım önizlemesidir.",
    giftSoon: "Yayın özelliği kullanıma açıldığında hediyeler de sunulacak.",
    copied: "Bu özellik kullanıma açıldığında yayın paylaşılabilecek.",
    empty: "Bu kategoride henüz canlı yayın yok.",
    sample1: "Herkese hoş geldiniz! Bugünkü mücadele başlıyor 🔥",
    sample2: "Yayın kalitesi harika 💚",
    sample3: "Ürdün'den izleyen var mı? 🇯🇴",
    sample4: "Aynen devam, şampiyon! 💚",
    preview: "Canlı yayın odası önizlemesi",
    audio: "Ses", camera: "Kamera", effects: "Efektler", filters: "Filtreler", gifts: "Hediyeler", earnings: "Kazanç"
  }
};

export default function LiveHub({ language, onNotice }: LiveHubProps) {
  const isArabic = language === "ar";
  const t = copy[language as keyof typeof copy] || copy.en;
  const [category, setCategory] = useState<LiveCategory>("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<LiveStream | null>(null);
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(12400);
  const [commentDraft, setCommentDraft] = useState("");
  const [comments, setComments] = useState([
    { user: "ha173h", text: t.sample1, avatar: "avatar-mint" },
    { user: "livora_user", text: t.sample2, avatar: "avatar-purple" },
    { user: "pi_jordan", text: t.sample3, avatar: "avatar-gold" },
    { user: "user9852", text: t.sample4, avatar: "avatar-blue" }
  ]);
  const [moreOpen, setMoreOpen] = useState(false);

  const categories: { id: LiveCategory; label: string; Icon: typeof LayoutGrid }[] = [
    { id: "all", label: t.all, Icon: LayoutGrid },
    { id: "chat", label: t.chat, Icon: MessageCircle },
    { id: "games", label: t.games, Icon: Gamepad2 },
    { id: "music", label: t.music, Icon: Music2 },
    { id: "sports", label: t.sports, Icon: Trophy }
  ];

  const creatorTools = [
    { label: t.audio, Icon: Mic, message: t.soon },
    { label: t.camera, Icon: Camera, message: t.soon },
    { label: t.effects, Icon: Sparkles, message: t.soon },
    { label: t.filters, Icon: Aperture, message: t.soon },
    { label: t.gifts, Icon: Gift, message: t.giftSoon },
    { label: t.earnings, Icon: Coins, message: t.soon }
  ];

  const visibleStreams = useMemo(() => streams.filter(stream =>
    (category === "all" || stream.category === category) &&
    (!query.trim() || stream.creator.toLowerCase().includes(query.toLowerCase()) || stream.title.includes(query))
  ), [category, query]);

  const notify = (message: string) => onNotice?.(message);

  const openStream = (stream: LiveStream) => {
    setSelected(stream);
    setLiked(false);
    setLikes(12400);
    setComments([
      { user: "ha173h", text: t.sample1, avatar: "avatar-mint" },
      { user: "livora_user", text: t.sample2, avatar: "avatar-purple" },
      { user: "pi_jordan", text: t.sample3, avatar: "avatar-gold" },
      { user: "user9852", text: t.sample4, avatar: "avatar-blue" }
    ]);
  };

  const sendComment = () => {
    const text = commentDraft.trim();
    if (!text) return;
    setComments(current => [...current, { user: "ha173h", text, avatar: "avatar-mint" }]);
    setCommentDraft("");
  };

  return (
    <section className="lv-live" dir={isArabic ? "rtl" : "ltr"}>
      <style>{`
        .lv-live{--lv-green:#27e58b;--lv-bright:#62ffad;--lv-muted:#8da99a;color:#effff5;width:100%;max-width:1180px;margin:0 auto;padding:22px 20px 150px;box-sizing:border-box}
        .lv-live *{box-sizing:border-box}
        .lv-live button{font:inherit}
        .lv-live-head{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:18px}
        .lv-live-brand{display:flex;align-items:center;gap:12px;min-width:0}
        .lv-live-mark{width:46px;height:46px;display:grid;place-items:center;border-radius:15px;color:#062416;background:linear-gradient(145deg,#9affc8,#20d985);box-shadow:0 0 28px #1cce7840}
        .lv-live-word{font-size:12px;letter-spacing:.2em;color:#76e9ac;font-weight:900}
        .lv-live-head h1{font-size:clamp(23px,4vw,32px);margin:2px 0 0;font-weight:950;letter-spacing:-.03em}
        .lv-live-head-actions{display:flex;gap:9px}
        .lv-live-icon-btn{width:42px;height:42px;border:1px solid #8bd9ad26;background:#ffffff08;color:#dfffea;border-radius:14px;display:grid;place-items:center;cursor:pointer}
        .lv-live-search{height:42px;width:min(260px,40vw);border:1px solid #53d99542;background:#07170f;border-radius:14px;color:#effff5;padding:0 13px;outline:0}
        .lv-live-hero{position:relative;overflow:hidden;min-height:218px;border:1px solid #38df9142;border-radius:25px;padding:28px 30px;display:flex;align-items:center;justify-content:space-between;gap:24px;background:radial-gradient(ellipse at 16% 50%,#0d874e66,transparent 38%),radial-gradient(ellipse at 88% 12%,#12633e66,transparent 38%),linear-gradient(115deg,#06140d,#0b2418 56%,#030a07);box-shadow:inset 0 1px #ffffff0d,0 20px 55px #0005}
        .lv-live-hero:before{content:"";position:absolute;width:360px;height:360px;border:1px solid #36ec9340;border-radius:50%;left:-120px;top:-200px;box-shadow:0 0 0 25px #31db8710,0 0 0 55px #31db8709,0 0 70px #18d47a22;pointer-events:none}
        .lv-live-hero-copy{position:relative;z-index:1;max-width:560px}
        .lv-live-eyebrow{display:inline-flex;align-items:center;gap:8px;color:#7df0b0;font-size:11px;font-weight:900;letter-spacing:.13em;margin-bottom:11px}
        .lv-live-eyebrow i,.lv-live-online-dot{width:8px;height:8px;border-radius:50%;background:#36f29a;box-shadow:0 0 12px #36f29a;display:inline-block}
        .lv-live-hero h2{font-size:clamp(26px,5vw,39px);font-weight:950;margin:0 0 9px;line-height:1.2}
        .lv-live-hero p{margin:0;color:#a6c4b3;font-size:14px;line-height:1.8}
        .lv-live-primary{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:11px;min-height:54px;padding:0 25px;border:1px solid #8affbd;border-radius:17px;background:linear-gradient(110deg,#9bffca,#27df88 62%,#0fbd70);color:#042313;font-weight:950;font-size:15px;box-shadow:0 8px 32px #22e28a42,inset 0 1px #ffffffa8;cursor:pointer;white-space:nowrap;transition:transform .2s,filter .2s}
        .lv-live-primary:hover{transform:translateY(-2px);filter:brightness(1.06)}
        .lv-live-hero-art{position:absolute;left:34%;top:50%;transform:translateY(-50%);width:230px;height:180px;opacity:.42;pointer-events:none}
        .lv-live-camera{position:absolute;left:35px;top:26px;width:150px;height:100px;border:2px solid #6cf4a7;border-radius:19px;background:linear-gradient(140deg,#0c4930,#03140c);box-shadow:0 0 35px #26e68c66,inset 0 0 25px #24e88c44;transform:skewY(-7deg)}
        .lv-live-camera:before{content:"";position:absolute;left:-23px;top:24px;width:27px;height:47px;background:#0c3321;border:1px solid #56e99b;border-radius:7px 0 0 7px}
        .lv-live-camera:after{content:"";position:absolute;inset:0;background:linear-gradient(135deg,transparent 30%,#75ffb522 50%,transparent 70%)}
        .lv-live-camera-play{position:absolute;left:90px;top:55px;color:#74ffb1;filter:drop-shadow(0 0 13px #31f49a)}
        .lv-live-categories{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;overflow:visible;padding:18px 2px 20px;scrollbar-width:none}
        .lv-live-categories::-webkit-scrollbar{display:none}
        .lv-live-category{min-width:0;min-height:66px;padding:6px 3px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:1px solid #ffffff12;border-radius:16px;background:linear-gradient(145deg,#101b15,#07100b);color:#a9bdb1;cursor:pointer;font-size:11px;font-weight:800;text-align:center;white-space:normal;transition:.2s}
        .lv-live-category svg{width:20px;height:20px}
        .lv-live-category.active{border-color:#27e58b;background:linear-gradient(145deg,#0d3b27,#082016);color:#72f3ad;box-shadow:0 0 22px #1cdb7e1c}
        .lv-live-section{margin-top:5px}
        .lv-live-section-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:6px 0 14px}
        .lv-live-section-title{display:flex;align-items:center;gap:9px;font-size:19px;font-weight:950;margin:0}
        .lv-live-seeall{border:0;background:none;color:#5ee8a1;font-size:12px;font-weight:850;cursor:pointer}
        .lv-live-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}
        .lv-live-card{position:relative;overflow:hidden;min-width:0;text-align:start;border:1px solid #b0ffd31a;border-radius:19px;background:#08130d;padding:0;color:#effff5;cursor:pointer;box-shadow:0 10px 25px #0003;transition:transform .2s,border-color .2s}
        .lv-live-card:hover{transform:translateY(-3px);border-color:#46e99b88}
        .lv-live-thumb{position:relative;height:clamp(140px,22vw,220px);overflow:hidden;background:#0a2417}
        .lv-live-thumb:before,.lv-live-room-scene:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#0005,transparent 34%,#000a)}
        .lv-live-thumb:after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 20%,transparent 20%,#0008 100%)}
        .scene-gaming{background:radial-gradient(ellipse at 76% 44%,#6d27bd 0,transparent 34%),linear-gradient(125deg,#050d0a,#063c28 45%,#140b28)}
        .scene-gaming .lv-live-scene-art{background:linear-gradient(140deg,#111c25,#07130e);border:5px solid #172c25;box-shadow:0 0 25px #13df8b66}
        .scene-camp{background:radial-gradient(ellipse at 52% 65%,#ff9a43 0,transparent 14%),linear-gradient(155deg,#14254a,#11172b 48%,#080c16)}
        .scene-camp .lv-live-scene-art{background:radial-gradient(ellipse,#f9a34c 0,transparent 40%);filter:blur(7px)}
        .scene-music{background:radial-gradient(ellipse at 50% 48%,#3b1b76,transparent 42%),linear-gradient(135deg,#070b12,#17102c 55%,#05251c)}
        .scene-music .lv-live-scene-art{background:linear-gradient(90deg,#12151e,#293440);box-shadow:0 0 22px #a54dff66}
        .scene-arena{background:linear-gradient(135deg,#172d34,#0d171b 55%,#332018)}
        .scene-arena .lv-live-scene-art{background:linear-gradient(140deg,#334e56,#101c22);box-shadow:0 0 25px #31df9266}
        .lv-live-scene-art{position:absolute;left:15%;right:15%;top:22%;height:53%;border-radius:12px;transform:perspective(300px) rotateY(-7deg);display:grid;place-items:center;color:#83ffc0;z-index:1}
        .lv-live-scene-art svg{width:37px;height:37px;filter:drop-shadow(0 0 12px currentColor)}
        .lv-live-scene-glow{position:absolute;inset:auto 0 0;height:50%;background:linear-gradient(0deg,#020805cc,transparent);z-index:1}
        .lv-live-live-pill,.lv-live-view-pill{position:absolute;top:12px;z-index:2;display:inline-flex;align-items:center;gap:6px;border-radius:30px;padding:6px 10px;font-size:10px;font-weight:950}
        .lv-live-live-pill{right:11px;background:#ed2345;color:#fff;box-shadow:0 4px 16px #e51e4a55}
        .lv-live-view-pill{left:11px;background:#020806c9;color:#effff5;border:1px solid #ffffff20}
        .lv-live-card-info{display:flex;align-items:center;gap:10px;padding:11px 12px 13px}
        .lv-live-card-avatar{width:38px;height:38px;flex:0 0 38px;border:2px solid #31e68e;border-radius:50%;display:grid;place-items:center;color:#eafff2;font-size:12px;font-weight:900}
        .lv-live-card-copy{min-width:0;flex:1}
        .lv-live-card-copy strong{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}
        .lv-live-card-copy small{display:block;margin-top:4px;color:#69e8a4;font-size:10px}
        .lv-live-card-title{padding:0 12px 12px;font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .lv-live-creators{display:flex;gap:22px;overflow-x:auto;padding:5px 2px 14px;scrollbar-width:none}
        .lv-live-creator{min-width:78px;border:0;background:none;color:#effff5;display:flex;flex-direction:column;align-items:center;gap:7px;cursor:pointer}
        .lv-live-creator-ring{width:68px;height:68px;padding:3px;border:2px solid #2ce58e;border-radius:50%;box-shadow:0 0 17px #24d98224}
        .lv-live-creator-ring span{height:100%;width:100%;border-radius:50%;display:grid;place-items:center;background:#12251b;color:#d8ffea;font-size:21px;font-weight:900}
        .lv-live-creator small{font-size:11px;font-weight:800}
        .lv-live-creator em{font-style:normal;color:#fff;background:#ef2849;border-radius:20px;padding:3px 9px;font-size:9px;font-weight:900;margin-top:-13px}
        .avatar-green{background:radial-gradient(circle at 30% 28%,#7dffbd,#126a49 35%,#08150f 75%)}
        .avatar-purple{background:radial-gradient(circle at 35% 28%,#d28aff,#6426a3 40%,#150b24 78%)}
        .avatar-blue{background:radial-gradient(circle at 35% 28%,#80d8ff,#245b82 40%,#0b1721 78%)}
        .avatar-gold{background:radial-gradient(circle at 35% 28%,#ffd08a,#94602a 40%,#1b120a 78%)}
        .avatar-mint{background:radial-gradient(circle at 35% 28%,#c4ffe0,#30c982 40%,#07311d 78%)}
        .avatar-pink{background:radial-gradient(circle at 35% 28%,#ff9fcd,#8c326f 40%,#1b0a1a 78%)}
        .lv-live-viewer{position:fixed;inset:0;z-index:12000;background:#020604;color:#f0fff5;display:flex;flex-direction:column;overflow:hidden}
        .lv-live-viewer-top{position:absolute;z-index:4;top:0;left:0;right:0;padding:calc(env(safe-area-inset-top) + 15px) 18px 16px;display:flex;align-items:center;gap:12px;background:linear-gradient(180deg,#000c,transparent)}
        .lv-live-back{width:38px;height:38px;display:grid;place-items:center;border:1px solid #ffffff22;border-radius:13px;background:#07110cc9;color:#fff;cursor:pointer}
        .lv-live-streamer{display:flex;align-items:center;gap:9px;min-width:0;flex:1}
        .lv-live-streamer-avatar{width:43px;height:43px;border:2px solid #31e58f;border-radius:50%;display:grid;place-items:center;font-weight:900}
        .lv-live-streamer-copy{min-width:0}
        .lv-live-streamer-copy strong{display:flex;align-items:center;gap:5px;font-size:13px}
        .lv-live-streamer-copy small{display:block;margin-top:4px;color:#b2c8ba;font-size:10px}
        .lv-live-stat{display:flex;align-items:center;gap:6px;border:1px solid #ffffff20;border-radius:30px;background:#020805a8;padding:8px 10px;font-size:11px;white-space:nowrap}
        .lv-live-room-scene{position:absolute;inset:0;background:radial-gradient(ellipse at 78% 40%,#174e39 0,transparent 36%),radial-gradient(ellipse at 28% 55%,#0a5b39 0,transparent 37%),linear-gradient(135deg,#07110c,#020604 65%);overflow:hidden}
        .lv-live-room-scene:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0005,transparent 30%,transparent 70%,#0007),linear-gradient(0deg,#000e,transparent 60%,#0008)}
        .lv-live-room-monitor{position:absolute;left:13%;top:25%;width:52%;height:39%;border:9px solid #14261d;border-radius:15px;background:radial-gradient(ellipse at 50% 40%,#215b43,#07140e 68%);box-shadow:0 0 35px #24e58b55,0 20px 40px #0009;transform:perspective(600px) rotateY(-8deg);display:grid;place-items:center}
        .lv-live-room-monitor:after{content:"";position:absolute;inset:10px;border:1px solid #7bffc344;border-radius:4px}
        .lv-live-room-logo{font-size:clamp(25px,6vw,58px);font-weight:950;letter-spacing:.16em;color:#d9ffea;text-shadow:0 0 20px #2ee98f}
        .lv-live-room-desk{position:absolute;left:8%;top:65%;width:66%;height:5%;background:linear-gradient(180deg,#22553c,#08140d);box-shadow:0 15px 30px #000}
        .lv-live-room-person{position:absolute;right:4%;bottom:10%;width:30%;height:43%;border-radius:48% 48% 12% 12%;background:radial-gradient(ellipse at 50% 15%,#26342e 0 18%,transparent 19%),linear-gradient(90deg,#020604,#15251d 48%,#020604);filter:drop-shadow(0 0 25px #000);opacity:.96}
        .lv-live-room-person:before{content:"";position:absolute;left:27%;top:-22%;width:48%;height:42%;border-radius:50%;background:radial-gradient(circle at 40% 25%,#243c31,#030705 70%);border:5px solid #111b15}
        .lv-live-room-light{position:absolute;left:0;top:16%;width:14%;height:55%;background:linear-gradient(90deg,#1df58d66,transparent);filter:blur(17px)}
        .lv-live-viewer-content{position:relative;z-index:2;display:flex;flex:1;align-items:flex-end;justify-content:space-between;padding:100px 18px calc(env(safe-area-inset-bottom) + 24px);min-height:0}
        .lv-live-chat{width:min(72%,470px);display:flex;flex-direction:column;gap:9px;max-height:52%;overflow:auto;mask-image:linear-gradient(180deg,transparent 0,#000 12%,#000 100%);padding-top:28px}
        .lv-live-chat-row{display:flex;align-items:center;gap:8px;width:fit-content;max-width:100%;padding:7px 11px 7px 7px;border:1px solid #ffffff13;border-radius:30px;background:#030906b9;backdrop-filter:blur(12px);font-size:11px}
        .lv-live-chat-row strong{color:#fff;white-space:nowrap}
        .lv-live-chat-row span:last-child{color:#e4f4e9;overflow-wrap:anywhere}
        .lv-live-chat-avatar{width:28px;height:28px;flex:0 0 28px;border-radius:50%;display:grid;place-items:center;font-size:10px;font-weight:900}
        .lv-live-side-actions{display:flex;flex-direction:column;align-items:center;gap:15px;margin-bottom:70px}
        .lv-live-side-actions button{width:48px;height:48px;border:1px solid #7cefb34a;border-radius:50%;display:grid;place-items:center;background:#06150dc9;color:#baffd5;cursor:pointer;backdrop-filter:blur(10px)}
        .lv-live-side-actions small{font-size:10px;color:#e8fff0;margin-top:-12px}
        .lv-live-chat-compose{position:absolute;z-index:5;bottom:calc(env(safe-area-inset-bottom) + 18px);left:16px;right:82px;display:flex;align-items:center;gap:8px;min-height:52px;padding:5px 7px 5px 15px;border:1px solid #a6ffd333;border-radius:40px;background:#07140fcf;backdrop-filter:blur(18px)}
        .lv-live-chat-compose input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:#fff;font:inherit;font-size:13px}
        .lv-live-chat-compose button{width:38px;height:38px;border:0;border-radius:50%;background:#2be58e;color:#052415;display:grid;place-items:center;cursor:pointer}
        .lv-live-gift-button{position:absolute;z-index:5;bottom:calc(env(safe-area-inset-bottom) + 23px);right:17px;width:48px;height:48px;border:1px solid #74e9aa55;border-radius:50%;background:#06140dcf;color:#79f0b1;display:grid;place-items:center;cursor:pointer}
        .lv-live-viewer-footer{position:absolute;z-index:3;left:18px;right:18px;bottom:calc(env(safe-area-inset-bottom) + 82px);display:flex;align-items:center;justify-content:space-between;pointer-events:none}
        .lv-live-viewer-footer span{font-size:10px;color:#c2d8ca}
        .lv-live-viewer-footer button{pointer-events:auto;border:1px solid #ffffff22;border-radius:30px;padding:7px 11px;background:#07130dc9;color:#eafff1;font-size:10px}
        @media(min-width:760px){.lv-live-viewer{inset:20px 8%;border:1px solid #2be58e55;border-radius:24px}.lv-live-viewer-content{padding-left:34px;padding-right:34px}.lv-live-room-monitor{left:20%;width:46%}.lv-live-room-person{right:13%;width:23%}}
        @media(max-width:620px){.lv-live{padding:13px 12px calc(150px + env(safe-area-inset-bottom))}.lv-live-head{margin-bottom:13px}.lv-live-mark{width:40px;height:40px}.lv-live-head h1{font-size:23px}.lv-live-hero{min-height:190px;padding:22px 18px;align-items:flex-end}.lv-live-hero-art{left:38%;top:0;transform:none;opacity:.34}.lv-live-hero-copy{max-width:100%}.lv-live-hero p{max-width:270px;font-size:12px}.lv-live-primary{min-height:45px;padding:0 14px;font-size:12px}.lv-live-categories{gap:7px;padding:14px 1px 17px}.lv-live-category{min-height:62px;padding:5px 1px;font-size:10px}.lv-live-category svg{width:19px;height:19px}.lv-live-grid{gap:9px}.lv-live-thumb{height:clamp(120px,36vw,165px)}.lv-live-card-info{gap:7px;padding:9px 8px}.lv-live-card-avatar{width:32px;height:32px;flex-basis:32px}.lv-live-card-copy strong{font-size:10px}.lv-live-card-title{font-size:10px;padding:0 9px 10px}.lv-live-section-title{font-size:16px}.lv-live-creators{gap:16px}.lv-live-creator-ring{width:59px;height:59px}.lv-live-creator{min-width:67px}.lv-live-search{width:42vw}.lv-live-stat{font-size:9px;padding:7px}.lv-live-viewer-top{padding-left:10px;padding-right:10px;gap:7px}.lv-live-streamer-avatar{width:36px;height:36px}.lv-live-streamer-copy strong{font-size:11px}.lv-live-stat{gap:4px}.lv-live-viewer-content{padding:95px 10px calc(env(safe-area-inset-bottom) + 20px)}.lv-live-chat{width:76%;max-height:47%}.lv-live-chat-row{font-size:10px}.lv-live-side-actions{gap:12px;margin-bottom:62px}.lv-live-side-actions button{width:42px;height:42px}.lv-live-chat-compose{left:10px;right:67px;bottom:calc(env(safe-area-inset-bottom) + 13px);min-height:48px}.lv-live-gift-button{right:10px;bottom:calc(env(safe-area-inset-bottom) + 16px);width:43px;height:43px}}
        @media(max-width:370px){.lv-live-categories{gap:5px}.lv-live-category{font-size:9px;border-radius:13px}.lv-live-category svg{width:17px;height:17px}.lv-live-grid{grid-template-columns:1fr}.lv-live-thumb{height:190px}.lv-live-hero{min-height:205px}.lv-live-head-actions{gap:5px}.lv-live-stat{font-size:8px;padding:6px}}

        /* LIVORA mobile-first live hub — aligned to approved portrait reference */
        .lv-live{max-width:1080px;padding:18px 18px 150px}
        .lv-live-head{margin-bottom:16px}
        .lv-live-brand{flex-direction:row-reverse;gap:12px}
        .lv-live-mark{width:50px;height:50px;border-radius:17px;box-shadow:0 0 30px #20e58b66}
        .lv-live-word{font-size:12px;letter-spacing:.24em}
        .lv-live-head h1{font-size:clamp(25px,4vw,34px)}
        .lv-live-hero{min-height:260px;padding:28px 28px 24px;border-radius:27px;background:radial-gradient(ellipse at 20% 60%,#08a96345,transparent 38%),radial-gradient(ellipse at 78% 20%,#0a754b44,transparent 40%),linear-gradient(115deg,#020b07,#062719 56%,#020906);box-shadow:inset 0 1px #ffffff12,0 18px 44px #0007}
        .lv-live-hero:before{width:440px;height:440px;left:-160px;top:-245px;border-color:#36ec9355;box-shadow:0 0 0 30px #31db8712,0 0 0 65px #31db8709,0 0 90px #18d47a35}
        .lv-live-hero-copy{width:65%;max-width:560px;margin-inline-start:auto;text-align:start}
        .lv-live-eyebrow{font-size:12px;letter-spacing:.18em}
        .lv-live-hero h2{font-size:clamp(30px,5vw,42px);margin-bottom:10px}
        .lv-live-hero p{font-size:15px;line-height:1.8}
        .lv-live-primary{min-height:56px;min-width:240px;border-radius:19px;font-size:16px;box-shadow:0 8px 34px #22e28a55,inset 0 1px #ffffffb8}
        .lv-live-hero-art{left:2%;top:50%;transform:translateY(-48%);width:34%;height:88%;opacity:1}
        .lv-live-microphone{position:absolute;left:17%;top:4%;width:72%;height:84%;color:#baffdf;fill:#062318;stroke:#68ffc0;filter:drop-shadow(0 0 9px #22e58c) drop-shadow(0 15px 16px #000b)}
        .lv-live-mic-base{position:absolute;left:30%;bottom:0;width:44%;height:15%;border:3px solid #31e99a;border-top:0;border-radius:0 0 50% 50%;filter:drop-shadow(0 0 7px #22e58c)}
        .lv-live-wave{position:absolute;top:44%;width:25%;height:26%;opacity:.65;background:repeating-linear-gradient(90deg,transparent 0 5px,#21df8b 5px 8px,transparent 8px 13px);mask-image:linear-gradient(180deg,transparent,#000 22%,#000 78%,transparent)}
        .lv-live-wave-one{left:0}
        .lv-live-wave-two{right:0}
        .lv-live-tools{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;padding:18px 0 12px}
        .lv-live-tool{min-width:0;min-height:84px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:9px 4px;border:1px solid #7af5b32a;border-radius:19px;background:linear-gradient(145deg,#0d1d15,#06100b);color:#e8fff1;cursor:pointer;transition:transform .18s,border-color .18s,background .18s}
        .lv-live-tool:active{transform:scale(.96);border-color:#31e99a;background:#0b3020}
        .lv-live-tool>span{display:grid;place-items:center;color:#e8fff1}
        .lv-live-tool small{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#b8c9bf;font-size:12px;font-weight:750}
        .lv-live-categories{display:flex;align-items:center;gap:9px;overflow-x:auto;padding:8px 0 17px;scroll-snap-type:x proximity}
        .lv-live-category{flex:0 0 auto;min-width:104px;min-height:54px;flex-direction:row;gap:8px;padding:8px 13px;border-radius:28px;font-size:13px;white-space:nowrap;scroll-snap-align:start}
        .lv-live-category svg{width:19px;height:19px}
        .lv-live-category.active{border-color:#25e995;background:linear-gradient(110deg,#073d28,#0a251a);box-shadow:0 0 18px #1cdb7e26}
        .lv-live-section{margin-top:5px}
        .lv-live-section-head{margin:8px 0 15px}
        .lv-live-section-title{font-size:21px}
        .lv-live-grid{gap:12px}
        .lv-live-card{border-radius:21px;border-color:#54eaa22b;background:#06110b;box-shadow:0 10px 28px #0005}
        .lv-live-thumb{height:clamp(138px,22vw,220px)}
        .lv-live-card-info{padding:10px 11px 7px}
        .lv-live-card-avatar{width:40px;height:40px;flex-basis:40px;border-width:2px}
        .lv-live-card-copy strong{font-size:12px}
        .lv-live-card-copy small{font-size:10px}
        .lv-live-card-title{padding:0 12px 13px;font-size:12px}
        .lv-live-live-pill{font-size:11px;padding:7px 11px}
        .lv-live-view-pill{font-size:11px;padding:7px 10px}
        @media(max-width:620px){
          .lv-live{padding:12px 12px calc(145px + env(safe-area-inset-bottom))}
          .lv-live-head{margin-bottom:13px}
          .lv-live-mark{width:43px;height:43px;border-radius:15px}
          .lv-live-hero{min-height:238px;padding:19px 15px 17px;align-items:flex-end;gap:8px}
          .lv-live-hero-copy{width:66%;max-width:66%;margin-inline-start:auto}
          .lv-live-eyebrow{font-size:10px;margin-bottom:7px}
          .lv-live-hero h2{font-size:clamp(24px,6vw,32px);margin-bottom:7px}
          .lv-live-hero p{font-size:11px;line-height:1.7}
          .lv-live-primary{min-width:0;width:66%;min-height:48px;padding:0 9px;border-radius:16px;font-size:13px;gap:7px}
          .lv-live-hero-art{left:0;top:50%;width:37%;height:82%;transform:translateY(-48%)}
          .lv-live-microphone{left:12%;top:0;width:82%;height:88%}
          .lv-live-mic-base{left:25%;width:52%;bottom:-1%}
          .lv-live-wave{width:19%;top:48%}
          .lv-live-tools{grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;padding:13px 0 9px}
          .lv-live-tool{min-height:73px;padding:7px 2px;border-radius:15px;gap:6px}
          .lv-live-tool>span svg{width:19px;height:19px}
          .lv-live-tool small{font-size:10px}
          .lv-live-categories{gap:7px;padding:8px 0 15px}
          .lv-live-category{min-width:88px;min-height:46px;padding:7px 10px;font-size:11px;border-radius:24px}
          .lv-live-category svg{width:17px;height:17px}
          .lv-live-section-head{margin:7px 0 12px}
          .lv-live-section-title{font-size:16px}
          .lv-live-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
          .lv-live-thumb{height:clamp(112px,34vw,155px)}
          .lv-live-card{border-radius:17px}
          .lv-live-card-info{gap:6px;padding:8px 7px 6px}
          .lv-live-card-avatar{width:31px;height:31px;flex-basis:31px;font-size:10px}
          .lv-live-card-copy strong{font-size:10px}
          .lv-live-card-copy small{font-size:9px}
          .lv-live-card-info>svg{width:13px;height:13px;flex:0 0 13px}
          .lv-live-card-title{padding:0 8px 10px;font-size:10px}
          .lv-live-live-pill{top:8px;right:7px;padding:5px 7px;font-size:9px;gap:4px}
          .lv-live-view-pill{top:8px;left:7px;padding:5px 7px;font-size:9px}
          .lv-live-creators{gap:14px}
        }
        @media(max-width:370px){
          .lv-live{padding-inline:9px}
          .lv-live-hero{min-height:220px;padding:15px 11px}
          .lv-live-hero-copy{width:68%;max-width:68%}
          .lv-live-hero h2{font-size:23px}
          .lv-live-primary{width:68%;font-size:11px}
          .lv-live-tools{gap:4px}
          .lv-live-tool{min-height:68px;border-radius:12px}
          .lv-live-tool small{font-size:9px}
          .lv-live-category{min-width:80px}
          .lv-live-thumb{height:112px}
        }


        /* Final mobile polish: keep all five categories visible and reserve
           clear space for the fixed app navigation instead of covering cards. */
        @media(max-width:700px){
          .lv-live{padding-bottom:calc(104px + env(safe-area-inset-bottom))!important}
          .lv-live-categories{
            display:grid!important;
            grid-template-columns:repeat(5,minmax(0,1fr))!important;
            gap:6px!important;
            overflow:visible!important;
            padding:9px 0 15px!important;
          }
          .lv-live-category{
            min-width:0!important;
            min-height:59px!important;
            flex:initial!important;
            display:flex!important;
            flex-direction:column!important;
            align-items:center!important;
            justify-content:center!important;
            gap:5px!important;
            padding:7px 2px!important;
            border-radius:14px!important;
            font-size:10px!important;
            line-height:1.2!important;
            white-space:normal!important;
            text-align:center!important;
          }
          .lv-live-category svg{width:17px!important;height:17px!important;flex:0 0 17px!important}
          .lv-live-category span{display:block!important;max-width:100%!important;overflow-wrap:anywhere!important}
          .lv-live-grid{padding-bottom:18px!important}
          .app:has(.lv-live) .mobile-nav{
            bottom:0!important;
            padding-bottom:calc(7px + env(safe-area-inset-bottom))!important;
            min-height:calc(65px + env(safe-area-inset-bottom))!important;
          }
        }


        /* Hard override for mobile browser viewport: pin the app tabs to the
           real viewport bottom and keep the complete live cards scrollable above it. */
        @media(max-width:700px){
          body:has(.lv-live) .mobile-nav{
            position:fixed!important;
            bottom:0!important;
            inset-inline:0!important;
            z-index:120!important;
            min-height:calc(65px + env(safe-area-inset-bottom))!important;
            padding-bottom:calc(7px + env(safe-area-inset-bottom))!important;
          }
          body:has(.lv-live) .main-content{padding-bottom:0!important}
          .lv-live{padding-bottom:calc(190px + env(safe-area-inset-bottom))!important}
          .lv-live nav.lv-live-categories{
            display:grid!important;
            grid-template-columns:repeat(5,minmax(0,1fr))!important;
            align-items:stretch!important;
            gap:5px!important;
            overflow:visible!important;
            padding:9px 0 16px!important;
          }
          .lv-live nav.lv-live-categories .lv-live-category{
            display:flex!important;
            flex:initial!important;
            min-width:0!important;
            min-height:58px!important;
            flex-direction:column!important;
            justify-content:center!important;
            align-items:center!important;
            gap:5px!important;
            padding:6px 1px!important;
            border-radius:13px!important;
            font-size:10px!important;
            line-height:1.15!important;
            white-space:normal!important;
            text-align:center!important;
          }
          .lv-live nav.lv-live-categories .lv-live-category svg{width:17px!important;height:17px!important;flex:0 0 17px!important}
          .lv-live nav.lv-live-categories .lv-live-category span{display:block!important;max-width:100%!important;overflow-wrap:anywhere!important}
          .lv-live-grid{padding-bottom:22px!important}
        }


        /* Microphone artwork: compact, centered in its own left column,
           never touching the call-to-action button. */
        .lv-live-hero-art{
          left:3%!important;
          top:50%!important;
          width:29%!important;
          height:68%!important;
          transform:translateY(-50%)!important;
          opacity:.92!important;
          display:flex!important;
          align-items:center!important;
          justify-content:center!important;
        }
        .lv-live-microphone{
          position:relative!important;
          left:auto!important;
          top:auto!important;
          width:min(100%,112px)!important;
          height:min(100%,132px)!important;
          flex:0 1 auto!important;
          stroke-width:1.45!important;
          filter:drop-shadow(0 0 7px #22e58c88)!important;
        }
        .lv-live-mic-base{display:none!important}
        .lv-live-wave{width:12%!important;height:20%!important;top:48%!important;opacity:.38!important}
        .lv-live-wave-one{left:0!important}
        .lv-live-wave-two{right:0!important}
        @media(max-width:620px){
          .lv-live-hero{position:relative!important;overflow:hidden!important}
          .lv-live-hero-art{
            left:3%!important;
            top:43%!important;
            width:29%!important;
            height:62%!important;
            transform:translateY(-50%)!important;
          }
          .lv-live-microphone{
            width:min(100%,88px)!important;
            height:min(100%,108px)!important;
          }
          .lv-live-hero-copy{width:65%!important;max-width:65%!important;margin-inline-start:auto!important}
          .lv-live-primary{width:65%!important;min-width:0!important;margin-inline-start:auto!important;position:relative!important;z-index:2!important}
          .lv-live-wave{width:10%!important;height:18%!important}
        }

        @media(prefers-reduced-motion:reduce){.lv-live *{scroll-behavior:auto!important;transition:none!important}}
      `}</style>

      {!selected ? (
        <>
          <header className="lv-live-head">
            <div className="lv-live-brand">
              <span className="lv-live-mark"><Radio size={25}/></span>
              <div><div className="lv-live-word">LIVORA LIVE</div><h1>{t.title}</h1></div>
            </div>
            <div className="lv-live-head-actions">
              {searchOpen && <input className="lv-live-search" autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder={isArabic ? "ابحث عن بث أو مبدع..." : "Search streams or creators..."}/>}
              <button type="button" className="lv-live-icon-btn" aria-label={isArabic ? "بحث" : "Search"} onClick={() => { setSearchOpen(value => !value); setQuery(""); }}><Search size={19}/></button>
            </div>
          </header>

          <section className="lv-live-hero">
            <div className="lv-live-hero-art" aria-hidden="true"><div className="lv-live-wave lv-live-wave-one"/><div className="lv-live-wave lv-live-wave-two"/><svg className="lv-live-microphone" viewBox="0 0 120 160" role="img" aria-label={isArabic ? "ميكروفون" : "Microphone"} fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect x="39" y="9" width="42" height="82" rx="21" fill="#0b3526" stroke="#69ffc0" strokeWidth="7"/>
  <path d="M48 28H72M46 40H74M46 52H74M48 64H72" stroke="#69ffc0" strokeWidth="3.5" strokeLinecap="round" opacity=".85"/>
  <path d="M18 66V73C18 97 37 116 60 116C83 116 102 97 102 73V66" stroke="#42f4a7" strokeWidth="7" strokeLinecap="round"/>
  <path d="M60 116V140M43 148H77" stroke="#42f4a7" strokeWidth="7" strokeLinecap="round"/>
</svg><span className="lv-live-mic-base"/></div>
            <div className="lv-live-hero-copy">
              <div className="lv-live-eyebrow"><i/>{isArabic ? "عالم البث المباشر في LIVORA" : "THE LIVORA LIVE EXPERIENCE"}</div>
              <h2>{t.title}</h2>
              <p>{t.subtitle}</p>
            </div>
            <button type="button" className="lv-live-primary" onClick={() => notify(t.soon)}><Radio size={21}/>{t.start}</button>
          </section>

          <nav className="lv-live-tools" aria-label={isArabic ? "أدوات البث" : "Broadcast tools"}>
            {creatorTools.map(({ label, Icon, message }) => <button key={label} type="button" className="lv-live-tool" onClick={() => notify(message)}><span><Icon size={22}/></span><small>{label}</small></button>)}
          </nav>

          <nav className="lv-live-categories" aria-label={isArabic ? "تصنيفات البث" : "Live categories"}>
            {categories.map(({ id, label, Icon }) => <button key={id} type="button" className={`lv-live-category ${category === id ? "active" : ""}`} onClick={() => setCategory(id)}><Icon/><span>{label}</span></button>)}
          </nav>

          <section className="lv-live-section">
            <div className="lv-live-section-head">
              <h2 className="lv-live-section-title"><i className="lv-live-online-dot"/> {t.now}</h2>
              <button type="button" className="lv-live-seeall" onClick={() => setCategory("all")}>{t.seeAll} <ChevronLeft size={14}/></button>
            </div>
            <div className="lv-live-grid">
              {visibleStreams.map(stream => <button type="button" key={stream.id} className="lv-live-card" onClick={() => openStream(stream)}>
                <div className={`lv-live-thumb ${stream.scene}`}>
                  <div className="lv-live-scene-art"><Play size={34}/></div><span className="lv-live-view-pill"><Eye size={13}/>{stream.viewers}</span><span className="lv-live-live-pill"><i className="lv-live-online-dot"/>{t.live}</span><div className="lv-live-scene-glow"/>
                </div>
                <div className="lv-live-card-info"><span className={`lv-live-card-avatar ${stream.avatar}`}>{stream.creator.slice(0,1).toUpperCase()}</span><span className="lv-live-card-copy"><strong>{stream.creator}</strong><small>{stream.tag}</small></span><ShieldCheck size={15} color="#45e99b"/></div>
                <div className="lv-live-card-title">{stream.title}</div>
              </button>)}
              {visibleStreams.length === 0 && <div style={{gridColumn:"1/-1",padding:30,textAlign:"center",color:"#8da99a"}}>{t.empty}</div>}
            </div>
          </section>

          <section className="lv-live-section">
            <div className="lv-live-section-head"><h2 className="lv-live-section-title"><Crown size={20} color="#64efa8"/>{t.creators}</h2><button type="button" className="lv-live-seeall" onClick={() => notify(t.soon)}>{t.seeAll} <ChevronLeft size={14}/></button></div>
            <div className="lv-live-creators">
              {creators.map(creator => <button type="button" key={creator.name} className="lv-live-creator" onClick={() => openStream(streams.find(stream => stream.creator === creator.name) || streams[0])}><span className="lv-live-creator-ring"><span className={creator.avatar}>{creator.name.slice(0,1).toUpperCase()}</span></span><em>{t.live}</em><small>{creator.name}</small></button>)}
            </div>
          </section>
        </>
      ) : (
        <div className="lv-live-viewer" role="dialog" aria-modal="true" aria-label={t.preview}>
          <div className={`lv-live-room-scene ${selected.scene}`}>
            <div className="lv-live-room-light"/>
            <div className="lv-live-room-monitor"><span className="lv-live-room-logo">LIVORA</span></div>
            <div className="lv-live-room-desk"/>
            <div className="lv-live-room-person"/>
          </div>
          <header className="lv-live-viewer-top">
            <button type="button" className="lv-live-back" aria-label={t.close} onClick={() => setSelected(null)}><ChevronLeft size={22}/></button>
            <span className={`lv-live-streamer-avatar ${selected.avatar}`}>{selected.creator.slice(0,1).toUpperCase()}</span>
            <div className="lv-live-streamer-copy"><strong>{selected.creator} <ShieldCheck size={14} color="#45e99b"/></strong><small>{t.watching} · 37.4K</small></div>
            <span className="lv-live-stat"><Eye size={14}/>{selected.viewers}</span>
            <span className="lv-live-live-pill"><i className="lv-live-online-dot"/>{t.live}</span>
            <button type="button" className="lv-live-icon-btn" onClick={() => setMoreOpen(value => !value)} aria-label={t.more}><MoreHorizontal size={19}/></button>
          </header>
          <div className="lv-live-viewer-content">
            <div className="lv-live-chat" aria-label={t.comments}>
              {comments.map((comment, index) => <div className="lv-live-chat-row" key={`${comment.user}-${index}`}><span className={`lv-live-chat-avatar ${comment.avatar}`}>{comment.user.slice(0,1).toUpperCase()}</span><strong>{comment.user}</strong><span>{comment.text}</span></div>)}
            </div>
            <div className="lv-live-side-actions">
              <button type="button" aria-label={t.like} onClick={() => { setLiked(value => !value); setLikes(value => Math.max(0, value + (liked ? -1 : 1))); }}><Heart size={22} fill={liked ? "currentColor" : "none"}/></button><small>{(likes/1000).toFixed(1)}K</small>
              <button type="button" aria-label={t.share} onClick={() => notify(t.copied)}><Share2 size={21}/></button><small>1,280</small>
              <button type="button" aria-label={t.gift} onClick={() => notify(t.giftSoon)}><Gift size={22}/></button>
              <button type="button" aria-label={t.more} onClick={() => setMoreOpen(value => !value)}><MoreHorizontal size={22}/></button>
            </div>
          </div>
          {moreOpen && <div style={{position:"absolute",zIndex:7,top:78,right:16,padding:12,border:"1px solid #3ce89555",borderRadius:14,background:"#07150e",color:"#eafff1",fontSize:12}}><div style={{display:"flex",gap:8,alignItems:"center",marginBottom:9}}><Volume2 size={15}/>{t.sound}</div><div style={{display:"flex",gap:8,alignItems:"center"}}><Maximize2 size={15}/>{t.full}</div></div>}
          <div className="lv-live-chat-compose">
            <MessageCircle size={18} color="#b6d9c4"/>
            <input value={commentDraft} onChange={event => setCommentDraft(event.target.value)} onKeyDown={event => { if (event.key === "Enter") sendComment(); }} placeholder={t.comment}/>
            <button type="button" aria-label={t.send} onClick={sendComment}><Send size={17}/></button>
          </div>
          <button type="button" className="lv-live-gift-button" aria-label={t.gift} onClick={() => notify(t.giftSoon)}><Gift size={22}/></button>
          <div className="lv-live-viewer-footer"><span>{t.preview} · {selected.creator}</span><button type="button" onClick={() => setSelected(null)}>{t.close}</button></div>
        </div>
      )}
    </section>
  );
}
