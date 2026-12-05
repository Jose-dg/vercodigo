export type Testimonial = { quote: string; name: string; business: string; videoUrl?: string };

/**
 * Testimonios reales de clientes. Mientras la lista esté vacía, el bloque no se
 * muestra: no se inventan testimonios, cifras ni logos.
 */
export function Testimonials({ items }: { items: readonly Testimonial[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="grid gap-vc-6 md:grid-cols-2">
      {items.map((item) => (
        <li key={`${item.name}-${item.business}`} className="rounded-vc-lg border border-vc-line bg-vc-surface-raised p-vc-6">
          <blockquote className="vc-body text-vc-ink">“{item.quote}”</blockquote>
          <p className="vc-small mt-vc-4 text-vc-ink-muted">{item.name} · {item.business}</p>
          {item.videoUrl && <a className="vc-focus vc-small mt-vc-2 inline-block font-bold text-vc-brand underline" href={item.videoUrl}>Ver video</a>}
        </li>
      ))}
    </ul>
  );
}
