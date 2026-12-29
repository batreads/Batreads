import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { newsletterHomeUrl } from "@/lib/newsletter";
import { SupportSharing } from "./support-sharing";
import "./support.css";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Apoya Batreads | Comparte o colabora",
  description: "Sigue a Batreads, comparte la web, recomienda un libro o propón una colaboración editorial.",
  alternates: { canonical: "/apoya" },
};

const email = "hola.batreads@gmail.com";
const recommendation = new URLSearchParams({
  subject: "Recomendación de un libro",
  body: "Título: \r\nAutor o autora: ",
}).toString().replaceAll("+", "%20");

export default function ApoyaPage() {
  return (
    <main className="support-page">
      <header>
        <small>✦ &nbsp; DE LECTORA A LECTORA &nbsp; ✦</small>
        <h1>Apoya <em>Batreads</em></h1>
        <p>Batreads nació de la obsesión por encontrar libros que nos quiten el sueño. Si aquí descubriste uno de esos, ayúdame a que llegue a más lectoras.</p>
      </header>

      <section aria-label="Formas de apoyar Batreads">
        <article>
          <Image src="/icons/apoya-comunidad.svg" alt="" width={45} height={45} />
          <small>✦ Comunidad</small>
          <h2>Sigue a Batreads</h2>
          <p>Recibe recomendaciones por WhatsApp o un email al mes.</p>
          <div className="support-actions">
            <a className="primary" href="https://www.whatsapp.com/channel/0029VbAETnK002TH8fjVYq2i" target="_blank" rel="noopener">Canal de WhatsApp ↗</a>
            <a href={newsletterHomeUrl} target="_blank" rel="noopener">Email mensual ↗</a>
            <a href="https://www.pinterest.com/batreads/" target="_blank" rel="noopener">Pinterest ↗</a>
          </div>
        </article>
        <article>
          <Image src="/icons/apoya-compartir-avion.svg" alt="" width={45} height={45} />
          <small>✦ Recomiéndanos</small>
          <h2>Comparte Batreads</h2>
          <p>Pásale Batreads a tu compañera de lecturas.</p>
          <SupportSharing />
        </article>
        <article>
          <Image src="/icons/apoya-recomendar.svg" alt="" width={45} height={45} />
          <small>✦ Participa</small>
          <h2>Recomienda un libro</h2>
          <p>Mándame el título y el autor a <a href={`mailto:${email}`}>{email}</a>.</p>
          <div className="support-actions">
            <a href={`mailto:${email}?${recommendation}`}>Recomendar por email ↗</a>
          </div>
        </article>
      </section>

      <aside>
        <Image src="/icons/apoya-editoriales.svg" width={58} height={58} alt="" />
        <div>
          <h2>¿Eres autora o editorial?</h2>
          <p>Me encantará conocer tus novedades y propuestas para Batreads.</p>
          <a href={`mailto:${email}`}>{email}</a>
        </div>
        <a className="support-contact" href={`mailto:${email}?subject=Colaboraci%C3%B3n%20con%20Batreads`}>Proponer una colaboración ↗</a>
      </aside>

      <div className="support-thanks">
        <Image src="/icons/apoya-murcielago.svg" width={62} height={44} alt="" />
        <h2>Gracias por estar aquí.</h2>
        <p>Y si solo has venido a buscar tu próxima lectura, también me alegra verte.</p>
        <Link href="/historias">Descubrir libros →</Link>
      </div>
    </main>
  );
}
