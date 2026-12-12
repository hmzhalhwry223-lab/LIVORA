
import { useState } from "react";
import {
  Bell, Compass, House, MessageCircle, Plus, Search,
  Heart, Bookmark, Send, Image, MoreHorizontal,
  X, Menu, UserRound, Globe, Sparkles
} from "lucide-react";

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

const languages = [
  ["ar", "العربية"], ["en", "English"], ["es", "Español"],
  ["fr", "Français"], ["zh", "简体中文"], ["ja", "日本語"],
  ["pt", "Português"], ["ko", "한국어"], ["tr", "Türkçe"]
];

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

const labels: Record<string, string[]> = {
  ar: ["الرئيسية","استكشاف","الرسائل","الإشعارات","الملف الشخصي","إنشاء منشور","آخر المنشورات","اكتب شيئاً للعالم...","نشر","إعجاب","تعليق","مشاركة","قصص المجتمع","بحث"],
  en: ["Home","Explore","Messages","Notifications","Profile","Create post","Latest posts","Share something with the world...","Publish","Like","Comment","Share","Community stories","Search"],
  es: ["Inicio","Explorar","Mensajes","Notificaciones","Perfil","Crear publicación","Últimas publicaciones","Comparte algo...","Publicar","Me gusta","Comentar","Compartir","Historias","Buscar"],
  fr: ["Accueil","Explorer","Messages","Notifications","Profil","Créer un post","Publications récentes","Partagez quelque chose...","Publier","J'aime","Commenter","Partager","Stories","Rechercher"],
  zh: ["首页","发现","消息","通知","个人资料","创建帖子","最新动态","分享一些内容...","发布","点赞","评论","分享","社区故事","搜索"],
  ja: ["ホーム","探す","メッセージ","通知","プロフィール","投稿を作成","最新の投稿","何か共有しましょう...","投稿","いいね","コメント","共有","ストーリー","検索"],
  pt: ["Início","Explorar","Mensagens","Notificações","Perfil","Criar publicação","Publicações recentes","Compartilhe algo...","Publicar","Curtir","Comentar","Compartilhar","Stories","Pesquisar"],
  ko: ["홈","탐색","메시지","알림","프로필","게시물 작성","최신 게시물","무엇이든 공유하세요...","게시","좋아요","댓글","공유","스토리","검색"],
  tr: ["Ana Sayfa","Keşfet","Mesajlar","Bildirimler","Profil","Gönderi oluştur","Son gönderiler","Bir şeyler paylaş...","Paylaş","Beğen","Yorum","Paylaş","Hikayeler","Ara"]
};

