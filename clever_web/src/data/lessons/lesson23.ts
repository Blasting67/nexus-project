import type { RichLessonContent } from './richLessonTypes'

export const LESSON_23: RichLessonContent = {
  id: '2.3',
  hook: {
    title: 'Un elefante en una alberca infantil',
    text: 'Si compras $5,000 MXN de una acción muy negociada, tu orden se llena al instante y el precio ni se entera. Ahora imagina que manejas un fondo y necesitas comprar $500 millones de dólares de esa misma acción. Si lanzas una sola orden a mercado, te comes todas las ofertas de venta en segundos y el precio sube en tu contra: terminas pagando mucho más caro.',
    question: {
      prompt: '¿Dónde encontraría ese fondo, de golpe, a miles de personas vendiendo al mismo tiempo?',
      options: [
        'En medio de un día tranquilo, cuando casi nadie opera',
        'Justo debajo de un soporte obvio, donde muchos tienen su stop-loss de venta',
        'En cualquier momento: siempre hay vendedores de sobra',
        'Solo en la apertura del mercado',
      ],
      answer: 1,
      explanation:
        'Cuando el precio cae un poco debajo de un soporte evidente, se disparan muchos [[stop-loss]] de venta al mismo tiempo. Esa avalancha de ventas es justo la [[contrapartida]] que un gran comprador necesita. En esta lección verás cómo queda esa huella en la gráfica.',
    },
  },
  chapters: [
    {
      id: 'liquidez',
      kicker: 'CAPÍTULO 1',
      title: 'Dónde se esconde la liquidez',
      icon: 'fa-solid fa-water',
      blocks: [
        { type: 'step', title: 'Piscinas de liquidez' },
        {
          type: 'simple',
          text: 'Los grandes participantes no pueden comprar ni vender cuando quieren: necesitan que alguien esté del otro lado en cantidades enormes.',
          example: 'Es como querer vender 10 toneladas de mango: no lo haces en una tiendita, lo haces en la central de abastos, donde hay muchos compradores juntos.',
        },
        {
          type: 'text',
          paragraphs: [
            'Una [[piscina de liquidez|pool]] es una zona donde se acumulan muchas órdenes pendientes. Las más claras están en dos lugares:',
            'Arriba de máximos iguales (Equal Highs) o de resistencias obvias: ahí esperan los stop-loss de quienes vendieron en corto (que al activarse se convierten en compras) y las órdenes de compra de quienes esperan una ruptura.',
            'Abajo de mínimos iguales (Equal Lows) o de soportes obvios: ahí esperan los stop-loss de quienes compraron (que al activarse se convierten en ventas) y las órdenes de venta de quienes esperan una ruptura hacia abajo.',
            'A este enfoque se le conoce como [[Smart Money Concepts|smc]] (SMC). Es una forma de leer la gráfica, no una fórmula mágica: explica por qué el precio suele visitar esos extremos obvios antes de su movimiento real.',
          ],
        },
        { type: 'step', title: 'El barrido de liquidez' },
        {
          type: 'text',
          paragraphs: [
            'Un [[barrido de liquidez|sweep]] (Liquidity Sweep) es una incursión rápida del precio más allá de un extremo obvio: dispara los stops acumulados, usa esas órdenes como contrapartida y se regresa casi de inmediato, cerrando de vuelta dentro del rango anterior.',
            'La huella típica es una vela con una mecha larga que perfora el nivel y un cierre claramente del otro lado.',
          ],
        },
        {
          type: 'chart',
          prompt: 'Este activo marcó tres mínimos casi iguales cerca de $2,000. Toca la vela que barrió la liquidez de abajo.',
          chart: {
            candles: [
              { o: 2060, h: 2062.62, l: 2032.11, c: 2035 },
              { o: 2035, h: 2037.64, l: 2009.44, c: 2012 },
              { o: 2012, h: 2013.19, l: 1999.68, c: 2001 },
              { o: 2001, h: 2027.83, l: 1999.2, c: 2025 },
              { o: 2025, h: 2050.58, l: 2022.55, c: 2048 },
              { o: 2048, h: 2049.84, l: 2028.02, c: 2030 },
              { o: 2030, h: 2033.06, l: 2000.22, c: 2003 },
              { o: 2003, h: 2024.25, l: 2000.97, c: 2022 },
              { o: 2022, h: 2041.93, l: 2020.14, c: 2040 },
              { o: 2040, h: 2042.69, l: 2015.43, c: 2018 },
              { o: 2018, h: 2019.93, l: 2000.16, c: 2002 },
              { o: 2002, h: 2010.85, l: 2001.1, c: 2010 },
              { o: 2010, h: 2042, l: 1970, c: 2040 },
              { o: 2040, h: 2065.28, l: 2036.7, c: 2062 },
              { o: 2062, h: 2088.38, l: 2059.56, c: 2085 },
              { o: 2085, h: 2085.96, l: 2077.1, c: 2078 },
              { o: 2078, h: 2098.33, l: 2076.04, c: 2096 },
            ],
            levels: [{ price: 2000, label: 'Mín.', tone: 'warn' }],
          },
          answer: [12],
          hint: 'Busca la vela cuya mecha bajó claramente de $2,000 pero que cerró muy arriba.',
          explanation:
            'Abrió en $2,010, bajó hasta $1,970 (1.5% debajo del soporte, donde estaban los stops), y cerró en $2,040. Dejó una mecha inferior de $40 y un cierre firme arriba de $2,000: un barrido clásico. Después el precio subió con fuerza.',
        },
        { type: 'step', title: 'Mitos sobre los barridos' },
        {
          type: 'myths',
          items: [
            {
              myth: 'Si el precio perfora un soporte, siempre es una ruptura y hay que vender.',
              truth: 'Primero mira el cierre. Si la vela regresa con fuerza dentro del rango y deja una mecha larga, puede ser un barrido de stops y no una ruptura real.',
            },
            {
              myth: 'Los grandes fondos «cazan» a propósito el stop de cada persona.',
              truth: 'No se trata de nadie en particular: los stops se juntan en lugares obvios y esa concentración de órdenes es útil para quien necesita llenar una orden grande.',
            },
          ],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Por qué un fondo que quiere comprar mucho busca zonas con muchas órdenes de venta?',
              options: [
                'Porque la ley se lo exige',
                'Para tener contrapartida suficiente sin empujar el precio en su contra',
                'Porque ahí las comisiones son cero',
                'Porque así evita usar velas japonesas',
              ],
              answer: 1,
              explanation: 'Sin contrapartida abundante, una orden enorme consume el libro y sufre un deslizamiento fuerte.',
            },
            {
              prompt: '¿Qué diferencia a un barrido de liquidez de una ruptura real?',
              options: [
                'El barrido cierra de vuelta dentro del rango y deja una mecha larga',
                'El barrido siempre tiene más volumen',
                'La ruptura real nunca deja mechas',
                'No hay ninguna diferencia',
              ],
              answer: 0,
              explanation: 'En el barrido, el precio perfora el nivel solo un momento y se regresa. En la ruptura real, los cierres se quedan del otro lado.',
            },
          ],
        },
      ],
    },
    {
      id: 'zonas',
      kicker: 'CAPÍTULO 2',
      title: 'Huellas del desplazamiento: Order Blocks y FVG',
      icon: 'fa-solid fa-shoe-prints',
      blocks: [
        { type: 'step', title: 'Order Block' },
        {
          type: 'text',
          paragraphs: [
            'Un [[Order Block|ob]] (bloque de órdenes) es la última vela de color contrario antes de un movimiento fuerte que rompe la estructura anterior (a esa ruptura se le llama [[BOS|bos]], Break of Structure).',
            'Bullish Order Block (zona de demanda): la última vela roja antes de una subida fuerte que rompe máximos. Si el precio regresa a esa zona, puede encontrar compradores de nuevo.',
            'Bearish Order Block (zona de oferta): la última vela verde antes de una caída fuerte que rompe mínimos.',
          ],
        },
        {
          type: 'chart',
          prompt: 'Después de una caída lenta, el precio sube con fuerza y rompe el máximo anterior. Toca el Bullish Order Block.',
          chart: {
            candles: [
              { o: 120, h: 120.2, l: 118.18, c: 118.4 },
              { o: 118.4, h: 119.82, l: 118.13, c: 119.6 },
              { o: 119.6, h: 119.85, l: 117.56, c: 117.8 },
              { o: 117.8, h: 119.08, l: 117.54, c: 118.9 },
              { o: 118.9, h: 119.14, l: 116.83, c: 117.2 },
              { o: 117.2, h: 118.32, l: 117.05, c: 118.1 },
              { o: 118.1, h: 118.4, l: 115.9, c: 116.2 },
              { o: 116.2, h: 120.6, l: 116.0, c: 120.3 },
              { o: 120.3, h: 124.1, l: 120.0, c: 123.8 },
              { o: 123.8, h: 125.0, l: 122.6, c: 124.6 },
              { o: 124.6, h: 124.88, l: 122.81, c: 123.1 },
              { o: 123.1, h: 123.48, l: 120.92, c: 121.2 },
              { o: 121.2, h: 123.1, l: 120.86, c: 122.8 },
              { o: 122.8, h: 126.15, l: 122.43, c: 125.6 },
            ],
            levels: [{ price: 119.85, label: 'BOS', tone: 'ink', to: 8 }],
          },
          answer: [6],
          hint: 'Busca la última vela roja justo antes de las velas verdes grandes que rompen la línea BOS.',
          explanation: 'La vela roja que cerró en $116.20 fue la última antes del impulso que rompió el máximo de $119.85. Esa zona ($115.90 a $118.40) es el Bullish Order Block.',
        },
        { type: 'step', title: 'Fair Value Gap' },
        {
          type: 'text',
          paragraphs: [
            'Un [[Fair Value Gap|fvg]] (FVG, brecha de valor justo) aparece cuando el precio se mueve tan rápido que deja un hueco. Se mide con tres velas seguidas:',
            'FVG alcista: el máximo de la vela 1 queda por debajo del mínimo de la vela 3. El espacio entre esos dos precios lo cruzó solo la vela 2, sin que nadie operara ahí con calma.',
            'FVG bajista: el mínimo de la vela 1 queda por encima del máximo de la vela 3.',
            'El precio suele regresar a «rellenar» una parte del hueco; al punto medio (50%) se le llama consequent encroachment. Pero no siempre regresa: en tendencias muy fuertes puede dejarlo atrás.',
          ],
        },
        {
          type: 'formula',
          title: 'Fair Value Gap alcista',
          formula: 'Máximo(vela 1) < Mínimo(vela 3)',
          parts: [
            { symbol: 'Máximo(vela 1)', meaning: 'el precio más alto de la primera vela: el piso del hueco' },
            { symbol: 'Mínimo(vela 3)', meaning: 'el precio más bajo de la tercera vela: el techo del hueco' },
            { symbol: 'Punto medio', meaning: '(piso + techo) ÷ 2' },
          ],
          note: 'Si las mechas de la vela 1 y la vela 3 se tocan, no hay FVG.',
        },
        { type: 'step', title: 'Calcula un FVG' },
        {
          type: 'calc',
          prompt: 'Vela 1 tiene máximo $50.00, la vela 2 sube con fuerza hasta $54.00 y la vela 3 tiene mínimo $51.50. ¿Cuál es el punto medio del FVG?',
          data: ['Máximo de la vela 1: $50.00', 'Vela 2: sube hasta $54.00', 'Mínimo de la vela 3: $51.50'],
          answer: 50.75,
          tolerance: 0.006,
          prefix: '$',
          hint: 'El hueco va del máximo de la vela 1 al mínimo de la vela 3. Saca el promedio de esos dos precios.',
          solution: ['$50.00 < $51.50, así que sí hay FVG alcista', 'El hueco va de $50.00 a $51.50: mide $1.50', 'Punto medio = ($50.00 + $51.50) ÷ 2 = $50.75'],
        },
        {
          type: 'warning',
          title: 'Trampa frecuente: operar cualquier bloque o hueco',
          text: 'Un Order Block o un FVG aislado tiene poca probabilidad. Revisa primero que haya habido ruptura de estructura (BOS) y que la tendencia de la temporalidad mayor no vaya en contra.',
        },
        { type: 'step', title: 'Une las piezas' },
        {
          type: 'match',
          prompt: 'Une cada concepto con lo que lo confirma.',
          pairs: [
            { left: 'Piscina de liquidez', right: 'Máximos o mínimos iguales, visibles para todos' },
            { left: 'Barrido de liquidez', right: 'Perfora el extremo y cierra de vuelta con mecha larga' },
            { left: 'Order Block', right: 'Lo sigue un impulso que rompe un máximo o mínimo previo' },
            { left: 'Fair Value Gap', right: 'Las mechas de la vela 1 y la vela 3 no se tocan' },
          ],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Cómo se define un Bullish Order Block?',
              options: [
                'Cualquier vela verde con poco volumen',
                'La última vela roja antes de una subida fuerte que rompe la estructura',
                'El promedio de las últimas 4 velas',
                'La vela con la mecha más larga del día',
              ],
              answer: 1,
              explanation: 'Es la última vela contraria (roja) antes del desplazamiento alcista que rompe un máximo previo.',
            },
            {
              prompt: '¿Todos los Order Blocks y FVG son respetados por el precio?',
              options: ['Sí, siempre', 'No: son zonas probables, y en tendencias fuertes el precio puede pasarlos de largo', 'Solo los FVG', 'Solo en criptomonedas'],
              answer: 1,
              explanation: 'Son referencias de probabilidad, no garantías.',
            },
          ],
        },
      ],
    },
    {
      id: 'flujo',
      kicker: 'CAPÍTULO 3',
      title: 'Order Flow: quién empuja de verdad',
      icon: 'fa-solid fa-arrow-right-arrow-left',
      blocks: [
        { type: 'step', title: 'La cinta y el Volume Delta' },
        {
          type: 'text',
          paragraphs: [
            'Las velas resumen precios ya cerrados. El [[Order Flow|orderflow]] mira por dentro: quién usó órdenes límite (pasivas, esperando en el libro) y quién usó órdenes a mercado (agresivas, que cruzan el spread).',
            'La [[cinta|tape]] (Time & Sales) es la lista en tiempo real de cada operación: precio, tamaño y si se ejecutó contra el Bid o contra el Ask.',
            'El [[Volume Delta|delta]] resta las dos fuerzas en una vela: compras agresivas (al Ask) menos ventas agresivas (al Bid).',
          ],
        },
        {
          type: 'formula',
          title: 'Volume Delta',
          formula: 'Delta = Volumen agresivo al Ask − Volumen agresivo al Bid',
          parts: [
            { symbol: 'Volumen al Ask', meaning: 'compras hechas con orden a mercado' },
            { symbol: 'Volumen al Bid', meaning: 'ventas hechas con orden a mercado' },
          ],
          note: 'Un Delta positivo indica más compra agresiva; uno negativo, más venta agresiva.',
        },
        { type: 'step', title: 'Calcula el Delta' },
        {
          type: 'calc',
          prompt: 'Al perforarse un soporte de $100, en una vela se ejecutaron 12,000 contratos de compra a mercado y 16,500 contratos de venta a mercado. ¿Cuál es el Volume Delta?',
          data: ['Compras agresivas (al Ask): 12,000', 'Ventas agresivas (al Bid): 16,500'],
          answer: -4500,
          tolerance: 0.5,
          hint: 'Resta las ventas agresivas a las compras agresivas. El resultado puede ser negativo.',
          solution: ['Delta = 12,000 − 16,500 = −4,500 contratos', 'Hubo fuerte venta a mercado. Lo importante es qué hace el precio después.'],
        },
        { type: 'step', title: 'Absorción o ruptura real' },
        {
          type: 'sort',
          prompt: 'El Delta fue muy negativo bajo el soporte de $100. Según lo que pasa después, ¿qué fue?',
          bins: [
            { id: 'absorb', label: 'Absorción', icon: 'fa-solid fa-shield-halved' },
            { id: 'break', label: 'Ruptura real', icon: 'fa-solid fa-arrow-trend-down' },
          ],
          items: [
            { text: 'El precio recupera $100.20 y el Delta gira a +2,100', bin: 'absorb', why: 'Órdenes límite de compra se tragaron toda la venta y ahora empujan los compradores.' },
            { text: 'El precio cae a $98.50 y el Delta llega a −9,000 sin rebote', bin: 'break', why: 'La venta agresiva sigue ganando: no hay nadie absorbiendo.' },
            { text: 'Hay muchas ventas a mercado pero el precio deja de caer y cierra arriba de $100', bin: 'absorb', why: 'Mucha venta sin que el precio avance es la señal clásica de absorción.' },
            { text: 'Cada vela cierra más abajo con Delta cada vez más negativo', bin: 'break', why: 'Iniciativa vendedora real y sostenida.' },
          ],
        },
        {
          type: 'more',
          title: 'Ojo: el Order Flow real no existe en todos los mercados',
          paragraphs: [
            'Calcular la cinta y el Delta con exactitud requiere datos operación por operación de un libro de órdenes centralizado, como los futuros de CME o el libro de un exchange específico.',
            'En Forex al contado no hay un libro central único, así que no se puede medir el Order Flow real de todo el mercado.',
          ],
        },
        { type: 'step', title: 'Analiza con rigor' },
        {
          type: 'order',
          prompt: 'Ordena cómo analizar con rigor un posible barrido de liquidez.',
          steps: [
            'Revisar la tendencia en una temporalidad mayor',
            'Ubicar los máximos o mínimos iguales más obvios',
            'Esperar a que el precio los perfore y cierre de vuelta',
            'Confirmar con una ruptura de estructura o con absorción',
            'Definir stop-loss y tamaño de posición antes de entrar',
          ],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿En qué mercado puedes obtener la cinta y el Volume Delta exactos?',
              options: ['En Forex al contado', 'En futuros regulados como CME o en el libro de un exchange específico', 'En un gráfico Heikin Ashi', 'En cualquier gráfico de líneas'],
              answer: 1,
              explanation: 'Se necesita un registro centralizado de cada operación ejecutada.',
            },
          ],
        },
      ],
    },
  ],
  closing: {
    selfCheck: [
      'Sé por qué los grandes participantes necesitan contrapartida.',
      'Puedo ubicar piscinas de liquidez y reconocer un barrido.',
      'Puedo identificar un Order Block y calcular un Fair Value Gap.',
      'Entiendo qué mide el Volume Delta y en qué mercados es confiable.',
    ],
    practice: [
      {
        title: 'Busca mínimos iguales',
        text: 'En la gráfica de 4 horas de un activo que conozcas, marca dos o tres mínimos casi iguales y observa qué hizo el precio la siguiente vez que los visitó.',
      },
      {
        title: 'Encuentra un FVG',
        text: 'Busca un movimiento fuerte de tres velas y revisa si las mechas de la primera y la tercera se tocan. Si no, marca el hueco y su punto medio.',
      },
    ],
    sources: [{ label: 'CME Group: educación sobre futuros y libro de órdenes', url: 'https://www.cmegroup.com/education.html' }],
  },
  glossary: {
    'stop-loss': { term: 'Stop-loss', definition: 'Orden que cierra tu operación automáticamente si el precio llega al nivel de pérdida que fijaste.' },
    contrapartida: { term: 'Contrapartida', definition: 'Quien está del otro lado de tu operación: si compras, alguien te tiene que vender.' },
    pool: { term: 'Piscina de liquidez', definition: 'Zona donde se acumulan órdenes pendientes y stop-loss, como arriba de máximos iguales o debajo de mínimos iguales.' },
    sweep: { term: 'Barrido de liquidez', definition: 'El precio perfora un extremo obvio, activa los stops y se regresa rápido dentro del rango.' },
    smc: { term: 'Smart Money Concepts', definition: 'Forma de leer la gráfica que se enfoca en dónde se concentran las órdenes de los grandes participantes.' },
    ob: { term: 'Order Block', definition: 'La última vela de color contrario antes de un impulso que rompe la estructura.' },
    bos: { term: 'BOS', definition: 'Break of Structure: el precio rompe un máximo o un mínimo importante anterior.' },
    fvg: { term: 'Fair Value Gap', definition: 'Hueco que deja un movimiento muy rápido: las mechas de la vela 1 y la vela 3 no se tocan.' },
    orderflow: { term: 'Order Flow', definition: 'Análisis de las órdenes que se ejecutan: quién compra o vende de forma agresiva y quién espera en el libro.' },
    tape: { term: 'Cinta (Time & Sales)', definition: 'Registro en tiempo real de cada operación ejecutada, con su precio y tamaño.' },
    delta: { term: 'Volume Delta', definition: 'Compras agresivas menos ventas agresivas en un periodo.' },
  },
}
