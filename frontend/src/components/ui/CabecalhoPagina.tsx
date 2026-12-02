import type { ReactNode } from "react";

// Cabeçalho padrão das páginas internas: rótulo, título em serifa, texto de apoio e ações.
export default function CabecalhoPagina({
  rotulo,
  titulo,
  children,
  acoes,
}: {
  rotulo?: string;
  titulo: ReactNode;
  children?: ReactNode;
  acoes?: ReactNode;
}) {
  return (
    <header className="reveal-rise flex flex-col gap-6 border-b border-tinta-900/10 pb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {rotulo && (
          <p className="eyebrow flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-carmim-500" aria-hidden />
            {rotulo}
          </p>
        )}
        <h1 className="titulo-pagina mt-3">{titulo}</h1>
        {children && <div className="subtitulo">{children}</div>}
      </div>
      {acoes && <div className="flex shrink-0 flex-wrap gap-2">{acoes}</div>}
    </header>
  );
}
