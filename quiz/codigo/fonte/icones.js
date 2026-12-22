// Ícones desenhados para o jogo (24×24, traço na cor do texto).
import { html } from 'htm/preact';
const D = {
  historia: html`<path d="M4 20.5h16M5.5 17.5h13M7.5 17V9.5M12 17V9.5M16.5 17V9.5M4.5 9h15L12 3.5z" />`,
  geografia: html`<circle cx="12" cy="12" r="9" /><path d="M3.4 9.5h17.2M3.4 14.5h17.2M12 3c3.4 3.2 3.4 14.8 0 18M12 3c-3.4 3.2-3.4 14.8 0 18" />`,
  ciencia: html`<path d="M9 3h6M10.3 3v6.2L5.2 18a2 2 0 0 0 1.7 3h10.2a2 2 0 0 0 1.7-3l-5.1-8.8V3M7.6 14.5h8.8" />`,
  esportes: html`<circle cx="12" cy="12" r="9" /><path d="M12 7.6l4.2 3-1.6 4.9H9.4l-1.6-4.9zM12 7.6V3.2M16.2 10.6l4.3-1.3M14.6 15.5l2.7 3.6M9.4 15.5l-2.7 3.6M7.8 10.6L3.5 9.3" />`,
  cinema: html`<path d="M3.5 10h17v10h-17zM3.5 10l-.6-3.6L19.4 3.5 20 7zM8 5.5l2.3 3.6M13.2 4.6l2.3 3.6" />`,
  musica: html`<path d="M9 17.5V6l11-2.4v11.6" /><circle cx="6.4" cy="17.6" r="2.7" /><circle cx="17.4" cy="15.2" r="2.7" />`,
  brasil: html`<path d="M3 5h18v14H3zM12 7l6.6 5-6.6 5-6.6-5z" /><circle cx="12" cy="12" r="2.3" />`,
  games: html`<path d="M7.2 7h9.6a5 5 0 0 1 5 5.6l-.4 3a2.7 2.7 0 0 1-4.8 1.3L14.8 14.6H9.2l-1.8 2.3a2.7 2.7 0 0 1-4.8-1.3l-.4-3A5 5 0 0 1 7.2 7zM7.8 9.4v3.2M6.2 11h3.2M15.6 9.8v.1M17.6 11.9v.1" />`,
  politica: html`<path d="M3.500 12.500h17v8h-17zM8 16.500h8M7.200 12.500v-9h9.600v9M9.800 7.800l1.700 1.700 2.900-3.200" />`,
  economia: html`<circle cx="12" cy="12" r="9" /><path d="M12 6.300v11.400M14.900 9.300c-.5-1-1.600-1.500-2.900-1.500-1.700 0-2.900.8-2.900 2.100 0 1.400 1.300 1.800 2.900 2.100s3 .8 3 2.100-1.300 2.100-3 2.100c-1.400 0-2.500-.5-3.100-1.500" />`,
  tecnologia: html`<path d="M6.500 6.500h11v11h-11zM10 10h4v4h-4zM9.500 6.500V3M14.500 6.500V3M9.500 21v-3.500M14.500 21v-3.500M6.500 9.500H3M6.500 14.500H3M21 9.500h-3.500M21 14.500h-3.500" />`,
  som: html`<path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.5zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" />`,
  mudo: html`<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5" />`,
  menu: html`<path d="M4.500 7h15M4.500 12h15M4.500 17h15" />`,
  cartas: html`<path d="M8.500 4.500h9a1.500 1.500 0 0 1 1.500 1.500v11a1.500 1.500 0 0 1-1.500 1.500h-7M8.500 4.500L4.800 5.700a1.500 1.500 0 0 0-1 1.900l3.400 10.800a1.500 1.500 0 0 0 1.900 1l1.400-.5M8.500 4.500A1.500 1.500 0 0 0 7 6v11a1.500 1.500 0 0 0 1.500 1.500h2" />`,
  placas: html`<circle cx="7" cy="8" r="2.700" /><circle cx="17" cy="8" r="2.700" /><path d="M2.500 19c0-3.300 2-5.500 4.500-5.500S11.500 15.700 11.500 19M12.500 19c0-3.300 2-5.500 4.500-5.500s4.500 2.200 4.500 5.500" />`,
  pular: html`<path d="M4 6l7 6-7 6zM12 6l7 6-7 6zM20.500 6v12" />`,
  tempo: html`<circle cx="12" cy="13" r="8" /><path d="M12 8.500V13l3 2M9.500 2.500h5" />`,
  certo: html`<path d="M4.500 12.500l5 5L19.500 7" />`,
  errado: html`<path d="M6 6l12 12M18 6L6 18" />`,
  olho: html`<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" /><circle cx="12" cy="12" r="2.800" />`,
  copiar: html`<path d="M9 9h10.500v11H9zM15 9V4H4.500v11H9" />`,
  fala: html`<path d="M4 4.500h16v11.500h-9L6.500 20v-4H4z" />`,
  coroa: html`<path d="M4 18.500h16M4.500 15.500L3 7l5 3.500L12 4l4 6.500L21 7l-1.500 8.500z" />`,
  seta: html`<path d="M9 5l7 7-7 7" />`,
  mais: html`<path d="M12 5v14M5 12h14" />`,
};
export const Icone = ({ n, t = 24, ...p }) => html`<svg class="ic" viewBox="0 0 24 24" width=${t} height=${t} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ...${p}>${D[n]}</svg>`;
export const Traco = ({ n }) => html`<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${D[n]}</g>`;
