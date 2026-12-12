
import { useMemo, useState } from "react";
import {
  Bell,
  Bookmark,
  Compass,
  Globe,
  Heart,
  House,
  ImagePlus,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserRound,
  X,
} from "lucide-react";

type Language =
  | "ar" | "en" | "es" | "fr" | "zh"
  | "ja" | "pt" | "ko" | "tr";

type Post = {
  id: number;
  name: string;
  handle: string;
  avatar: string;
  time: string;
  text: string;
  likes: number;
  comments: number;
  liked: boolean;
  saved: boolean;
};

type PostComment = {
  id: number;
  text: string;
  author: string;
  time: string;
};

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
    "الرئيسية", "استكشاف", "الرسائل", "الإشعارات",
    "الملف الشخصي", "إنشاء منشور", "آخر المنشورات",
    "اكتب شيئاً يستحق المشاركة...", "نشر الآن",
    "إعجاب", "تعليق", "مشاركة", "قصص المجتمع",
    "بحث في LIVORA", "مجتمع LIVORA",
    "عالمك، مجتمعك، مساحتك.",
    "تواصل وشارك لحظاتك مع العالم.",
    "المواضيع الرائجة", "عن LIVORA",
    "لا توجد منشورات مطابقة للبحث.",
    "الإعدادات", "حفظ المنشور", "اكتب أول منشور لك!",
    "مرحباً بك في مجتمع LIVORA",
  ],
  en: [
    "Home", "Explore", "Messages", "Notifications",
    "Profile", "Create post", "Latest posts",
    "Write something worth sharing...", "Publish now",
    "Like", "Comment", "Share", "Community stories",
    "Search LIVORA", "LIVORA Community",
    "Your world. Your community. Your space.",
    "Connect and share your moments with the world.",
    "Trending topics", "About LIVORA",
    "No matching posts.", "Settings", "Save post",
    "Write your first post!", "Welcome to LIVORA",
  ],
  es: [
    "Inicio", "Explorar", "Mensajes", "Notificaciones",
    "Perfil", "Crear publicación", "Últimas publicaciones",
    "Escribe algo para compartir...", "Publicar",
    "Me gusta", "Comentar", "Compartir", "Historias",
    "Buscar LIVORA", "Comunidad LIVORA",
    "Tu mundo. Tu comunidad. Tu espacio.",
    "Conecta y comparte con el mundo.", "Tendencias",
    "Acerca de LIVORA", "No hay publicaciones.",
    "Configuración", "Guardar publicación",
    "¡Escribe tu primera publicación!", "Bienvenido a LIVORA",
  ],
  fr: [
    "Accueil", "Explorer", "Messages", "Notifications",
    "Profil", "Créer un post", "Publications récentes",
    "Écrivez quelque chose...", "Publier", "J'aime",
    "Commenter", "Partager", "Stories", "Rechercher",
    "Communauté LIVORA", "Votre monde. Votre communauté.",
    "Connectez-vous avec le monde.", "Tendances",
    "À propos", "Aucun résultat.", "Paramètres",
    "Enregistrer", "Écrivez votre premier post !",
    "Bienvenue sur LIVORA",
  ],
  zh: [
    "首页", "发现", "消息", "通知", "个人资料",
    "创建帖子", "最新动态", "分享你的想法...", "发布",
    "点赞", "评论", "分享", "社区故事", "搜索 LIVORA",
    "LIVORA 社区", "你的世界，你的社区。",
    "与世界分享你的时刻。", "热门话题", "关于",
    "没有相关帖子。", "设置", "收藏", "发布你的第一篇帖子！",
    "欢迎来到 LIVORA",
  ],
  ja: [
    "ホーム", "探す", "メッセージ", "通知", "プロフィール",
    "投稿を作成", "最新の投稿", "何か共有しましょう...",
    "投稿する", "いいね", "コメント", "共有", "ストーリー",
    "検索", "LIVORAコミュニティ",
    "あなたの世界、あなたのコミュニティ。",
    "世界とつながり、共有しましょう。", "トレンド",
    "について", "投稿がありません。", "設定", "保存",
    "最初の投稿を作成しましょう！", "LIVORAへようこそ",
  ],
  pt: [
    "Início", "Explorar", "Mensagens", "Notificações",
    "Perfil", "Criar publicação", "Publicações recentes",
    "Escreva algo...", "Publicar", "Curtir", "Comentar",
    "Compartilhar", "Stories", "Pesquisar", "Comunidade LIVORA",
    "Seu mundo, sua comunidade.", "Conecte-se e compartilhe.",
    "Tendências", "Sobre", "Nenhuma publicação.",
    "Configurações", "Salvar", "Crie sua primeira publicação!",
    "Bem-vindo ao LIVORA",
  ],
  ko: [
    "홈", "탐색", "메시지", "알림", "프로필",
    "게시물 작성", "최신 게시물", "무엇이든 공유하세요...",
    "게시하기", "좋아요", "댓글", "공유", "스토리",
    "검색", "LIVORA 커뮤니티", "당신의 세계, 당신의 커뮤니티.",
    "세상과 연결하고 공유하세요.", "인기 주제", "소개",
    "게시물이 없습니다.", "설정", "저장",
    "첫 게시물을 작성하세요!", "LIVORA에 오신 것을 환영합니다",
  ],
  tr: [
    "Ana Sayfa", "Keşfet", "Mesajlar", "Bildirimler",
    "Profil", "Gönderi oluştur", "Son gönderiler",
    "Bir şeyler paylaş...", "Yayınla", "Beğen", "Yorum",
    "Paylaş", "Hikayeler", "Ara", "LIVORA Topluluğu",
    "Dünyan, topluluğun, alanın.",
    "Dünya ile bağlantı kur ve paylaş.", "Trendler",
    "Hakkında", "Gönderi bulunamadı.", "Ayarlar", "Kaydet",
    "İlk gönderini oluştur!", "LIVORA'ya hoş geldin",
  ],
};

