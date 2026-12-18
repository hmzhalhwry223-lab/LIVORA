import { useCallback, useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import { ArrowRight, Users, Plus, Send, UserPlus, X } from "lucide-react";

type GroupRow = { id: string; name: string; description: string; created_by: string; updated_at: string };
type GroupMessage = { id: string; group_id: string; sender_id: string; content: string; created_at: string };
type GroupProfile = { id: string; username: string | null; display_name: string; avatar_url?: string | null };

export default function ChatGroups({ userId, isArabic }: { userId: string; isArabic: boolean }) {
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [selected, setSelected] = useState<GroupRow | null>(null);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [profiles, setProfiles] = useState<Record<string, GroupProfile>>({});
  const [draft, setDraft] = useState("");
  const [groupName, setGroupName] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberResults, setMemberResults] = useState<GroupProfile[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadGroups = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from("chat_group_members")
      .select("group_id, chat_groups(id,name,description,created_by,updated_at)")
      .eq("user_id", userId);
    if (loadError) { console.error("LIVORA group list:", loadError); setError(isArabic ? "تعذر تحميل القروبات." : "Could not load groups."); return; }
    const rows = (data || []).map((row: any) => row.chat_groups).filter(Boolean) as GroupRow[];
    setGroups(rows.sort((a,b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()));
  }, [userId, isArabic]);

  useEffect(() => { void loadGroups(); }, [loadGroups]);

  const loadMessages = useCallback(async (group: GroupRow) => {
    const { data, error: loadError } = await supabase.from("chat_group_messages")
      .select("id,group_id,sender_id,content,created_at")
      .eq("group_id", group.id).order("created_at", { ascending: true }).limit(300);
    if (loadError) { console.error("LIVORA group messages:", loadError); setError(isArabic ? "تعذر تحميل رسائل القروب." : "Could not load group messages."); return; }
    const rows = (data || []) as GroupMessage[];
    setMessages(rows);
    const ids = [...new Set(rows.map(row => row.sender_id))];
    if (ids.length) {
      const { data: people } = await supabase.from("profiles").select("id,username,display_name,avatar_url").in("id", ids);
      setProfiles(current => ({ ...current, ...Object.fromEntries((people || []).map((p: any) => [p.id,p])) }));
    }
  }, [isArabic]);

  useEffect(() => {
    if (!selected) return;
    void loadMessages(selected);
    const channel = supabase.channel("livora-group-" + selected.id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_group_messages", filter: "group_id=eq." + selected.id }, payload => {
        const message = payload.new as GroupMessage;
        setMessages(current => current.some(item => item.id === message.id) ? current : [...current, message]);
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [selected?.id, loadMessages]);

  async function createGroup() {
    const name = groupName.trim();
    if (!name || busy) return;
    setBusy(true); setError("");
    const { data, error: createError } = await supabase.from("chat_groups")
      .insert({ name, created_by: userId }).select("id,name,description,created_by,updated_at").single();
    setBusy(false);
    if (createError || !data) { console.error("LIVORA group create:", createError); setError(isArabic ? "تعذر إنشاء القروب." : "Could not create group."); return; }
    setGroupName(""); setShowCreate(false);
    await loadGroups(); setSelected(data as GroupRow);
  }

  async function sendMessage(event: React.FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!selected || !content || busy) return;
    setBusy(true);
    const { data, error: sendError } = await supabase.from("chat_group_messages")
      .insert({ group_id: selected.id, sender_id: userId, content }).select("id,group_id,sender_id,content,created_at").single();
    setBusy(false);
    if (sendError) { console.error("LIVORA group send:", sendError); setError(isArabic ? "تعذر إرسال الرسالة." : "Could not send message."); return; }
    if (data) setMessages(current => current.some(item => item.id === data.id) ? current : [...current, data as GroupMessage]);
    setDraft("");
    await supabase.from("chat_groups").update({ updated_at: new Date().toISOString() }).eq("id", selected.id);
  }

  async function searchMembers(value: string) {
    setMemberSearch(value);
    const term = value.trim().replace(/^@/, "");
    if (term.length < 2) { setMemberResults([]); return; }
    const { data, error: searchError } = await supabase.from("profiles")
      .select("id,username,display_name,avatar_url").neq("id", userId)
      .ilike("username", "%" + term + "%").limit(12);
    if (searchError) { console.error("LIVORA group member search:", searchError); return; }
    setMemberResults((data || []) as GroupProfile[]);
  }

  async function addMember(profile: GroupProfile) {
    if (!selected) return;
    const { error: addError } = await supabase.rpc("add_chat_group_members", { p_group_id: selected.id, p_user_ids: [profile.id] });
    if (addError) { console.error("LIVORA group add member:", addError); setError(isArabic ? "تعذرت إضافة العضو. تأكد من صلاحياتك وإعدادات الحظر." : "Could not add member. Check your role and block settings."); return; }
    setMemberResults(current => current.filter(person => person.id !== profile.id));
    setMemberSearch("");
    setShowMembers(false);
  }

  return <section style={{ margin: "0 0 18px", border: "1px solid rgba(34,197,94,.22)", borderRadius: 16, padding: 14, background: "rgba(10,18,13,.55)" }} dir={isArabic ? "rtl" : "ltr"}>
    {selected ? <>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <button type="button" onClick={() => { setSelected(null); setShowMembers(false); }} aria-label={isArabic ? "رجوع للقروبات" : "Back to groups"} style={iconButton}><ArrowRight size={18}/></button>
        <span style={groupAvatar}><Users size={19}/></span>
        <strong style={{ flex: 1 }}>{selected.name}</strong>
        <button type="button" onClick={() => setShowMembers(value => !value)} style={iconButton} title={isArabic ? "إضافة أعضاء" : "Add members"}><UserPlus size={18}/></button>
      </div>
      {showMembers && <div style={{ marginBottom: 12, display: "grid", gap: 8 }}>
        <input value={memberSearch} onChange={event => void searchMembers(event.target.value)} placeholder={isArabic ? "ابحث عن اسم المستخدم لإضافته" : "Search username to add"} style={fieldStyle}/>
        {memberResults.map(person => <button key={person.id} type="button" onClick={() => void addMember(person)} style={personButton}><span>{person.display_name || person.username || "User"}</span><small>@{person.username}</small><Plus size={16}/></button>)}
      </div>}
      <div style={{ maxHeight: 330, overflowY: "auto", display: "grid", gap: 8, padding: "8px 2px" }}>
        {messages.length === 0 ? <p style={{ opacity: .65, textAlign: "center" }}>{isArabic ? "ابدأ أول محادثة في القروب 💚" : "Start the group conversation 💚"}</p> : messages.map(message => <div key={message.id} style={{ justifySelf: message.sender_id === userId ? "end" : "start", maxWidth: "85%", padding: "9px 12px", borderRadius: 14, background: message.sender_id === userId ? "rgba(34,197,94,.18)" : "rgba(255,255,255,.07)" }}>
          {message.sender_id !== userId && <small style={{ display: "block", color: "#4ade80", marginBottom: 3 }}>{profiles[message.sender_id]?.display_name || profiles[message.sender_id]?.username || (isArabic ? "عضو" : "Member")}</small>}
          <span style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{message.content}</span>
          <small style={{ display: "block", opacity: .55, fontSize: 10, marginTop: 4, textAlign: "end" }}>{new Date(message.created_at).toLocaleTimeString(isArabic ? "ar" : "en", { hour: "2-digit", minute: "2-digit" })}</small>
        </div>)}
      </div>
      <form onSubmit={sendMessage} style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <input value={draft} onChange={event => setDraft(event.target.value)} placeholder={isArabic ? "اكتب رسالة للقروب..." : "Message the group..."} style={{ ...fieldStyle, flex: 1 }}/>
        <button type="submit" disabled={!draft.trim() || busy} style={sendButton}><Send size={18}/></button>
      </form>
    </> : <>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <span style={groupAvatar}><Users size={19}/></span>
        <strong style={{ flex: 1 }}>{isArabic ? "قروباتك" : "Your groups"}</strong>
        <button type="button" onClick={() => setShowCreate(value => !value)} style={createButton}><Plus size={16}/>{isArabic ? "إنشاء قروب" : "New group"}</button>
      </div>
      {showCreate && <form onSubmit={event => { event.preventDefault(); void createGroup(); }} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input value={groupName} onChange={event => setGroupName(event.target.value)} maxLength={80} placeholder={isArabic ? "اسم القروب" : "Group name"} style={{ ...fieldStyle, flex: 1 }}/>
        <button type="submit" disabled={!groupName.trim() || busy} style={sendButton}>{isArabic ? "إنشاء" : "Create"}</button>
        <button type="button" onClick={() => setShowCreate(false)} style={iconButton}><X size={17}/></button>
      </form>}
      {groups.length === 0 ? <p style={{ opacity: .65, margin: "10px 0 2px" }}>{isArabic ? "لسه ما عندك قروبات. أنشئ أول قروب وابدأ مع أصحابك." : "No groups yet. Create your first group."}</p> : groups.map(group => <button key={group.id} type="button" onClick={() => { setSelected(group); setError(""); }} style={groupButton}>
        <span style={groupAvatar}><Users size={18}/></span><span style={{ flex: 1, textAlign: "start" }}><strong style={{ display: "block" }}>{group.name}</strong><small style={{ opacity: .6 }}>{isArabic ? "افتح القروب" : "Open group"}</small></span><ArrowRight size={17}/>
      </button>)}
    </>}
    {error && <p role="alert" style={{ color: "#f87171", fontSize: 12, margin: "9px 0 0" }}>{error}</p>}
  </section>;
}

const iconButton: React.CSSProperties = { border: "1px solid rgba(255,255,255,.12)", borderRadius: 10, background: "rgba(255,255,255,.05)", color: "inherit", padding: 9, display: "inline-flex", alignItems: "center", justifyContent: "center" };
const fieldStyle: React.CSSProperties = { minWidth: 0, border: "1px solid rgba(255,255,255,.13)", borderRadius: 11, background: "rgba(255,255,255,.06)", color: "inherit", padding: "11px 12px", outline: "none" };
const groupAvatar: React.CSSProperties = { width: 38, height: 38, borderRadius: 13, background: "rgba(34,197,94,.15)", color: "#4ade80", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 };
const createButton: React.CSSProperties = { border: 0, borderRadius: 10, background: "#16a34a", color: "#fff", padding: "9px 12px", display: "inline-flex", gap: 6, alignItems: "center", fontWeight: 700 };
const sendButton: React.CSSProperties = { border: 0, borderRadius: 11, background: "#16a34a", color: "#fff", padding: "10px 13px", display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700 };
const groupButton: React.CSSProperties = { width: "100%", border: 0, borderTop: "1px solid rgba(255,255,255,.07)", background: "transparent", color: "inherit", padding: "10px 2px", display: "flex", alignItems: "center", gap: 10, textAlign: "start" };
const personButton: React.CSSProperties = { width: "100%", border: "1px solid rgba(255,255,255,.08)", borderRadius: 10, background: "rgba(255,255,255,.04)", color: "inherit", padding: 10, display: "flex", alignItems: "center", gap: 8, textAlign: "start" };
