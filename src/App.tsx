
import { useState } from "react";
import {
  Bell, Compass, House, MessageCircle,
  Plus, Search, ShieldCheck, Sparkles, UserRound, Video
} from "lucide-react";

type Lang = "ar" | "en" | "es" | "fr" | "zh" | "ja" | "pt" | "ko" | "tr";

const names: Record<Lang, string> = {
  ar: "العربية", en: "English", es: "Español",
  fr: "Français", zh: "简体中文", ja: "日本語",
  pt: "Português", ko: "한국어", tr: "Türkçe"
};

const content: Record<Lang, { home: string; explore: string; messages: string; notifications: string; profile: string; welcome: string; intro: string; create: string; language: string; community: string }> = {
  ar: { home: "الرئيسية", explore: "استكشاف", messages: "الرسائل", notifications: "الإشعارات", profile: "الملف الشخصي", welcome: "مرحباً بك في LIVORA", intro: "منصة اجتماعية تجمع العالم في مساحة واحدة، وتنمو مع مجتمع Pi Network.", create: "إنشاء منشور", language: "اللغة", community: "مجتمع LIVORA" },
  en: { home: "Home", explore: "Explore", messages: "Messages", notifications: "Notifications", profile: "Profile", welcome: "Welcome to LIVORA", intro: "A social platform bringing the world together with the Pi Network community.", create: "Create post", language: "Language", community: "LIVORA Community" },
  es: { home: "Inicio", explore: "Explorar", messages: "Mensajes", notifications: "Avisos", profile: "Perfil", welcome: "Bienvenido a LIVORA", intro: "Una plataforma social que conecta al mundo.", create: "Crear publicación", language: "Idioma", community: "Comunidad LIVORA" },
  fr: { home: "Accueil", explore: "Explorer", messages: "Messages", notifications: "Notifications", profile: "Profil", welcome: "Bienvenue sur LIVORA", intro: "Une plateforme sociale qui rassemble le monde.", create: "Créer une publication", language: "Langue", community: "Communauté LIVORA" },
  zh: { home: "首页", explore: "发现", messages: "消息", notifications: "通知", profile: "个人资料", welcome: "欢迎来到 LIVORA", intro: "连接世界的社交平台。", create: "创建帖子", language: "语言", community: "LIVORA 社区" },
  ja: { home: "ホーム", explore: "探す", messages: "メッセージ", notifications: "通知", profile: "プロフィール", welcome: "LIVORAへようこそ", intro: "世界をつなぐソーシャルプラットフォーム。", create: "投稿を作成", language: "言語", community: "LIVORAコミュニティ" },
  pt: { home: "Início", explore: "Explorar", messages: "Mensagens", notifications: "Avisos", profile: "Perfil", welcome: "Bem-vindo ao LIVORA", intro: "Uma plataforma social que conecta o mundo.", create: "Criar publicação", language: "Idioma", community: "Comunidade LIVORA" },
  ko: { home: "홈", explore: "탐색", messages: "메시지", notifications: "알림", profile: "프로필", welcome: "LIVORA에 오신 것을 환영합니다", intro: "세상을 연결하는 소셜 플랫폼.", create: "게시물 만들기", language: "언어", community: "LIVORA 커뮤니티" },
  tr: { home: "Ana Sayfa", explore: "Keşfet", messages: "Mesajlar", notifications: "Bildirimler", profile: "Profil", welcome: "LIVORA'ya hoş geldiniz", intro: "Dünyayı bir araya getiren sosyal platform.", create: "Gönderi oluştur", language: "Dil", community: "LIVORA Topluluğu" }
};

export default function App() {
  const [lang, setLang] = useState<Lang>("ar");
  const [active, setActive] = useState("home");
  const t = content[lang];
  const rtl = lang === "ar";

  const nav = [
    { id: "home", label: t.home, icon: House },
    { id: "explore", label: t.explore, icon: Compass },
    { id: "messages", label: t.messages, icon: MessageCircle },
    { id: "notifications", label: t.notifications, icon: Bell },
    { id: "profile", label: t.profile, icon: UserRound }
  ];

  return (
    <div className="app" dir={rtl ? "rtl" : "ltr"} lang={lang}>
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-mark">L</span>
          <span><strong>LIVORA</strong><small>Social • Community • Pi Network</small></span>
        </a>
        <div className="top-actions">
          <label className="language-picker">
            <span>{t.language}</span>
            <select value={lang} onChange={e => setLang(e.target.value as Lang)}>
              {(Object.keys(names) as Lang[]).map(key => <option key={key} value={key}>{names[key]}</option>)}
            </select>
          </label>
          <button className="icon-button" onClick={() => setActive("notifications")} aria-label={t.notifications}><Bell size={19}/></button>
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <div className="sidebar-label">{t.community}</div>
          {nav.map(({id, label, icon: Icon}) => (
            <button key={id} className={`nav-item ${active === id ? "selected" : ""}`} onClick={() => setActive(id)}>
              <Icon size={19}/><span>{label}</span>
            </button>
          ))}
          <div className="sidebar-bottom"><ShieldCheck size={17}/><span>LIVORA</span><span className="beta">BETA</span></div>
        </aside>

        <main className="main-content">
          <section className="welcome-card">
            <div className="welcome-copy">
              <span className="eyebrow"><Sparkles size={14}/> {t.community}</span>
              <h1>{t.welcome}</h1>
              <p>{t.intro}</p>
            </div>
            <div className="orb">L</div>
          </section>

          <section className="feed-heading">
            <div>
              <h2>{active === "home" ? t.home : nav.find(item => item.id === active)?.label || t.home}</h2>
              <p>مساحتك للتواصل والإبداع والمشاركة.</p>
            </div>
            <button className="primary-button" onClick={() => setActive("create")}><Plus size={18}/>{t.create}</button>
          </section>

          <section className="empty-state">
            <div className="empty-icon"><Video size={27}/></div>
            <h3>قريباً على LIVORA</h3>
            <p>نعمل على تجهيز تجربتك الاجتماعية. ستظهر الميزات بعد تطويرها واختبارها.</p>
          </section>
        </main>

        <aside className="right-rail">
          <div className="search-box"><Search size={17}/><span>{t.explore}</span></div>
          <div className="rail-card">
            <div className="rail-icon"><ShieldCheck size={19}/></div>
            <strong>LIVORA</strong>
            <p>{t.intro}</p>
          </div>
        </aside>
      </div>

      <nav className="mobile-nav">
        {nav.map(({id, label, icon: Icon}) => (
          <button key={id} className={active === id ? "mobile-selected" : ""} onClick={() => setActive(id)}>
            <Icon size={20}/><small>{label}</small>
          </button>
        ))}
      </nav>
    </div>
  );
}