const initialPosts: Post[] = [
  {
    id: 1,
    name: "LIVORA Community",
    handle: "@livora",
    avatar: "L",
    time: "الآن",
    text: "أهلاً بكم في مجتمع LIVORA 💚 مساحة جديدة للتواصل والإبداع ومشاركة الأفكار مع العالم.",
    likes: 241,
    comments: 38,
    liked: false,
    saved: false,
  },
  {
    id: 2,
    name: "LIVORA Team",
    handle: "@livora_team",
    avatar: "L",
    time: "منذ قليل",
    text: "رحلتنا تبدأ هنا. نبني مجتمعاً يجمع الأشخاص والأفكار والثقافات في مكان واحد. 🌍",
    likes: 191,
    comments: 24,
    liked: false,
    saved: false,
  },
];

export default function App() {
  const [language, setLanguage] = useState<Language>("ar");
  const [activePage, setActivePage] = useState("home");
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");

  const [openComments, setOpenComments] = useState<number | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<
    Record<number, PostComment[]>
  >({});
  const [commentDrafts, setCommentDrafts] = useState<
    Record<number, string>
  >({});

  const t = translations[language];
  const rtl = language === "ar";

  const navigation = [
    { id: "home", icon: House, label: t[0] },
    { id: "explore", icon: Compass, label: t[1] },
    { id: "messages", icon: MessageCircle, label: t[2] },
    { id: "notifications", icon: Bell, label: t[3] },
    { id: "profile", icon: UserRound, label: t[4] },
  ];

  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return posts;

    return posts.filter((post) =>
      `${post.name} ${post.handle} ${post.text}`
        .toLowerCase()
        .includes(query)
    );
  }, [posts, search]);

  function changePage(page: string) {
    setActivePage(page);
    setMobileMenu(false);
  }

  function togglePost(id: number, field: "liked" | "saved") {
    setPosts((current) =>
      current.map((post) => {
        if (post.id !== id) return post;

        return {
          ...post,
          [field]: !post[field],
          ...(field === "liked"
            ? { likes: post.likes + (post.liked ? -1 : 1) }
            : {}),
        };
      })
    );
  }

  function showMessage(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2800);
  }

  function publishPost() {
    const content = draft.trim();
    if (!content) return;

    const newPost: Post = {
      id: Date.now(),
      name: "LIVORA Member",
      handle: "@you",
      avatar: "Y",
      time: language === "ar" ? "الآن" : "Now",
      text: content,
      likes: 0,
      comments: 0,
      liked: false,
      saved: false,
    };

    setPosts((current) => [newPost, ...current]);
    setDraft("");
    setShowCreate(false);
    setActivePage("home");
    showMessage(
      language === "ar" ? "تم نشر منشورك بنجاح" : "Your post was published"
    );
  }

  function addComment(postId: number) {
    const content = (commentDrafts[postId] || "").trim();
    if (!content) return;

    const newComment: PostComment = {
      id: Date.now(),
      text: content,
      author: "LIVORA Member",
      time: language === "ar" ? "الآن" : "Now",
    };

    setCommentsByPost((current) => ({
      ...current,
      [postId]: [...(current[postId] || []), newComment],
    }));

    setPosts((current) =>
      current.map((post) =>
        post.id === postId
          ? { ...post, comments: post.comments + 1 }
          : post
      )
    );

    setCommentDrafts((current) => ({
      ...current,
      [postId]: "",
    }));

    showMessage(
      language === "ar" ? "تم إضافة تعليقك" : "Comment added"
    );
  }

  async function sharePost(text: string) {
    try {
      if (navigator.share) {
        await navigator.share({ text });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showMessage(
          language === "ar" ? "تم نسخ المنشور" : "Post copied"
        );
      } else {
        showMessage(
          language === "ar"
            ? "المشاركة غير متاحة في هذا المتصفح"
            : "Sharing is unavailable"
        );
      }
    } catch {
      // The user cancelled sharing.
    }
  }

  return (
    <div className="app" dir={rtl ? "rtl" : "ltr"} lang={language}>
      <header className="topbar">
        <button
          className="icon-button mobile-menu-button"
          onClick={() => setMobileMenu((open) => !open)}
          aria-label="Menu"
          type="button"
        >
          <Menu size={21} />
        </button>

        <button
          className="brand"
          onClick={() => changePage("home")}
          type="button"
          aria-label="LIVORA Home"
        >
          <span className="brand-mark">L</span>
          <span className="brand-name">LIVORA</span>
        </button>

        <label className="top-search">
          <Search size={19} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t[13]}
            aria-label={t[13]}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </label>

        <div className="top-actions">
          <label className="language-picker">
            <Globe size={18} />
            <select
              value={language}
              onChange={(event) =>
                setLanguage(event.target.value as Language)
              }
              aria-label="Language"
            >
              {languages.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>

          <button
            className="icon-button notification-button"
            onClick={() => changePage("notifications")}
            type="button"
            aria-label={t[3]}
          >
            <Bell size={20} />
            <span className="notification-dot" />
          </button>

          <button
            className="profile-avatar"
            onClick={() => changePage("profile")}
            type="button"
            aria-label={t[4]}
          >
            L
          </button>
        </div>
      </header>

      {mobileMenu && (
        <div className="mobile-menu-panel">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => changePage(item.id)}
              >
                <Icon size={20} />
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="layout">
        <aside className="sidebar">
          <div className="sidebar-community">
            <div className="sidebar-logo">L</div>
            <div>
              <strong>LIVORA</strong>
              <small>GLOBAL COMMUNITY</small>
            </div>
          </div>

          <div className="sidebar-label">{t[14]}</div>

          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-item ${
                  activePage === item.id ? "selected" : ""
                }`}
                onClick={() => changePage(item.id)}
                type="button"
              >
                <Icon size={21} />
                <span>{item.label}</span>
              </button>
            );
          })}

          <button
            className="primary-button sidebar-create"
            onClick={() => setShowCreate(true)}
            type="button"
          >
            <Plus size={20} />
            {t[5]}
          </button>

          <div className="sidebar-bottom">
            <ShieldCheck size={17} />
            <span>LIVORA COMMUNITY</span>
          </div>
        </aside>

        <main className="main-content">
          <section className="welcome-card">
            <div className="welcome-copy">
              <span className="eyebrow">
                <Sparkles size={15} />
                {t[14]}
              </span>
              <h1>{t[15]}</h1>
              <p>{t[16]}</p>
              <div className="welcome-tags">
                <span><Globe size={13} /> GLOBAL</span>
                <span><ShieldCheck size={13} /> COMMUNITY</span>
              </div>
            </div>

            <div className="orb"><span>L</span></div>
            <div className="welcome-glow" />
          </section>

          <section className="stories-section">
            <div className="section-heading">
              <div>
                <span className="section-kicker">DISCOVER</span>
                <h3>{t[12]}</h3>
              </div>
              <span className="live-indicator">
                <i />
                LIVE COMMUNITY
              </span>
            </div>

            <div className="stories-row">
              {[
                { letter: "L", name: "LIVORA" },
                { letter: "A", name: "Alex" },
                { letter: "M", name: "Maya" },
                { letter: "S", name: "Sam" },
                { letter: "Y", name: "You" },
              ].map((story, index) => (
                <button
                  className="story"
                  key={story.name}
                  onClick={() => changePage("explore")}
                  type="button"
                >
                  <span className={`story-ring story-${index}`}>
                    <span>{story.letter}</span>
                  </span>
                  <small>{story.name}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="feed-heading">
            <div>
              <span className="section-kicker">YOUR COMMUNITY</span>
              <h2>
                {activePage === "home" || activePage === "explore"
                  ? t[6]
                  : navigation.find((item) => item.id === activePage)?.label}
              </h2>
              <p>{t[16]}</p>
            </div>

            <button
              className="primary-button"
              onClick={() => setShowCreate(true)}
              type="button"
            >
              <Plus size={19} />
              {t[5]}
            </button>
          </section>

          {activePage === "home" || activePage === "explore" ? (
            <section className="feed">
              {filteredPosts.map((post) => (
                <article className="post-card" key={post.id}>
                  <div className="post-header">
                    <div className="post-user">
                      <div className="post-avatar">{post.avatar}</div>
                      <div className="post-user-info">
                        <strong>{post.name}</strong>
                        <small>{post.handle} <span>·</span> {post.time}</small>
                      </div>
                    </div>

                    <button
                      className="icon-button more-button"
                      type="button"
                      aria-label="More"
                    >
                      <MoreHorizontal size={21} />
                    </button>
                  </div>

                  <p className="post-text">{post.text}</p>

                  <div className="post-stats">
                    <span>{post.likes.toLocaleString()} ♥</span>
                    <span>
                      {post.comments} {t[10]}
                    </span>
                  </div>

                  <div className="post-actions">
                    <button
                      className={post.liked ? "liked" : ""}
                      onClick={() => togglePost(post.id, "liked")}
                      type="button"
                    >
                      <Heart
                        size={19}
                        fill={post.liked ? "currentColor" : "none"}
                      />
                      <span>{t[9]}</span>
                    </button>

                    <button
                      className={openComments === post.id ? "liked" : ""}
                      onClick={() =>
                        setOpenComments(
                          openComments === post.id ? null : post.id
                        )
                      }
                      type="button"
                      aria-expanded={openComments === post.id}
                    >
                      <MessageCircle size={19} />
                      <span>{t[10]}</span>
                    </button>

                    <button
                      onClick={() => void sharePost(post.text)}
                      type="button"
                    >
                      <Send size={19} />
                      <span>{t[11]}</span>
                    </button>

                    <button
                      className={post.saved ? "saved" : ""}
                      onClick={() => togglePost(post.id, "saved")}
                      type="button"
                      aria-label={t[21]}
                    >
                      <Bookmark
                        size={19}
                        fill={post.saved ? "currentColor" : "none"}
                      />
                    </button>
                  </div>

                  {openComments === post.id && (
                    <div
                      className="comments-panel"
                      style={{
                        padding: "16px",
                        borderTop: "1px solid rgba(255,255,255,0.08)",
                        background: "rgba(0,0,0,0.16)",
                      }}
                    >
                      <h4 style={{ margin: "0 0 14px" }}>{t[10]}</h4>

                      {(commentsByPost[post.id] || []).map((comment) => (
                        <div
                          className="comment-item"
                          key={comment.id}
                          style={{
                            display: "flex",
                            gap: "10px",
                            marginBottom: "14px",
                            alignItems: "flex-start",
                          }}
                        >
                          <div className="post-avatar">L</div>
                          <div
                            className="comment-content"
                            style={{ minWidth: 0, flex: 1 }}
                          >
                            <strong>{comment.author}</strong>
                            <p style={{ margin: "4px 0", overflowWrap: "anywhere" }}>
                              {comment.text}
                            </p>
                            <small style={{ opacity: 0.6 }}>
                              {comment.time}
                            </small>
                          </div>
                        </div>
                      ))}

                      {(commentsByPost[post.id] || []).length === 0 && (
                        <p style={{ opacity: 0.65, fontSize: "14px" }}>
                          {language === "ar"
                            ? "كن أول من يعلّق!"
                            : "Be the first to comment!"}
                        </p>
                      )}

                      <form
                        className="comment-input-row"
                        onSubmit={(event) => {
                          event.preventDefault();
                          addComment(post.id);
                        }}
                        style={{
                          display: "flex",
                          gap: "8px",
                          marginTop: "12px",
                        }}
                      >
                        <input
                          value={commentDrafts[post.id] || ""}
                          onChange={(event) =>
                            setCommentDrafts((current) => ({
                              ...current,
                              [post.id]: event.target.value,
                            }))
                          }
                          placeholder={
                            language === "ar"
                              ? "اكتب تعليقك..."
                              : "Write a comment..."
                          }
                          aria-label={
                            language === "ar"
                              ? "اكتب تعليقك"
                              : "Write a comment"
                          }
                          style={{
                            flex: 1,
                            minWidth: 0,
                            borderRadius: "12px",
                            padding: "12px",
                          }}
                        />
                        <button
                          type="submit"
                          disabled={!(commentDrafts[post.id] || "").trim()}
                          aria-label={
                            language === "ar" ? "إرسال التعليق" : "Send comment"
                          }
                          style={{
                            minWidth: "44px",
                            borderRadius: "12px",
                            display: "grid",
                            placeItems: "center",
                            opacity: (commentDrafts[post.id] || "").trim()
                              ? 1
                              : 0.45,
                          }}
                        >
                          <Send size={18} />
                        </button>
                      </form>
                    </div>
                  )}
                </article>
              ))}

              {filteredPosts.length === 0 && (
                <div className="empty-state">
                  <Search size={30} />
                  <h3>{t[19]}</h3>
                </div>
              )}

              {posts.length === 0 && (
                <div className="empty-state">
                  <Sparkles size={30} />
                  <h3>{t[22]}</h3>
                </div>
              )}
            </section>
          ) : (
            <section className="empty-state page-empty">
              <div className="empty-icon"><Sparkles size={27} /></div>
              <h3>
                {navigation.find((item) => item.id === activePage)?.label}
              </h3>
              <p>
                {language === "ar"
                  ? "هذه الصفحة قيد التطوير. سنضيف وظائفها الحقيقية ونختبرها قبل الإطلاق."
                  : "This page is under development. Its features will be built and tested before launch."}
              </p>
              <button
                className="primary-button"
                type="button"
                onClick={() => changePage("home")}
              >
                <House size={18} />
                {t[0]}
              </button>
            </section>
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
            <div className="rail-stat">
              <span>Community</span>
              <strong>∞</strong>
            </div>
          </div>

          <div className="rail-card trends-card">
            <div className="rail-heading">
              <TrendingUp size={18} />
              <strong>{t[17]}</strong>
            </div>
            {["LIVORA", "Pi Network", "Community", "Technology"].map(
              (tag, index) => (
                <button
                  key={tag}
                  className="trend-item"
                  onClick={() => {
                    setSearch(tag);
                    changePage("explore");
                  }}
                  type="button"
                >
                  <span>
                    <small>#{index + 1} TRENDING</small>
                    <strong>{tag}</strong>
                  </span>
                  <TrendingUp size={17} />
                </button>
              )
            )}
          </div>

          <div className="rail-card">
            <div className="rail-heading">
              <Settings size={18} />
              <strong>{t[20]}</strong>
            </div>
            <button
              className="trend-item"
              type="button"
              onClick={() => setLanguage("ar")}
            >
              <span><strong>العربية</strong></span>
              <Globe size={17} />
            </button>
          </div>

          <div className="rail-footer">
            <span>{t[18]}</span>
            <span>Privacy · Terms</span>
            <small>© 2026 LIVORA</small>
          </div>
        </aside>
      </div>

      <nav className="mobile-nav">
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={activePage === item.id ? "mobile-selected" : ""}
              onClick={() => changePage(item.id)}
              type="button"
            >
              <Icon size={21} />
              <small>{item.label}</small>
            </button>
          );
        })}
      </nav>

      {showCreate && (
        <div
          className="modal-backdrop"
          onClick={() => setShowCreate(false)}
        >
          <section
            className="create-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-title"
          >
            <div className="modal-header">
              <div>
                <span className="section-kicker">SHARE WITH THE WORLD</span>
                <h3 id="create-title">{t[5]}</h3>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="composer-user">
              <div className="post-avatar">L</div>
              <div>
                <strong>LIVORA Member</strong>
                <small>@you</small>
              </div>
            </div>

            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={t[7]}
              autoFocus
            />

            <div className="modal-footer">
              <span><ImagePlus size={19} /> LIVORA</span>
              <button
                className="primary-button"
                disabled={!draft.trim()}
                onClick={publishPost}
                type="button"
              >
                <Plus size={17} />
                {t[8]}
              </button>
            </div>
          </section>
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
