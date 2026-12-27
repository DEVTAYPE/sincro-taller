import { onTestFinished } from "vitest";

const REGION = "[aria-live=polite], [role=status]";

// Los textos que entran en una región que ya estaba en la página, en orden y a medida que aparecen. Es lo
// que un lector de pantalla anuncia sin que se mueva el foco. Una región que llega ya con su texto no
// cuenta: Chrome no la anuncia.
export function recordAnnouncements(): string[] {
  const announcements: string[] = [];
  const observer = new MutationObserver((records) => {
    for (const { type, target, addedNodes } of records) {
      const element = target instanceof Element ? target : target.parentElement;
      if (!element?.closest(REGION)) continue;
      for (const { textContent } of type === "characterData" ? [target] : addedNodes) {
        if (textContent) announcements.push(textContent);
      }
    }
  });
  observer.observe(document.body, { childList: true, characterData: true, subtree: true });
  onTestFinished(() => observer.disconnect());
  return announcements;
}
