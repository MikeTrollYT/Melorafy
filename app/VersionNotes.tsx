"use client";

import { useEffect, useRef, useState } from "react";

export default function VersionNotes({ version }: { version: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    closeRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      triggerRef.current?.focus();
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="version-link"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="version-notes"
        onClick={() => setIsOpen(true)}
      >
        {version}
      </button>
      {isOpen && (
        <>
          <button
            type="button"
            className="version-modal-backdrop"
            aria-label="Cerrar novedades"
            onClick={() => setIsOpen(false)}
          />
          <section
            id="version-notes"
            className="version-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="version-notes-title"
          >
            <header className="version-modal-header">
              <div>
                <span className="version-modal-eyebrow">MELORAFY · VERSIÓN {version}</span>
                <h2 id="version-notes-title">Novedades</h2>
              </div>
              <button
                ref={closeRef}
                type="button"
                className="version-modal-close"
                aria-label="Cerrar novedades"
                onClick={() => setIsOpen(false)}
              >
                ×
              </button>
            </header>
            <ul className="version-changes">
              <li>
                Sincronización del reproductor y las letras: la pista solo se
                actualiza cuando sus letras están listas.
              </li>
              <li>
                El reproductor envía canción, letras y progreso en un solo
                evento para actualizar ambos embeds coordinadamente.
              </li>
              <li>
                El embed de letras recibe el paquete del portfolio y conserva
                el modo autónomo si no hay sincronización externa.
              </li>
            </ul>
          </section>
        </>
      )}
    </>
  );
}