export default function App() {
  const [lang, setLang] = useState("ar");
  const [active, setActive] = useState("home");
  const [posts, setPosts] = useState(initialPosts);
  const [showCreate, setShowCreate] = useState(false);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  const t = labels[lang];
  const rtl = lang === "ar";

  const nav = [
    { id: "home", icon: House, label: t[0] },
    { id: "explore", icon: Compass, label: t[1] },
    { id: "messages", icon: MessageCircle, label: t[2] },
    { id: "notifications", icon: Bell, label: t[3] },
    { id: "profile", icon: UserRound, label: t[4] }
  ];

  function togglePost(id: number, field: "liked" | "saved") {
    setPosts(old => old.map(post => post.id === id
      ? { ...post, [field]: !post[field],
          ...(field === "liked" ? { likes: post.likes + (post.liked ? -1 : 1) } : {}) }
      : post
    ));
  }

  function publish() {
    if (!draft.trim()) return;
    setPosts(old => [{
      id: Date.now(), name: "You", handle: "@you",
      avatar: "Y", time: "الآن", text: draft,
      likes: 0, comments: 0, liked: false, saved: false
    }, ...old]);
    setDraft("");
    setShowCreate(false);
    setActive("home");
  }

  return (
    <div className="app" dir={rtl ? "rtl" : "ltr"} lang={lang}>
      <header className="topbar">
        <button className="mobile-menu icon-button" onClick={() => setMobileMenu(!mobileMenu)}>
          <Menu size={21}/>
        </button>

        <a className="brand" href="#" onClick={() => setActive("home")}>
          <span className="brand-mark">L</span>
          <span className="brand-name">LIVORA</span>
        </a>

        <div className="top-search">
          <Search size={18}/>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t[13]}/>
        </div>

        <div className="top-actions">
          <label className="language-picker">
            <Globe size={17}/>
            <select value={lang} onChange={e => setLang(e.target.value)}>
              {languages.map(([code, name]) =>
                <option key={code} value={code}>{name}</option>
              )}
            </select>
          </label>
          <button className="icon-button" onClick={() => setActive("notifications")} aria-label={t[3]}>
            <Bell size={20}/>
          </button>
          <button className="profile-avatar" onClick={() => setActive("profile")}>L</button>
        </div>
      </header>

      {mobileMenu && (
        <div className="mobile-menu-panel">
          {nav.map(item => (
            <button key={item.id} onClick={() => {
              setActive(item.id);
              setMobileMenu(false);
            }}>
              <item.icon size={19}/>{item.label}
            </button>
          ))}
        </div>
      )}

      <div className="layout">
        <aside className="sidebar">
          <div className="sidebar-label">LIVORA COMMUNITY</div>
          {nav.map(item => (
            <button key={item.id}
              className={`nav-item ${active === item.id ? "selected" : ""}`}
              onClick={() => setActive(item.id)}>
              <item.icon size={21}/><span>{item.label}</span>
            </button>
          ))}
          <button className="primary-button sidebar-create" onClick={() => setShowCreate(true)}>
            <Plus size={19}/>{t[5]}
          </button>
          <div className="sidebar-bottom">LIVORA · COMMUNITY</div>
        </aside>

        <main className="main-content">
          <section className="welcome-card">
            <div className="welcome-copy">
              <span className="eyebrow"><Sparkles size={15}/> LIVORA COMMUNITY</span>
              <h1>{lang === "ar" ? "عالمك، مجتمعك، مساحتك." : "Your world. Your community. Your space."}</h1>
              <p>{lang === "ar" ? "تواصل وشارك لحظاتك مع العالم." : "Connect and share your moments with the world."}</p>
            </div>
            <div className="orb">L</div>
          </section>

          <section className="stories-section">
            <div className="section-heading">
              <h3>{t[12]}</h3>
              <span>● LIVE COMMUNITY</span>
            </div>
            <div className="stories-row">
              {["L","A","M","S","Y"].map((letter, i) => (
                <button className="story" key={i} onClick={() => setActive("explore")}>
                  <span className="story-ring"><span>{letter}</span></span>
                  <small>{["LIVORA","Alex","Maya","Sam","You"][i]}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="feed-heading">
            <div>
              <h2>{active === "home" ? t[6] : nav.find(item => item.id === active)?.label}</h2>
              <p>{lang === "ar" ? "اكتشف ما يشاركه مجتمع LIVORA." : "Discover what the LIVORA community shares."}</p>
            </div>
            <button className="primary-button" onClick={() => setShowCreate(true)}>
              <Plus size={18}/>{t[5]}
            </button>
          </section>

          {active === "home" || active === "explore" ? (
            <section className="feed">
              {posts.filter(p => !search || p.text.toLowerCase().includes(search.toLowerCase()) || p.name.toLowerCase().includes(search.toLowerCase())).map(post => (
                <article className="post-card" key={post.id}>
                  <div className="post-header">
                    <div className="post-user">
                      <div className="post-avatar">{post.avatar}</div>
                      <div>
                        <strong>{post.name}</strong>
                        <small>{post.handle} · {post.time}</small>
                      </div>
                    </div>
                    <button className="icon-button" aria-label="More"><MoreHorizontal size={21}/></button>
                  </div>
                  <p className="post-text">{post.text}</p>
                  <div className="post-stats">
                    <span>{post.likes.toLocaleString()} ♥</span>
                    <span>{post.comments} {t[10]}</span>
                  </div>
                  <div className="post-actions">
                    <button className={post.liked ? "liked" : ""} onClick={() => togglePost(post.id, "liked")}>
                      <Heart size={19} fill={post.liked ? "currentColor" : "none"}/>{t[9]}
                    </button>
                    <button onClick={() => setActive("messages")}><MessageCircle size={19}/>{t[10]}</button>
                    <button onClick={() => GenShare(post.text)}><Send size={19}/>{t[11]}</button>
                    <button className={post.saved ? "saved" : ""} onClick={() => togglePost(post.id, "saved")} aria-label="Save">
                      <Bookmark size={19} fill={post.saved ? "currentColor" : "none"}/>
                    </button>
                  </div>
                </article>
              ))}
              {posts.length === 0 && <div className="empty-state">ابدأ أول منشور في مجتمع LIVORA.</div>}
            </section>
          ) : (
            <section className="empty-state">
              <div className="empty-icon"><Sparkles size={26}/></div>
              <h3>{nav.find(item => item.id === active)?.label}</h3>
              <p>{lang === "ar" ? "هذه الصفحة قيد التطوير. سنضيف وظائفها الحقيقية في المراحل القادمة." : "This section is being developed. Its full features will arrive in a later stage."}</p>
            </section>
          )}
        </main>

        <aside className="right-rail">
          <div className="rail-card">
            <div className="rail-icon"><Sparkles size={20}/></div>
            <strong>LIVORA</strong>
            <p>{lang === "ar" ? "مجتمع عالمي. أفكار بلا حدود." : "A global community. Ideas without limits."}</p>
          </div>
          <div className="rail-card">
            <strong>{lang === "ar" ? "عن LIVORA" : "About LIVORA"}</strong>
            <p>Social · Community · Pi Network</p>
          </div>
        </aside>
      </div>

      <nav className="mobile-nav">
        {nav.map(item => (
          <button key={item.id} className={active === item.id ? "mobile-selected" : ""}
            onClick={() => setActive(item.id)}>
            <item.icon size={21}/><small>{item.label}</small>
          </button>
        ))}
      </nav>

      {showCreate && (
        <div className="modal-backdrop" onClick={() => setShowCreate(false)}>
          <section className="create-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{t[5]}</h3>
              <button className="icon-button" onClick={() => setShowCreate(false)}><X size={20}/></button>
            </div>
            <textarea value={draft} onChange={e => setDraft(e.target.value)}
              placeholder={t[7]} autoFocus/>
            <div className="modal-footer">
              <span><Image size={19}/> LIVORA</span>
              <button className="primary-button" disabled={!draft.trim()} onClick={publish}>{t[8]}</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function GenShare(text: string) {
  if (navigator.share) {
    navigator.share({ text }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(text);
  }
}
