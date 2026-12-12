
import { useMemo, useState } from "react";
import {
  Bell, Compass, House, MessageCircle, Plus, Search,
  Heart, Bookmark, Send, ImagePlus, MoreHorizontal,
  X, Menu, UserRound, Globe, Sparkles, Hash,
  TrendingUp, Settings, ShieldCheck
} from "lucide-react";

type Lang = "ar" | "en" | "es" | "fr" | "zh" | "ja" | "pt" | "ko" | "tr";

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

const languages: { code: Lang; name: string }[] = [
  { code: "ar", name: "العربية" },
  { code: "en", name: "English" },
  { code: "es", name: "Español" },
  { code: "fr", name: "Français" },
  { code: "zh", name: "简体中文" },
  { code: "ja", name: "日本語" },
  { code: "pt", name: "Português" },
  { code: "ko", name: "한국어" },
  { code: "tr", name: "Türkçe" }
];

const words: Record<Lang, string[]> = {
  ar: ["الرئيسية","استكشاف","الرسائل","الإشعارات","الملف الشخصي","إنشاء منشور","آخر المنشورات","اكتب شيئاً يستحق المشاركة...","نشر الآن","إعجاب","تعليق","مشاركة","قصص المجتمع","بحث في LIVORA","مجتمع LIVORA","عالمك، مجتمعك، مساحتك.","تواصل وشارك لحظاتك مع العالم.","المواضيع الرائجة","عن LIVORA","لا توجد منشورات مطابقة للبحث."],
  en: ["Home","Explore","Messages","Notifications","Profile","Create post","Latest posts","Write something worth sharing...","Publish now","Like","Comment","Share","Community stories","Search LIVORA","LIVORA Community","Your world. Your community. Your space.","Connect and share your moments with the world.","Trending topics","About LIVORA","No matching posts."],
  es: ["Inicio","Explorar","Mensajes","Notificaciones","Perfil","Crear publicación","Últimas publicaciones","Escribe algo para compartir...","Publicar","Me gusta","Comentar","Compartir","Historias","Buscar LIVORA","Comunidad LIVORA","Tu mundo. Tu comunidad. Tu espacio.","Conecta y comparte con el mundo.","Tendencias","Acerca de LIVORA","No hay publicaciones."],
  fr: ["Accueil","Explorer","Messages","Notifications","Profil","Créer un post","Publications récentes","Écrivez quelque chose...","Publier","J'aime","Commenter","Partager","Stories","Rechercher LIVORA","Communauté LIVORA","Votre monde. Votre communauté.","Connectez-vous avec le monde.","Tendances","À propos","Aucun résultat."],
  zh: ["首页","发现","消息","通知","个人资料","创建帖子","最新动态","分享你的想法...","发布","点赞","评论","分享","社区故事","搜索 LIVORA","LIVORA 社区","你的世界，你的社区。","与世界分享你的时刻。","热门话题","关于 LIVORA","没有相关帖子。"],
  ja: ["ホーム","探す","メッセージ","通知","プロフィール","投稿を作成","最新の投稿","何か共有しましょう...","投稿する","いいね","コメント","共有","ストーリー","検索","LIVORAコミュニティ","あなたの世界、あなたのコミュニティ。","世界とつながり、共有しましょう。","トレンド","について","投稿がありません。"],
  pt: ["Início","Explorar","Mensagens","Notificações","Perfil","Criar publicação","Publicações recentes","Escreva algo...","Publicar","Curtir","Comentar","Compartilhar","Stories","Pesquisar","Comunidade LIVORA","Seu mundo, sua comunidade.","Conecte-se e compartilhe com o mundo.","Tendências","Sobre","Nenhuma publicação."],
  ko: ["홈","탐색","메시지","알림","프로필","게시물 작성","최신 게시물","무엇이든 공유하세요...","게시하기","좋아요","댓글","공유","스토리","검색","LIVORA 커뮤니티","당신의 세계, 당신의 커뮤니티.","세상과 연결하고 공유하세요.","인기 주제","소개","게시물이 없습니다."],
  tr: ["Ana Sayfa","Keşfet","Mesajlar","Bildirimler","Profil","Gönderi oluştur","Son gönderiler","Bir şeyler paylaş...","Yayınla","Beğen","Yorum","Paylaş","Hikayeler","Ara","LIVORA Topluluğu","Dünyan, topluluğun, alanın.","Dünya ile bağlantı kur ve paylaş.","Trendler","Hakkında","Gönderi bulunamadı."]
};

