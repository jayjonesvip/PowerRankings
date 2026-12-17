"use client";
import { useEffect, useState } from "react";
type Section<V extends string> = { id: string; label: string; view: V };
export function LeagueSectionLinks<V extends string>({ sections, onViewChange }: { sections: Section<V>[]; onViewChange: (view: V) => void }) {
  const [target, setTarget] = useState<string | null>(null);
  useEffect(() => {
    const followHash = () => {
      const section = sections.find(s => `#${s.id}` === window.location.hash);
      if (section) { onViewChange(section.view); setTarget(section.id); }
    };
    followHash();
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, [sections, onViewChange]);
  useEffect(() => {
    if (!target) return;
    const scroll = () => {
      const element = document.getElementById(target);
      if (!element) return false;
      element.scrollIntoView({ block: "start" });
      element.tabIndex = -1;
      element.focus({ preventScroll: true });
      return true;
    };
    if (scroll()) return;
    // Dashboard sections may arrive after the stored snapshot finishes loading.
    const observer = new MutationObserver(() => { if (scroll()) observer.disconnect(); });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [target]);
  return <details className="league-intro">
    <summary>Jump to a stat</summary>
    <nav aria-label="Stat shortcuts">{sections.map(section =>
    <a key={section.id} href={`#${section.id}`} onClick={event => {
      event.preventDefault();
      event.currentTarget.closest("details")?.removeAttribute("open");
      onViewChange(section.view);
      window.history.pushState(null, "", `#${section.id}`);
      setTarget(null);
      // Repeated clicks must also jump back to the same section.
      requestAnimationFrame(() => setTarget(section.id));
    }}>{section.label}</a>
    )}</nav>
  </details>;
}
