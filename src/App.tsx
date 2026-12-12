
import { useMemo, useState } from "react";
import {
  Bell, Compass, House, MessageCircle, Plus, Search,
  Heart, Send, Image, Video, UserRound, X, Globe,
  MoreHorizontal, Sparkles, Bookmark
} from "lucide-react";

type Lang = "ar" | "en" | "es" | "fr" | "zh" | "ja" | "pt" | "ko" | "tr";
type Tab = "home" | "explore" | "messages" | "notifications" | "profile";

const languages: Record<Lang, string> = {
  ar: "العربية", en: "English", es: "Español",
  fr: "Français", zh: "简体中文", ja: "日本語",
  pt: "Português", ko: "한국어", tr: "Türkçe"
};

const words: Record<Lang, Record<string, string>> = {
  ar: {
    home:"الرئيسية", explore:"استكشاف", messages:"الرسائل",
    notifications:"الإشعارات", profile:"ملفي الشخصي",
    welcome:"عالمك، مجتمعك، مساحتك.",
    intro:"تواصل وشارك لحظاتك مع العالم.",
    create:"إنشاء منشور", placeholder:"بماذا تفكر اليوم؟",
    publish:"نشر", cancel:"إلغاء", likes:"إعجاب",
    comment:"تعليق", share:"مشاركة", search:"ابحث في LIVORA",
    feed:"آخر المنشورات", empty:"لا توجد منشورات بعد.",
    start:"كن أول من يشارك شيئاً مع المجتمع.",
    saved:"حفظ", all:"الكل", trending:"الأكثر تفاعلاً",
    back:"الرئيسية", commentPlaceholder:"اكتب تعليقاً...",
    send:"إرسال", posted:"تم نشر منشورك بنجاح!"
  },
  en: {
    home:"Home", explore:"Explore", messages:"Messages",
    notifications:"Notifications", profile:"My Profile",
    welcome:"Your world. Your community.",
    intro:"Connect and share your moments with the world.",
    create:"Create post", placeholder:"What are you thinking?",
    publish:"Publish", cancel:"Cancel", likes:"Like",
    comment:"Comment", share:"Share", search:"Search LIVORA",
    feed:"Latest posts", empty:"No posts yet.",
    start:"Be the first to share with the community.",
    saved:"Save", all:"All", trending:"Trending",
    back:"Home", commentPlaceholder:"Write a comment...",
    send:"Send", posted:"Your post was published!"
  },
  es: {
    home:"Inicio", explore:"Explorar", messages:"Mensajes",
    notifications:"Notificaciones", profile:"Mi perfil",
    welcome:"Tu mundo. Tu comunidad.",
    intro:"Conecta y comparte tus momentos.",
    create:"Crear publicación", placeholder:"¿Qué estás pensando?",
    publish:"Publicar", cancel:"Cancelar", likes:"Me gusta",
    comment:"Comentar", share:"Compartir", search:"Buscar en LIVORA",
    feed:"Últimas publicaciones", empty:"Aún no hay publicaciones.",
    start:"Sé el primero en compartir.", saved:"Guardar",
    all:"Todo", trending:"Tendencias", back:"Inicio",
    commentPlaceholder:"Escribe un comentario...", send:"Enviar",
    posted:"¡Publicación creada!"
  },
  fr: {
    home:"Accueil", explore:"Explorer", messages:"Messages",
    notifications:"Notifications", profile:"Mon profil",
    welcome:"Votre monde. Votre communauté.",
    intro:"Connectez-vous et partagez vos moments.",
    create:"Créer un post", placeholder:"À quoi pensez-vous ?",
    publish:"Publier", cancel:"Annuler", likes:"J'aime",
    comment:"Commenter", share:"Partager", search:"Rechercher LIVORA",
    feed:"Publications récentes", empty:"Aucune publication.",
    start:"Soyez le premier à partager.", saved:"Enregistrer",
    all:"Tout", trending:"Tendances", back:"Accueil",
    commentPlaceholder:"Écrire un commentaire...", send:"Envoyer",
    posted:"Publication créée !"
  },
  zh: {
    home:"首页", explore:"发现", messages:"消息",
    notifications:"通知", profile:"我的资料",
    welcome:"你的世界，你的社区。",
    intro:"与世界联系，分享你的生活。",
    create:"创建帖子", placeholder:"你在想什么？",
    publish:"发布", cancel:"取消", likes:"点赞",
    comment:"评论", share:"分享", search:"搜索 LIVORA",
    feed:"最新帖子", empty:"暂无帖子。",
    start:"成为第一个分享的人。", saved:"收藏",
    all:"全部", trending:"热门", back:"首页",
    commentPlaceholder:"写评论...", send:"发送",
    posted:"发布成功！"
  },
  ja: {
    home:"ホーム", explore:"探す", messages:"メッセージ",
    notifications:"通知", profile:"プロフィール",
    welcome:"あなたの世界、あなたのコミュニティ。",
    intro:"世界とつながり、瞬間を共有しましょう。",
    create:"投稿を作成", placeholder:"今何を考えていますか？",
    publish:"投稿", cancel:"キャンセル", likes:"いいね",
    comment:"コメント", share:"共有", search:"検索",
    feed:"最新の投稿", empty:"投稿はまだありません。",
    start:"最初に投稿しましょう。", saved:"保存",
    all:"すべて", trending:"人気", back:"ホーム",
    commentPlaceholder:"コメントを書く...", send:"送信",
    posted:"投稿しました！"
  },
  pt: {
    home:"Início", explore:"Explorar", messages:"Mensagens",
    notifications:"Notificações", profile:"Meu perfil",
    welcome:"Seu mundo. Sua comunidade.",
    intro:"Conecte-se e compartilhe seus momentos.",
    create:"Criar publicação", placeholder:"No que você está pensando?",
    publish:"Publicar", cancel:"Cancelar", likes:"Curtir",
    comment:"Comentar", share:"Compartilhar", search:"Pesquisar LIVORA",
    feed:"Publicações recentes", empty:"Nenhuma publicação.",
    start:"Seja o primeiro a compartilhar.", saved:"Salvar",
    all:"Todos", trending:"Em alta", back:"Início",
    commentPlaceholder:"Escreva um comentário...", send:"Enviar",
    posted:"Publicação criada!"
  },
  ko: {
    home:"홈", explore:"탐색", messages:"메시지",
    notifications:"알림", profile:"내 프로필",
    welcome:"당신의 세계, 당신의 커뮤니티.",
    intro:"세상과 연결하고 순간을 공유하세요.",
    create:"게시물 만들기", placeholder:"무슨 생각을 하고 있나요?",
    publish:"게시", cancel:"취소", likes:"좋아요",
    comment:"댓글", share:"공유", search:"LIVORA 검색",
    feed:"최신 게시물", empty:"게시물이 없습니다.",
    start:"첫 번째 게시물을 공유하세요.", saved:"저장",
    all:"전체", trending:"인기", back:"홈",
    commentPlaceholder:"댓글 작성...", send:"보내기",
    posted:"게시물이 등록되었습니다!"
  },
  tr: {
    home:"Ana Sayfa", explore:"Keşfet", messages:"Mesajlar",
    notifications:"Bildirimler", profile:"Profilim",
    welcome:"Dünyan. Topluluğun.",
    intro:"Dünyayla bağlantı kur ve anlarını paylaş.",
    create:"Gönderi oluştur", placeholder:"Ne düşünüyorsun?",
    publish:"Yayınla", cancel:"İptal", likes:"Beğen",
    comment:"Yorum", share:"Paylaş", search:"LIVORA'da ara",
    feed:"Son gönderiler", empty:"Henüz gönderi yok.",
    start:"İlk paylaşımı sen yap.", saved:"Kaydet",
    all:"Tümü", trending:"Trendler", back:"Ana Sayfa",
    commentPlaceholder:"Yorum yaz...", send:"Gönder",
    posted:"Gönderin yayınlandı!"
  }
};

