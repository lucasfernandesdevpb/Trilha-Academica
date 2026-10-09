import { cn } from "@/lib/cn";

/**
 * Desenho livre da paisagem de Rio Tinto (PB), em traço: o mangue do Mamanguape, a fábrica com telhado em
 * serra e a chaminé de tijolo, uma torre de igreja e as casas enfileiradas da vila operária, à beira do rio.
 * Ilustração original e decorativa — não reproduz nenhuma fotografia ou obra específica.
 */
export function RioTintoLandscape({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 640 170"
      aria-hidden
      className={cn("h-auto w-full", className)}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g className="stroke-text-muted" strokeWidth={1.4}>
        {/* Mangue: copa baixa e recortada, troncos finos e as raízes-escora em arco entrando na água */}
        <path d="M6 82c4-7 12-9 18-5 4-8 14-10 20-4 5-7 15-8 21-1 6-6 16-5 20 2 6-4 15-2 17 5 5 0 8 5 5 9-6 4-16 3-22 1-8 4-19 4-27 1-9 3-20 3-28 0-8 2-17 1-22-3-3-2-5-4-2-5z" />
        <path d="M36 88c1 6 1 11 0 16M70 88c-1 6-1 11 0 16" />
        <path d="M36 104c-6 4-12 14-14 32M36 104c-2 8-4 18-4 32M36 104c3 8 6 18 6 32M36 104c7 5 12 15 14 32" />
        <path d="M70 104c-6 5-11 15-13 32M70 104c-1 9-2 19-1 32M70 104c4 8 8 18 9 32M70 104c8 4 14 14 17 32" />
        <path d="M100 136c0-9 3-16 8-20M108 116c4 4 6 12 6 20M108 116v-12c-4-3-10-3-13 1M108 104c3-4 9-5 13-1" />
        {/* Coqueiro */}
        <path d="M612 130c-2-26 0-50 6-70" />
        <path d="M618 60c-12-6-24-4-32 4M618 60c10-10 22-12 32-6M618 60c-4-12-14-20-26-20M618 60c6-12 16-16 28-14M618 60c2 10 10 18 20 22" />
        {/* Casas da vila operária: em série, com porta e janela */}
        <path d="M446 130v-24l15-12 15 12v24M476 130v-24l15-12 15 12v24M506 130v-24l15-12 15 12v24M536 130v-24l15-12 15 12v24M566 130v-24l15-12 15 12v24" />
        <path
          d="M455 130v-10h7v10M485 130v-10h7v10M515 130v-10h7v10M545 130v-10h7v10M575 130v-10h7v10"
          strokeWidth={1.1}
        />
        <path d="M466 114h5M496 114h5M526 114h5M556 114h5M586 114h5" strokeWidth={1.1} />
        {/* Igreja: fachada, frontão, torre e cruz */}
        <path d="M360 130V82l30-18 30 18v48" />
        <path d="M380 70V40h20v30M380 40l10-18 10 18M390 22v-8M386 17h8" />
        <path d="M383 130v-22a7 7 0 0 1 14 0v22" />
        <path d="M368 96h8M404 96h8" strokeWidth={1.1} />
        {/* Pássaros */}
        <path d="M200 30l6 4 6-4M226 22l5 3 5-3M470 40l5 3 5-3" strokeWidth={1.1} />
      </g>
      <g className="stroke-primary" strokeWidth={1.6}>
        {/* Fábrica: galpão com telhado em serra e janelas em arco */}
        <path d="M140 130V96l22-16v16l22-16v16l22-16v16l22-16v16l22-16v16l20-14v44" />
        <path
          d="M152 122v-10a5 5 0 0 1 10 0v10M174 122v-10a5 5 0 0 1 10 0v10M196 122v-10a5 5 0 0 1 10 0v10M218 122v-10a5 5 0 0 1 10 0v10M240 122v-10a5 5 0 0 1 10 0v10M262 122v-10a5 5 0 0 1 10 0v10"
          strokeWidth={1.2}
        />
        {/* Chaminé de tijolo, com cintas */}
        <path d="M304 130 308 30h12l4 100" />
        <path d="M308.4 40h11.2M308.8 46h10.4M307 80h14" strokeWidth={1.1} />
      </g>
      <g className="stroke-info" strokeWidth={1.3}>
        {/* Rio */}
        <path d="M0 136h640" />
        <path
          d="M20 146c10-3 20-3 30 0s20 3 30 0M130 150c10-3 20-3 30 0s20 3 30 0M300 146c10-3 20-3 30 0s20 3 30 0M460 152c10-3 20-3 30 0s20 3 30 0M560 145c10-3 20-3 30 0"
          strokeWidth={1.1}
        />
      </g>
    </svg>
  );
}
