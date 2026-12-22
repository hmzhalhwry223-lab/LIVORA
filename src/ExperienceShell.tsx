import React, { Component, useEffect, useState } from "react";
import "./experience-shell.css";

type Copy = { offline: string; errorTitle: string; errorBody: string; reload: string };

const messages: Record<string, Copy> = {
  ar: { offline: "الاتصال بالإنترنت غير متاح. بعض الميزات متوقفة مؤقتاً.", errorTitle: "حدث خطأ غير متوقع", errorBody: "تعذر عرض الصفحة بشكل صحيح. أعد تحميل التطبيق للمتابعة.", reload: "إعادة تحميل التطبيق" },
  en: { offline: "You're offline. Some features are temporarily unavailable.", errorTitle: "Something went wrong", errorBody: "This page couldn't be displayed. Reload the app to continue.", reload: "Reload app" },
  es: { offline: "Sin conexión. Algunas funciones no están disponibles temporalmente.", errorTitle: "Algo salió mal", errorBody: "No se pudo mostrar esta página. Recarga la aplicación para continuar.", reload: "Recargar aplicación" },
  fr: { offline: "Vous êtes hors ligne. Certaines fonctions sont temporairement indisponibles.", errorTitle: "Une erreur s’est produite", errorBody: "Cette page n’a pas pu s’afficher. Rechargez l’application pour continuer.", reload: "Recharger l’application" },
  zh: { offline: "当前处于离线状态，部分功能暂时不可用。", errorTitle: "出现了问题", errorBody: "页面无法正常显示，请重新加载应用。", reload: "重新加载应用" },
  ja: { offline: "オフラインです。一部の機能は一時的に利用できません。", errorTitle: "問題が発生しました", errorBody: "ページを表示できませんでした。アプリを再読み込みしてください。", reload: "アプリを再読み込み" },
  pt: { offline: "Você está offline. Alguns recursos estão temporariamente indisponíveis.", errorTitle: "Algo deu errado", errorBody: "Não foi possível exibir esta página. Recarregue o aplicativo para continuar.", reload: "Recarregar aplicativo" },
  ko: { offline: "오프라인 상태입니다. 일부 기능을 일시적으로 사용할 수 없습니다.", errorTitle: "문제가 발생했습니다", errorBody: "페이지를 표시할 수 없습니다. 앱을 다시 불러와 주세요.", reload: "앱 다시 불러오기" },
  tr: { offline: "Çevrimdışısınız. Bazı özellikler geçici olarak kullanılamıyor.", errorTitle: "Bir sorun oluştu", errorBody: "Bu sayfa görüntülenemedi. Devam etmek için uygulamayı yenileyin.", reload: "Uygulamayı yenile" },
};

function getCopy(): Copy {
  const language = typeof navigator === "undefined" ? "en" : (navigator.language || "en").split("-")[0].toLowerCase();
  return messages[language] || messages.en;
}

class AppErrorBoundary extends Component<React.PropsWithChildren, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Local diagnostics only: no user data or private content is sent to a third party.
    console.error("LIVORA interface error:", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    const copy = getCopy();
    return (
      <main className="livora-error-screen" role="alert" dir="auto">
        <div className="livora-error-mark" aria-hidden="true">L</div>
        <h1>{copy.errorTitle}</h1>
        <p>{copy.errorBody}</p>
        <button type="button" onClick={() => window.location.reload()}>{copy.reload}</button>
      </main>
    );
  }
}

function NetworkStatus() {
  const [online, setOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (online) return null;
  return <div className="livora-offline-banner" role="status" aria-live="polite" dir="auto">{getCopy().offline}</div>;
}

export function ExperienceShell({ children }: React.PropsWithChildren) {
  return (
    <AppErrorBoundary>
      <NetworkStatus />
      {children}
    </AppErrorBoundary>
  );
}
