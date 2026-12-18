/* ---------------------------------------------------------------
   MAX WAX PRO: каталог товарів і цін (єдине джерело).
   Використовується і сторінкою (window.MWP_CATALOG),
   і серверною функцією /api/order (require), яка за цим
   прайсом перераховує суму замовлення. Змінюєте ціну: тут.
   gallery: фото товару; photoKey (старі товари): ключ у window.__PRODUCT_PHOTOS__.
   Які категорії показувати на сайті, задає VISIBLE_CATS в index.html.
   --------------------------------------------------------------- */
(function(root){
var CATALOG = [
  // 1. PRO (дропси). Фото: фронт, зворот, дропси у відкритому пакеті
  { cat:"pro", id:"pro-pro-red", name:"PRO Red", temp:"+25°C … +45°C", scent:"аромат полуниці", scentEn:"strawberry scent",
    gallery:[
      {src:"images/pro-red-front.jpg", alt:"пакет, фронт", altEn:"bag, front"},
      {src:"images/pro-red-back.jpg", alt:"пакет, зворот з етикеткою", altEn:"bag, back label"},
      {src:"images/pro-red-drops.webp", alt:"дропси крупним планом", altEn:"pellets close up"}
    ],
    variants:[
      {label:"Дропси, 500 г", labelEn:"Pellets, 500 g", short:"500 г", shortEn:"500 g", price:1620, sale:1136, eur:34},
      {label:"Дропси, 1 кг", labelEn:"Pellets, 1 kg", short:"1 кг", shortEn:"1 kg", price:2320, sale:1696, eur:49}
    ] },
  { cat:"pro", id:"pro-pro-yellow", name:"PRO Yellow", temp:"+18°C … +25°C", scent:"аромат лимона", scentEn:"lemon scent",
    gallery:[
      {src:"images/pro-yellow-front.jpg", alt:"пакет, фронт", altEn:"bag, front"},
      {src:"images/pro-yellow-back.jpg", alt:"пакет, зворот з етикеткою", altEn:"bag, back label"},
      {src:"images/pro-yellow-drops.webp", alt:"дропси крупним планом", altEn:"pellets close up"}
    ],
    variants:[
      {label:"Дропси, 500 г", labelEn:"Pellets, 500 g", short:"500 г", shortEn:"500 g", price:1620, sale:1136, eur:34},
      {label:"Дропси, 1 кг", labelEn:"Pellets, 1 kg", short:"1 кг", shortEn:"1 kg", price:2320, sale:1696, eur:49}
    ] },
  { cat:"pro", id:"pro-pro-green", name:"PRO Green", temp:"+5°C … +18°C", scent:"аромат кави", scentEn:"coffee scent",
    gallery:[
      {src:"images/pro-green-front.jpg", alt:"пакет, фронт", altEn:"bag, front"},
      {src:"images/pro-green-back.jpg", alt:"пакет, зворот з етикеткою", altEn:"bag, back label"},
      {src:"images/pro-green-drops.webp", alt:"дропси крупним планом", altEn:"pellets close up"}
    ],
    variants:[
      {label:"Дропси, 500 г", labelEn:"Pellets, 500 g", short:"500 г", shortEn:"500 g", price:1620, sale:1136, eur:34},
      {label:"Дропси, 1 кг", labelEn:"Pellets, 1 kg", short:"1 кг", shortEn:"1 kg", price:2320, sale:1696, eur:49}
    ] },
  { cat:"pro", id:"pro-pro-blue", name:"PRO Blue", temp:"−20°C … +5°C", scent:"аромат кокосу", scentEn:"coconut scent",
    gallery:[
      {src:"images/pro-blue-front.jpg", alt:"пакет, фронт", altEn:"bag, front"},
      {src:"images/pro-blue-back.jpg", alt:"пакет, зворот з етикеткою", altEn:"bag, back label"},
      {src:"images/pro-blue-drops.webp", alt:"дропси крупним планом", altEn:"pellets close up"}
    ],
    variants:[
      {label:"Дропси, 500 г", labelEn:"Pellets, 500 g", short:"500 г", shortEn:"500 g", price:1620, sale:1136, eur:34},
      {label:"Дропси, 1 кг", labelEn:"Pellets, 1 kg", short:"1 кг", shortEn:"1 kg", price:2320, sale:1696, eur:49}
    ] },

  // 2. Wax Warmer (шайба 320 г для воскоплаву + 2 кульки по 20 г; сторінка /warmer).
  // Кольорові шайби 1350 грн / 29 €, Ultimate 1700 грн / 36 € (рішення власника 2026-12-11, курс ~47 грн/€ як у PRO і Diamond).
  { cat:"warmer", id:"warmer-red", name:"Wax Warmer Red", temp:"+25°C … +45°C", tempEn:"+25°C … +45°C", scent:"аромат полуниці", scentEn:"strawberry scent",
    gallery:[{src:"images/warmer-red.webp", alt:"шайба 320 г", altEn:"320 g puck"}],
    variants:[{label:"Шайба 320 г + 2 компенсаційні кульки по 20 г + фіксатори ланцюга", labelEn:"320 g puck + 2 top-up balls of 20 g + chain holders", short:"360 г", shortEn:"360 g", price:1350, eur:29}] },
  { cat:"warmer", id:"warmer-yellow", name:"Wax Warmer Yellow", temp:"+18°C … +25°C", tempEn:"+18°C … +25°C", scent:"аромат лимона", scentEn:"lemon scent",
    gallery:[{src:"images/warmer-yellow.webp", alt:"шайба 320 г", altEn:"320 g puck"}],
    variants:[{label:"Шайба 320 г + 2 компенсаційні кульки по 20 г + фіксатори ланцюга", labelEn:"320 g puck + 2 top-up balls of 20 g + chain holders", short:"360 г", shortEn:"360 g", price:1350, eur:29}] },
  { cat:"warmer", id:"warmer-green", name:"Wax Warmer Green", temp:"+5°C … +18°C", tempEn:"+5°C … +18°C", scent:"аромат кави", scentEn:"coffee scent",
    gallery:[{src:"images/warmer-green.webp", alt:"шайба 320 г", altEn:"320 g puck"}],
    variants:[{label:"Шайба 320 г + 2 компенсаційні кульки по 20 г + фіксатори ланцюга", labelEn:"320 g puck + 2 top-up balls of 20 g + chain holders", short:"360 г", shortEn:"360 g", price:1350, eur:29}] },
  { cat:"warmer", id:"warmer-blue", name:"Wax Warmer Blue", temp:"−20°C … +5°C", tempEn:"−20°C … +5°C", scent:"аромат кокоса", scentEn:"coconut scent",
    gallery:[{src:"images/warmer-blue.webp", alt:"шайба 320 г", altEn:"320 g puck"}],
    variants:[{label:"Шайба 320 г + 2 компенсаційні кульки по 20 г + фіксатори ланцюга", labelEn:"320 g puck + 2 top-up balls of 20 g + chain holders", short:"360 г", shortEn:"360 g", price:1350, eur:29}] },
  { cat:"warmer", id:"warmer-power", name:"Wax Warmer Power", temp:"Для електровелосипедів", tempEn:"For e-bikes",
    gallery:[{src:"images/warmer-power.webp", alt:"шайба 320 г", altEn:"320 g puck"}],
    variants:[{label:"Шайба 320 г + 2 компенсаційні кульки по 20 г + фіксатори ланцюга", labelEn:"320 g puck + 2 top-up balls of 20 g + chain holders", short:"360 г", shortEn:"360 g", price:1350, eur:29}] },
  { cat:"warmer", id:"warmer-gravel", name:"Wax Warmer Gravel", temp:"Бездоріжжя, пил, волога", tempEn:"Off-road, dust, wet",
    gallery:[{src:"images/warmer-gravel.webp", alt:"шайба 320 г", altEn:"320 g puck"}],
    variants:[{label:"Шайба 320 г + 2 компенсаційні кульки по 20 г + фіксатори ланцюга", labelEn:"320 g puck + 2 top-up balls of 20 g + chain holders", short:"360 г", shortEn:"360 g", price:1350, eur:29}] },
  { cat:"warmer", id:"warmer-ultimate", name:"Wax Warmer Ultimate", temp:"+20°C … +45°C, WS₂ + MoS₂ + BN, нагрів 95°C", tempEn:"+20°C … +45°C, WS₂ + MoS₂ + BN, melt at 95°C", scent:"аромат кави і чорниці", scentEn:"coffee and blueberry scent",
    gallery:[{src:"images/warmer-ultimate.webp", alt:"шайба 320 г", altEn:"320 g puck"}],
    variants:[{label:"Шайба 320 г (WS₂ + MoS₂ + BN) + 2 кульки Royal Eggs Black Diamond + дегризер 2×25 г + фіксатор ланцюга", labelEn:"320 g puck (WS₂ + MoS₂ + BN) + 2 Royal Eggs Black Diamond balls + degreaser 2×25 g + chain holder", short:"360 г", shortEn:"360 g", price:1700, eur:36}] },

  // 3. Royal Eggs NB (з нітридом бору)
  { cat:"bn", id:"bn-royal-eggs-nb-red", name:"Royal Eggs NB Red", temp:"+25°C … +45°C", photoKey:"red",
    variants:[{label:"NB, 500 г", labelEn:"NB, 500 g", price:1737},{label:"Компенсаційні шарики, 250 г", labelEn:"Top-up balls, 250 g", price:901}] },
  { cat:"bn", id:"bn-royal-eggs-nb-yellow", name:"Royal Eggs NB Yellow", temp:"+18°C … +25°C", photoKey:"yellow",
    variants:[{label:"NB, 500 г", labelEn:"NB, 500 g", price:1737},{label:"Компенсаційні шарики, 250 г", labelEn:"Top-up balls, 250 g", price:901}] },
  { cat:"bn", id:"bn-royal-eggs-nb-green", name:"Royal Eggs NB Green", temp:"+5°C … +18°C", photoKey:"green",
    variants:[{label:"NB, 500 г", labelEn:"NB, 500 g", price:1737},{label:"Компенсаційні шарики, 250 г", labelEn:"Top-up balls, 250 g", price:901}] },
  { cat:"bn", id:"bn-royal-eggs-nb-blue", name:"Royal Eggs NB Blue", temp:"−20°C … +5°C", photoKey:"blue",
    variants:[{label:"NB, 500 г", labelEn:"NB, 500 g", price:1737},{label:"Компенсаційні шарики, 250 г", labelEn:"Top-up balls, 250 g", price:901}] },

  // 4. Флагман Royal Eggs Diamond (сторінка /diamond). Нагрів 90°C, 3 хв (як на етикетках).
  // Ціна 2350 грн; 50 €: на 1 € дорожче за PRO 1 кг (49 €), рішення власника
  { cat:"diamond", id:"diamond-royal-eggs-black-diamond", name:"Royal Eggs Black Diamond",
    temp:"+15°C … +45°C, нагрів 90°C (3 хв)", tempEn:"+15°C … +45°C, heat to 90°C (3 min)", photoKey:"diamond-red",
    scent:"аромат кави", scentEn:"coffee scent",
    variants:[{label:"Комплект: 500 г (24 сфери) + 2 шайби-дегризери + 2 сфери по 20 г + фіксатор", labelEn:"Kit: 500 g (24 spheres) + 2 degreaser discs + 2 spheres of 20 g + chain holder", price:2350, eur:50}] },
  { cat:"diamond", id:"diamond-royal-eggs-ice-diamond", name:"Royal Eggs Ice Diamond",
    temp:"−10°C … +15°C, нагрів 90°C (3 хв)", tempEn:"−10°C … +15°C, heat to 90°C (3 min)", photoKey:"blue",
    scent:"аромат чорниці", scentEn:"blueberry scent",
    variants:[{label:"Комплект: 500 г (сині сфери) + 2 шайби-дегризери + 2 сфери по 20 г + фіксатор", labelEn:"Kit: 500 g (blue spheres) + 2 degreaser discs + 2 spheres of 20 g + chain holder", price:2350, eur:50}] },
  { cat:"diamond", id:"diamond-royal-eggs-diamond-pearl", name:"Royal Eggs Diamond Pearl",
    temp:"+12°C … +25°C, велостанок, нагрів 90°C (3 хв)", tempEn:"+12°C … +25°C, indoor trainer, heat to 90°C (3 min)", photoKey:null,
    scent:"аромат ванілі", scentEn:"vanilla scent",
    variants:[{label:"Комплект: віск 500 г + дегризер + фіксатор ланцюга + серветка + рукавички", labelEn:"Kit: 500 g wax + degreaser + chain holder + cloth + gloves", price:2350, eur:50}] },

  // 5. CHAIN DE-WAXER (New Chain Activator), сторінка /dewaxer. Тверда присадка для нових ланцюгів.
  // Упаковка 4 шайби по 25 г (100 г), як на фото пакета; 480 грн / 15 € (рішення власника 2026-12-11). Колір під сезон, як віск.
  { cat:"degreaser", id:"dewaxer-red", name:"Chain De-Waxer Red", temp:"+25°C … +45°C, літо", tempEn:"+25°C … +45°C, summer",
    gallery:[{src:"images/dewaxer-red.webp", alt:"пакет 100 г і шайба 25 г", altEn:"100 g pouch and a 25 g disc"}],
    variants:[{label:"4 шайби по 25 г (100 г), на 8 нових ланцюгів", labelEn:"4 discs of 25 g (100 g), for 8 new chains", short:"100 г", shortEn:"100 g", price:480, eur:15}] },
  { cat:"degreaser", id:"dewaxer-yellow", name:"Chain De-Waxer Yellow", temp:"+18°C … +25°C, помірна погода", tempEn:"+18°C … +25°C, mild weather",
    gallery:[{src:"images/dewaxer-yellow.webp", alt:"пакет 100 г і шайба 25 г", altEn:"100 g pouch and a 25 g disc"}],
    variants:[{label:"4 шайби по 25 г (100 г), на 8 нових ланцюгів", labelEn:"4 discs of 25 g (100 g), for 8 new chains", short:"100 г", shortEn:"100 g", price:480, eur:15}] },
  { cat:"degreaser", id:"dewaxer-green", name:"Chain De-Waxer Green", temp:"+5°C … +18°C, міжсезоння", tempEn:"+5°C … +18°C, shoulder season",
    gallery:[{src:"images/dewaxer-green.webp", alt:"пакет 100 г і шайба 25 г", altEn:"100 g pouch and a 25 g disc"}],
    variants:[{label:"4 шайби по 25 г (100 г), на 8 нових ланцюгів", labelEn:"4 discs of 25 g (100 g), for 8 new chains", short:"100 г", shortEn:"100 g", price:480, eur:15}] },
  { cat:"degreaser", id:"dewaxer-blue", name:"Chain De-Waxer Blue", temp:"−20°C … +5°C, холод", tempEn:"−20°C … +5°C, cold",
    gallery:[{src:"images/dewaxer-blue.webp", alt:"пакет 100 г і шайба 25 г", altEn:"100 g pouch and a 25 g disc"}],
    variants:[{label:"4 шайби по 25 г (100 г), на 8 нових ланцюгів", labelEn:"4 discs of 25 g (100 g), for 8 new chains", short:"100 г", shortEn:"100 g", price:480, eur:15}] },
  { cat:"degreaser", id:"degreaser-active-foam-degreaser", name:"Active Foam Degreaser", temp:"Концентрат для б/у ланцюгів і касет", tempEn:"Concentrate for used chains and cassettes", photoKey:null,
    variants:[{label:"Рідкий концентрат, 500 мл", labelEn:"Liquid concentrate, 500 ml", price:814}] },
  // 6. STING WAX (ROYAL STING), віск для лиж і сноубордів, сторінка /sting.
  // Ціни в євро: курс НБУ 48,46 грн/€ (на 21.12.2026) + 4%, до цілого євро (рішення власника 2026-12-18).
  // Відправка з 28.12.2026 (передзамовлення, див. STING_SHIP_FROM у js/sting.js і js/index.js).
  { cat:"sting", id:"sting-cryo-venom", name:"ROYAL STING Cryo Venom", temp:"−15°C … −30°C", tempEn:"−15°C … −30°C", scent:"аромат: мохіто", scentEn:"mojito scent",
    gallery:[{src:"images/sting-cryo-venom-front.webp", alt:"брусок 200 г", altEn:"200 g bar"}],
    variants:[
      {label:"Брусок 200 г", labelEn:"Bar, 200 g", short:"200 г", shortEn:"200 g", price:850, eur:18},
      {label:"Брусок 333 г", labelEn:"Bar, 333 g", short:"333 г", shortEn:"333 g", price:1300, eur:28}
    ] },
  { cat:"sting", id:"sting-blue-hornet", name:"ROYAL STING Blue Hornet", temp:"−6°C … −16°C", tempEn:"−6°C … −16°C", scent:"аромат: чорна смородина", scentEn:"blackcurrant scent",
    gallery:[{src:"images/sting-blue-hornet-front.webp", alt:"брусок 200 г", altEn:"200 g bar"}],
    variants:[
      {label:"Брусок 200 г", labelEn:"Bar, 200 g", short:"200 г", shortEn:"200 g", price:850, eur:18},
      {label:"Брусок 333 г", labelEn:"Bar, 333 g", short:"333 г", shortEn:"333 g", price:1300, eur:28}
    ] },
  { cat:"sting", id:"sting-hyper-drone", name:"ROYAL STING Hyper Drone", temp:"−8°C … +2°C", tempEn:"−8°C … +2°C", scent:"аромат: ваніль", scentEn:"vanilla scent",
    gallery:[{src:"images/sting-hyper-drone-front.webp", alt:"брусок 200 г", altEn:"200 g bar"}],
    variants:[
      {label:"Брусок 200 г", labelEn:"Bar, 200 g", short:"200 г", shortEn:"200 g", price:850, eur:18},
      {label:"Брусок 333 г", labelEn:"Bar, 333 g", short:"333 г", shortEn:"333 g", price:1300, eur:28}
    ] },
  { cat:"sting", id:"sting-solar-rush", name:"ROYAL STING Solar Rush", temp:"0°C … +10°C", tempEn:"0°C … +10°C", scent:"аромат: персик", scentEn:"peach scent",
    gallery:[{src:"images/sting-solar-rush-front.webp", alt:"брусок 200 г", altEn:"200 g bar"}],
    variants:[
      {label:"Брусок 200 г", labelEn:"Bar, 200 g", short:"200 г", shortEn:"200 g", price:850, eur:18},
      {label:"Брусок 333 г", labelEn:"Bar, 333 g", short:"333 г", shortEn:"333 g", price:1300, eur:28}
    ] },
  { cat:"sting", id:"sting-race-speed", name:"ROYAL STING Race / Speed Edition", temp:"−4°C … −18°C, h-BN", tempEn:"−4°C … −18°C, h-BN", scent:"аромат: еспресо", scentEn:"espresso scent",
    gallery:[{src:"images/sting-race-speed-front.webp", alt:"брусок 200 г", altEn:"200 g bar"}],
    variants:[
      {label:"Брусок 200 г", labelEn:"Bar, 200 g", short:"200 г", shortEn:"200 g", price:1250, eur:27},
      {label:"Брусок 333 г", labelEn:"Bar, 333 g", short:"333 г", shortEn:"333 g", price:1890, eur:41}
    ] },
  { cat:"sting", id:"sting-royal-swarm", name:"ROYAL STING Royal Swarm", temp:"−16°C … +10°C", tempEn:"−16°C … +10°C",
    gallery:[{src:"images/sting-royal-swarm.webp", alt:"набір 3 × 333 г", altEn:"kit of 3 × 333 g"}],
    variants:[{label:"Набір 1 кг: Blue Hornet, Hyper Drone, Solar Rush по 333 г", labelEn:"1 kg kit: Blue Hornet, Hyper Drone, Solar Rush, 333 g each", short:"1 кг", shortEn:"1 kg", price:3500, eur:75}] }
];
// Акція. Поки триває (до SALE.until), діє variant.sale замість variant.price.
// Після дати ціни повертаються самі; щоб прибрати акцію раніше, поставте active:false.
var SALE = { active: true, until: "2026-11-30T21:59:59Z", label: "Black Friday −20%" }; // 30.11 23:59 за Києвом
function saleOn(now){ return SALE.active && (now === undefined ? Date.now() : now) < Date.parse(SALE.until); }
function currentPrice(variant, now){ return (variant.sale && saleOn(now)) ? variant.sale : variant.price; }
// Ціни в євро (variant.eur) для відвідувачів не з України. Задає власник, без курсу;
// доставка за кордон рахується окремо. Акція на євро-ціни не діє.
function priceFor(variant, currency, now){
  if(currency === 'EUR'){ return typeof variant.eur === 'number' ? variant.eur : null; }
  return currentPrice(variant, now);
}
CATALOG.SALE = SALE; CATALOG.saleOn = saleOn; CATALOG.currentPrice = currentPrice; CATALOG.priceFor = priceFor;
if (typeof module !== 'undefined' && module.exports) { module.exports = CATALOG; }
else { root.MWP_CATALOG = CATALOG; }
})(this);
