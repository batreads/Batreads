import type { Metadata } from "next";
import { Breadcrumbs } from "../_components/breadcrumbs";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Política de cookies · Batreads",
  description: "Información sobre las cookies y el almacenamiento de preferencias en Batreads.",
  alternates: { canonical: "/politica-de-cookies" },
};

export default function CookiePolicyPage() {
  return (
    <main className="legal-page">
      <div className="legal-page-inner">
        <Breadcrumbs items={[{ label: "Política de cookies" }]} />
        <header className="legal-heading">
          <p className="eyebrow">Información del sitio</p>
          <h1>Política de <em>cookies</em></h1>
          <p>Qué guarda Batreads en tu navegador y cómo puedes cambiar tu elección.</p>
        </header>

        <div className="legal-content">
          <section aria-labelledby="cookies-current">
            <h2 id="cookies-current">Cookies que utilizamos</h2>
            <p>Batreads guarda tu elección sobre las cookies de analítica. Google Analytics 4 solo se carga cuando pulsas «Aceptar» en el aviso; si pulsas «Rechazar», no enviamos mediciones a Google Analytics. No utilizamos Google Ads.</p>
            <div className="cookie-policy-table-wrap">
              <table className="cookie-policy-table">
                <thead><tr><th scope="col">Nombre</th><th scope="col">Finalidad</th><th scope="col">Titular</th><th scope="col">Duración</th></tr></thead>
                <tbody>
                  <tr><td><code>batreads_cookie_preference</code></td><td>Recordar tu elección, la fecha y la versión del aviso para no preguntarte en cada visita.</td><td>Batreads</td><td>180 días</td></tr>
                  <tr><td><code>_ga</code></td><td>Distinguir visitantes para obtener estadísticas de uso. Solo se instala tras aceptar.</td><td>Google Analytics</td><td>Hasta 2 años</td></tr>
                  <tr><td><code>_ga_*</code></td><td>Mantener el estado de la sesión de Analytics. Solo se instala tras aceptar.</td><td>Google Analytics</td><td>Hasta 2 años</td></tr>
                </tbody>
              </table>
            </div>
            <p>La duración efectiva de las cookies de Analytics puede ser menor según el navegador. La cookie de preferencias no mide tu actividad.</p>
          </section>

          <section aria-labelledby="newsletter-preference">
            <h2 id="newsletter-preference">Invitación a la newsletter</h2>
            <p>Si cierras la invitación, la ocultamos durante 14 días. Si pulsas el enlace de suscripción en la invitación o en el pie de página, la ocultamos durante 90 días. Guardamos solo la fecha de fin de la pausa en el almacenamiento local de tu navegador (<code>batreads_newsletter_until</code>). La eliminamos cuando vuelves a navegar por el contenido una vez vencida. Puedes borrarla antes desde los datos del sitio en tu navegador.</p>
            <p>La suscripción se completa en Substack. El clic en el enlace no confirma que te hayas suscrito. Si aceptas Google Analytics, también medimos las veces que se muestra y se cierra la invitación y los clics en los enlaces de suscripción.</p>
          </section>

          <section aria-labelledby="cookies-analytics">
            <h2 id="cookies-analytics">Medición con Google Analytics 4</h2>
            <p>Si aceptas, usamos Google Analytics 4 para conocer datos estadísticos sobre las visitas y las páginas consultadas. El identificador de medición de Batreads es <code>G-8JDPRM1WFL</code>. El servicio lo presta Google; puedes consultar su <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">política de privacidad</a>.</p>
            <p>Las decisiones guardadas antes de activar Analytics no se consideran consentimiento para esta medición. Por eso volvemos a mostrar el aviso tras el cambio.</p>
          </section>

          <section aria-labelledby="vercel-analytics">
            <h2 id="vercel-analytics">Estadísticas de tráfico con Vercel</h2>
            <p>En producción utilizamos Vercel Web Analytics para obtener estadísticas de páginas vistas y visitantes, de forma independiente a tu elección sobre Google Analytics. Este servicio no utiliza cookies; según Vercel, distingue visitantes mediante un identificador calculado a partir de la petición que se descarta tras 24 horas. Esto no permite identificar visitantes recurrentes entre días.</p>
            <p>Quitamos los parámetros de consulta y los fragmentos de las URLs enviadas y no añadimos eventos personalizados. Puedes consultar los detalles del tratamiento en la <a href="https://vercel.com/docs/analytics/privacy-policy" target="_blank" rel="noopener noreferrer">documentación de privacidad de Vercel Web Analytics</a>.</p>
          </section>

          <section aria-labelledby="cookies-control">
            <h2 id="cookies-control">Cómo cambiar tu elección</h2>
            <p>Puedes abrir de nuevo el aviso mediante «Cambiar preferencias de cookies», disponible en el pie de todas las páginas. Si retiras tu consentimiento, dejamos de cargar Analytics en las siguientes visitas y eliminamos sus cookies accesibles desde esta web. También puedes borrar las cookies desde la configuración de tu navegador; en ese caso, volveremos a mostrarte el aviso.</p>
          </section>

        </div>
      </div>
    </main>
  );
}
