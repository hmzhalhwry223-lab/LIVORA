import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, PhoneOff, Plus, RadioTower, Users, RefreshCw, Headphones } from "lucide-react";
import { Room, RoomEvent, Track } from "livekit-client";
import { supabase } from "./lib/supabase";

type VoiceRoomItem = {
  id: string;
  room_name: string;
  title: string;
  host_id: string;
  status: string;
  created_at: string;
  host?: { id: string; username: string; display_name: string | null; avatar_url: string | null } | null;
};

type VoiceRoomsProps = { isArabic: boolean };

export default function VoiceRooms({ isArabic }: VoiceRoomsProps) {
  const [rooms, setRooms] = useState<VoiceRoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [activeRoom, setActiveRoom] = useState<VoiceRoomItem | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [connected, setConnected] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [participantCount, setParticipantCount] = useState(1);
  const [activeSpeakerIds, setActiveSpeakerIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const roomRef = useRef<Room | null>(null);
  const remoteAudioElementsRef = useRef<Set<HTMLAudioElement>>(new Set());

  const t = (ar: string, en: string) => isArabic ? ar : en;

  const loadRooms = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data, error: invokeError } = await supabase.functions.invoke("voice-rooms", { body: { action: "list" } });
    if (invokeError || data?.error) setError(data?.error || invokeError?.message || t("تعذر تحميل الغرف.", "Could not load rooms."));
    else setRooms(Array.isArray(data?.rooms) ? data.rooms : []);
    setLoading(false);
  }, [isArabic]);

  useEffect(() => { void loadRooms(); }, [loadRooms]);

  const connectToRoom = async (roomData: any, host: boolean) => {
    const room = new Room({ adaptiveStream: true, dynacast: true });
    roomRef.current = room;

    // The core LiveKit client does not render subscribed audio automatically.
    // Attach every remote audio track to a real audio element so mobile browsers
    // can play it, and keep the elements for autoplay retry from a user gesture.
    const removeRemoteAudio = () => {
      for (const audio of remoteAudioElementsRef.current) {
        audio.pause();
        audio.srcObject = null;
        audio.remove();
      }
      remoteAudioElementsRef.current.clear();
    };

    room.on(RoomEvent.TrackSubscribed, (track) => {
      if (track.kind !== Track.Kind.Audio) return;
      const element = track.attach();
      if (!(element instanceof HTMLAudioElement)) return;
      element.autoplay = true;
      element.muted = false;
      element.volume = 1;
      element.setAttribute("data-livora-voice-audio", "true");
      element.style.display = "none";
      document.body.appendChild(element);
      remoteAudioElementsRef.current.add(element);
      void element.play().catch((playError) => {
        console.warn("LIVORA remote audio autoplay was blocked:", playError);
        setError(t(
          "تم الاتصال، لكن المتصفح منع تشغيل الصوت تلقائياً. اضغط زر الميكروفون مرة أخرى لتفعيل الصوت.",
          "Connected, but the browser blocked audio autoplay. Tap the microphone button again to enable audio."
        ));
      });
    });

    room.on(RoomEvent.TrackUnsubscribed, (track) => {
      for (const element of track.detach()) {
        if (element instanceof HTMLAudioElement) remoteAudioElementsRef.current.delete(element);
        element.remove();
      }
    });

    room.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
      setActiveSpeakerIds(speakers.map((speaker) => speaker.identity));
    });
    room.on(RoomEvent.ParticipantConnected, () => setParticipantCount(room.remoteParticipants.size + 1));
    room.on(RoomEvent.ParticipantDisconnected, () => setParticipantCount(room.remoteParticipants.size + 1));
    room.on(RoomEvent.Disconnected, () => {
      removeRemoteAudio();
      setConnected(false);
      setMicEnabled(false);
      setParticipantCount(1);
      roomRef.current = null;
      setActiveRoom(null);
      setIsHost(false);
    });

    await room.connect(roomData.serverUrl, roomData.token, { autoSubscribe: true });
    await room.localParticipant.setMicrophoneEnabled(false);
    setActiveRoom(roomData.room);
    setIsHost(host);
    setConnected(true);
    setMicEnabled(false);
    setParticipantCount(room.remoteParticipants.size + 1);
    setActiveSpeakerIds([]);
  };

  const createRoom = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle || creating) return;
    setCreating(true);
    setError("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("voice-rooms", { body: { action: "create", title: cleanTitle } });
      if (invokeError || data?.error) throw new Error(data?.error || invokeError?.message || "Could not create room.");
      setTitle("");
      await connectToRoom(data, true);
      await loadRooms();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("تعذر إنشاء الغرفة.", "Could not create room."));
    } finally { setCreating(false); }
  };

  const joinRoom = async (room: VoiceRoomItem) => {
    if (joiningId) return;
    setJoiningId(room.id);
    setError("");
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("voice-rooms", { body: { action: "join", roomId: room.id } });
      if (invokeError || data?.error) throw new Error(data?.error || invokeError?.message || "Could not join room.");
      await connectToRoom(data, !!data.isHost);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("تعذر دخول الغرفة.", "Could not join room."));
    } finally { setJoiningId(null); }
  };

  const toggleMic = async () => {
    const room = roomRef.current;
    if (!room || !connected) return;
    try {
      await room.localParticipant.setMicrophoneEnabled(!micEnabled);
      setMicEnabled(!micEnabled);

      // A tap is a user gesture: retry any remote audio elements that the
      // browser may have blocked during automatic playback.
      for (const audio of remoteAudioElementsRef.current) {
        if (audio.paused) {
          void audio.play().catch((playError) => {
            console.warn("LIVORA remote audio playback is still blocked:", playError);
          });
        }
      }
    } catch {
      setError(t("تعذر تشغيل الميكروفون. تحقق من إذن الميكروفون.", "Could not access the microphone. Check microphone permission."));
    }
  };

  const leaveRoom = async (endForAll = false) => {
    const room = roomRef.current;
    if (endForAll && activeRoom) {
      const { data, error: invokeError } = await supabase.functions.invoke("voice-rooms", { body: { action: "end", roomId: activeRoom.id } });
      if (invokeError || data?.error) setError(data?.error || invokeError?.message || t("تعذر إنهاء الغرفة.", "Could not end room."));
    }
    if (room) await room.disconnect();
    roomRef.current = null;
    setActiveRoom(null);
    setConnected(false);
    setMicEnabled(false);
    setIsHost(false);
    await loadRooms();
  };

  useEffect(() => () => { void roomRef.current?.disconnect(); }, []);

  return (
    <section className="voice-rooms-page" dir={isArabic ? "rtl" : "ltr"}>
      <style>{`
        .voice-rooms-page{max-width:920px;margin:0 auto;padding:24px 16px 110px;color:#effff6}
        .voice-rooms-hero{background:linear-gradient(135deg,#092719,#06140e);border:1px solid #174b34;border-radius:24px;padding:24px;margin-bottom:20px}
        .voice-rooms-kicker{color:#75dca6;font-size:11px;letter-spacing:2px;font-weight:800}
        .voice-rooms-hero h2{font-size:28px;margin:8px 0}.voice-rooms-hero p{color:#9eb8aa;margin:0}
        .voice-rooms-create{display:flex;gap:10px;margin-top:20px}.voice-rooms-create input{flex:1;min-width:0;background:#071b11;border:1px solid #285b42;border-radius:13px;padding:14px;color:#fff;font:inherit}
        .voice-rooms-button{border:0;border-radius:13px;background:#55e69b;color:#032414;padding:13px 18px;font-weight:800;font:inherit;display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}
        .voice-rooms-button:disabled{opacity:.5;cursor:not-allowed}.voice-rooms-secondary{background:#102b1d;color:#c9f4dc;border:1px solid #285b42}
        .voice-rooms-list{display:grid;gap:12px}.voice-room-card{display:flex;align-items:center;gap:14px;background:#091b12;border:1px solid #183d2b;border-radius:18px;padding:16px}
        .voice-room-avatar{width:48px;height:48px;border-radius:50%;background:#103e29;color:#8af0b8;display:grid;place-items:center;flex:none}
        .voice-room-meta{min-width:0;flex:1}.voice-room-meta strong{display:block;font-size:16px}.voice-room-meta small{color:#8eaa9a}
        .voice-room-live{display:inline-flex;align-items:center;gap:5px;color:#75e8a9;font-size:11px;margin-top:5px}.voice-room-live i{width:7px;height:7px;border-radius:50%;background:#56e99c}
        .voice-room-error{color:#ff9d9d;background:#351717;border:1px solid #713737;border-radius:12px;padding:12px;margin:12px 0}
        .voice-room-active{background:linear-gradient(160deg,#0b2a1b,#07150e);border:1px solid #2b8c5b;border-radius:24px;padding:24px;text-align:center}
        .voice-room-active h3{font-size:23px;margin:8px 0}.voice-room-count{color:#a8c7b6;margin:8px 0 24px}
        .voice-room-controls{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:20px}
        .voice-room-mic{width:64px;height:64px;border-radius:50%;border:1px solid #3a8e62;background:#123e29;color:#a7f5c8;display:grid;place-items:center}
        .voice-room-mic.on{background:#55e69b;color:#032414}
        .voice-room-speaking{display:inline-flex;align-items:center;gap:7px;margin:0 auto 12px;padding:7px 12px;border:1px solid #286846;border-radius:999px;background:#0b2417;color:#a8f2c8;font-size:12px}
        .voice-room-speaking-dot{width:8px;height:8px;border-radius:50%;background:#56e99c;box-shadow:0 0 0 4px #56e99c22}
        @media(max-width:520px){.voice-rooms-create{flex-direction:column}.voice-room-card{gap:10px;padding:12px}.voice-rooms-hero{padding:19px}}
      `}</style>

      <div className="voice-rooms-hero">
        <span className="voice-rooms-kicker">LIVORA · VOICE COMMUNITY</span>
        <h2>{t("الغرف الصوتية", "Voice Rooms")}</h2>
        <p>{t("تحدث مباشرة مع أصدقائك ومجتمع LIVORA.", "Talk live with your friends and the LIVORA community.")}</p>
        {!activeRoom && <div className="voice-rooms-create">
          <input value={title} onChange={e => setTitle(e.target.value)} maxLength={80} placeholder={t("اسم الغرفة الصوتية...", "Name your voice room...")} onKeyDown={e => { if (e.key === "Enter") void createRoom(); }} />
          <button className="voice-rooms-button" onClick={() => void createRoom()} disabled={creating || !title.trim()}><Plus size={18}/>{creating ? t("جارٍ الإنشاء...", "Creating...") : t("إنشاء غرفة", "Create room")}</button>
        </div>}
      </div>

      {error && <div className="voice-room-error">{error}</div>}

      {activeRoom && connected ? (
        <div className="voice-room-active">
          <span className="voice-rooms-kicker">LIVE AUDIO</span>
          <h3>{activeRoom.title}</h3>
          <div className="voice-room-count"><Users size={16} style={{verticalAlign:"middle"}}/> {participantCount} {t("مشارك", "participants")}</div>
          <div className="voice-room-speaking"><span className="voice-room-speaking-dot"/> {activeSpeakerIds.length > 0 ? t("يوجد متحدث الآن", "Someone is speaking") : t("بانتظار الحديث", "Waiting for someone to speak")}</div>
          <div className="voice-room-controls">
            <button className={`voice-room-mic ${micEnabled ? "on" : ""}`} onClick={() => void toggleMic()} aria-label={micEnabled ? t("كتم الميكروفون", "Mute microphone") : t("تشغيل الميكروفون", "Unmute microphone")} title={micEnabled ? t("كتم الميكروفون", "Mute microphone") : t("تشغيل الميكروفون", "Unmute microphone")}>{micEnabled ? <Mic size={25}/> : <MicOff size={25}/>}</button>
            <button className="voice-rooms-button voice-rooms-secondary" onClick={() => void leaveRoom(isHost)}><PhoneOff size={18}/>{isHost ? t("إنهاء الغرفة للجميع", "End room for everyone") : t("مغادرة الغرفة", "Leave room")}</button>
          </div>
          <p style={{color:"#9bb9a8",fontSize:12,marginTop:18}}>{t("الميكروفون مغلق عند الدخول. شغّله عندما تكون جاهزاً.", "Your microphone starts muted. Turn it on when you're ready.")}</p>
        </div>
      ) : (
        <>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",margin:"18px 2px 12px"}}>
            <h3 style={{margin:0}}>{t("الغرف النشطة", "Active rooms")}</h3>
            <button className="voice-rooms-button voice-rooms-secondary" onClick={() => void loadRooms()} disabled={loading}><RefreshCw size={16}/>{t("تحديث", "Refresh")}</button>
          </div>
          <div className="voice-rooms-list">
            {loading ? <p>{t("جارٍ تحميل الغرف...", "Loading rooms...")}</p> : rooms.length === 0 ? <div className="voice-room-card"><Headphones size={24}/><span>{t("لا توجد غرف حالياً. أنشئ أول غرفة وابدأ الحديث!", "No active rooms yet. Create the first room and start talking!")}</span></div> : rooms.map(room => (
              <div className="voice-room-card" key={room.id}>
                <div className="voice-room-avatar"><RadioTower size={23}/></div>
                <div className="voice-room-meta">
                  <strong>{room.title}</strong>
                  <small>{room.host?.display_name || room.host?.username || t("عضو LIVORA", "LIVORA member")}</small>
                  <span className="voice-room-live"><i/> {t("مباشرة الآن", "Live now")}</span>
                </div>
                <button className="voice-rooms-button" onClick={() => void joinRoom(room)} disabled={!!joiningId}>{joiningId === room.id ? t("جارٍ الدخول...", "Joining...") : t("انضمام", "Join")}</button>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
