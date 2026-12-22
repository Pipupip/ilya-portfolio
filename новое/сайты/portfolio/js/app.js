/* ILYA — Motion & Web · портфолио. Все данные проектов и логика интерфейса — на клиенте. */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const html = document.documentElement;
  html.classList.add('js');

  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const FINE = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const pad2 = n => (n < 10 ? '0' : '') + n;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* ================= шоурил ================= */
  const FILMS = [
    { id: 'guillotine', src: '../../моушен/guillotine/out/guillotine_neon_v3.mp4', poster: 'assets/film-guillotine.jpg', title: 'Гильотина', meta: 'Моушен-фильм · 0:40', dur: 40 },
    { id: 'water', src: '../../моушен/water/out/puppet_water_2d.mp4', poster: 'assets/film-water.jpg', title: 'Вода, которая не тонет', meta: 'Моушен-фильм · 0:52', dur: 52 },
    { id: 'logo', src: '../../моушен/logo/out/logo_motion_lab.mp4', poster: 'assets/film-logo.jpg', title: 'Logo Motion Lab', meta: 'Анимация логотипа · 0:07', dur: 7 }
  ];

  /* ================= работы ================= */
  const WORKS = [
    {
      id: 'guillotine', num: '01', cat: 'motion', span: 'sp4', film: 0, type: 'Моушен-фильм', year: '2026', metaExtra: '9:16 · 40 секунд',
      title: 'ГИЛЬОТИНА', titleHtml: 'Гильо<em>тина</em>',
      sub: 'Неоновая историческая реконструкция: от Парижа 1789-го до последней казни во Франции.',
      blurb: 'Кинетическая типографика и неоновая схема машины: устройство, физика ножа и хроника — без натурализма.',
      desc: 'Короткометражный моушен-фильм в вертикальном формате: устройство гильотины, физика ножа и хроника казней — без натурализма, только неоновая графика, типографика и звук.',
      task: 'Рассказать историю инструмента, которому посвящены сотни книг, за 40 секунд — так, чтобы это выглядело как современный тизер, а не учебник.',
      solution: 'Всё собрано на процедурной графике: неоновые контуры, чертёжная сетка и вспышки красного на чёрном. Каждая сцена — отдельный кадр-плакат, а ритм задают монтаж и синтезированный звук.',
      feats: ['40 секунд · 1080×1920 · 30 fps — вертикальный формат для экранов и соцсетей.', 'Только вектор и код: ни одного стокового кадра или готовой картинки.', 'Синтезированный саунд-дизайн и закадровая подача без таймкодов в кадре.'],
      cardTags: ['Motion', '2D', 'Sound'],
      media: { kind: 'video', preview: 'assets/film-guillotine.mp4', poster: 'assets/film-guillotine.jpg' },
      bigLine: '40 секунд ·<br><em>9:16 · 30 fps</em>',
      credits: [['Роль', 'Режиссура, дизайн, анимация, звук'], ['Инструменты', 'SVG, Canvas, Node.js, FFmpeg'], ['Формат', 'Вертикальный фильм 9:16, 40 с'], ['Год', '2026']],
      gallery: [
        { src: 'assets/still-guillotine-1.jpg', cap: 'Схема 1792: 40 кг, 2,3 метра, люнет' },
        { src: 'assets/still-guillotine-2.jpg', cap: 'Физика ножа: сорок килограммов вниз' },
        { src: 'assets/still-guillotine-3.jpg', cap: 'Финал: последняя казнь во Франции, 1977' }
      ],
      portrait: true
    },
    {
      id: 'water', num: '02', cat: 'motion', span: 'sp4', film: 1, type: 'Моушен-фильм', year: '2026', metaExtra: '9:16 · 52 секунды',
      title: 'ВОДА, КОТОРАЯ НЕ ТОНЕТ', titleHtml: 'Вода, которая <em>не тонет</em>',
      sub: '2D-пластилиновая короткометражка о пытке водой — без капли насилия в кадре.',
      blurb: 'Пластилиновый колодец, капля за каплей и часы, которые тикают всё медленнее. Финал объясняет: дело не в воде.',
      desc: '52-секундная пластилиновая история в подземелье: вода капает на голову узника, а напряжение держится не на кадре, а на звуке, счёте и часах.',
      task: 'Сделать физиологичную тему без физиологии и шока: никакого насилия в кадре — только пластилиновый герой, капля и время.',
      solution: 'Каждый персонаж и каждый кирпич нарисованы как 2D-куклы, анимация собрана по кадрам. Тикающие часы и счёт капель ведут к финалу: капля не убивает — убивают истощение, холод и остановившееся сердце.',
      feats: ['52 секунды · 1080×1920 · 30 fps, 1560 кадров ручной сборки.', 'Покадровая 2D-анимация: персонажи, реквизит и фоны нарисованы с нуля.', 'Красный акцент в тёплой подземной палитре и ни одной сцены насилия.'],
      cardTags: ['Motion', '2D', 'Кукольная анимация'],
      media: { kind: 'video', preview: 'assets/film-water.mp4', poster: 'assets/film-water.jpg' },
      bigLine: '52 секунды ·<br><em>1560 кадров · 30 fps</em>',
      credits: [['Роль', 'Сценарий, раскадровка, 2D-анимация, звук'], ['Инструменты', 'Покадровый рендер, SVG, FFmpeg'], ['Формат', 'Вертикальный фильм 9:16, 52 с'], ['Год', '2026']],
      gallery: [
        { src: 'assets/still-water-1.jpg', cap: 'Подземелье: герой, воронка и часы на стене' },
        { src: 'assets/still-water-2.jpg', cap: 'Ведро и капля: «Вода камень точит. И человека»' },
        { src: 'assets/still-water-3.jpg', cap: 'Финал: часы встали — «Капля не убивает»' }
      ],
      portrait: true
    },
    {
      id: 'logo', num: '03', cat: 'motion', span: 'sp4', film: 2, type: 'Анимация логотипа', year: '2026', metaExtra: '1:1 · 7 секунд',
      title: 'LOGO MOTION LAB', titleHtml: 'Logo Motion <em>Lab</em>',
      sub: 'Знак студии Motion Lab: линия рисует кольцо, внутри вспыхивает неоновая М.',
      blurb: 'Семь секунд, в которых линия превращается в знак, а знак — в вывеску.',
      desc: 'Короткое движение логотипа для студии Motion Lab: красная дуга, белая неоновая М и финальный локап с подписью Design · Motion · Code.',
      task: 'Придумать знак и оживить его так, чтобы анимация читалась за 7 секунд и без звука.',
      solution: 'Сначала линия проводит окружность, внутри вспыхивает М, затем появляется точка-акцент и подпись. Всё построено на одном непрерывном жесте — будто рука рисует знак неоном.',
      feats: ['7 секунд · 1080×1080 · 30 fps, квадрат для аватарок и заставок.', 'Один непрерывный жест вместо набора эффектов.', 'Знак работает и как статичный логотип, и как экранная заставка.'],
      cardTags: ['Motion', 'Logo', 'Neon'],
      media: { kind: 'video', preview: 'assets/film-logo.mp4', poster: 'assets/film-logo.jpg' },
      bigLine: '7 секунд ·<br><em>1:1 · 30 fps</em>',
      credits: [['Роль', 'Дизайн знака, анимация, звук'], ['Инструменты', 'Вектор, шейдерное свечение, FFmpeg'], ['Формат', 'Квадрат 1:1, 7 с'], ['Год', '2026']],
      gallery: [
        { src: 'assets/still-logo-1.jpg', cap: 'Первая линия: дуга и точка отсчёта' },
        { src: 'assets/still-logo-2.jpg', cap: 'Знак собирается: М в неоновом кольце' },
        { src: 'assets/still-logo-3.jpg', cap: 'Финальный локап: Motion Lab' }
      ]
    },
    {
      id: 'noir', num: '04', cat: 'site', span: 'sp7', type: 'Промо-сайт · 3D', year: '2026', metaExtra: 'Three.js · WebGL · процедурная графика',
      title: 'NOIR COLA', titleHtml: 'NOIR <em>Cola</em>',
      sub: 'Промо-лендинг вымышленной колы: чёрно-красная палитра и 3D-банка, собранная кодом.',
      blurb: 'Three.js, процедурная банка и конденсат, который рождается прямо в браузере: 3D-лендинг в духе культовой банки 1986 года.',
      desc: 'Одностраничный промо-сайт Noir Cola: гигантская кинетическая подпись, холодный неон и полностью процедурная 3D-банка, которая живёт по мере скролла.',
      task: 'Сделать продуктовый лендинг уровня крупного бренда без единой стоковой фотографии: банка, этикетка, капли и окружение должны генерироваться кодом.',
      solution: 'Сцена на Three.js: банка собрана из процедурных геометрий, этикетка — шейдерная надпись, конденсат — геометрия капель, которая реагирует на ползунок температуры. Скролл-сторителлинг ведёт от «Ice Cold Since 1986» к вкусам.',
      feats: ['5 экранов-глав: банка, холод, вкус, ноль сахара, вкусы.', '72 капли конденсата и ползунок температуры от 0 до −18 °C.', 'Three.js без сборщика и внешних ассетов: один HTML, CSS и JS.'],
      cardTags: ['Сайт', 'Three.js', '3D'],
      media: { kind: 'img', card: 'assets/noir-hero.jpg', main: 'assets/noir-hero.jpg', alt: 'Первый экран Noir Cola: 3D-банка на чёрном фоне и красная подпись' },
      link: { href: '../noir-cola/index.html', label: 'Открыть сайт' },
      linkNote: 'Демо-концепт · откроется в новой вкладке',
      credits: [['Роль', 'Арт-дирекшн, 3D, фронтенд'], ['Стек', 'Three.js, WebGL, Vanilla JS, CSS'], ['Формат', 'Одностраничный промо-лендинг'], ['Год', '2026']],
      gallery: [
        { src: 'assets/noir-taste.jpg', cap: 'Глава «Taste»: красный экран и рукописный заголовок' },
        { src: 'assets/noir-cold.jpg', cap: 'Глава «Ice Cold»: ползунок конденсата и капли' },
        { src: 'assets/noir-flavours.jpg', cap: 'Глава «Flavours»: три вкуса и контурная типографика' }
      ]
    },
    {
      id: 'sillage', num: '05', cat: 'site', span: 'sp5', type: 'Многостраничный сайт · WebGL', year: '2026', metaExtra: 'WebGL-флакон · 4 страницы',
      title: 'MAISON SILLAGE', titleHtml: 'Maison <em>Sillage</em>',
      sub: 'Сайт вымышленного парфюмерного дома из Граса: три аромата и флакон, который живёт в WebGL.',
      blurb: 'Четыре страницы, три аромата и стеклянный флакон с золотым шлейфом: кинематографичный веб для парфюмерного дома.',
      desc: 'Многостраничный сайт нишевого парфюмерного дома: коллекция из трёх ароматов, ателье, приватная примерка и флакон, вокруг которого вьётся шлейф.',
      task: 'Придумать цифровой дом для марки, где аромат — это не картинка, а движение: шлейф, разворот флакона и смена жидкости по главам.',
      solution: 'Флакон на WebGL и фирменный приём «главы + киноплёночные склейки»: смена сцены проходит через затемняющий кадр-вуаль, а ароматы переключаются вместе с цветом жидкости. Кнопка «Взболтать» запускает шлейф.',
      feats: ['4 страницы: главная, коллекция, ателье, контакты.', 'Три аромата: Fumée Dorée, Rose Cuir, Iris de Minuit.', 'Кнопка «Взболтать», киноплёночные переходы и приватная примерка в демо-режиме.'],
      cardTags: ['Сайт', 'WebGL', 'Парфюмерия'],
      media: { kind: 'img', card: 'assets/sillage-hero.jpg', main: 'assets/sillage-hero.jpg', alt: 'Главная Maison Sillage: янтарный флакон духов на тёмном фоне с золотым шлейфом' },
      link: { href: '../maison-sillage/index.html', label: 'Открыть сайт' },
      linkNote: 'Демо-концепт · откроется в новой вкладке',
      credits: [['Роль', 'Арт-дирекшн, 3D, вёрстка, копирайт'], ['Стек', 'Three.js, WebGL, Vanilla JS, CSS'], ['Формат', '4 страницы: коллекция, ателье, контакты'], ['Год', '2026']],
      gallery: [
        { src: 'assets/sillage-essences.jpg', cap: 'Коллекция: три следа, один почерк' },
        { src: 'assets/sillage-rose.jpg', cap: 'Rose Cuir: пирамида нот, жидкость и шлейф' },
        { src: 'assets/sillage-swirl.jpg', cap: 'Кнопка «Взболтать»: шлейф приходит в движение' }
      ]
    },
    {
      id: 'halo', num: '06', cat: 'site', span: 'sp5', type: 'Промо-сайт · WebGL', year: '2026', metaExtra: 'WebGL-объект · 6 глав',
      title: 'HALO AUDIO', titleHtml: 'Halo <em>Audio</em>',
      sub: 'Промо-сайт круговой акустики Halo One: объект, который светится в такт музыке.',
      blurb: 'Кольцевая колонка, парящая над подиумом: WebGL-объект, который вращают, разбирают и подсвечивают в такт басу.',
      desc: 'Промо-лендинг футуристичной акустики: Halo One — колонка на 360°, у которой нет фронта и тыла.',
      task: 'Показать звук, который невозможно увидеть: продать идею всенаправленной акустики через объект, свет и движение.',
      solution: 'Процедурная 3D-модель из колец и сеток, тёплый янтарный свет и вертикальные главы: обзор, конструкция, инженерия, «живой свет» с ползунком громкости и три финиша. Всё работает в браузере без видеороликов.',
      feats: ['6 глав: Overview → Finishes, каждая со своей камерой.', 'Световое кольцо реагирует на ползунок громкости.', 'Три покрытия: Graphite, Ember, Glacier.'],
      cardTags: ['Сайт', 'Three.js', '3D'],
      media: { kind: 'img', card: 'assets/halo-hero.jpg', main: 'assets/halo-hero.jpg', alt: 'Первый экран Halo Audio: круглая колонка с янтарным световым кольцом' },
      link: { href: '../halo-audio/index.html', label: 'Открыть сайт' },
      linkNote: 'Демо-концепт · откроется в новой вкладке',
      credits: [['Роль', 'Арт-дирекшн, 3D, фронтенд'], ['Стек', 'Three.js, WebGL, Vanilla JS, CSS'], ['Формат', 'Одностраничный промо-лендинг, 6 глав'], ['Год', '2026']],
      gallery: [
        { src: 'assets/halo-design.jpg', cap: 'Design: «Sound, cast in a circle»' },
        { src: 'assets/halo-live.jpg', cap: 'Living Light: ползунок громкости и световое кольцо' },
        { src: 'assets/halo-fin.jpg', cap: 'Finishes: три металла — один Halo' }
      ]
    },
    {
      id: 'abazhur', num: '07', cat: 'site', span: 'sp7', type: 'Интернет-магазин', year: '2026', metaExtra: '12 товаров · корзина · оформление',
      title: 'АБАЖУР', titleHtml: 'Абажур <em>— магазин света</em>',
      sub: 'Интернет-магазин дизайнерского света: подвесы, торшеры, бра, настольные лампы и ароматы для дома.',
      blurb: 'Полноценный магазин на 12 предметов: каталог, фильтры, корзина, промокод, доставка и оформление заказа — всё на ванильном JS.',
      desc: 'Концепт интернет-магазина дизайнерской светотехники: солнечная витрина, честные карточки и работающая корзина без бэкенда.',
      task: 'Сделать магазин, в котором хочется задержаться: яркая витрина, понятный каталог и рабочая корзина на чистом клиенте.',
      solution: '12 товаров, у каждого — процедурная SVG-иллюстрация, характеристики и цена. Фильтры по категориям, поиск, сортировка, быстрый просмотр, корзина в localStorage, промокод LIGHT10, прогресс до бесплатной доставки от 6 000 ₽ и оформление заказа с валидацией.',
      feats: ['12 предметов · 5 категорий · 3 коллекции.', 'Корзина, промокод −10%, доставка 490 ₽ или бесплатно от 6 000 ₽.', 'Оформление: курьер или самовывоз, оплата картой или при получении.'],
      cardTags: ['Магазин', 'E-commerce', 'JavaScript'],
      media: { kind: 'img', card: 'assets/abazhur-hero.jpg', main: 'assets/abazhur-hero.jpg', alt: 'Главная магазина Абажур: жёлтый экран и синий подвес с тёплым свечением' },
      link: { href: '../abazhur/index.html', label: 'Открыть магазин' },
      linkNote: 'Демо-концепт · оплата не проводится, откроется в новой вкладке',
      credits: [['Роль', 'Дизайн, иллюстрации, фронтенд, логика магазина'], ['Стек', 'Vanilla JS, SVG, CSS, localStorage'], ['Формат', 'SPA-витрина: каталог, корзина, чекаут'], ['Год', '2026']],
      gallery: [
        { src: 'assets/abazhur-grid.jpg', cap: 'Каталог: 12 предметов с процедурными SVG-иллюстрациями' },
        { src: 'assets/abazhur-collections.jpg', cap: 'Коллекции: три подборки света' },
        { src: 'assets/abazhur-product.jpg', cap: 'Быстрый просмотр: характеристики, количество, цена' }
      ]
    },
    {
      id: 'forma', num: '08', cat: 'site', span: 'sp7', type: '3D-конфигуратор · React', year: '2026', metaExtra: 'Three.js · локальный демо-движок цен',
      title: 'FORMA / 01', titleHtml: 'FORMA <em>/ 01</em>',
      sub: 'Конфигуратор модульной печатной техники: 3D-модель, прозрачный расчёт цены и сборка, которой можно поделиться.',
      blurb: 'Промышленный 3D-конфигуратор: собирает устройство из модулей, пересчитывает цену по формулам и отдаёт ссылку на сборку.',
      desc: 'Концепт-сайт вымышленной линейки модульного печатного железа FORMA / 01: интерактивный 3D-конфигуратор, прозрачная смета и техническое досье.',
      task: 'Показать, как выглядит серьёзный продуктовый конфигуратор: не просто покрутить модель, а собрать устройство, увидеть его массу, время печати и цену — и поделиться сборкой.',
      solution: 'React-интерфейс и Three.js-сцена: модель собирается из процедурных деталей, финиши меняют материал, а размер, длина рычага, толщина стенок и заполнение мгновенно пересчитывают смету. Оригинальный бэкенд на FastAPI перенесён в браузерный демо-движок с теми же формулами и контрактом API; сборки и заявки хранятся только в localStorage.',
      feats: ['3 модели, 6 материалов, размеры S/M/L и живое 3D-превью на Three.js.', 'Смета по формулам оригинала: материал, печать, финиш, сборка, наценка и скидка за партию.', 'Короткая ссылка на сборку (?c=), техническое досье и демо-заявка с номером.'],
      cardTags: ['Сайт', 'React', 'Three.js', 'Конфигуратор'],
      media: { kind: 'img', card: 'assets/forma-hero.jpg', main: 'assets/forma-hero.jpg', alt: 'FORMA / 01: 3D-конфигуратор модульного устройства с панелью параметров и сметой' },
      link: { href: '../forma-01/index.html', label: 'Открыть конфигуратор' },
      linkNote: 'Демо-концепт · бренд и цены вымышлены, заказы не отправляются, откроется в новой вкладке',
      credits: [['Роль', 'Адаптация, 3D-сцена, демо-движок цен, вёрстка'], ['Стек', 'React 18, Three.js r169, GSAP, Tailwind, localStorage'], ['Формат', 'Одностраничный 3D-конфигуратор + техническое досье'], ['Год', '2026']],
      gallery: [
        { src: 'assets/forma-hero.jpg', cap: 'Конфигуратор: 3D-модель, параметры и смета в одном экране' },
        { src: 'assets/forma-dossier.jpg', cap: 'Досье: честная пометка о демо-режиме и состав устройства' },
        { src: 'assets/forma-specs.jpg', cap: 'Интерфейс: контракт API, перенесённый в браузерный движок' }
      ]
    },
    {
      id: 'motionlab', num: '09', cat: 'site', span: 'sp5', type: 'Промо-сайт студии · WebGL', year: '2026', metaExtra: 'Three.js · GSAP · 5 секций',
      title: 'MOTION LAB', titleHtml: 'Motion <em>Lab</em>',
      sub: 'Портфолио вымышленной моушен-студии: процедурная 3D-камера, кинетическая типографика и переключение кейсов.',
      blurb: 'Тёмный сайт-визитка моушен-студии: парящая 3D-камера на орбитах, красная типографика и три кейса, меняющие акцент.',
      desc: 'Одностраничный сайт моушен-дизайнера и 3D-артиста: 3D-объект, который живёт по скроллу, «философия» на красном экране и три разбираемых кейса.',
      task: 'Собрать сайт-портфолио студии, где моушен виден с первого экрана: объект, свет и типографика должны работать вместе и не требовать видеороликов.',
      solution: 'Процедурная камера на Three.js — стекло, металл, акцентный свет и орбитальные ленты — парит над страницей и переезжает по секциям через GSAP ScrollTrigger. Ползунок кинетической скорости меняет темп сцены, а переключатель кейсов перекрашивает свет, интерфейс и акценты. Lenis добавляет плавный скролл, который отключается при reduced-motion.',
      feats: ['5 секций: showreel, live 3D, philosophy, works, contact.', 'Полностью процедурная 3D-сцена: без моделей, текстур и стоковых кадров.', 'Три кейса меняют палитру и свет; скорость анимации регулируется ползунком.'],
      cardTags: ['Сайт', 'Three.js', 'GSAP', 'Motion'],
      media: { kind: 'img', card: 'assets/motionlab-hero.jpg', main: 'assets/motionlab-hero.jpg', alt: 'Первый экран MOTION LAB: 3D-камера в красном свете и крупный заголовок MAKE IT MOVE HARD' },
      link: { href: '../motion-lab/index.html', label: 'Открыть сайт' },
      linkNote: 'Демо-концепт · студия и кейсы вымышлены, откроется в новой вкладке',
      credits: [['Роль', 'Адаптация, 3D-сцена, анимация, сборка без CDN'], ['Стек', 'Three.js r169, GSAP + ScrollTrigger, Lenis, Vanilla JS'], ['Формат', 'Одностраничный сайт-портфолио, 5 секций'], ['Год', '2026']],
      gallery: [
        { src: 'assets/motionlab-craft.jpg', cap: 'Live 3D: камера переезжает вправо, ползунок меняет кинетику' },
        { src: 'assets/motionlab-work.jpg', cap: 'Works: переключатель кейсов меняет палитру и свет сцены' },
        { src: 'assets/motionlab-contact.jpg', cap: 'Contact: «Let\'s roll» и честная пометка о демо-концепте' }
      ]
    },
    {
      id: 'par', num: '10', cat: 'site', span: 'sp12', wide: true, type: 'Лендинг кофейни', year: '2026', metaExtra: 'Меню · карта · бронь',
      title: 'ПАР', titleHtml: 'Пар <em>— кофейня и обжарка</em>',
      sub: 'Лендинг маленькой кофейни у парка: тёплая типографика, меню в четырёх вкладках и бронь столика.',
      blurb: 'Тёплый минималистичный лендинг: чашка с паром, меню в четырёх вкладках, схема-карта и бронь.',
      desc: 'Одностраничный сайт маленькой кофейни «ПАР»: своя обжарка, завтраки с 6:30, фильтр дня и столики у окна.',
      task: 'Упаковать характер места в простой сайт: без лишних экранов, но с атмосферой, меню и понятным путём к брони.',
      solution: 'Тёплая палитра (сливки, эспрессо, томат, шалфей), нарисованная чашка с латте-артом и паром, переключаемые вкладки меню с клавиатурной навигацией и демо-форма брони с живым статусом «открыто / закрыто» по часам работы.',
      feats: ['4 раздела меню по 6 позиций; вкладки работают с клавиатуры.', 'Часы работы меняют статус в шапке в реальном времени.', 'Демо-бронь: валидация, маска телефона, экран подтверждения.'],
      cardTags: ['Лендинг', 'Кофейня', 'Vanilla JS'],
      media: { kind: 'img', card: 'assets/par-hero.jpg', main: 'assets/par-hero.jpg', alt: 'Первый экран лендинга ПАР: чашка кофе с латте-артом на тёмной карточке и крупный заголовок' },
      link: { href: '../par/index.html', label: 'Открыть сайт' },
      linkNote: 'Демо-концепт · откроется в новой вкладке',
      credits: [['Роль', 'Дизайн, иллюстрации, вёрстка, JS'], ['Стек', 'HTML, CSS, Vanilla JS, SVG'], ['Формат', 'Одностраничный лендинг кофейни'], ['Год', '2026']],
      gallery: [
        { src: 'assets/par-menu.jpg', cap: 'Меню: вкладки «Кофе», «Не кофе», «Завтраки», «Сладкое»' },
        { src: 'assets/par-mood.jpg', cap: 'Атмосфера: винил, свет и столы' },
        { src: 'assets/par-visit.jpg', cap: 'Контакты: адрес, часы, схема-карта и бронь' }
      ]
    }
  ];

  /* ================= элементы ================= */
  const grid = $('#grid');
  const filterChips = $('#filterChips');
  const filterCount = $('#filterCount');
  const caseEl = $('#case'), caseScroll = $('#caseScroll'), casePaper = $('#casePaper');
  const reelEl = $('#reel'), reelVideo = $('#reelVideo'), reelList = $('#reelList');
  const mmenu = $('#mmenu'), burger = $('#burger'), hdr = $('#hdr');
  const preEl = $('#pre'), preCount = $('#preCount'), preFill = $('#preFill');

  /* ================= сетка работ ================= */
  let filter = 'all';

  function cardHTML(w, i) {
    const isFilm = w.cat === 'motion';
    const wide = !!w.wide;
    const media = isFilm
      ? '<video class="work-video" muted loop playsinline preload="metadata" poster="' + w.media.poster + '" width="432" height="768"><source src="' + w.media.preview + '" type="video/mp4"></video>' +
        '<span class="work-num" aria-hidden="true">' + w.num + '</span>' +
        '<span class="work-hint" aria-hidden="true"><i>▶</i><span class="w-hover">наведите — оживёт</span><span class="w-touch">нажмите — кейс</span></span>'
      : '<img class="work-shot" src="' + w.media.card + '" alt="' + esc(w.media.alt) + '" width="1280" height="800" loading="lazy">' +
        '<span class="work-num" aria-hidden="true">' + w.num + '</span>' +
        '<span class="work-view" aria-hidden="true">открыть кейс ↗</span>';
    const tags = w.cardTags.map(t => '<li>' + esc(t) + '</li>').join('');
    const info = '<div class="work-info">' +
      '<div class="work-top"><h3>' + esc(w.title) + '</h3><span class="work-year">' + w.year + ' · ' + esc(w.type) + '</span></div>' +
      '<p class="work-sub">' + esc(w.blurb) + '</p>' +
      (wide ? '<p class="work-desc">' + esc(w.desc) + '</p>' : '') +
      '<div class="work-foot"><ul class="work-tags">' + tags + '</ul>' +
      (wide ? '<span class="work-cta">Смотреть кейс <span aria-hidden="true">↗</span></span>' : '<span class="work-arrow" aria-hidden="true">↗</span>') +
      '</div></div>';
    const live = (!isFilm && w.link)
      ? '<a class="work-live" href="' + w.link.href + '" target="_blank" rel="noopener" aria-label="Открыть сайт ' + esc(w.title) + ' в новой вкладке">сайт <span aria-hidden="true">↗</span></a>'
      : '';
    return '<article class="work work--' + (isFilm ? 'motion' : 'site') + (wide ? ' work--wide' : '') + ' ' + w.span + '" data-id="' + w.id + '" data-cat="' + w.cat + '" style="--i:' + i + '">' +
      '<button class="work-open" type="button" data-open="' + w.id + '" aria-label="Открыть кейс: ' + esc(w.title) + '">' +
      '<div class="work-media">' + media + '</div>' + info + '</button>' + live + '</article>';
  }

  function bindMotionHover() {
    $$('.work--motion', grid).forEach(card => {
      const v = card.querySelector('video');
      const btn = card.querySelector('.work-open');
      if (!v || !btn) return;
      const play = () => {
        if (REDUCED || !FINE) return;
        card.classList.add('playing');
        const p = v.play();
        if (p && p.catch) p.catch(() => card.classList.remove('playing'));
      };
      const stop = () => {
        try { v.pause(); v.currentTime = 0; } catch (e) {}
        card.classList.remove('playing');
      };
      card.addEventListener('mouseenter', play);
      card.addEventListener('mouseleave', stop);
      btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) play(); });
      btn.addEventListener('blur', stop);
    });
  }

  function renderGrid() {
    const list = WORKS.filter(w => filter === 'all' || w.cat === filter);
    grid.innerHTML = list.map(cardHTML).join('');
    filterCount.textContent = 'Показано ' + list.length + ' из ' + WORKS.length;
    bindMotionHover();
  }

  function setFilter(f) {
    if (!['all', 'motion', 'site'].includes(f)) return;
    filter = f;
    $$('.chip', filterChips).forEach(c => {
      const on = c.dataset.filter === f;
      c.classList.toggle('active', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    renderGrid();
  }

  filterChips.addEventListener('click', e => {
    const chip = e.target.closest('.chip');
    if (chip) setFilter(chip.dataset.filter);
  });

  grid.addEventListener('click', e => {
    const btn = e.target.closest('[data-open]');
    if (btn) openCase(btn.dataset.open);
  });

  /* ================= блокировка прокрутки ================= */
  function syncLock() {
    const lock = caseEl.classList.contains('open') || reelEl.classList.contains('open') || mmenu.classList.contains('open');
    html.classList.toggle('lock', lock);
  }

  /* ================= кейс ================= */
  let caseIndex = -1;
  let lastFocus = null;

  function caseHTML(w, idx) {
    const isFilm = w.cat === 'motion';
    const next = WORKS[(idx + 1) % WORKS.length];
    const film = isFilm ? FILMS[w.film] : null;

    const bar = '<div class="case-bar">' +
      '<button class="case-back" type="button" data-case-close>← Все работы</button>' +
      '<span class="case-count">Кейс ' + w.num + ' / ' + pad2(WORKS.length) + '</span>' +
      '<div class="case-nav"><button type="button" data-case-prev aria-label="Предыдущий кейс">←</button><button type="button" data-case-next aria-label="Следующий кейс">→</button></div>' +
      '</div>';

    const head = '<div class="case-meta"><b>' + w.num + ' / ' + pad2(WORKS.length) + '</b><span>' + esc(w.type) + '</span><span>' + w.year + '</span><span>' + esc(w.metaExtra) + '</span></div>' +
      '<h2 class="case-title" id="caseTitle">' + w.titleHtml + '</h2>' +
      '<p class="case-sub">' + esc(w.sub) + '</p>';

    let visual = '';
    if (isFilm) {
      const durLabel = film.meta.split('· ').pop();
      visual = '<div class="case-visual"><div class="case-film">' +
        '<div class="case-video"><video class="case-loop" muted loop playsinline preload="metadata" poster="' + w.media.poster + '"' + (REDUCED ? '' : ' autoplay') + '><source src="' + w.media.preview + '" type="video/mp4"></video></div>' +
        '<div class="case-film-side">' +
        '<p class="case-label">фильм целиком — в шоуриле</p>' +
        '<p class="case-film-big">' + w.bigLine + '</p>' +
        '<p class="case-film-txt">Превью крутится по кругу без звука. Полную версию со звуком можно включить в плеере — кнопкой ниже.</p>' +
        '<div class="case-actions"><button class="btn btn-lime" type="button" data-reel="' + w.film + '"><span class="play-ic" style="color:inherit">▶</span> Смотреть фильм · ' + durLabel + '</button>' +
        '<button class="btn btn-ghost" type="button" data-reel="0">Шоурил целиком · 1:39</button></div>' +
        '</div></div></div>';
    } else {
      visual = '<div class="case-visual">' +
        '<div class="case-shot"><img src="' + w.media.main + '" alt="' + esc(w.media.alt) + '" width="1280" height="800"></div>' +
        '<div class="case-actions"><a class="btn btn-lime" href="' + w.link.href + '" target="_blank" rel="noopener">' + esc(w.link.label) + ' ↗</a><span class="case-live">' + esc(w.linkNote) + '</span></div>' +
        '</div>';
    }

    const cols = '<div class="case-cols">' +
      '<div class="case-col"><p class="case-label">Задача</p><p>' + esc(w.task) + '</p></div>' +
      '<div class="case-col"><p class="case-label">Решение</p><p>' + esc(w.solution) + '</p></div>' +
      '</div>';

    const feats = '<ul class="case-feats">' + w.feats.map((f, i) => '<li class="case-feat"><b>' + pad2(i + 1) + '</b><span>' + esc(f) + '</span></li>').join('') + '</ul>';

    const gallery = '<div class="case-gal-head"><p class="case-label">Кадры</p><span class="case-gal-count">' + pad2(w.gallery.length) + ' шт.</span></div>' +
      '<div class="case-gallery' + (w.portrait ? ' portrait' : '') + '">' + w.gallery.map(g => '<figure><img src="' + g.src + '" alt="' + esc(g.cap) + '" loading="lazy"><figcaption>' + esc(g.cap) + '</figcaption></figure>').join('') + '</div>';

    const credits = '<div class="case-credits">' + w.credits.map(c => '<div><span>' + esc(c[0]) + '</span><b>' + esc(c[1]) + '</b></div>').join('') + '</div>';

    const nextBlock = '<div class="case-next"><span class="case-next-label">Следующий кейс</span>' +
      '<button class="case-next-btn" type="button" data-open="' + next.id + '"><span>' + next.num + ' — ' + esc(next.title) + '</span><i aria-hidden="true">→</i></button></div>';

    return bar + head + visual + cols + feats + gallery + credits + nextBlock;
  }

  function pauseWorkVideos() {
    $$('.work--motion video', grid).forEach(v => { try { v.pause(); } catch (e) {} });
    $$('.work--motion', grid).forEach(c => c.classList.remove('playing'));
  }

  function openCase(id) {
    const idx = WORKS.findIndex(w => w.id === id);
    if (idx < 0) return;
    const wasOpen = caseEl.classList.contains('open');
    if (!wasOpen) { lastFocus = document.activeElement; pauseWorkVideos(); }
    caseIndex = idx;
    const w = WORKS[idx];
    casePaper.innerHTML = caseHTML(w, idx);
    caseEl.classList.add('open');
    caseEl.setAttribute('aria-hidden', 'false');
    syncLock();
    caseScroll.scrollTop = 0;
    const back = casePaper.querySelector('.case-back');
    if (back) back.focus({ preventScroll: true });
    caseScroll.scrollTop = 0;
    const loop = casePaper.querySelector('.case-loop');
    if (loop && !REDUCED) {
      const p = loop.play();
      if (p && p.catch) p.catch(() => {});
    }
  }

  function closeCase() {
    if (!caseEl.classList.contains('open')) return;
    const loop = casePaper.querySelector('.case-loop');
    if (loop) { try { loop.pause(); } catch (e) {} }
    caseEl.classList.remove('open');
    caseEl.setAttribute('aria-hidden', 'true');
    casePaper.innerHTML = '';
    caseIndex = -1;
    syncLock();
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
  }

  function stepCase(d) {
    if (caseIndex < 0) return;
    const i = (caseIndex + d + WORKS.length) % WORKS.length;
    openCase(WORKS[i].id);
  }

  caseEl.addEventListener('click', e => {
    const t = e.target;
    if (t === caseEl || t === caseScroll) { closeCase(); return; }
    if (t.closest('[data-case-close]')) { closeCase(); return; }
    if (t.closest('[data-case-prev]')) { stepCase(-1); return; }
    if (t.closest('[data-case-next]')) { stepCase(1); return; }
    const r = t.closest('[data-reel]');
    if (r) { openReel(+r.dataset.reel); return; }
    const op = t.closest('[data-open]');
    if (op) { openCase(op.dataset.open); }
  });

  /* ================= шоурил ================= */
  let reelIdx = 0, reelMuted = false, lastReelFocus = null;

  function renderReelList() {
    reelList.innerHTML = FILMS.map((f, i) =>
      '<button class="reel-chip' + (i === reelIdx ? ' active' : '') + '" type="button" data-reel-idx="' + i + '" aria-current="' + (i === reelIdx ? 'true' : 'false') + '">' +
      '<i>' + pad2(i + 1) + '</i><b>' + esc(f.title) + '</b><span>' + esc(f.meta.split('· ').pop()) + '</span></button>'
    ).join('');
  }
  function updateMuteBtn() {
    const b = $('#reelMute');
    b.textContent = reelMuted ? 'Звук: выкл' : 'Звук: вкл';
    b.setAttribute('aria-pressed', reelMuted ? 'false' : 'true');
  }
  function loadReel(autoplay) {
    const f = FILMS[reelIdx];
    try { reelVideo.pause(); } catch (e) {}
    const frame = reelVideo.closest('.reel-frame');
    if (frame) frame.classList.toggle('sq', f.id === 'logo');
    reelVideo.src = f.src;
    reelVideo.poster = f.poster || '';
    reelVideo.muted = reelMuted;
    $('#reelNow').textContent = pad2(reelIdx + 1) + ' / ' + pad2(FILMS.length);
    $('#reelTitle').textContent = f.title;
    $('#reelMeta').textContent = f.meta;
    $('#reelFill').style.width = '0%';
    $('#reelReplay').hidden = true;
    $('#reelPlay').textContent = 'Пауза';
    renderReelList();
    updateMuteBtn();
    try { reelVideo.load(); } catch (e) {}
    if (autoplay) {
      const p = reelVideo.play();
      if (p && p.catch) p.catch(() => {
        // звук мог быть заблокирован — пробуем без звука
        if (!reelMuted) {
          reelMuted = true;
          reelVideo.muted = true;
          updateMuteBtn();
          const p2 = reelVideo.play();
          if (p2 && p2.catch) p2.catch(() => { $('#reelPlay').textContent = 'Смотреть'; });
        } else {
          $('#reelPlay').textContent = 'Смотреть';
        }
      });
    }
  }
  function openReel(idx) {
    if (!reelEl.classList.contains('open')) lastReelFocus = document.activeElement;
    reelIdx = Math.max(0, Math.min(FILMS.length - 1, +idx || 0));
    reelEl.classList.add('open');
    reelEl.setAttribute('aria-hidden', 'false');
    syncLock();
    const loop = casePaper.querySelector('.case-loop');
    if (loop) { try { loop.pause(); } catch (e) {} }
    loadReel(true);
    setTimeout(() => { const c = $('#reelClose'); if (c) c.focus({ preventScroll: true }); }, 60);
  }
  function closeReel() {
    if (!reelEl.classList.contains('open')) return;
    try { reelVideo.pause(); } catch (e) {}
    reelEl.classList.remove('open');
    reelEl.setAttribute('aria-hidden', 'true');
    try { reelVideo.removeAttribute('src'); reelVideo.load(); } catch (e) {}
    syncLock();
    // если плеер открыли из кейса фильма — возвращаем превью-петлю
    const loop = casePaper.querySelector('.case-loop');
    if (loop && caseEl.classList.contains('open') && !REDUCED) {
      const p = loop.play();
      if (p && p.catch) p.catch(() => {});
    }
    if (lastReelFocus && typeof lastReelFocus.focus === 'function') lastReelFocus.focus({ preventScroll: true });
  }
  function stepReel(d) {
    reelIdx = (reelIdx + d + FILMS.length) % FILMS.length;
    loadReel(true);
  }

  $('#openReel').addEventListener('click', () => openReel(0));
  $('#reelClose').addEventListener('click', closeReel);
  $('#reelPrev').addEventListener('click', () => stepReel(-1));
  $('#reelNext').addEventListener('click', () => stepReel(1));
  reelList.addEventListener('click', e => {
    const chip = e.target.closest('[data-reel-idx]');
    if (!chip) return;
    reelIdx = +chip.dataset.reelIdx;
    loadReel(true);
  });
  $('#reelPlay').addEventListener('click', () => {
    if (reelVideo.ended) { reelVideo.currentTime = 0; }
    if (reelVideo.paused) {
      const p = reelVideo.play();
      if (p && p.catch) p.catch(() => {});
    } else {
      reelVideo.pause();
    }
  });
  $('#reelReplay').addEventListener('click', () => {
    reelVideo.currentTime = 0;
    $('#reelReplay').hidden = true;
    const p = reelVideo.play();
    if (p && p.catch) p.catch(() => { $('#reelPlay').textContent = 'Смотреть'; });
  });
  $('#reelMute').addEventListener('click', () => {
    reelMuted = !reelMuted;
    reelVideo.muted = reelMuted;
    updateMuteBtn();
  });
  reelVideo.addEventListener('ended', () => {
    if (reelIdx < FILMS.length - 1) {
      reelIdx += 1;
      loadReel(true);
    } else {
      $('#reelReplay').hidden = false;
      $('#reelPlay').textContent = 'Смотреть';
    }
  });
  reelVideo.addEventListener('timeupdate', () => {
    const d = reelVideo.duration;
    if (d && isFinite(d)) $('#reelFill').style.width = Math.min(100, (reelVideo.currentTime / d) * 100).toFixed(1) + '%';
  });
  reelVideo.addEventListener('play', () => { $('#reelPlay').textContent = 'Пауза'; $('#reelReplay').hidden = true; });
  reelVideo.addEventListener('pause', () => { if (!reelVideo.ended) $('#reelPlay').textContent = 'Смотреть'; });
  reelVideo.addEventListener('loadedmetadata', () => { if (reelEl.classList.contains('open')) $('#reelFill').style.width = '0%'; });

  /* ================= мобильное меню ================= */
  const mClose = $('#mClose');
  function openMnav() {
    mmenu.classList.add('open');
    mmenu.setAttribute('aria-hidden', 'false');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Закрыть меню');
    syncLock();
    setTimeout(() => { if (mClose) mClose.focus({ preventScroll: true }); }, 60);
  }
  function closeMnav(restoreFocus) {
    if (!mmenu.classList.contains('open')) return;
    mmenu.classList.remove('open');
    mmenu.setAttribute('aria-hidden', 'true');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    syncLock();
    if (restoreFocus !== false) burger.focus({ preventScroll: true });
  }
  burger.addEventListener('click', () => { if (mmenu.classList.contains('open')) closeMnav(); else openMnav(); });
  mClose.addEventListener('click', () => closeMnav());
  $$('#mmenu nav a').forEach(a => a.addEventListener('click', () => closeMnav(false)));
  window.addEventListener('resize', () => { if (innerWidth > 920) closeMnav(false); });

  /* ================= клавиатура ================= */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (reelEl.classList.contains('open')) { closeReel(); return; }
      if (caseEl.classList.contains('open')) { closeCase(); return; }
      if (mmenu.classList.contains('open')) { closeMnav(); return; }
    }
    if (caseEl.classList.contains('open') && !reelEl.classList.contains('open') && !mmenu.classList.contains('open')) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepCase(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepCase(1); }
    }
  });

  /* ================= шапка ================= */
  function onScroll() { hdr.classList.toggle('scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ================= активный раздел ================= */
  const navLinks = $$('.nav a, #mmenu nav a');
  const navSecs = ['works', 'about', 'process', 'contact'].map(id => document.getElementById(id)).filter(Boolean);
  function syncNav() {
    if (!navSecs.length) return;
    const line = innerHeight * 0.35;
    let cur = null;
    navSecs.forEach(s => { if (s.getBoundingClientRect().top <= line) cur = s; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) cur = navSecs[navSecs.length - 1];
    navLinks.forEach(a => a.classList.toggle('active', !!cur && a.getAttribute('href') === '#' + cur.id));
  }
  window.addEventListener('scroll', syncNav, { passive: true });
  window.addEventListener('resize', syncNav);
  syncNav();

  /* ================= тост и копирование email ================= */
  const toastEl = $('#toast');
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }
  const copyBtn = $('#copyMail');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const text = copyBtn.dataset.mail || 'kokpupsik@gmail.com';
      let ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          ok = true;
        }
      } catch (e) {}
      if (!ok) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        try { ok = document.execCommand('copy'); } catch (e) {}
        ta.remove();
      }
      showToast(ok ? 'Email скопирован: ' + text : 'Email: ' + text);
    });
  }

  /* ================= появление секций ================= */
  const rvEls = $$('.rv');
  if (REDUCED || !('IntersectionObserver' in window)) {
    rvEls.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -4% 0px' });
    rvEls.forEach(el => io.observe(el));
    setTimeout(() => {
      rvEls.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) el.classList.add('in');
      });
    }, 600);
  }

  /* ================= кастомный курсор ================= */
  (function cursorInit() {
    if (!FINE || REDUCED) return;
    const cur = $('#cur');
    if (!cur) return;
    let tx = -100, ty = -100, cx = -100, cy = -100, seen = false, raf = null;
    function tick() {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      if (Math.abs(tx - cx) > 0.3 || Math.abs(ty - cy) > 0.3) raf = requestAnimationFrame(tick);
      else raf = null;
    }
    document.addEventListener('mousemove', e => {
      tx = e.clientX; ty = e.clientY;
      if (!seen) { seen = true; cx = tx; cy = ty; cur.classList.add('on'); }
      const t = e.target;
      cur.classList.toggle('hover', !!(t && t.closest && t.closest('a,button,video,.work-open')));
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    document.addEventListener('mousedown', () => cur.classList.add('down'));
    document.addEventListener('mouseup', () => cur.classList.remove('down'));
    document.documentElement.addEventListener('mouseleave', () => cur.classList.remove('on'));
    document.documentElement.addEventListener('mouseenter', () => cur.classList.add('on'));
  })();

  /* ================= прелоадер ================= */
  const preSeen = (() => { try { return sessionStorage.getItem('pf_seen') === '1'; } catch (e) { return false; } })();
  function finishPreloader() {
    preEl.classList.add('done');
    html.classList.add('ready');
    html.classList.remove('prelock');
    try { sessionStorage.setItem('pf_seen', '1'); } catch (e) {}
    setTimeout(() => { preEl.style.display = 'none'; }, 1050);
  }
  if (REDUCED || preSeen) {
    preEl.style.display = 'none';
    html.classList.add('ready');
    html.classList.remove('prelock');
  } else {
    html.classList.add('prelock');
    let loaded = false, doneCalled = false;
    const started = performance.now();
    const DUR = 650;
    window.addEventListener('load', () => { loaded = true; });
    if (document.readyState === 'complete') loaded = true;
    function doneCount() {
      if (doneCalled) return;
      doneCalled = true;
      preCount.textContent = '100';
      preFill.style.width = '100%';
      setTimeout(finishPreloader, 140);
    }
    function skip() {
      if (doneCalled) return;
      loaded = true;
      doneCount();
    }
    preEl.addEventListener('click', skip);
    document.addEventListener('keydown', e => {
      if (html.classList.contains('ready')) return;
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); skip(); }
    });
    function frame(now) {
      const el = Math.min(1, Math.max(0, (now - started) / DUR));
      const eased = 1 - Math.pow(1 - el, 2.2);
      const cap = loaded ? 100 : 94;
      const val = Math.round(eased * cap);
      preCount.textContent = val;
      preFill.style.width = val + '%';
      if (el < 1 || !loaded) { requestAnimationFrame(frame); }
      else doneCount();
    }
    requestAnimationFrame(frame);
    // страховка, если ресурсы грузятся дольше, чем хотелось бы
    setTimeout(() => { loaded = true; if (!doneCalled) doneCount(); }, 2400);
  }

  /* ================= запуск ================= */
  renderGrid();
  updateMuteBtn();

  // отладочный хук для QA
  window.__pf = {
    WORKS, FILMS, setFilter, renderGrid, openCase, closeCase, stepCase, openReel, closeReel, loadReel, stepReel, openMnav, closeMnav,
    get filter() { return filter; },
    get caseIndex() { return caseIndex; },
    get reelIdx() { return reelIdx; },
    get reelMuted() { return reelMuted; }
  };
})();