const initialPosts: Post[] = [
  {
    id: 1, name: "LIVORA Community", handle: "@livora",
    avatar: "L", time: "الآن",
    text: "أهلاً بكم في مجتمع LIVORA 💚 مساحة جديدة للتواصل والإبداع ومشاركة الأفكار مع العالم.",
    likes: 241, comments: 38, liked: false, saved: false
  },
  {
    id: 2, name: "LIVORA Team", handle: "@livora_team",
    avatar: "T", time: "منذ قليل",
    text: "رحلتنا تبدأ هنا. نبني مجتمعاً يجمع الأشخاص والأفكار والثقافات في مكان واحد. 🌍",
    likes: 191, comments: 24, liked: false, saved: false
  }
];

export default function App() {
  const [lang, setLang] = useState<Lang>("ar");
  const [active, setActive] = useState("home");
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");

  const t = words[lang];
  const rtl = lang === "ar";

  const nav = [
    { id: "home", icon: House, label: t[0] },
    { id: "explore", icon: Compass, label: t[1] },
    { id: "messages", icon: MessageCircle, label: t[2] },
    { id: "notifications", icon: Bell, label: t[3] },
    { id: "profile", icon: UserRound, label: t[4] }
  ];

  const filteredPosts = useMemo(() => posts.filter(post =>
    !search.trim() ||
    post.text.toLowerCase().includes(search.toLowerCase()) ||
    post.name.toLowerCase().includes(search.toLowerCase())
  ), [posts, search]);

  function togglePost(id: number, field: "liked" | "saved") {
    setPosts(old => old.map(post => {
      if (post.id !== id) return post;
      return {
        ...post,
        [field]: !post[field],
        ...(field === "liked" ? {
          likes: post.likes + (post.liked ? -1 : 1)
        } : {})
      };
    }));
  }

  function publish() {
    if (!draft.trim()) return;
    setPosts(old => [{
      id: Date.now(),
      name: "LIVORA Member",
      handle: "@you",
      avatar: "Y",
      time: "الآن",
      text: draft.trim(),
      likes: 0,
      comments: 0,
      liked: false,
      saved: false
    }, ...old]);
    setDraft("");
    setShowCreate(false);
    setActive("home");
    setNotice(lang === "ar" ? "تم نشر منشورك بنجاح" : "Your post has been published");
    setTimeout(() => setNotice(""), 3000);
  }

  async function sharePost(text: string) {
    try {
      if (navigator.share) {
        await navigator.share({ text });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setNotice(lang === "ar" ? "تم نسخ المنشور" : "Post copied");
        setTimeout(() => setNotice(""), 2500);
      }
    } catch {
      // Sharing was cancelled or unavailable.
    }
  }

  function changePage(id: string) {
    setActive(id);
    setMobileMenu(false);
  }

  return (
    <div className="app" dir={rtl ? "rtl" : "ltr"} lang={lang}>
      <header className="topbar">
        <button className="icon-button mobile-menu-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Menu">
          <Menu size={21}/>
        </button>

        <button className="brand" onClick={() => changePage("home")}>
          <span className="brand-mark">L</span>
          <span className="brand-name">LIVORA</span>
        </button>

        <div className="top-search">
          <Search size={19}/>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t[13]}
          />
          {search && <button onClick={() => setSearch("")} aria-label="Clear search"><X size={16}/></button>}
        </div>

        <div className="top-actions">
          <label className="language-picker">
            <Globe size={18}/>
            <select value={lang} onChange={e => setLang(e.target.value as Lang)}>
              {languages.map(item => (
                <option key={item.code} value={item.code}>{item.name}</option>
              ))}
            </select>
          </label>
          <button className="icon-button notification-button" onClick={() => changePage("notifications")} aria-label={t[3]}>
            <Bell size={20}/>
            <span className="notification-dot"/>
          </button>
          <button className="profile-avatar" onClick={() => changePage("profile")}>L</button>
        </div>
      </header>

      {mobileMenu && (
        <div className="mobile-menu-panel">
          {nav.map(item => {
            const Icon = item.icon;
            return (
              <button key={item.id} onClick={() => changePage(item.id)}>
                <Icon size={20}/>{item.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="layout">
        <aside className="sidebar">
          <div className="sidebar-community">
            <div className="sidebar-logo">L</div>
            <div><strong>LIVORA</strong><small>GLOBAL COMMUNITY</small></div>
          </div>

          <div className="sidebar-label">{t[14]}</div>

          {nav.map(item => {
            const Icon = item.icon;
            return (
              <button key={item.id}
                className={`nav-item ${active === item.id ? "selected" : ""}`}
                onClick={() => changePage(item.id)}>
                <Icon size={21}/><span>{item.label}</span>
              </button>
            );
          })}

          <button className="primary-button sidebar-create" onClick={() => setShowCreate(true)}>
            <Plus size={20}/>{t[5]}
          </button>

          <div className="sidebar-bottom">
            <ShieldCheck size={17}/>
            <span>LIVORA COMMUNITY</span>
          </div>
        </aside>

        <main className="main-content">
          <section className="welcome-card">
            <div className="welcome-copy">
              <span className="eyebrow"><Sparkles size={15}/> {t[14]}</span>
              <h1>{t[15]}</h1>
              <p>{t[16]}</p>
              <div className="welcome-tags">
                <span><Globe size={13}/> GLOBAL</span>
                <span><ShieldCheck size={13}/> COMMUNITY</span>
              </div>
            </div>
            <div className="orb"><span>L</span></div>
            <div className="welcome-glow"/>
          </section>

          <section className="stories-section">
            <div className="section-heading">
              <div><span className="section-kicker">DISCOVER</span><h3>{t[12]}</h3></div>
              <span className="live-indicator"><i/> LIVE COMMUNITY</span>
            </div>
            <div className="stories-row">
              {[
                { letter: "L", name: "LIVORA" },
                { letter: "A", name: "Alex" },
                { letter: "M", name: "Maya" },
                { letter: "S", name: "Sam" },
                { letter: "Y", name: "You" }
              ].map((story, i) => (
                <button className="story" key={i} onClick={() => changePage("explore")}>
                  <span className={`story-ring story-${i}`}><span>{story.letter}</span></span>
                  <small>{story.name}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="feed-heading">
            <div>
              <span className="section-kicker">YOUR COMMUNITY</span>
              <h2>{active === "home" || active === "explore" ? t[6] : nav.find(item => item.id === active)?.label}</h2>
              <p>{t[16]}</p>
            </div>
            <button className="primary-button" onClick={() => setShowCreate(true)}>
              <Plus size={19}/>{t[5]}
            </button>
          </section>

          {active === "home" || active === "explore" ? (
            <section className="feed">
              {filteredPosts.map(post => (
                <article className="post-card" key={post.id}>
                  <div className="post-header">
                    <div className="post-user">
                      <div className="post-avatar">{post.avatar}</div>
                      <div className="post-user-info">
                        <strong>{post.name}</strong>
                        <small>{post.handle} <span>·</span> {post.time}</small>
                      </div>
                    </div>
                    <button className="icon-button more-button" aria-label="More">
                      <MoreHorizontal size={21}/>
                    </button>
                  </div>

                  <p className="post-text">{post.text}</p>

                  <div className="post-stats">
                    <span>{post.likes.toLocaleString()} ♥</span>
                    <span>{post.comments} {t[10]}</span>
                  </div>

                  <div className="post-actions">
                    <button className={post.liked ? "liked" : ""} onClick={() => togglePost(post.id, "liked")}>
                      <Heart size={19} fill={post.liked ? "currentColor" : "none"}/><span>{t[9]}</span>
                    </button>
                    <button onClick={() => changePage("messages")}>
                      <MessageCircle size={19}/><span>{t[10]}</span>
                    </button>
                    <button onClick={() => sharePost(post.text)}>
                      <Send size={19}/><span>{t[11]}</span>
                    </button>
                    <button className={post.saved ? "saved" : ""} onClick={() => togglePost(post.id, "saved")} aria-label="Save post">
                      <Bookmark size={19} fill={post.saved ? "currentColor" : "none"}/>
                    </button>
                  </div>
                </article>
              ))}

              {filteredPosts.length === 0 && (
                <div className="empty-state">
                  <Search size={30}/>
                  <h3>{t[19]}</h3>
                </div>
              )}
            </section>
          ) : (
            <section className="empty-state page-empty">
              <div className="empty-icon"><Sparkles size={27}/></div>
              <h3>{nav.find(item => item.id === active)?.label}</h3>
              <p>{lang === "ar" ? "هذه الصفحة قيد التطوير. سنضيف وظائفها الحقيقية ونختبرها قبل الإطلاق." : "This page is under development. Its features will be built and tested before launch."}</p>
            </section>
          )}
        </main>

        <aside className="right-rail">
          <div className="rail-card profile-rail">
            <div className="rail-cover"/>
            <div className="rail-avatar">L</div>
            <strong>LIVORA</strong>
            <small>@livora · GLOBAL COMMUNITY</small>
            <p>{t[16]}</p>
            <div className="rail-divider"/>
            <div className="rail-stat"><span>Community</span><strong>∞</strong></div>
          </div>

          <div className="rail-card trends-card">
            <div className="rail-heading"><TrendingUp size={18}/><strong>{t[17]}</strong></div>
            {["LIVORA","Pi Network","Community","Technology"].map((tag, i) => (
              <button key={tag} className="trend-item" onClick={() => setSearch(tag)}>
                <span><small>#{i + 1} TRENDING</small><strong>{tag}</strong></span>
                <Hash size={17}/>
              </button>
            ))}
          </div>

          <div className="rail-footer">
            <span>{t[18]}</span>
            <span>Privacy · Terms</span>
            <small>© 2026 LIVORA</small>
          </div>
        </aside>
      </div>

      <nav className="mobile-nav">
        {nav.map(item => {
          const Icon = item.icon;
          return (
            <button key={item.id}
              className={active === item.id ? "mobile-selected" : ""}
              onClick={() => changePage(item.id)}>
              <Icon size={21}/><small>{item.label}</small>
            </button>
          );
        })}
      </nav>

      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <section className="create-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div><span className="section-kicker">SHARE WITH THE WORLD</span><h3>{t[5]}</h3></div>
              <button className="icon-button" onClick={() => setShowCreate(false)} aria-label="Close">
                <X size={20}/>
              </button>
            </div>
            <div className="composer-user">
              <div className="post-avatar">L</div>
              <div><strong>LIVORA Member</strong><small>@you</small></div>
            </div>
            <textarea value={draft} onChange={e => setDraft(e.target.value)}
              placeholder={t[7]} autoFocus/>
            <div className="modal-footer">
              <span><ImagePlus size={19}/> LIVORA</span>
              <button className="primary-button" disabled={!draft.trim()} onClick={publish}>
                <Plus size={17}/>{t[8]}
              </button>
            </div>
          </section>
        </div>
      )}

      {notice && <div className="toast-message"><ShieldCheck size={18}/>{notice}</div>}
    </div>
  );
}
