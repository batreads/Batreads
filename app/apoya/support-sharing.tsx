"use client";

import { useRef, useState } from "react";
import { siteUrl } from "@/lib/site-url";

const message = "He encontrado una web de dark romance y romantasy donde puedes descubrir libros por tropes y consultar el orden de las sagas. 🖤";
const url = siteUrl.href;
const channels = [
  ["WhatsApp", "https://wa.me/?" + new URLSearchParams({ text: message + " " + url })],
  ["Telegram", "https://t.me/share/url?" + new URLSearchParams({ url, text: message })],
  ["Pinterest", "https://www.pinterest.com/pin/create/button/?" + new URLSearchParams({
    url, description: message, media: new URL("/images/batreads-social.png", siteUrl).href,
  })],
];

export function SupportSharing() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState("");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Enlace copiado");
    } catch {
      setStatus("Copia este enlace: " + url);
    }
  }

  return (
    <>
      <div className="support-actions">
        <button className="primary" onClick={() => dialog.current?.showModal()}>Compartir ↗</button>
        <button onClick={copyLink}>Copiar enlace</button>
        <span role="status">{status}</span>
      </div>
      <dialog ref={dialog} aria-labelledby="share-title">
        <h2 id="share-title">Comparte Batreads</h2>
        <p>{message}</p>
        <div className="support-actions">
          {channels.map(([name, href]) => (
            <a key={name} href={href} target="_blank" rel="noopener">{name} ↗</a>
          ))}
          <button onClick={() => dialog.current?.close()}>Cerrar</button>
        </div>
      </dialog>
    </>
  );
}
