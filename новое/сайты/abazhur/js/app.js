/* АБАЖУР — концепт интернет-магазина дизайнерского света (демо, всё на клиенте) */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  const FREE_FROM = 6000;
  const SHIP_COST = 490;
  const PROMOS = { LIGHT10: { pct: 10 } };
  const CART_KEY = 'abazhur_cart_v2';
  const ORDERS_KEY = 'abazhur_orders_v1';

  /* ---------------- данные витрины ---------------- */
  const PRODUCTS = [
    { id: 'p-pill', name: 'Подвес «Пилюля»', cat: 'podves', catLabel: 'Подвес', colorName: 'кобальт', price: 6900, old: null, badge: 'Хит', badgeType: '', art: 'pill', bg: '#FFC93C', c1: '#3E5CFF', c2: '#1B2FB8', light: '#FFE39A', metal: '#1B1A17', rating: 4.9, reviews: 86, pop: 1,
      desc: 'Наш главный подвес: вытянутый плафон-пилюля с матовым кобальтовым покрытием. Даёт мягкий рассеянный свет — идеально над обеденным столом или кухонным островом.',
      specs: [['Плафон', '90 × 18 см'], ['Материал', 'алюминий, матовое напыление'], ['Цоколь', 'E27, лампа 2700K в комплекте'], ['Кабель', '1,5 м, регулируется по высоте'], ['Вес', '1,4 кг']] },
    { id: 'p-mush', name: 'Настольная «Грибок»', cat: 'nastol', catLabel: 'Настольная', colorName: 'томат', price: 5600, old: null, badge: 'Хит', badgeType: '', art: 'mush', bg: '#CFE3D0', c1: '#FF7A59', c2: '#D94A2B', light: '#FFE39A', metal: '#1B1A17', rating: 4.9, reviews: 73, pop: 2,
      desc: 'Лампа-грибок с округлым плафоном и тяжёлым основанием: уютный свет для прикроватной тумбы или рабочего стола. Тёплый томатный оттенок и диммер в комплекте.',
      specs: [['Высота', '36 см'], ['Диаметр плафона', '30 см'], ['Материал', 'металл, порошковая краска'], ['Цоколь', 'E14, лампа 2700K'], ['Диммер', 'на кабеле, плавный']] },
    { id: 'p-earring', name: 'Бра «Серьга»', cat: 'bra', catLabel: 'Бра', colorName: 'молочный', price: 3900, old: null, badge: '', badgeType: '', art: 'earring', bg: '#FFD1C2', c1: '#FFF9EC', c2: '#E2D0B2', light: '#FFF3CF', metal: '#1B1A17', rating: 4.8, reviews: 47, pop: 3,
      desc: 'Бра-подвеска: молочный стеклянный шар на изогнутой дуге. Светит мягко и вниз, и в стороны — идеально у кровати или над раковиной.',
      specs: [['Высота', '34 см'], ['Диаметр шара', '19 см'], ['Материал', 'дутое стекло, сталь'], ['Цоколь', 'G9, лампа 2700K'], ['Монтаж', 'на стену, скрытая проводка']] },
    { id: 'p-dome', name: 'Подвес «Купол»', cat: 'podves', catLabel: 'Подвес', colorName: 'коралл', price: 8400, old: null, badge: '', badgeType: '', art: 'dome', bg: '#DCE7FF', c1: '#FF8A6B', c2: '#E24E30', light: '#FFE6A8', metal: '#1B1A17', rating: 4.8, reviews: 54, pop: 4,
      desc: 'Широкий купол из гнутого металла с тёплым коралловым оттенком. Собирает свет в уютный круг — для спальни, гостиной или любимого кресла.',
      specs: [['Диаметр', '44 см'], ['Высота плафона', '24 см'], ['Материал', 'сталь, порошковая краска'], ['Цоколь', 'E27, лампа 2700K'], ['Кабель', '1,2 м, тканевая оплётка']] },
    { id: 'p-totem', name: 'Торшер «Тотем»', cat: 'torsher', catLabel: 'Торшер', colorName: 'уголь с полосами', price: 14800, old: null, badge: '', badgeType: '', art: 'totem', bg: '#FFE9B8', c1: '#2E2B27', c2: '#0E0D0C', light: '#FFC93C', metal: '#1B1A17', rating: 4.9, reviews: 41, pop: 5,
      desc: 'Высокий торшер-монолит: матовый угольный ствол, широкий плафон с солнечными полосами и мягкий свет, который хочется оставить включённым весь вечер.',
      specs: [['Высота', '160 см'], ['Диаметр плафона', '42 см'], ['Материал', 'металл, порошковая краска'], ['Цоколь', 'E27, лампа 2700K'], ['Выключатель', 'ножной, на шнуре']] },
    { id: 'p-pisa', name: 'Настольная «Пиза»', cat: 'nastol', catLabel: 'Настольная', colorName: 'жёлтая с синим', price: 4900, old: null, badge: '', badgeType: '', art: 'pisa', bg: '#F1E4FF', c1: '#FFC93C', c2: '#E0A012', light: '#FFF1C9', metal: '#2546F0', rating: 4.7, reviews: 38, pop: 6,
      desc: 'Наклонённый силуэт в духе семидесятых: жёлтый конус, синий шарнирный каркас и тёплое пятно света туда, куда нужно. Характера — на двоих.',
      specs: [['Высота', '38 см'], ['Материал', 'сталь, порошковая краска'], ['Цоколь', 'E14, лампа 2700K'], ['Наклон плафона', '±40°'], ['Кабель', '1,8 м']] },
    { id: 'p-lotus', name: 'Подвес «Лотос»', cat: 'podves', catLabel: 'Подвес', colorName: 'мёд', price: 12900, old: null, badge: 'Новинка', badgeType: 'new', art: 'pleat', bg: '#FFD9CF', c1: '#FFDF8A', c2: '#E8A61C', light: '#FFF3CF', metal: '#1B1A17', rating: 5.0, reviews: 12, pop: 7, isNew: true,
      desc: 'Плафон-веер с двенадцатью складками, которые дробят свет на мягкие полосы. Тёплый мёд и латунная фурнитура — для тех, кто любит детали.',
      specs: [['Диаметр', '40 см'], ['Материал', 'термопластик, латунь'], ['Цоколь', 'E14, лампа 2700K'], ['Кабель', '1,5 м, тканевая оплётка'], ['Уход', 'съёмный плафон']] },
    { id: 'p-reed', name: 'Торшер «Тростник»', cat: 'torsher', catLabel: 'Торшер', colorName: 'жёлтый', price: 11500, old: null, badge: '', badgeType: '', art: 'reed', bg: '#DCE7FF', c1: '#FFD15C', c2: '#E8A61C', light: '#FFF1C9', metal: '#1B1A17', rating: 4.8, reviews: 29, pop: 8,
      desc: 'Лёгкий торшер на трёх ногах-тростинках. Плафон-колокол отбрасывает тёплый свет на пол и стены — для чтения в кресле и вечерних разговоров.',
      specs: [['Высота', '155 см'], ['Диаметр плафона', '38 см'], ['Материал', 'сталь, ясень'], ['Цоколь', 'E27, лампа 2700K'], ['Сборка', 'без инструментов']] },
    { id: 'p-medal', name: 'Бра «Медальон»', cat: 'bra', catLabel: 'Бра', colorName: 'кобальт', price: 4500, old: null, badge: 'Новинка', badgeType: 'new', art: 'medal', bg: '#D7F0E4', c1: '#3E5CFF', c2: '#1B2FB8', light: '#FFF3C9', metal: '#1B1A17', rating: 4.9, reviews: 9, pop: 9, isNew: true,
      desc: 'Кобальтовый шар в тонкой чёрной оправе — как брошь на стене. Яркий акцент для прихожей, коридора или домашней галереи.',
      specs: [['Высота', '32 см'], ['Диаметр шара', '23 см'], ['Материал', 'стекло, сталь'], ['Цоколь', 'E14, лампа 2700K'], ['Монтаж', 'на стену, скрытая проводка']] },
    { id: 'p-candle1', name: 'Свеча «Тёплый вечер»', cat: 'decor', catLabel: 'Декор', colorName: 'янтарь', price: 1900, old: 2400, badge: '', badgeType: '', art: 'candle', bg: '#FFDDA8', c1: '#F0A63C', c2: '#C97E1C', light: '#FFF3D9', metal: '#1B1A17', rating: 4.9, reviews: 64, pop: 10,
      desc: 'Свеча в янтарном стекле: ноты горячего шоколада, ванили и сухой вишни. Горит ровно и долго — 45 часов тёплого вечера.',
      specs: [['Объём', '220 мл'], ['Воск', 'соевый, ручная заливка'], ['Аромат', 'какао, ваниль, вишня'], ['Горение', '≈ 45 часов'], ['Фитиль', 'хлопок']] },
    { id: 'p-candle2', name: 'Свеча «Хвоя и кедр»', cat: 'decor', catLabel: 'Декор', colorName: 'зелёное стекло', price: 1900, old: null, badge: '', badgeType: '', art: 'candle', bg: '#D9E8DA', c1: '#4E8B6B', c2: '#2F6349', light: '#FFF3D9', metal: '#1B1A17', rating: 4.8, reviews: 33, pop: 11,
      desc: 'Лесной аромат для тех, кто скучает по зиме круглый год: хвоя, кедр и щепотка чёрного перца. В стекле цвета молодой сосны.',
      specs: [['Объём', '220 мл'], ['Воск', 'соевый, ручная заливка'], ['Аромат', 'хвоя, кедр, чёрный перец'], ['Горение', '≈ 45 часов'], ['Фитиль', 'хлопок']] },
    { id: 'p-diffuser', name: 'Диффузор «Сухой апельсин»', cat: 'decor', catLabel: 'Декор', colorName: 'апельсин', price: 2400, old: null, badge: 'Новинка', badgeType: 'new', art: 'diffuser', bg: '#FFE7CC', c1: '#FF8A4C', c2: '#E0602A', light: '#FFF3D9', metal: '#1B1A17', rating: 4.7, reviews: 21, pop: 12, isNew: true,
      desc: 'Тростниковый диффузор с ароматом сушёного апельсина, пряностей и дерева. Флакон из янтарного стекла и пять бамбуковых палочек — хватает на 2–3 месяца.',
      specs: [['Объём', '100 мл'], ['Аромат', 'апельсин, корица, кедр'], ['Хватает', 'на 2–3 месяца'], ['Состав', 'натуральные эфирные масла'], ['В комплекте', '5 палочек']] }
  ];
  const byId = id => PRODUCTS.find(p => p.id === id);

  /* ---------------- утилиты ---------------- */
  const money = n => Math.round(n).toLocaleString('ru-RU').replace(/[\u00A0\u202F]/g, ' ') + ' ₽';
  const plural = (n, forms) => { const a = Math.abs(n) % 100, b = a % 10; if (a > 10 && a < 20) return forms[2]; if (b > 1 && b < 5) return forms[1]; if (b === 1) return forms[0]; return forms[2]; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------------- процедурная svg-графика товаров ---------------- */
  function artFor(p) {
    const id = p.id, sh = 'sh-' + id, gl = 'gl-' + id, cn = 'cn-' + id, M = p.metal || '#1B1A17';
    const defs = '<defs>' +
      '<linearGradient id="' + sh + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + p.c1 + '"/><stop offset="1" stop-color="' + p.c2 + '"/></linearGradient>' +
      '<radialGradient id="' + gl + '" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF9E0" stop-opacity=".98"/><stop offset=".38" stop-color="#FFDD82" stop-opacity=".7"/><stop offset="1" stop-color="#FFC93C" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + cn + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF2C8" stop-opacity=".8"/><stop offset="1" stop-color="#FFF2C8" stop-opacity="0"/></linearGradient>' +
      '</defs>';
    const glow = (x, y, r) => '<circle class="pglow" cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#' + gl + ')"/>';
    const light = p.light || '#FFE39A';
    let s = '';
    switch (p.art) {
      case 'pill':
        s = '<polygon points="176,246 224,246 296,392 104,392" fill="url(#' + cn + ')"/>' + glow(200, 248, 104) +
          '<line x1="200" y1="0" x2="200" y2="150" stroke="' + M + '" stroke-width="4"/><rect x="180" y="8" width="40" height="12" rx="6" fill="' + M + '"/>' +
          '<rect x="126" y="146" width="148" height="94" rx="47" fill="url(#' + sh + ')"/>' +
          '<path d="M158 165c18-8 56-10 86-2" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".35"/>' +
          '<rect x="152" y="232" width="96" height="10" rx="5" fill="' + light + '"/><ellipse cx="200" cy="247" rx="30" ry="16" fill="#FFF7DA"/>';
        break;
      case 'dome':
        s = '<polygon points="176,246 224,246 298,392 102,392" fill="url(#' + cn + ')"/>' + glow(200, 248, 104) +
          '<line x1="200" y1="0" x2="200" y2="136" stroke="' + M + '" stroke-width="4"/><rect x="180" y="8" width="40" height="12" rx="6" fill="' + M + '"/>' +
          '<path d="M118 240 A82 98 0 0 1 282 240 Z" fill="url(#' + sh + ')"/>' +
          '<path d="M158 170c10-14 24-22 40-24" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".35"/>' +
          '<rect x="148" y="232" width="104" height="10" rx="5" fill="' + light + '"/><ellipse cx="200" cy="247" rx="32" ry="15" fill="#FFF7DA"/>';
        break;
      case 'pleat':
        s = glow(200, 262, 102) + '<line x1="200" y1="0" x2="200" y2="126" stroke="' + M + '" stroke-width="4"/><rect x="181" y="8" width="38" height="12" rx="6" fill="' + M + '"/>' +
          '<path d="M200 122 L96 228 A104 104 0 0 0 304 228 Z" fill="url(#' + sh + ')"/>' +
          '<g stroke="' + p.c2 + '" stroke-opacity=".42" stroke-width="2.5" fill="none"><path d="M200 122 L112 277"/><path d="M200 122 L149 314"/><path d="M200 122 L200 330"/><path d="M200 122 L251 314"/><path d="M200 122 L288 277"/></g>' +
          '<path d="M100 238 A100 100 0 0 0 300 238" stroke="' + light + '" stroke-width="7" stroke-linecap="round" opacity=".9" fill="none"/>' +
          '<path d="M156 190c12-9 28-14 42-15" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".38" fill="none"/>' +
          '<ellipse cx="200" cy="260" rx="24" ry="13" fill="#FFF7DA"/>';
        break;
      case 'mush':
        s = glow(200, 214, 100) + '<ellipse cx="200" cy="336" rx="84" ry="15" fill="' + M + '"/><rect x="192" y="206" width="16" height="128" rx="8" fill="' + M + '"/>' +
          '<ellipse cx="200" cy="210" rx="90" ry="17" fill="' + p.c2 + '"/><path d="M112 210 A88 84 0 0 1 288 210 Z" fill="url(#' + sh + ')"/>' +
          '<path d="M146 178c12-21 34-33 58-35" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".34" fill="none"/>' +
          '<ellipse cx="200" cy="215" rx="27" ry="10" fill="#FFF7DA"/>';
        break;
      case 'pisa':
        s = glow(150, 206, 94) + '<ellipse cx="228" cy="330" rx="68" ry="14" fill="' + M + '"/>' +
          '<path d="M232 322 L210 208 L158 188" stroke="' + M + '" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
          '<g transform="rotate(-34 158 188)"><ellipse cx="158" cy="228" rx="24" ry="10" fill="#FFF7DA"/>' +
          '<path d="M158 132 L116 226 L200 226 Z" fill="url(#' + sh + ')" stroke="' + p.c1 + '" stroke-width="10" stroke-linejoin="round"/>' +
          '<path d="M158 150 L147 188" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/></g>';
        break;
      case 'totem':
        s = glow(200, 182, 102) + '<ellipse cx="200" cy="352" rx="58" ry="11" fill="' + M + '"/><rect x="195" y="166" width="10" height="186" fill="' + M + '"/>' +
          '<rect x="124" y="72" width="152" height="94" rx="28" fill="url(#' + sh + ')"/>' +
          '<path d="M148 424" stroke="none"/>' +
          '<rect x="124" y="100" width="152" height="10" fill="#FFC93C" opacity=".92"/><rect x="124" y="130" width="152" height="6" fill="#FFC93C" opacity=".5"/>' +
          '<path d="M148 92c14-8 40-11 64-9" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".22" fill="none"/>' +
          '<rect x="148" y="160" width="104" height="10" rx="5" fill="' + light + '"/>';
        break;
      case 'reed':
        s = glow(200, 170, 102) + '<path d="M200 152 L152 350 M200 152 L200 354 M200 152 L248 350" stroke="' + M + '" stroke-width="7" stroke-linecap="round" fill="none"/>' +
          '<rect x="166" y="72" width="68" height="12" rx="6" fill="' + M + '"/>' +
          '<path d="M170 84 L230 84 L268 156 L132 156 Z" fill="url(#' + sh + ')" stroke="' + p.c1 + '" stroke-width="8" stroke-linejoin="round"/>' +
          '<path d="M166 104 L154 140" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/>' +
          '<rect x="142" y="151" width="116" height="10" rx="5" fill="' + light + '"/><ellipse cx="200" cy="164" rx="28" ry="11" fill="#FFF7DA"/>';
        break;
      case 'earring':
        s = glow(258, 212, 100) + '<rect x="52" y="126" width="16" height="120" rx="8" fill="' + M + '"/>' +
          '<path d="M60 138 C118 56 236 68 260 150" stroke="' + M + '" stroke-width="7" stroke-linecap="round" fill="none"/>' +
          '<line x1="260" y1="150" x2="260" y2="168" stroke="' + M + '" stroke-width="4"/>' +
          '<circle cx="260" cy="214" r="48" fill="url(#' + sh + ')" stroke="rgba(27,26,23,.22)" stroke-width="2.5"/>' +
          '<circle cx="260" cy="216" r="19" fill="#FFF2C4"/>' +
          '<path d="M232 191c8-13 21-20 35-21" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6" fill="none"/>';
        break;
      case 'medal':
        s = glow(258, 206, 100) + '<rect x="52" y="148" width="16" height="106" rx="8" fill="' + M + '"/>' +
          '<line x1="68" y1="201" x2="206" y2="201" stroke="' + M + '" stroke-width="7" stroke-linecap="round"/>' +
          '<circle cx="258" cy="206" r="58" fill="url(#' + sh + ')" stroke="' + M + '" stroke-width="2.5"/>' +
          '<path d="M224 178c10-14 26-23 44-24" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".4" fill="none"/>' +
          '<circle cx="258" cy="206" r="22" fill="#FFF3C9"/>';
        break;
      case 'candle':
        s = glow(200, 200, 88) + '<ellipse cx="200" cy="340" rx="76" ry="12" fill="rgba(27,26,23,.10)"/>' +
          '<rect x="142" y="236" width="116" height="102" rx="18" fill="url(#' + sh + ')" opacity=".93"/>' +
          '<rect x="142" y="236" width="116" height="18" rx="9" fill="#FFF3D9"/>' +
          '<rect x="164" y="274" width="72" height="42" rx="8" fill="#FFF9EE" opacity=".95"/>' +
          '<rect x="177" y="284" width="46" height="4.5" rx="2.2" fill="' + M + '" opacity=".75"/><rect x="184" y="294" width="32" height="3.5" rx="1.7" fill="' + M + '" opacity=".38"/>' +
          '<rect x="152" y="262" width="7" height="56" rx="3.5" fill="#fff" opacity=".28"/>' +
          '<line x1="200" y1="238" x2="200" y2="224" stroke="' + M + '" stroke-width="2.5" stroke-linecap="round"/>' +
          '<g class="pflame"><path d="M200 176 C219 198 214 221 200 227 C186 221 181 198 200 176 Z" fill="#FFC93C"/>' +
          '<path d="M200 196 C207 207 206 217 200 222 C194 217 193 207 200 196 Z" fill="#FFF9E0"/></g>';
        break;
      case 'diffuser':
        s = '<ellipse cx="200" cy="346" rx="66" ry="11" fill="rgba(27,26,23,.10)"/>' +
          '<g stroke="#C88B55" stroke-width="4.5" stroke-linecap="round"><line x1="200" y1="236" x2="126" y2="98"/><line x1="200" y1="234" x2="164" y2="76"/><line x1="200" y1="232" x2="204" y2="66"/><line x1="200" y1="234" x2="240" y2="80"/><line x1="200" y1="236" x2="274" y2="102"/></g>' +
          '<rect x="160" y="250" width="80" height="92" rx="16" fill="url(#' + sh + ')"/><rect x="184" y="224" width="32" height="30" rx="6" fill="' + M + '"/>' +
          '<rect x="176" y="278" width="48" height="36" rx="7" fill="#FFF9EE" opacity=".94"/>' +
          '<rect x="185" y="290" width="30" height="4" rx="2" fill="' + M + '" opacity=".7"/><rect x="189" y="299" width="22" height="3" rx="1.5" fill="' + M + '" opacity=".35"/>' +
          '<rect x="168" y="262" width="7" height="52" rx="3.5" fill="#fff" opacity=".3"/>' +
          '<g transform="translate(302 320)"><circle r="28" fill="#FFB13C"/><circle r="22" fill="none" stroke="#FFE7CC" stroke-width="4"/>' +
          '<g stroke="#FFE7CC" stroke-width="3.5" stroke-linecap="round"><line x1="0" y1="-20" x2="0" y2="20"/><line x1="-20" y1="0" x2="20" y2="0"/><line x1="-14" y1="-14" x2="14" y2="14"/><line x1="14" y1="-14" x2="-14" y2="14"/></g></g>';
        break;
      default:
        s = glow(200, 200, 100);
    }
    return '<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' + defs + s + '</svg>';
  }

  /* ---------------- состояние ---------------- */
  const state = { items: [], promo: null, cat: 'all', q: '', sort: 'pop' };

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || 'null');
      if (raw && Array.isArray(raw.items)) {
        state.items = raw.items
          .filter(it => it && byId(it.id) && +it.qty > 0)
          .map(it => ({ id: it.id, qty: Math.min(99, Math.max(1, Math.round(+it.qty))) }));
      }
      if (raw && raw.promo && PROMOS[raw.promo]) state.promo = raw.promo;
    } catch (e) { /* приватный режим / битые данные */ }
  }
  function save() {
    try { localStorage.setItem(CART_KEY, JSON.stringify({ items: state.items, promo: state.promo })); } catch (e) {}
  }
  const count = () => state.items.reduce((s, i) => s + i.qty, 0);
  function calc() {
    const sub = state.items.reduce((s, i) => s + byId(i.id).price * i.qty, 0);
    const pct = state.promo && PROMOS[state.promo] ? PROMOS[state.promo].pct : 0;
    const disc = Math.round(sub * pct / 100);
    const ship = sub === 0 || sub >= FREE_FROM ? 0 : SHIP_COST;
    return { sub, disc, pct, ship, total: sub - disc + ship, n: count() };
  }

  /* ---------------- каталог ---------------- */
  const grid = $('#grid'), empty = $('#empty'), resultCount = $('#resultCount');
  function filtered() {
    const q = state.q.trim().toLowerCase();
    let arr = PRODUCTS.filter(p => {
      if (state.cat !== 'all' && p.cat !== state.cat) return false;
      if (!q) return true;
      return (p.name + ' ' + p.catLabel + ' ' + p.colorName + ' ' + p.desc).toLowerCase().includes(q);
    });
    const s = state.sort;
    arr.sort((a, b) => {
      if (s === 'asc') return a.price - b.price;
      if (s === 'desc') return b.price - a.price;
      if (s === 'new') return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || a.pop - b.pop;
      return a.pop - b.pop;
    });
    return arr;
  }
  function cardHTML(p) {
    let badge = '';
    if (p.old) badge = '<span class="badge badge-sale">−' + Math.round((1 - p.price / p.old) * 100) + '%</span>';
    else if (p.badge) badge = '<span class="badge' + (p.badgeType === 'new' ? ' badge-new' : '') + '">' + p.badge + '</span>';
    const old = p.old ? '<s>' + money(p.old) + '</s>' : '';
    return '<article class="card" data-id="' + p.id + '">' +
      '<div class="card-tile" style="background:' + p.bg + '">' + badge +
      '<button class="card-quick" type="button" data-quick="' + p.id + '" aria-label="Быстрый просмотр: ' + esc(p.name) + '">↗</button>' +
      '<button class="card-open" type="button" data-quick="' + p.id + '" aria-label="Открыть карточку: ' + esc(p.name) + '">' + artFor(p) + '</button>' +
      '<button class="card-add" type="button" data-add="' + p.id + '" aria-label="Добавить в корзину: ' + esc(p.name) + '">+</button>' +
      '</div>' +
      '<div class="card-info"><div><h3>' + p.name + '</h3><p class="card-cat">' + p.catLabel + ' · ' + p.colorName + '</p></div>' +
      '<div class="card-price">' + old + '<b>' + money(p.price) + '</b></div></div></article>';
  }
  function renderCatalog() {
    const arr = filtered();
    grid.innerHTML = arr.map(cardHTML).join('');
    empty.classList.toggle('show', arr.length === 0);
    resultCount.textContent = arr.length ? 'Найдено: ' + arr.length + ' ' + plural(arr.length, ['предмет', 'предмета', 'предметов']) : 'Ничего не найдено';
  }
  function setCat(cat, scroll) {
    state.cat = cat;
    $$('#chips .chip').forEach(c => c.classList.toggle('active', c.dataset.cat === cat));
    renderCatalog();
    if (scroll) scrollToCatalog();
  }
  function scrollToCatalog() {
    const el = $('#catalog');
    if (el) el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---------------- корзина ---------------- */
  const cartEl = $('#cart'), scrim = $('#scrim'), mnav = $('#mnav'), pmodal = $('#pmodal'), checkout = $('#checkout');
  const cartItemsEl = $('#cartItems'), cartEmptyEl = $('#cartEmpty'), promoInput = $('#promoInput'), promoMsg = $('#promoMsg');
  let toastTimer = null;

  function showToast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2300);
  }
  function bumpBadge() {
    const c = $('#cartCount');
    c.classList.remove('bump');
    void c.offsetWidth;
    c.classList.add('bump');
  }
  function updateBadge(bump) {
    const n = count(), c = calc();
    $('#cartCount').textContent = n;
    $('#cartSum').textContent = money(c.sub);
    if (bump) bumpBadge();
  }
  function renderCart() {
    const c = calc(), n = c.n;
    cartEl.classList.toggle('empty', n === 0);
    $('#cartTitleN').textContent = n;
    if (n === 0) {
      cartItemsEl.innerHTML = '';
    } else {
      cartItemsEl.innerHTML = state.items.map(it => {
        const p = byId(it.id);
        return '<div class="ci" data-id="' + p.id + '">' +
          '<div class="ci-art" style="background:' + p.bg + '">' + artFor(p) + '</div>' +
          '<div class="ci-mid"><b>' + p.name + '</b><span>' + p.catLabel + ' · ' + p.colorName + '</span>' +
          '<div class="qty qty-sm"><button type="button" data-qty="-1" data-id="' + p.id + '" aria-label="Уменьшить количество">−</button><span>' + it.qty + '</span><button type="button" data-qty="1" data-id="' + p.id + '" aria-label="Увеличить количество">+</button></div></div>' +
          '<div class="ci-right"><b>' + money(p.price * it.qty) + '</b><button class="ci-rm" type="button" data-rm="' + p.id + '" aria-label="Удалить ' + esc(p.name) + ' из корзины">×</button></div></div>';
      }).join('');
    }
    cartEmptyEl.classList.toggle('show', n === 0);
    // прогресс до бесплатной доставки
    const ship = $('#ship');
    const left = Math.max(0, FREE_FROM - c.sub);
    ship.classList.toggle('free', c.sub >= FREE_FROM);
    $('#shipText').textContent = c.sub >= FREE_FROM ? 'Ура! Доставка по России — бесплатно' : 'До бесплатной доставки ещё ' + money(left);
    $('#shipFill').style.width = Math.min(100, Math.round(c.sub / FREE_FROM * 100)) + '%';
    // итоги
    $('#tSub').textContent = money(c.sub);
    $('#tDiscRow').hidden = !(c.disc > 0);
    $('#tDiscName').textContent = state.promo ? '· ' + state.promo : '';
    $('#tDisc').textContent = '−' + money(c.disc);
    $('#tShip').textContent = c.sub === 0 ? '—' : c.ship === 0 ? 'бесплатно' : money(c.ship);
    $('#tTotal').textContent = money(c.total);
    promoInput.value = state.promo || '';
    if (state.promo) { promoMsg.textContent = 'Промокод ' + state.promo + ' применён: −' + c.pct + '%'; promoMsg.classList.remove('err'); }
    updateBadge(false);
  }
  function setPromoMsg(text, isErr) {
    promoMsg.textContent = text;
    promoMsg.classList.toggle('err', !!isErr);
  }
  function addToCart(id, qty) {
    const p = byId(id);
    if (!p) return;
    qty = Math.max(1, Math.round(+qty || 1));
    const it = state.items.find(i => i.id === id);
    if (it) it.qty = Math.min(99, it.qty + qty); else state.items.push({ id, qty: Math.min(99, qty) });
    save();
    renderCart();
    bumpBadge();
    showToast(p.name + ' — в корзине');
  }
  function changeQty(id, delta) {
    const it = state.items.find(i => i.id === id);
    if (!it) return;
    it.qty += delta;
    if (it.qty <= 0) state.items = state.items.filter(i => i.id !== id);
    else it.qty = Math.min(99, it.qty);
    save();
    renderCart();
    if (count() === 0) setPromoMsg('', false);
  }
  function removeItem(id) {
    state.items = state.items.filter(i => i.id !== id);
    save();
    renderCart();
    if (count() === 0) setPromoMsg('', false);
  }

  /* ---------------- оверлеи ---------------- */
  function anyOpen() {
    return cartEl.classList.contains('open') || pmodal.classList.contains('open') || checkout.classList.contains('open') || mnav.classList.contains('open');
  }
  function updateScrim() {
    scrim.classList.toggle('show', cartEl.classList.contains('open') || pmodal.classList.contains('open') || checkout.classList.contains('open'));
    document.documentElement.classList.toggle('lock', anyOpen());
  }
  function openCart() {
    closeMnav();
    renderCart();
    cartEl.classList.add('open');
    cartEl.setAttribute('aria-hidden', 'false');
    updateScrim();
    setTimeout(() => { const b = $('#cartClose'); if (b && cartEl.classList.contains('open')) b.focus({ preventScroll: true }); }, 60);
  }
  function closeCart() {
    cartEl.classList.remove('open');
    cartEl.setAttribute('aria-hidden', 'true');
    updateScrim();
  }
  function openMnav() {
    mnav.classList.add('open');
    mnav.setAttribute('aria-hidden', 'false');
    $('#burger').setAttribute('aria-expanded', 'true');
    $('#burger').setAttribute('aria-label', 'Закрыть меню');
    document.documentElement.classList.add('lock');
  }
  function closeMnav() {
    if (!mnav.classList.contains('open')) return;
    mnav.classList.remove('open');
    mnav.setAttribute('aria-hidden', 'true');
    $('#burger').setAttribute('aria-expanded', 'false');
    $('#burger').setAttribute('aria-label', 'Открыть меню');
    document.documentElement.classList.toggle('lock', anyOpen());
  }

  /* ---------------- карточка товара ---------------- */
  let curProduct = null, pmQty = 1;
  function openPmodal(id) {
    const p = byId(id);
    if (!p) return;
    curProduct = p; pmQty = 1;
    closeMnav();
    const old = p.badge && !p.old ? ' <span class="badge' + (p.badgeType === 'new' ? ' badge-new' : '') + '" style="position:static;margin-left:6px;vertical-align:middle">' + p.badge + '</span>' : '';
    $('#pmBody').innerHTML = '<div class="pm-grid">' +
      '<div class="pm-art" style="background:' + p.bg + '">' + artFor(p) + '</div>' +
      '<div class="pm-info"><p class="eyebrow">' + p.catLabel + ' · ' + p.colorName + '</p>' +
      '<h3 id="pmTitle">' + p.name + '</h3>' +
      '<div class="pm-rating" aria-label="Рейтинг ' + p.rating + ' из 5">★★★★★ <span>' + String(p.rating).replace('.', ',') + ' · ' + p.reviews + ' ' + plural(p.reviews, ['отзыв', 'отзыва', 'отзывов']) + '</span></div>' +
      '<p class="pm-desc">' + p.desc + '</p>' +
      '<ul class="pm-specs">' + p.specs.map(s => '<li><span>' + s[0] + '</span><b>' + s[1] + '</b></li>').join('') + '</ul>' +
      '<div class="pm-buy"><div class="qty qty-lg"><button type="button" data-pmq="-1" aria-label="Уменьшить количество">−</button><span id="pmQty">1</span><button type="button" data-pmq="1" aria-label="Увеличить количество">+</button></div>' +
      '<button class="btn btn-ink" id="pmAdd" type="button">В корзину · <span id="pmSum">' + money(p.price) + '</span></button></div>' +
      '<p class="pm-note">' + (p.old ? 'Старая цена ' + money(p.old) + ' · ' : '') + 'Доставка 2–5 дней · Бесплатно от 6 000 ₽ · Возврат 14 дней</p>' +
      '</div></div>';
    pmodal.classList.add('open');
    pmodal.setAttribute('aria-hidden', 'false');
    updateScrim();
    setTimeout(() => { const b = $('#pmClose'); if (b) b.focus({ preventScroll: true }); }, 60);
  }
  function closePmodal() {
    pmodal.classList.remove('open');
    pmodal.setAttribute('aria-hidden', 'true');
    updateScrim();
  }
  function setPmQty(d) {
    if (!curProduct) return;
    pmQty = Math.min(99, Math.max(1, pmQty + d));
    $('#pmQty').textContent = pmQty;
    $('#pmSum').textContent = money(curProduct.price * pmQty);
  }

  /* ---------------- оформление заказа ---------------- */
  let lastOrder = null;
  function openCheckout() {
    if (count() === 0) return;
    const c = calc();
    $('#coSummary').innerHTML =
      state.items.map(it => { const p = byId(it.id); return '<div><span>' + p.name + ' × ' + it.qty + '</span><span>' + money(p.price * it.qty) + '</span></div>'; }).join('') +
      (c.disc > 0 ? '<div><span>Скидка ' + state.promo + '</span><span>−' + money(c.disc) + '</span></div>' : '') +
      '<div><span>Доставка</span><span>' + (c.ship === 0 ? 'бесплатно' : money(c.ship)) + '</span></div>' +
      '<div class="cs-total"><span>Итого</span><span>' + money(c.total) + '</span></div>';
    $('#coSubmitSum').textContent = money(c.total);
    // сброс вида
    $('#coDone').hidden = true;
    $('#coMain').hidden = false;
    clearErrors();
    syncAddrField();
    cartEl.classList.remove('open');
    cartEl.setAttribute('aria-hidden', 'true');
    checkout.classList.add('open');
    checkout.setAttribute('aria-hidden', 'false');
    updateScrim();
    setTimeout(() => { const f = $('#coName'); if (f) f.focus({ preventScroll: true }); }, 80);
  }
  function closeCheckout(reopenCart) {
    checkout.classList.remove('open');
    checkout.setAttribute('aria-hidden', 'true');
    if (reopenCart && count() > 0) openCart(); else updateScrim();
  }
  function syncAddrField() {
    const pickup = $('input[name="coDelivery"]:checked').value === 'pickup';
    $('#coAddrFld').hidden = pickup;
    if (pickup) setErr('coAddr', '');
  }
  function setErr(id, msg) {
    const input = $('#' + id), err = $('#' + id + 'Err');
    if (input) input.classList.toggle('invalid', !!msg);
    if (err) err.textContent = msg || '';
  }
  function clearErrors() {
    ['coName', 'coPhone', 'coEmail', 'coCity', 'coAddr', 'coAgree'].forEach(id => setErr(id, ''));
  }
  function fmtPhone(raw) {
    let d = raw.replace(/\D/g, '');
    if (!d) return '';
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    let out = '+7';
    if (d.length > 1) out += ' (' + d.slice(1, 4);
    if (d.length >= 5) out += ') ' + d.slice(4, 7);
    if (d.length >= 8) out += '-' + d.slice(7, 9);
    if (d.length >= 10) out += '-' + d.slice(9, 11);
    return out;
  }
  function validateCheckout() {
    const pickup = $('input[name="coDelivery"]:checked').value === 'pickup';
    const rules = [
      ['coName', v => v.trim().length >= 2 ? '' : 'Напишите, как к вам обращаться'],
      ['coPhone', v => v.replace(/\D/g, '').length === 11 ? '' : 'Введите телефон: +7 (___) ___-__-__'],
      ['coEmail', v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Проверьте email — похоже, в нём опечатка'],
      ['coCity', v => v.trim().length >= 2 ? '' : 'Укажите город доставки'],
      ['coAddr', v => (pickup || v.trim().length >= 5) ? '' : 'Укажите улицу, дом и квартиру']
    ];
    let firstBad = null;
    rules.forEach(r => {
      const el = $('#' + r[0]);
      const msg = r[1](el.value);
      setErr(r[0], msg);
      if (msg && !firstBad) firstBad = el;
    });
    const agree = $('#coAgree');
    if (!agree.checked) { setErr('coAgree', 'Нужно согласие с условиями заказа'); if (!firstBad) firstBad = agree; }
    else setErr('coAgree', '');
    if (firstBad) { firstBad.focus(); return false; }
    return true;
  }
  function submitOrder() {
    if (!validateCheckout()) return;
    const c = calc();
    const pickup = $('input[name="coDelivery"]:checked').value === 'pickup';
    const pay = $('input[name="coPay"]:checked').value;
    const order = {
      num: 'AB-' + Math.floor(100000 + Math.random() * 900000),
      at: new Date().toISOString(),
      items: state.items.map(i => ({ id: i.id, name: byId(i.id).name, qty: i.qty, price: byId(i.id).price })),
      promo: state.promo, sub: c.sub, disc: c.disc, ship: c.ship, total: c.total,
      name: $('#coName').value.trim(), phone: $('#coPhone').value.trim(), email: $('#coEmail').value.trim(),
      city: $('#coCity').value.trim(), addr: pickup ? '' : $('#coAddr').value.trim(),
      delivery: pickup ? 'pickup' : 'courier', pay, comment: $('#coComment').value.trim()
    };
    lastOrder = order;
    try {
      const prev = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
      prev.push(order);
      localStorage.setItem(ORDERS_KEY, JSON.stringify(prev.slice(-10)));
    } catch (e) {}
    // экран успеха
    $('#doneNum').textContent = 'Заказ № ' + order.num;
    $('#doneSum').innerHTML =
      order.items.map(i => '<div><span>' + i.name + ' × ' + i.qty + '</span><span>' + money(i.price * i.qty) + '</span></div>').join('') +
      (order.disc > 0 ? '<div><span>Скидка ' + order.promo + '</span><span>−' + money(order.disc) + '</span></div>' : '') +
      '<div><span>Доставка</span><span>' + (order.ship === 0 ? 'бесплатно' : money(order.ship)) + '</span></div>' +
      '<div class="ds-total"><span>Итого</span><span>' + money(order.total) + '</span></div>';
    $('#doneNote').textContent = pickup
      ? 'Заберёте заказ в шоуруме: Москва, Нижняя Сыромятническая, 10. Позвоним на ' + order.phone + ', чтобы подтвердить время. Оплата: ' + (pay === 'card' ? 'картой онлайн' : 'при получении') + '.'
      : 'Курьер повезёт заказ по адресу: ' + order.city + ', ' + order.addr + '. Позвоним на ' + order.phone + ', чтобы согласовать время. Оплата: ' + (pay === 'card' ? 'картой онлайн' : 'при получении') + '.';
    $('#coMain').hidden = true;
    $('#coDone').hidden = false;
    $('#coDone').scrollIntoView({ block: 'nearest' });
    // очищаем корзину
    state.items = []; state.promo = null;
    save(); renderCart(); setPromoMsg('', false);
    $('#coForm').reset();
    clearErrors();
    showToast('Заказ ' + order.num + ' оформлен — это демо');
  }
  function finishOrder() {
    closeCheckout(false);
    $('#coDone').hidden = true;
    $('#coMain').hidden = false;
    scrollToCatalog();
  }

  /* ---------------- обработчики ---------------- */
  grid.addEventListener('click', e => {
    const add = e.target.closest('[data-add]');
    if (add) { addToCart(add.dataset.add, 1); return; }
    const quick = e.target.closest('[data-quick]');
    if (quick) openPmodal(quick.dataset.quick);
  });
  $('#chips').addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (chip) setCat(chip.dataset.cat, false);
  });
  $$('.coll').forEach(btn => btn.addEventListener('click', () => setCat(btn.dataset.coll, true)));
  $$('[data-footcat]').forEach(btn => btn.addEventListener('click', () => setCat(btn.dataset.footcat, true)));
  $('#heroPick').addEventListener('click', () => { setCat('all', true); });
  $('#resetFilters').addEventListener('click', () => {
    state.q = ''; state.sort = 'pop';
    $('#searchTop').value = ''; $('#searchMob').value = ''; $('#sort').value = 'pop';
    setCat('all', false);
  });
  $('#sort').addEventListener('change', e => { state.sort = e.target.value; renderCatalog(); });
  [['#searchTop', '#searchMob'], ['#searchMob', '#searchTop']].forEach(pair => {
    const a = $(pair[0]), b = $(pair[1]);
    a.addEventListener('input', () => { state.q = a.value; b.value = a.value; renderCatalog(); });
    a.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); closeMnav(); scrollToCatalog(); } });
  });

  $('#cartBtn').addEventListener('click', openCart);
  $('#cartClose').addEventListener('click', closeCart);
  $('#cartGoCatalog').addEventListener('click', () => { closeCart(); scrollToCatalog(); });
  scrim.addEventListener('click', () => { closeCart(); closeMnav(); });
  cartItemsEl.addEventListener('click', e => {
    const q = e.target.closest('[data-qty]');
    if (q) { changeQty(q.dataset.id, +q.dataset.qty); return; }
    const rm = e.target.closest('[data-rm]');
    if (rm) removeItem(rm.dataset.rm);
  });
  $('#promoForm').addEventListener('submit', e => {
    e.preventDefault();
    const code = promoInput.value.trim().toUpperCase();
    if (count() === 0) { setPromoMsg('Сначала добавьте что-нибудь в корзину', true); return; }
    if (!code) { state.promo = null; save(); renderCart(); setPromoMsg('Промокод убран', false); return; }
    if (PROMOS[code]) {
      state.promo = code; save(); renderCart();
      setPromoMsg('Промокод ' + code + ' применён: −' + PROMOS[code].pct + '%', false);
    } else {
      setPromoMsg('Такого промокода нет. Попробуйте LIGHT10', true);
    }
  });
  $('#toCheckout').addEventListener('click', openCheckout);

  // карточка товара
  pmodal.addEventListener('click', e => { if (e.target === pmodal) closePmodal(); });
  $('#pmClose').addEventListener('click', closePmodal);
  $('#pmBody').addEventListener('click', e => {
    const q = e.target.closest('[data-pmq]');
    if (q) { setPmQty(+q.dataset.pmq); return; }
    if (e.target.closest('#pmAdd')) {
      if (!curProduct) return;
      const qty = pmQty;
      addToCart(curProduct.id, qty);
      closePmodal();
    }
  });

  // оформление
  checkout.addEventListener('click', e => { if (e.target === checkout) closeCheckout(true); });
  $('#coClose').addEventListener('click', () => closeCheckout(true));
  $('#coFinish').addEventListener('click', finishOrder);
  $('#coForm').addEventListener('submit', e => { e.preventDefault(); submitOrder(); });
  $('#coPhone').addEventListener('input', e => { const el = e.target; el.value = fmtPhone(el.value); if (el.classList.contains('invalid')) setErr('coPhone', ''); });
  $$('input[name="coDelivery"]').forEach(r => r.addEventListener('change', syncAddrField));
  ['coName', 'coPhone', 'coEmail', 'coCity', 'coAddr'].forEach(id => {
    $('#' + id).addEventListener('input', () => { if ($('#' + id).classList.contains('invalid')) setErr(id, ''); });
  });
  $('#coAgree').addEventListener('change', () => { if ($('#coAgree').checked) setErr('coAgree', ''); });

  // меню
  $('#burger').addEventListener('click', () => { if (mnav.classList.contains('open')) closeMnav(); else openMnav(); });
  $$('#mnav nav a').forEach(a => a.addEventListener('click', closeMnav));

  // клавиатура
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (checkout.classList.contains('open')) {
      if (!$('#coDone').hidden) finishOrder(); else closeCheckout(true);
    } else if (pmodal.classList.contains('open')) closePmodal();
    else if (cartEl.classList.contains('open')) closeCart();
    else if (mnav.classList.contains('open')) closeMnav();
  });

  // подписка
  $('#subForm').addEventListener('submit', e => {
    e.preventDefault();
    const input = $('#subEmail'), msg = $('#subMsg');
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim());
    if (!ok) {
      input.classList.add('invalid');
      msg.classList.add('err');
      msg.textContent = 'Похоже, в адресе опечатка. Проверьте email.';
      input.focus();
      return;
    }
    input.classList.remove('invalid');
    msg.classList.remove('err');
    msg.textContent = 'Готово! Первое письмо придёт в течение недели.';
    input.value = '';
  });
  $('#subEmail').addEventListener('input', e => { e.target.classList.remove('invalid'); });

  /* ---------------- декор и анимации ---------------- */
  $$('.coll-art').forEach(el => {
    const p = byId(el.dataset.art);
    if (!p) return;
    el.style.background = p.bg;
    el.innerHTML = artFor(p);
  });

  const revealEls = $$('.rv');
  if (REDUCED || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
    revealEls.forEach(el => io.observe(el));
    // страховка: если что-то осталось скрытым после загрузки
    setTimeout(() => revealEls.forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('in'); }), 400);
  }

  /* ---------------- запуск ---------------- */
  load();
  renderCatalog();
  renderCart();
  syncAddrField();
  updateScrim();

  // отладочный хук для QA
  window.__abazhur = {
    state, PRODUCTS, calc, addToCart, changeQty, removeItem, renderCatalog, setCat,
    openCart, closeCart, openPmodal, closePmodal, openCheckout, closeCheckout, submitOrder, finishOrder,
    get lastOrder() { return lastOrder; }
  };
})();
