type Send = (command: "event", name: string, params: Record<string, string>) => void;

export function trackAmazon(send: Send) {
  const selector = "a[data-amazon-placement]";
  const seen = new WeakSet<Element>();

  function emit(link: Element, event: string) {
    const placement = link.getAttribute("data-amazon-placement");
    if (!placement || !link.isConnected) return;
    send("event", event, {
      page_path: location.pathname,
      book_title: link.getAttribute("data-amazon-book") || "catalogo",
      cta_location: placement,
    });
  }

  function view(link: Element) {
    if (seen.has(link) || !link.isConnected) return;
    seen.add(link);
    observer.unobserve(link);
    emit(link, "amazon_view");
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!document.hidden && entry.intersectionRatio >= 0.5 && entry.intersectionRect.width && entry.intersectionRect.height) {
        view(entry.target);
      }
    }
  }, { threshold: 0.5 });

  function refresh() {
    observer.disconnect();
    document.querySelectorAll(selector).forEach(link => {
      if (!seen.has(link)) {
        observer.observe(link);
      }
    });
  }

  function click(event: MouseEvent) {
    const link = event.target instanceof Element && event.target.closest(selector);
    if (!link) return;
    // A fast click can arrive before the first intersection callback.
    view(link);
    emit(link, "amazon_click");
  }

  const mutations = new MutationObserver(records => {
    for (const record of records) {
      for (const node of [...record.addedNodes, ...record.removedNodes]) {
        if (node instanceof Element && (node.matches(selector) || node.querySelector(selector))) {
          refresh();
          return;
        }
      }
    }
  });
  mutations.observe(document.body, { childList: true, subtree: true });
  document.addEventListener("visibilitychange", refresh);
  document.addEventListener("click", click, true);
  refresh();

  return () => {
    mutations.disconnect();
    observer.disconnect();
    document.removeEventListener("visibilitychange", refresh);
    document.removeEventListener("click", click, true);
  };
}
