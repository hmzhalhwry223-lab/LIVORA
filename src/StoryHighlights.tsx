import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./lib/supabase";
import "./story-highlights.css";
import { Plus, X, Play, Trash2, ImagePlus } from "lucide-react";

type StorySource = {
  id: string; user_id: string; media_url: string; audio_url?: string | null;
  media_type: "image" | "video"; caption: string | null; created_at: string;
  expires_at: string; username: string; display_name: string | null; avatar_url: string | null;
  mute_original_audio?: boolean;
};
type HighlightItem = {
  id: string; story_id: string; media_path: string; audio_path: string | null; cover_path: string | null;
  media_type: "image" | "video"; caption: string | null; created_at: string;
  mute_original_audio: boolean;
};
type Highlight = { id: string; title: string; cover_story_id: string | null; position: number; items: HighlightItem[] };
type Props = { ownerId: string; viewerId: string; stories: StorySource[]; isOwner: boolean; language: string; translate: (arabic: string, english: string) => string };

function storagePath(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const pathname = /^https?:\/\//i.test(value) ? new URL(value).pathname : value.split(/[?#]/, 1)[0];
    const marker = "/livora-post-media/";
    const index = pathname.indexOf(marker);
    const raw = index >= 0 ? pathname.slice(index + marker.length) : pathname.replace(/^\/+/, "");
    return raw ? decodeURIComponent(raw) : null;
  } catch { return null; }
}

async function makeVideoCover(url: string): Promise<Blob> {
  const video = document.createElement("video");
  video.crossOrigin = "anonymous";
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error("Video cover timed out")), 12000);
      video.onloadeddata = () => { window.clearTimeout(timer); resolve(); };
      video.onerror = () => { window.clearTimeout(timer); reject(new Error("Could not decode story video")); };
      video.load();
    });
    if (video.duration > 0.5) {
      await new Promise<void>((resolve) => {
        const target = Math.min(0.5, video.duration / 3);
        const timer = window.setTimeout(resolve, 2500);
        video.onseeked = () => { window.clearTimeout(timer); resolve(); };
        try { video.currentTime = target; } catch { window.clearTimeout(timer); resolve(); }
      });
    }
    const width = Math.min(480, video.videoWidth || 480);
    const height = Math.max(1, Math.round(width * (video.videoHeight || 854) / (video.videoWidth || 480)));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context || !video.videoWidth || !video.videoHeight) throw new Error("Story video has no decoded frame");
    context.drawImage(video, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Could not encode story cover")), "image/webp", 0.82));
  } finally {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
}

