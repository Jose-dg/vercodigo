/** Acordeón accesible con details/summary nativos: teclado y lectores de pantalla sin JS. */
export function Faq({ items, className }: { items: readonly (readonly [question: string, answer: string])[]; className?: string }) {
  return (
    <div className={className}>
      <ul className="divide-y divide-vc-line border-y border-vc-line">
        {items.map(([question, answer]) => (
          <li key={question}>
            <details className="group">
              <summary className="vc-focus vc-body flex min-h-11 cursor-pointer list-none items-center justify-between gap-vc-4 py-vc-4 font-bold text-vc-ink [&::-webkit-details-marker]:hidden">
                {question}
                <span aria-hidden="true" className="vc-h2 text-vc-brand transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="vc-body max-w-2xl pb-vc-4 text-vc-ink-muted">{answer}</p>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