type Post = {
  id: number;
  author: string;
  handle: string;
  text: string;
  time: string;
  likes: number;
  liked: boolean;
  comments: string[];
};

const initialPosts: Post[] = [
  {
    id: 1,
    author: "LIVORA Community",
    handle: "@livora",
    text: "أهلاً بكم في مجتمع LIVORA 💚 مساحة جديدة للتواصل والإبداع ومشاركة الأفكار مع العالم.",
    time: "الآن",
    likes: 24,
    liked: false,
    comments: ["أهلاً LIVORA 💚"]
  },
  {
    id: 2,
    author: "LIVORA Team",
    handle: "@livora_team",
    text: "رحلتنا تبدأ هنا. نبني مجتمعاً يجمع الأشخاص والأفكار والثقافات في مكان واحد. 🌍",
    time: "منذ قليل",
    likes: 18,
    liked: false,
    comments: []
  }
];

export default function App() {
  const [lang, setLang] = useState<Lang>("ar");
  const [active, setActive] = useState<Tab>("home");
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [draft, setDraft] = useState("");
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [commentDraft, setCommentDraft] = useState<Record<number,string>>({});
  const [openComments, setOpenComments] = useState<number[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const [toast, setToast] = useState("");
  
  const t = words[lang];
  const rtl = lang === "ar";

  const nav: {id:Tab; label:string; icon:typeof House}[] = [
    {id:"home",label:t.home,icon:House},
    {id:"explore",label:t.explore,icon:Compass},
    {id:"messages",label:t.messages,icon:MessageCircle},
    {id:"notifications",label:t.notifications,icon:Bell},
    {id:"profile",label:t.profile,icon:UserRound}
  ];

  const visiblePosts = useMemo(() => {
    if (active === "explore" && search.trim()) {
      return posts.filter(p =>
        (p.text + p.author + p.handle).toLowerCase().includes(search.toLowerCase())
      );
    }
    return posts;
  }, [posts, active, search]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2500);
  }

  function publish() {
    if (!draft.trim()) return;
    const post: Post = {
      id: Date.now(),
      author: "Pioneer",
      handle: "@you",
      text: draft.trim(),
      time: "الآن",
      likes: 0,
      liked: false,
      comments: []
    };
    setPosts(current => [post, ...current]);
    setDraft("");
    setCreating(false);
    setActive("home");
    notify(t.posted);
  }

  function toggleLike(id: number) {
    setPosts(current => current.map(p =>
      p.id === id ? {
        ...p,
        liked: !p.liked,
        likes: p.likes + (p.liked ? -1 : 1)
      } : p
    ));
  }

  function addComment(id: number) {
    const value = (commentDraft[id] || "").trim();
    if (!value) return;
    setPosts(current => current.map(p =>
      p.id === id ? {...p, comments:[...p.comments,value]} : p
    ));
    setCommentDraft(current => ({...current,[id]:""}));
  }

  function toggleComments(id: number) {
    setOpenComments(current =>
      current.includes(id) ? current.filter(x => x !== id) : [...current,id]
    );
  }

  function toggleSaved(id: number) {
    setSaved(current =>
      current.includes(id) ? current.filter(x => x !== id) : [...current,id]
    );
  }

  return (
    <div className="app" dir={rtl ? "rtl" : "ltr"} lang={lang}>
      <header className="topbar">
        <button className="brand" onClick={() => setActive("home")}>
          <span className="brand-mark">L</span>
          <span><strong>LIVORA</strong><small>Social • Community • Pi Network</small></span>
        </button>

        <div className="top-actions">
          <label className="language-picker">
            <Globe size={17}/>
            <select value={lang} onChange={e => setLang(e.target.value as Lang)}>
              {(Object.keys(languages) as Lang[]).map(key =>
                <option key={key} value={key}>{languages[key]}</option>
              )}
            </select>
          </label>
          <button className="icon-button" onClick={() => setActive("notifications")} aria-label={t.notifications}>
            <Bell size={19}/>
          </button>
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <div className="sidebar-label">LIVORA COMMUNITY</div>
          {nav.map(({id,label,icon:Icon}) => (
            <button key={id} className={`nav-item ${active===id?"selected":""}`} onClick={() => setActive(id)}>
              <Icon size={19}/><span>{label}</span>
            </button>
          ))}
          <button className="sidebar-create" onClick={() => setCreating(true)}>
            <Plus size={19}/>{t.create}
          </button>
          <div className="sidebar-bottom"><Sparkles size={17}/> LIVORA <span className="beta">BETA</span></div>
        </aside>

        <main className="main-content">
          {active === "home" && (
            <>
              <section className="welcome-card">
                <div className="welcome-copy">
                  <span className="eyebrow"><Sparkles size={14}/> LIVORA COMMUNITY</span>
                  <h1>{t.welcome}</h1>
                  <p>{t.intro}</p>
                </div>
                <div className="orb">L</div>
              </section>
              <div className="feed-heading">
                <div><h2>{t.feed}</h2><p>{t.intro}</p></div>
                <button className="primary-button" onClick={() => setCreating(true)}>
                  <Plus size={18}/>{t.create}
                </button>
              </div>
            </>
          )}

          {active === "explore" && (
            <section className="page-heading">
              <h1>{t.explore}</h1>
              <div className="search-box">
                <Search size={18}/>
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t.search}/>
              </div>
            </section>
          )}

          {active === "messages" && (
            <section className="empty-page">
              <MessageCircle size={35}/>
              <h2>{t.messages}</h2>
              <p>سيتم تفعيل المحادثات الخاصة بعد ربط خدمة الرسائل.</p>
            </section>
          )}

          {active === "notifications" && (
            <section className="empty-page">
              <Bell size={35}/>
              <h2>{t.notifications}</h2>
              <p>ستظهر إشعارات التفاعل مع منشوراتك هنا.</p>
            </section>
          )}

          {active === "profile" && (
            <section className="profile-card">
              <div className="profile-avatar">P</div>
              <h2>Pioneer</h2>
              <p>@you</p>
              <div className="profile-stats">
                <span><strong>{posts.filter(p=>p.handle==="@you").length}</strong> منشورات</span>
                <span><strong>0</strong> متابعون</span>
                <span><strong>0</strong> يتابع</span>
              </div>
            </section>
          )}

          {creating && (
            <section className="composer">
              <div className="composer-heading">
                <h3>{t.create}</h3>
                <button className="icon-button" onClick={() => setCreating(false)}><X size={18}/></button>
              </div>
              <div className="composer-input">
                <div className="mini-avatar">P</div>
                <textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder={t.placeholder}/>
              </div>
              <div className="composer-footer">
                <span><Image size={17}/> <Video size={17}/> <small>النص متاح حالياً</small></span>
                <div>
                  <button className="secondary-button" onClick={() => setCreating(false)}>{t.cancel}</button>
                  <button className="primary-button" disabled={!draft.trim()} onClick={publish}>{t.publish}</button>
                </div>
              </div>
            </section>
          )}

          {(active === "home" || active === "explore") && (
            <section className="feed">
              {visiblePosts.length === 0 ? (
                <div className="empty-state">
                  <Search size={30}/>
                  <h3>{t.empty}</h3>
                  <p>{t.start}</p>
                </div>
              ) : visiblePosts.map(post => (
                <article className="post-card" key={post.id}>
                  <div className="post-header">
                    <div className="post-avatar">{post.author.charAt(0)}</div>
                    <div className="post-author">
                      <strong>{post.author}</strong>
                      <span>{post.handle} · {post.time}</span>
                    </div>
                    <button className="more-button" aria-label="More"><MoreHorizontal size={21}/></button>
                  </div>
                  <p className="post-text">{post.text}</p>
                  <div className="post-meta">
                    <span><Heart size={15}/>{post.likes}</span>
                    <span>{post.comments.length} {t.comment}</span>
                  </div>
                  <div className="post-actions">
                    <button className={post.liked?"liked":""} onClick={()=>toggleLike(post.id)}>
                      <Heart size={19} fill={post.liked?"currentColor":"none"}/>{t.likes}
                    </button>
                    <button onClick={()=>toggleComments(post.id)}>
                      <MessageCircle size={19}/>{t.comment}
                    </button>
                    <button onClick={()=>notify(t.share)}>
                      <Send size={18}/>{t.share}
                    </button>
                    <button className={saved.includes(post.id)?"liked":""} onClick={()=>toggleSaved(post.id)} aria-label={t.saved}>
                      <Bookmark size={18} fill={saved.includes(post.id)?"currentColor":"none"}/>
                    </button>
                  </div>
                  {openComments.includes(post.id) && (
                    <div className="comments-area">
                      {post.comments.map((comment,index)=>(
                        <div className="comment-item" key={index}>
                          <span className="mini-avatar">P</span><p>{comment}</p>
                        </div>
                      ))}
                      <div className="comment-form">
                        <input
                          value={commentDraft[post.id] || ""}
                          onChange={e=>setCommentDraft(current=>({...current,[post.id]:e.target.value}))}
                          placeholder={t.commentPlaceholder}
                        />
                        <button onClick={()=>addComment(post.id)}><Send size={17}/></button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </section>
          )}
        </main>

        <aside className="right-rail">
          <div className="search-box" onClick={()=>setActive("explore")}>
            <Search size={17}/><span>{t.search}</span>
          </div>
          <div className="rail-card">
            <div className="rail-icon"><Sparkles size={20}/></div>
            <strong>LIVORA</strong>
            <p>{t.intro}</p>
          </div>
          <div className="rail-card">
            <strong>Pi Network</strong>
            <p>مجتمع عالمي يجمع الرواد والأفكار.</p>
          </div>
        </aside>
      </div>

      <nav className="mobile-nav">
        {nav.map(({id,label,icon:Icon})=>(
          <button key={id} className={active===id?"mobile-selected":""} onClick={()=>setActive(id)}>
            <Icon size={20}/><small>{label}</small>
          </button>
        ))}
      </nav>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