export default function StoryHighlights({ ownerId, viewerId, stories, isOwner, language, translate }: Props) {
  const ar = language === "ar";
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [loading, setLoading] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [activeHighlight, setActiveHighlight] = useState<Highlight | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [videoProgress, setVideoProgress] = useState(0);
  const pointerStart = useRef<{x:number;y:number}|null>(null);
  const longPressTimer = useRef<number | null>(null);
  const longPressTriggered = useRef(false);
  const activeVideoRef = useRef<HTMLVideoElement | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [mediaUrls, setMediaUrls] = useState<Record<string, string>>({});
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});
  const availableStories = useMemo(() => stories.filter(s => s.user_id === ownerId), [stories, ownerId]);
  const t = (a: string, e: string) => translate(a, e);

  const load = useCallback(async () => {
    if (!ownerId) { setHighlights([]); return; }
    setLoading(true);
    const { data, error } = await supabase.from("story_highlights")
      .select("id,title,cover_story_id,position,created_at,story_highlight_items(id,story_id,media_path,audio_path,cover_path,media_type,caption,mute_original_audio,created_at,position)")
      .eq("user_id", ownerId).order("position", { ascending: true });
    if (error) { console.error("Could not load story highlights:", error); setHighlights([]); }
    else {
      const normalized: Highlight[] = (data || []).map((row: any) => ({
        id: row.id, title: row.title, cover_story_id: row.cover_story_id, position: row.position || 0,
        items: [...(row.story_highlight_items || [])].sort((a: any,b: any) => a.position-b.position)
      }));
      setHighlights(normalized);
      const coverItems = normalized.map(h => h.items.find(item => item.story_id === h.cover_story_id) || h.items[0]).filter((item): item is HighlightItem => !!item);
      const videoCovers = coverItems.filter(item => item.media_type === "video" && !item.cover_path);
      if (videoCovers.length) {
        const { data: sourceUrls } = await supabase.storage.from("livora-post-media").createSignedUrls(videoCovers.map(item => item.media_path), 3600);
        for (const item of videoCovers) {
          const source = (sourceUrls || []).find(entry => entry.path === item.media_path)?.signedUrl;
          if (!source) continue;
          try {
            const coverBlob = await makeVideoCover(source);
            const coverPath = ownerId + "/highlights/covers/" + item.story_id + ".webp";
            const { error: uploadError } = await supabase.storage.from("livora-post-media").upload(coverPath, coverBlob, { contentType: "image/webp", upsert: true, cacheControl: "31536000" });
            if (uploadError) throw uploadError;
            const { error: updateError } = await supabase.from("story_highlight_items").update({ cover_path: coverPath }).eq("id", item.id);
            if (updateError) throw updateError;
            item.cover_path = coverPath;
          } catch (coverError) { console.warn("Could not generate a story highlight video cover:", coverError); }
        }
      }
      const coverPaths = coverItems.map(item => item.media_type === "video" ? item.cover_path : item.media_path).filter((path): path is string => !!path);
      if (coverPaths.length) {
        const { data: signedCovers } = await supabase.storage.from("livora-post-media").createSignedUrls([...new Set(coverPaths)], 3600);
        const coverMap = Object.fromEntries((signedCovers || []).filter(x => x.path && x.signedUrl).map(x => [x.path!, x.signedUrl!]));
        setCoverUrls(Object.fromEntries(normalized.map(h => {
          const item = h.items.find(x => x.story_id === h.cover_story_id) || h.items[0];
          const path = item ? (item.media_type === "video" ? item.cover_path : item.media_path) : null;
          return [h.id, path ? coverMap[path] || "" : ""];
        })));
      } else setCoverUrls({});
    }
    setLoading(false);
  }, [ownerId]);

  useEffect(() => { void load(); }, [load]);

  const openEditor = (highlight?: Highlight) => {
    setEditingId(highlight?.id || null);
    setTitle(highlight?.title || "");
    setSelectedIds([]);
    setEditorOpen(true);
  };

  const save = async () => {
    if (!isOwner || !viewerId || saving) return;
    const cleanTitle = title.trim().slice(0, 24);
    if (!cleanTitle) return;
    setSaving(true);
    try {
      let highlightId = editingId;
      if (highlightId) {
        const { error } = await supabase.from("story_highlights").update({ title: cleanTitle }).eq("id", highlightId).eq("user_id", viewerId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("story_highlights").insert({ user_id: viewerId, title: cleanTitle, position: highlights.length }).select("id").single();
        if (error || !data) throw error || new Error("Could not create highlight");
        highlightId = data.id;
      }
      if (selectedIds.length && highlightId) {
        const selected = availableStories.filter(s => selectedIds.includes(s.id));
        const { data: existing } = await supabase.from("story_highlight_items").select("story_id").eq("highlight_id", highlightId);
        const existingIds = new Set((existing || []).map((x: any) => x.story_id));
        const newItems = selected.filter(s => !existingIds.has(s.id)).map((s, index) => ({
          highlight_id: highlightId, story_id: s.id,
          media_path: storagePath(s.media_url), audio_path: storagePath(s.audio_url),
          media_type: s.media_type, caption: s.caption, mute_original_audio: !!s.mute_original_audio, created_at: s.created_at, position: (existing?.length || 0) + index
        })).filter(item => !!item.media_path);
        if (newItems.length) {
          const { error } = await supabase.from("story_highlight_items").insert(newItems);
          if (error) throw error;
        }
        const { data: currentHighlight, error: currentHighlightError } = await supabase.from("story_highlights").select("cover_story_id").eq("id", highlightId).maybeSingle();
        if (currentHighlightError) throw currentHighlightError;
        if (!currentHighlight?.cover_story_id && selected[0]) {
          const { error } = await supabase.from("story_highlights").update({ cover_story_id: selected[0].id }).eq("id", highlightId);
          if (error) throw error;
        }
      }
      setEditorOpen(false);
      await load();
    } catch (error) {
      console.error("Story highlight save failed:", error);
      window.alert(t("تعذر حفظ أبرز القصص. حاول مرة أخرى.", "Could not save this highlight. Please try again."));
    } finally { setSaving(false); }
  };

  const removeHighlight = async (highlight: Highlight) => {
    if (!isOwner || !window.confirm(t("هل تريد حذف هذه المجموعة؟", "Delete this highlight?"))) return;
    const { error } = await supabase.from("story_highlights").delete().eq("id", highlight.id).eq("user_id", viewerId);
    if (error) { console.error(error); window.alert(t("تعذر حذف المجموعة.", "Could not delete highlight.")); return; }
    setActiveHighlight(null);
    await load();
  };

  const openHighlight = async (highlight: Highlight) => {
    const paths = highlight.items.flatMap(item => [item.media_path, item.audio_path].filter((p): p is string => !!p));
    const all = [...new Set(paths)];
    const { data, error } = all.length ? await supabase.storage.from("livora-post-media").createSignedUrls(all, 3600) : { data: [], error: null };
    if (error) { console.error(error); window.alert(t("تعذر تحميل القصص المحفوظة.", "Could not load saved stories.")); return; }
    const signed = Object.fromEntries((data || []).filter(x => x.path && x.signedUrl).map(x => [x.path!, x.signedUrl!]));
    setMediaUrls(Object.fromEntries(highlight.items.map(item => [item.story_id, signed[item.media_path] || ""])));
    setAudioUrls(Object.fromEntries(highlight.items.map(item => [item.story_id, item.audio_path ? signed[item.audio_path] || "" : ""])));
    setActiveIndex(0);
    setActiveHighlight(highlight);
  };

  const activeItem = activeHighlight?.items[activeIndex] || null;
  const closeViewer = () => setActiveHighlight(null);
  const goNext = () => setActiveIndex(index => Math.min(index + 1, (activeHighlight?.items.length || 1) - 1));
  const goPrevious = () => setActiveIndex(index => Math.max(0, index - 1));

  useEffect(() => {
    setIsPaused(false);
    setVideoProgress(0);
  }, [activeItem?.id]);

  useEffect(() => {
    if (isPaused) {
      activeVideoRef.current?.pause();
      activeAudioRef.current?.pause();
    } else {
      if (activeVideoRef.current) void activeVideoRef.current.play().catch(() => {});
      if (activeAudioRef.current) void activeAudioRef.current.play().catch(() => {});
    }
  }, [isPaused, activeItem?.id]);

  useEffect(() => {
    if (!activeHighlight) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") { event.preventDefault(); goNext(); }
      if (event.key === "ArrowLeft") { event.preventDefault(); goPrevious(); }
      if (event.key === "Escape") closeViewer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeHighlight, activeIndex]);

  if (!ownerId) return null;
  return <section className="livora-highlights" aria-label={t("أبرز القصص", "Story highlights")}>
    <div className="livora-highlights-heading">
      <div><strong>{t("أبرز القصص", "Highlights")}</strong><small>{t("لحظاتك المميزة تبقى في ملفك الشخصي", "Your favorite moments stay on your profile")}</small></div>
      {isOwner && <button type="button" className="livora-highlight-add" onClick={() => openEditor()} aria-label={t("إنشاء مجموعة قصص", "Create highlight")}><Plus size={19}/></button>}
    </div>
    <div className="livora-highlights-row">
      {isOwner && <button type="button" className="livora-highlight-create" onClick={() => openEditor()}><span className="livora-highlight-create-circle"><Plus size={25}/></span><small>{t("جديد", "New")}</small></button>}
      {highlights.map(highlight => {
        return <div className="livora-highlight-entry" key={highlight.id}>
          <button type="button" className="livora-highlight-open" onClick={() => void openHighlight(highlight)}>
            <span className="livora-highlight-ring"><span>{coverUrls[highlight.id] ? (<img src={coverUrls[highlight.id]} alt="" loading="lazy"/>) : <ImagePlus size={23}/>}</span></span>
            <small>{highlight.title}</small>
          </button>
          {isOwner && <button type="button" className="livora-highlight-edit" onClick={() => openEditor(highlight)} aria-label={t("تعديل المجموعة", "Edit highlight")}>•••</button>}
        </div>;
      })}
      {!loading && !highlights.length && !isOwner && <p className="livora-highlights-empty">{t("لا توجد أبرز قصص حتى الآن.", "No highlights yet.")}</p>}
    </div>

    {editorOpen && <div className="livora-highlight-backdrop" role="presentation" onClick={() => setEditorOpen(false)}>
      <section className="livora-highlight-editor" role="dialog" aria-modal="true" aria-label={t("إدارة أبرز القصص", "Manage highlights")} onClick={e => e.stopPropagation()}>
        <header><div><strong>{editingId ? t("تعديل المجموعة", "Edit highlight") : t("مجموعة جديدة", "New highlight")}</strong><small>{t("اختر القصص التي تريد الاحتفاظ بها", "Choose stories to keep on your profile")}</small></div><button type="button" onClick={() => setEditorOpen(false)}><X size={20}/></button></header>
        <label className="livora-highlight-title-label">{t("اسم المجموعة", "Title")}<input value={title} maxLength={24} onChange={e => setTitle(e.target.value)} placeholder={t("مثلاً: رحلاتي", "e.g. My travels")}/></label>
        <div className="livora-highlight-picker-label">{t("قصصك المتاحة", "Available stories")}</div>
        <div className="livora-highlight-picker">
          {availableStories.map(story => <button type="button" key={story.id} className={selectedIds.includes(story.id) ? "selected" : ""} onClick={() => setSelectedIds(current => current.includes(story.id) ? current.filter(id => id !== story.id) : [...current, story.id])}>
            <span className="livora-highlight-picker-thumb">{story.media_type === "video" ? <><video src={story.media_url} muted playsInline preload="metadata"/><i><Play size={17} fill="currentColor"/></i></> : <img src={story.media_url} alt="" loading="lazy"/>}</span><small>{new Date(story.created_at).toLocaleDateString(ar ? "ar" : "en")}</small>{selectedIds.includes(story.id) && <b>✓</b>}
          </button>)}
          {!availableStories.length && <p>{t("لا توجد قصص نشطة لإضافتها حالياً. أضف قصة أولاً ثم احفظها هنا.", "No active stories to add. Publish a story first, then save it here.")}</p>}
        </div>
        <footer>{editingId && <button type="button" className="livora-highlight-delete" onClick={() => { const target = highlights.find(h => h.id === editingId); if (target) void removeHighlight(target); setEditorOpen(false); }}><Trash2 size={16}/>{t("حذف المجموعة", "Delete")}</button>}<button type="button" className="livora-highlight-save" disabled={!title.trim() || saving || (!editingId && selectedIds.length === 0)} onClick={() => void save()}>{saving ? t("جارٍ الحفظ…", "Saving…") : t("حفظ", "Save")}</button></footer>
      </section>
    </div>}

    {activeHighlight && activeItem && <div className="livora-highlight-viewer" role="dialog" aria-modal="true" aria-label={activeHighlight.title}>
      <header><button type="button" onClick={closeViewer} aria-label={t("إغلاق", "Close")}><X size={23}/></button><div><strong>{activeHighlight.title}</strong><small>{activeIndex + 1} / {activeHighlight.items.length}</small></div>{isOwner && <button type="button" onClick={() => { setActiveHighlight(null); openEditor(activeHighlight); }} aria-label={t("إضافة قصص", "Add stories")}><Plus size={22}/></button>}</header>
      <div className="livora-highlight-progress">{activeHighlight.items.map((item, index) => <span key={item.id}><i onAnimationEnd={index === activeIndex && activeItem.media_type !== "video" ? goNext : undefined} style={{width: index < activeIndex ? "100%" : index === activeIndex ? (activeItem.media_type === "video" ? `${videoProgress}%` : undefined) : "0%",animationPlayState:isPaused ? "paused" : "running"}} className={index < activeIndex ? "complete" : index === activeIndex ? (activeItem.media_type === "video" ? "video-progress" : "image-progress") : ""}/></span>)}</div>
      <main
        onPointerDown={event => {
          pointerStart.current = {x:event.clientX,y:event.clientY};
          longPressTriggered.current = false;
          if (longPressTimer.current !== null) window.clearTimeout(longPressTimer.current);
          longPressTimer.current = window.setTimeout(() => {
            longPressTriggered.current = true;
            setIsPaused(true);
          }, 350);
        }}
        onPointerUp={event => {
          if (longPressTimer.current !== null) window.clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
          if (longPressTriggered.current) {
            longPressTriggered.current = false;
            pointerStart.current = null;
            setIsPaused(false);
            return;
          }
          if (!pointerStart.current) return;
          const dx = event.clientX - pointerStart.current.x;
          const dy = event.clientY - pointerStart.current.y;
          pointerStart.current = null;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) goNext(); else goPrevious();
          } else if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && !(event.target as HTMLElement).closest("audio,button")) {
            const bounds = event.currentTarget.getBoundingClientRect();
            const target = event.target as HTMLElement;
            const isVideo = target.closest("video") !== null;
            const x = event.clientX - bounds.left;
            const y = event.clientY - bounds.top;
            if (isVideo) {
              if (y >= bounds.height - 96) return;
              if (x <= bounds.width * 0.32) goNext();
              else if (x >= bounds.width * 0.68) goPrevious();
            } else {
              if (x > bounds.width / 2) goPrevious(); else goNext();
            }
          }
        }}
        onPointerCancel={() => {
          if (longPressTimer.current !== null) window.clearTimeout(longPressTimer.current);
          longPressTimer.current = null;
          pointerStart.current = null;
          if (longPressTriggered.current) setIsPaused(false);
          longPressTriggered.current = false;
        }}
      >
        {activeItem.media_type === "video" ? <video ref={activeVideoRef} key={activeItem.id} src={mediaUrls[activeItem.story_id]} autoPlay playsInline muted={activeItem.mute_original_audio} onTimeUpdate={event => { const video = event.currentTarget; setVideoProgress(video.duration ? Math.min(100, video.currentTime / video.duration * 100) : 0); }} onLoadedMetadata={() => setVideoProgress(0)} onEnded={() => { setVideoProgress(100); goNext(); }}/> : <img src={mediaUrls[activeItem.story_id]} alt={activeItem.caption || activeHighlight.title}/>}
        {audioUrls[activeItem.story_id] && <audio ref={activeAudioRef} className="livora-highlight-audio" key={`audio-${activeItem.id}`} src={audioUrls[activeItem.story_id]} autoPlay/>}
        {activeItem.caption && <p>{activeItem.caption}</p>}
      </main>
    </div>}
  </section>;
}
