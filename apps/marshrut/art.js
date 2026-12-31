'use strict';
const shapes={
 queue:'M3 13 6 5h12l3 8v6H3z M3 13h5l1.5 2h5l1.5-2h5',
 file:'M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6m-6 4h5',
 files:'M9 3h7l4 4v11H9z M15 3v5h5 M5 7H4v14h12v-1',
 archive:'M3 4h18v5H3z M5 9v11h14V9 M10 13h4',
 map:'M3 16a3 3 0 1 0 6 0a3 3 0 1 0-6 0M15 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0M9 16h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h1',
 plus:'M12 5v14M5 12h14',right:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',up:'M5 19 19 5M6 5h13v13',
 down:'m6 9 6 6 6-6',next:'m9 6 6 6-6 6',prev:'m15 6-6 6 6 6',close:'m6 6 12 12M6 18 18 6',
 back:'m9 5-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2',tick:'m4 12 5 5L20 6',
 time:'M21 12a9 9 0 1 1-3-6.7M12 7v5l3 2M21 3v5h-5',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
 filter:'M3 7h3m5 0h10M6 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M3 17h10m5 0h3m-8 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
 send:'M3 10 21 3l-6 18-4-8z M11 13 21 3',
 person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
 save:'M5 3h11l5 5v13H3V3z M8 3v6h8V3M8 21v-7h8v7',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9.3 9a2.8 2.8 0 1 1 4.5 2.2Q12 12 12 14m0 3v.1',
 compare:'M10 5 6 9l4 4M6 9h15M14 12l4 4-4 4m4-4H3',
 edit:'M4 16 16 4q1.5-1.5 3 0l1 1q1.5 1.5 0 3L8 20l-5 1z M14 6l4 4',
 eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 layers:'M2 7 12 2l10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
 db:'M4 6a8 3 0 1 1 16 0 8 3 0 1 1-16 0v12a8 3 0 1 0 16 0V6M4 12a8 3 0 1 0 16 0',
 message:'M4 4h16v13H9l-5 4z M8 9h8m-8 4h5',
 menu:'M3 7h18M3 16h18',play:'M6 3l14 9-14 9z',pause:'M8 5v14m8-14v14',
 panel:'M3 4h18v16H3z M9 4v16',list:'M3 6h2m4 0h12M3 12h2m4 0h12M3 18h2m4 0h12',
 expand:'M4 10V4h6m4 16h6v-6M4 4l16 16',
};
function I(name,size=18){return `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${shapes[name]}"/></svg>`}
function brand(to='index.html'){return `<a class="brand" href="${to}"><svg width="41" height="31" viewBox="0 0 46 34" fill="none" aria-hidden="true"><path class="stroke-in" pathLength="1" d="M3 29 14 8C18 0 26 2 24 10L20 22C17 32 26 33 30 25L40 5 43 29" stroke="currentColor" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/></svg>Маршрут</a>`}
function portrait(role,size=36){
 const hair={
 author:'M14 32C4 27 9 17 13 16 9 7 21 5 25 8 30 0 40 6 40 10 54 7 59 20 50 25L45 20C40 25 32 23 32 20Q30 27 22 26L21 34Z',
 reviewer:'M9 56Q2 36 11 19C18 2 46 2 51 18Q61 34 57 58L39 58 37 37Q48 35 46 25 39 22 35 15 31 25 21 26L19 48Z',
 director:'M15 31Q6 16 20 12C25 1 50 4 51 14L47 20 28 19 24 29 20 31Z'
 };
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 64 64" style="border-radius:50%;background:${{author:'#c9c1ff',reviewer:'#d7fa6c',director:'#ffca98'}[role]}"><g stroke="#191a1e" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path fill="#191a1e" d="${hair[role]}"/><path fill="#fffdf3" d="M21 27Q17 22 14 27T21 37L21 47 11 56 24 67 48 59 38 47V43Q52 42 46 19L35 14 23 20Z"/><path fill="#191a1e" d="${hair[role]}"/><path fill="#191a1e" d="M6 67Q8 54 21 49Q30 56 39 48Q52 51 56 67Z"/><path fill="none" d="M29 27v2m11-3v2M35 28l2 5h-3M31 36q3 3 6 0"/>${role=='director'?'<path fill="none" d="M17 25h8v6h8v-6h-8m8 1h5v5h8v-6h-8"/>':''}</g></svg>`
}
function poster(variant='edit'){
 const art={
 edit:`<g transform="rotate(-11 273 132)"><path d="M193 48H327L362 86V225H193Z" fill="#191a1e"/><path fill="#fbfaf4" d="M184 39H319L353 77V216H184Z"/><path d="M319 39V77H353" fill="#d5fc60"/><path d="M208 68H254M208 89H284M208 112H325M208 126H321" stroke-width="3"/><path d="M207 157H279" stroke="#c3b9ff" stroke-width="13"/></g>
 <path class="stroke-in" pathLength="1" d="M-10 188C52 130 154 267 154 168C154 97 38 154 94 204S278 188 295 165C308 148 280 146 275 161Q270 176 305 172T340 156" stroke-width="3.3"/>
 <g transform="translate(331 162) rotate(-39)"><path fill="#1a1b20" d="M5 6 40-12H209Q231 5 208 22H40Z"/><path fill="#d5fc60" d="M0 0 38-17H198C224-17 224 17 198 17H38Z"/><path fill="#fffdf6" d="M0 0 38-17V17Z"/><path fill="#191a1e" d="M0 0 17-7V7Z"/><path d="M38-5H181M38 7H181M181-17V17M189-17V17"/></g><path d="M405 168q28 25 22 61M419 158l24 17" stroke-width="3"/>`,
 send:`<path class="stroke-in" pathLength="1" d="M-5 61C112 27 109 217 217 210C321 203 315 114 254 120C186 127 202 220 355 128" stroke-width="3.4"/><g transform="translate(170 -6) rotate(7 184 90)"><path fill="#191a1e" d="M60 101 331 13 232 218 175 161 107 209 117 131Z"/><path fill="#fffdf6" d="M45 95 322 9 224 207 165 152 98 200 110 124Z"/><path fill="#d5fc60" d="M98 200 110 124 322 9 145 139Z"/><path fill="#c3b9ff" d="M98 200 145 139 165 152Z"/><path d="M165 152 145 139M181 143 242 112"/></g>`,
 archive:`<path fill="#191a1e" d="M190 70H450V202H190Z"/><path fill="#fffdf7" d="M181 61H441V193H181Z"/><path d="M170 58H452V96H170Z" fill="#c3b9ff"/><path d="M277 113h67v22h-67Z M291 124h39"/><path class="stroke-in" pathLength="1" d="M0 160C99 211 187 86 122 90 40 100 149 243 354 183" stroke-width="3"/><circle cx="394" cy="170" r="52" fill="#d5fc60"/><path stroke-width="7" d="M371 171 387 186 419 151"/>`
 };
 return `<svg viewBox="0 0 540 252" aria-hidden="true" class="art"><g fill="none" stroke="#191a1e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M98 35v32M82 51h32M88 41l20 20m0-20L88 61M477 189v22m-11-11h22M490 130v12m-6-6h12"/><circle cx="137" cy="108" r="5" fill="#191a1e"/>${art[variant]}</g></svg>`
}
