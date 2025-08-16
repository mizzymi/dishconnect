import { type MutableRefObject, useEffect, useRef } from 'react';

export function useAutoStickScroll(
  listRef: MutableRefObject<HTMLDivElement | null>,
  endRef: MutableRefObject<HTMLDivElement | null>
) {
  const autoStickRef = useRef(true);

  const scrollToBottom = (smooth = false) => {
    const el = endRef.current;
    if (!el) return;
    try {
      el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'end' });
    } catch {
      const box = listRef.current;
      if (!box) return;
      box.scrollTop = box.scrollHeight;
    }
  };

  useEffect(() => {
    const rootEl = listRef.current;
    const sentinel = endRef.current;
    if (!rootEl || !sentinel) return;

    const io = new IntersectionObserver(
      (entries) => {
        autoStickRef.current = !!entries[0]?.isIntersecting;
      },
      { root: rootEl, threshold: 1 }
    );

    io.observe(sentinel);
    return () => io.disconnect();
  }, [listRef, endRef]);

  return { autoStickRef, scrollToBottom };
}
