import { useEffect, useRef, useState } from "react";
import { AtSign, Search, UserRound } from "lucide-react";
import { supabase } from "./lib/supabase";

type MentionProfile = { id: string; username: string; display_name: string | null; avatar_url: string | null };
type MentionComposerProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  rows?: number;
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
  as?: "input" | "textarea";
  onBlur?: () => void;
  autoFocus?: boolean;
};

export default function MentionComposer({
  value, onChange, placeholder, maxLength, rows = 3, className = "", disabled = false,
  ariaLabel, as = "textarea", onBlur, autoFocus = false,
}: MentionComposerProps) {
  const [matches, setMatches] = useState<MentionProfile[]>([]);
  const [active, setActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [tokenStart, setTokenStart] = useState(-1);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const requestRef = useRef(0);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const element = inputRef.current;
    if (!element) return;
    const caret = element.selectionStart ?? value.length;
    const before = value.slice(0, caret);
    const match = before.match(/(^|[\\s([{])@([a-zA-Z0-9_]{0,24})$/);
    if (!match) {
      setActive(false); setMatches([]); setQuery(""); setTokenStart(-1);
      return;
    }
    const start = caret - match[2].length - 1;
    setTokenStart(start);
    setQuery(match[2]);
    setActive(true);
    setSelectedIndex(0);
  }, [value]);

  useEffect(() => {
    if (!active) return;
    const requestId = ++requestRef.current;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      let request = supabase.from("profiles")
        .select("id, username, display_name, avatar_url")
        .neq("username", "")
        .limit(7);
      if (query) request = request.or(`username.ilike.%${query}%,display_name.ilike.%${query}%`);
      const { data, error } = await request;
      if (requestId !== requestRef.current) return;
      if (error) {
        console.warn("LIVORA mention suggestions failed:", error);
        setMatches([]);
      } else {
        setMatches((data || []).filter((profile: MentionProfile) => !!profile.username));
      }
      setLoading(false);
    }, query ? 180 : 80);
    return () => window.clearTimeout(timer);
  }, [active, query]);

  useEffect(() => () => { if (blurTimer.current) window.clearTimeout(blurTimer.current); }, []);

  const insertMention = (profile: MentionProfile) => {
    const element = inputRef.current;
    if (!element || tokenStart < 0) return;
    const caret = element.selectionStart ?? value.length;
    const after = value.slice(caret);
    const next = value.slice(0, tokenStart) + "@" + profile.username + " " + after.replace(/^\\s/, "");
    onChange(next);
    setActive(false);
    setMatches([]);
    requestAnimationFrame(() => {
      const position = tokenStart + profile.username.length + 2;
      element.focus();
      element.setSelectionRange(position, position);
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!active || !matches.length) return;
    if (event.key === "ArrowDown") { event.preventDefault(); setSelectedIndex(index => (index + 1) % matches.length); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setSelectedIndex(index => (index - 1 + matches.length) % matches.length); }
    else if (event.key === "Enter" || event.key === "Tab") {
      if (matches[selectedIndex]) { event.preventDefault(); insertMention(matches[selectedIndex]); }
    } else if (event.key === "Escape") setActive(false);
  };

  const fieldProps = {
    ref: inputRef as any,
    value,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
    onKeyDown: handleKeyDown,
    onBlur: () => { blurTimer.current = window.setTimeout(() => { setActive(false); onBlur?.(); }, 160); },
    onFocus: () => { if (blurTimer.current) window.clearTimeout(blurTimer.current); },
    placeholder, maxLength, disabled, className,
    "aria-label": ariaLabel || placeholder || "Write text",
    "aria-autocomplete": "list" as const,
    "aria-expanded": active,
    autoFocus,
    dir: "auto" as const,
  };

  return (
    <div className="livora-mention-composer">
      {as === "input" ? <input {...fieldProps} /> : <textarea {...fieldProps} rows={rows} />}
      {active && !disabled && (
        <div className="livora-mention-popover" role="listbox" aria-label="Mention suggestions">
          <div className="livora-mention-popover-head">
            <span><AtSign size={15}/> {query ? "Matching people" : "Mention someone"}</span>
            <span className="livora-mention-live"><i/> LIVE</span>
          </div>
          {loading ? <div className="livora-mention-state"><span className="livora-mention-spinner"/> Searching people…</div>
            : matches.length ? matches.map((profile, index) => (
              <button type="button" role="option" aria-selected={index === selectedIndex} className={index === selectedIndex ? "livora-mention-option active" : "livora-mention-option"} key={profile.id}
                onMouseDown={event => event.preventDefault()} onClick={() => insertMention(profile)}>
                <span className="livora-mention-avatar">{profile.avatar_url ? <img src={profile.avatar_url} alt=""/> : <UserRound size={18}/>}</span>
                <span className="livora-mention-person"><strong>{profile.display_name || profile.username}</strong><small>@{profile.username}</small></span>
                <span className="livora-mention-add"><AtSign size={16}/></span>
              </button>
            )) : <div className="livora-mention-state"><Search size={17}/> No matching accounts</div>}
          <div className="livora-mention-foot">↑ ↓ to navigate · Enter to select · Esc to close</div>
        </div>
      )}
    </div>
  );
}
