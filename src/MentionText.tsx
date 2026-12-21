import React from "react";

type MentionTextProps = {
  text: string;
  onMentionClick: (username: string) => void;
};

export default function MentionText({ text, onMentionClick }: MentionTextProps) {
  const parts = text.split(/(^|[^a-zA-Z0-9_])@([a-zA-Z0-9_]{3,24})/g);
  return <>{parts.map((part, index) => {
    if (index % 3 === 2) {
      const username = part;
      return <button key={index} type="button" className="livora-mention-link" onClick={() => onMentionClick(username)} aria-label={"Open @" + username + " profile"}>@{username}</button>;
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  })}</>;
}
