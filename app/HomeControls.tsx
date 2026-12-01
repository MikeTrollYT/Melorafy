"use client";

import { useEffect, useRef, useState } from "react";
import Melorafy, { type Variant } from "./Melorafy";
import LyricsDrawer from "./LyricsDrawer";

const styleOptions: Array<{ value: Variant; label: string }> = [
  { value: "paper", label: "Cuaderno completo" },
  { value: "paper-compact", label: "Cuaderno compacto" },
  { value: "classic", label: "Clásico completo" },
  { value: "classic-compact", label: "Clásico compacto" },
  { value: "cassette", label: "Casete transparente completo" },
  { value: "cassette-compact", label: "Casete transparente compacto" },
  { value: "vinyl", label: "Vinilo completo" },
  { value: "vinyl-compact", label: "Vinilo compacto" },
  { value: "terminal", label: "Terminal ASCII" },
  { value: "terminal-compact", label: "Terminal ASCII compacto" },
];

export default function HomeControls({ initialVariant }: { initialVariant: Variant }) {
  const [variant, setVariant] = useState(initialVariant);
  const [stylesOpen, setStylesOpen] = useState(false);
  const [embedUrl, setEmbedUrl] = useState("");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const [lyricsEmbedUrl, setLyricsEmbedUrl] = useState("");
  const [lyricsCopyState, setLyricsCopyState] = useState<"idle" | "copied" | "error">("idle");
  const copyResetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lyricsCopyResetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const url = new URL("/embed", window.location.origin);
    url.searchParams.set("style", variant);
    setEmbedUrl(url.toString());
    setLyricsEmbedUrl(new URL("/lyrics-embed", window.location.origin).toString());
    setCopyState("idle");
    setLyricsCopyState("idle");
  }, [variant]);

  useEffect(() => {
    return () => {
      if (copyResetTimer.current) clearTimeout(copyResetTimer.current);
      if (lyricsCopyResetTimer.current) clearTimeout(lyricsCopyResetTimer.current);
    };
  }, []);

  const copyEmbedUrl = async () => {
    try {
      await navigator.clipboard.writeText(embedUrl);
      setCopyState("copied");
      if (copyResetTimer.current) clearTimeout(copyResetTimer.current);
      copyResetTimer.current = setTimeout(() => setCopyState("idle"), 2000);
    } catch {
      setCopyState("error");
    }
  };

  const copyLyricsEmbedUrl = async () => {
    try {
      await navigator.clipboard.writeText(lyricsEmbedUrl);
      setLyricsCopyState("copied");
      if (lyricsCopyResetTimer.current) clearTimeout(lyricsCopyResetTimer.current);
      lyricsCopyResetTimer.current = setTimeout(() => setLyricsCopyState("idle"), 2000);
    } catch {
      setLyricsCopyState("error");
    }
  };

  return (
    <>
      <div className={`home-actions${stylesOpen ? " is-open" : ""}`}>
        <button
          type="button"
          className="style-toggle"
          aria-expanded={stylesOpen}
          aria-controls="player-styles"
          aria-label="Cambiar estilo del reproductor"
          onClick={() => setStylesOpen((open) => !open)}
        >
          <span className="style-grid-icon" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span>Estilos</span>
        </button>
        <LyricsDrawer />
      </div>
      {stylesOpen ? (
        <section id="player-styles" className="style-gallery" aria-label="Previsualizaciones de estilos">
          <div className="style-gallery-heading">
            <span>Elige una vista</span>
            <small>Selecciona un estilo para verlo en grande</small>
          </div>
          <div className="style-gallery-grid">
            {styleOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`style-preview${variant === option.value ? " is-selected" : ""}`}
                aria-pressed={variant === option.value}
                onClick={() => {
                  setVariant(option.value);
                  setStylesOpen(false);
                }}
              >
                <span className="style-preview-label">{option.label}</span>
                <Melorafy variant={option.value} />
              </button>
            ))}
          </div>
        </section>
      ) : (
        <Melorafy variant={variant} />
      )}
      {!stylesOpen && (
        <>
          <section className="embed-share" aria-label="Enlace del embed">
            <label htmlFor="embed-url">Enlace del embed</label>
            <div className="embed-url-row">
              <input id="embed-url" type="text" value={embedUrl} readOnly />
              <button
                type="button"
                className={`copy-button${copyState === "copied" ? " is-copied" : ""}`}
                onClick={copyEmbedUrl}
                disabled={!embedUrl}
                aria-live="polite"
              >
                <span className="copy-label copy-label-default">Copiar</span>
                <span className="copy-label copy-label-copied">Copiado</span>
              </button>
            </div>
            {copyState === "error" && (
              <p className="copy-error">No se pudo copiar. Selecciona y copia el enlace manualmente.</p>
            )}
          </section>
          <section className="embed-share" aria-label="Enlace del embed de letras">
            <label htmlFor="lyrics-embed-url">Enlace del embed de letras</label>
            <div className="embed-url-row">
              <input id="lyrics-embed-url" type="text" value={lyricsEmbedUrl} readOnly />
              <button
                type="button"
                className={`copy-button${lyricsCopyState === "copied" ? " is-copied" : ""}`}
                onClick={copyLyricsEmbedUrl}
                disabled={!lyricsEmbedUrl}
                aria-live="polite"
              >
                <span className="copy-label copy-label-default">Copiar</span>
                <span className="copy-label copy-label-copied">Copiado</span>
              </button>
            </div>
            {lyricsCopyState === "error" && (
              <p className="copy-error">No se pudo copiar. Selecciona y copia el enlace manualmente.</p>
            )}
          </section>
        </>
      )}
    </>
  );
}
