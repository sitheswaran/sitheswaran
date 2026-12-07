import { useState } from "react";
import { GLYPHS, initials } from "../data/glyphs";

export default function ToolIcon({ tool }) {
  const [failed, setFailed] = useState(false);
  if (tool.glyph && GLYPHS[tool.glyph]) {
    return (
      <svg
        className="tool__glyph"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: GLYPHS[tool.glyph] }}
      />
    );
  }
  if (tool.icon && !failed) {
    return (
      <img
        src={tool.icon}
        className={tool.mono ? "is-mono" : tool.appIcon ? "is-app" : undefined}
        alt={`${tool.name} logo`}
        loading="lazy"
        width="24"
        height="24"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    );
  }
  // Graceful fallback if a remote logo is unreachable — never a fake logo.
  return <span className="tool__mono">{initials(tool.name)}</span>;
}
