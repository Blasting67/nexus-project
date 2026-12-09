import type { RichLessonContent } from './richLessonTypes'

export const LESSON_32: RichLessonContent = {
  id: '3.2',
  hook: {
    title: 'Manejar mirando el retrovisor',
    text: 'Imagina que manejas mirando solo el espejo retrovisor. Ves muy bien si vienes saliendo de una curva o si llevas una recta larga, pero nunca ves lo que está diez metros adelante. Un día el camino gira de golpe… y tú te enteras unos segundos tarde.',
    question: {
      prompt: 'Una herramienta que promedia los precios de los últimos días, ¿qué problema tiene siempre?',
      options: ['Ninguno: muestra el precio de mañana', 'Llega tarde: reacciona después de que el precio ya se movió', 'Solo funciona con criptomonedas', 'Cambia los precios de cierre'],
      answer: 1,
      explanation:
        'Toda [[media móvil|media]] se calcula con precios que ya ocurrieron, así que siempre tiene [[retraso|lag]]. En esta lección verás por qué unas medias llegan menos tarde que otras y cómo usarlas sin pedirles que adivinen el futuro.',
    },
  },
  chapters: [
    {
      id: 'basicas',
      kicker: 'CAPÍTULO 1',
      title: 'SMA y EMA: los dos modelos base',
      icon: 'fa-solid fa-chart-line',
      blocks: [
        { type: 'step', title: 'Qué es una media móvil' },
        {
          type: 'text',
          paragraphs: [
            'Una [[media móvil|media]] es un promedio que se actualiza con cada vela nueva: entra el dato de hoy y sale el más viejo. Dibuja una línea suave encima del precio y limpia el ruido de las subidas y bajadas diarias.',
            'El número de periodos (N) decide su carácter. Con más periodos, la línea es más suave pero tiene más [[retraso|lag]]. Con menos periodos, va más pegada al precio pero se sacude más.',
          ],
        },
        {
          type: 'formula',
          title: 'Media Móvil Simple (SMA)',
          formula: 'SMA = (Cierre 1 + Cierre 2 + … + Cierre N) ÷ N',
          parts: [
            { symbol: 'N', meaning: 'el número de velas que promedias' },
            { symbol: 'Peso de cada día', meaning: 'el mismo: el cierre de hace 20 días cuenta igual que el de hoy' },
          ],
          note: 'Por tratar igual a todos los días, la SMA tarda en enterarse de un giro brusco.',
        },
        {
          type: 'formula',
          title: 'Media Móvil Exponencial (EMA)',
          formula: 'EMA nueva = EMA anterior + α × (Cierre nuevo − EMA anterior)',
          parts: [
            { symbol: 'α', meaning: 'el multiplicador: 2 ÷ (N + 1)' },
            { symbol: 'Cierre nuevo − EMA anterior', meaning: 'qué tan lejos quedó el precio de la media' },
          ],
          note: 'La EMA le da más peso a los precios recientes, por eso reacciona antes que la SMA del mismo periodo.',
        },
        { type: 'widget', widget: 'ma-lab' },
        { type: 'step', title: 'Calcula el multiplicador' },
        {
          type: 'calc',
          prompt: '¿Cuál es el multiplicador α de una EMA de 20 periodos? Escríbelo con 4 decimales.',
          data: ['Fórmula: α = 2 ÷ (N + 1)', 'N = 20'],
          answer: 0.0952,
          tolerance: 0.0002,
          hint: 'Suma 1 a los periodos y divide 2 entre ese resultado.',
          solution: [
            'α = 2 ÷ (20 + 1) = 2 ÷ 21 = 0.0952',
            'Cada cierre nuevo mueve la EMA 20 en un 9.52% de la diferencia',
            'Con N = 10 sería 2 ÷ 11 = 0.1818: más grande, así que la EMA 10 reacciona más rápido',
          ],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Por qué la SMA reacciona más lento que la EMA del mismo periodo?',
              options: ['Porque usa precios del futuro', 'Porque le da el mismo peso a todos los cierres, incluidos los más viejos', 'Porque solo usa máximos', 'Porque tiene más periodos'],
              answer: 1,
              explanation: 'La EMA le da más peso a lo reciente; la SMA reparte el peso en partes iguales.',
            },
          ],
        },
      ],
    },
    {
      id: 'velocidad',
      kicker: 'CAPÍTULO 2',
      title: 'De la más lenta a la más rápida',
      icon: 'fa-solid fa-gauge-high',
      blocks: [
        { type: 'step', title: 'La jerarquía de velocidad' },
        {
          type: 'cards',
          flipLabel: 'Ver más',
          backLabel: 'en la práctica',
          hint: 'Toca cada media para ver para qué sirve.',
          cards: [
            {
              icon: 'fa-solid fa-hourglass-half',
              title: 'SMMA · Suavizada',
              front: 'La más lenta. Conserva memoria de todo el historial y suaviza cada dato nuevo muy poco a poco.',
              back: 'Sirve para ver tendencias de fondo muy limpias, pero tarda mucho en girar.',
            },
            {
              icon: 'fa-solid fa-equals',
              title: 'SMA · Simple',
              front: 'Promedio común: todos los días pesan igual.',
              back: 'La SMA 200 es el filtro clásico para saber si la tendencia de largo plazo es alcista o bajista.',
            },
            {
              icon: 'fa-solid fa-bolt',
              title: 'EMA · Exponencial',
              front: 'Más peso a lo reciente gracias al multiplicador α.',
              back: 'La EMA 21 es muy usada como soporte dinámico en Swing Trading.',
            },
            {
              icon: 'fa-solid fa-stairs',
              title: 'LWMA · Ponderada lineal',
              front: 'Pesos que crecen en escalera: el dato más reciente pesa más, el anterior un poco menos, y así.',
              back: 'Es más rápida que la EMA tradicional.',
            },
            {
              icon: 'fa-solid fa-forward',
              title: 'DEMA · Exponencial doble',
              front: 'Creada por Patrick Mulloy en 1994. Calcula una segunda EMA sobre la primera para medir el retraso y restarlo.',
              back: 'No es «la EMA por dos»: resta el desfase y mantiene la línea suave.',
            },
            {
              icon: 'fa-solid fa-forward-fast',
              title: 'TEMA · Exponencial triple',
              front: 'También de Mulloy: tres capas de suavizado para cancelar todavía más retraso.',
              back: 'DEMA y TEMA son útiles en Scalping o Day Trading, donde importa reaccionar rápido.',
            },
          ],
        },
        {
          type: 'order',
          prompt: 'Ordena las medias de la más lenta a la más rápida.',
          steps: ['SMMA', 'SMA', 'EMA', 'LWMA', 'DEMA', 'TEMA'],
        },
        { type: 'step', title: 'Pisos móviles y cruces' },
        {
          type: 'text',
          paragraphs: [
            'En una tendencia alcista sana, muchos operadores compran cuando el precio retrocede a una media importante, como la EMA 21. Por eso esa línea funciona como un piso móvil o [[soporte dinámico|dinamico]].',
            'Los cruces comparan una media rápida con una lenta. El [[Cruce Dorado|golden]] ocurre cuando la media de 50 periodos cruza por arriba de la de 200: confirmación alcista de mediano y largo plazo. El [[Cruce de la Muerte|death]] es lo contrario: la de 50 cruza por debajo de la de 200.',
          ],
        },
        {
          type: 'warning',
          title: 'Cuidado con los mercados de lado',
          text: 'Cuando no hay tendencia, el precio cruza la media hacia arriba y hacia abajo una y otra vez, y genera señales falsas seguidas («serruchos» o whipsaws). Nunca uses una sola media como regla absoluta ni operes sin stop-loss.',
        },
        {
          type: 'case',
          icon: 'fa-solid fa-landmark',
          title: 'El Cruce de la Muerte del S&P 500 en 2020',
          story:
            'En marzo de 2020, por la pandemia de COVID-19, el S&P 500 se desplomó y tocó su mínimo el 23 de marzo. Su Cruce de la Muerte, cuando la SMA 50 cayó debajo de la SMA 200, apareció hasta el 30 de marzo: una semana después del piso. Quien vendió por esa señal lo hizo casi en el punto más bajo, justo antes de una recuperación muy fuerte.',
          flags: [
            'Los cruces de 50 y 200 días usan medio año o más de datos: siempre confirman tarde.',
            'En una caída muy rápida, la señal puede llegar cuando lo peor ya pasó.',
            'Un cruce sirve para entender la estructura de largo plazo, no para elegir el día exacto de entrada o salida.',
          ],
          lesson: 'Las medias móviles describen el camino recorrido. Úsalas como mapa de la tendencia, no como bola de cristal.',
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'La SMA 50 de un índice cruza por arriba de su SMA 200. ¿Cómo se llama esta señal?',
              options: ['Cruce de la Muerte', 'Cruce Dorado', 'Squeeze', 'Flip S/R'],
              answer: 1,
              explanation: 'Es la confirmación alcista clásica de mediano y largo plazo.',
            },
          ],
        },
      ],
    },
    {
      id: 'ichimoku',
      kicker: 'CAPÍTULO 3',
      title: 'Ichimoku: el equilibrio de un vistazo',
      icon: 'fa-solid fa-cloud',
      blocks: [
        { type: 'step', title: 'Las cinco piezas de Ichimoku' },
        {
          type: 'text',
          paragraphs: [
            'Ichimoku Kinko Hyo («gráfico de equilibrio de un vistazo») lo creó el periodista japonés Goichi Hosoda. A diferencia de las medias normales, sus líneas usan el punto medio entre el precio más alto y el más bajo de distintos bloques de tiempo, y proyectan zonas hacia el futuro.',
          ],
        },
        {
          type: 'match',
          prompt: 'Une cada línea de Ichimoku con lo que calcula.',
          pairs: [
            { left: 'Tenkan-sen', right: 'Punto medio de los últimos 9 periodos' },
            { left: 'Kijun-sen', right: 'Punto medio de los últimos 26 periodos' },
            { left: 'Chikou Span', right: 'El cierre de hoy dibujado 26 periodos atrás' },
            { left: 'Senkou Span B', right: 'Punto medio de 52 periodos, proyectado 26 hacia adelante' },
          ],
        },
        {
          type: 'text',
          paragraphs: [
            'Senkou Span A es el promedio entre Tenkan-sen y Kijun-sen, proyectado 26 periodos hacia adelante. El espacio entre Senkou A y B es la [[Nube Kumo|kumo]]: un mapa de soportes y resistencias hacia el futuro. Una nube gruesa es una zona más difícil de atravesar que una delgada.',
          ],
        },
        {
          type: 'sort',
          prompt: '¿Qué sesgo indica cada posición del precio respecto a la nube?',
          bins: [
            { id: 'up', label: 'Sesgo alcista', icon: 'fa-solid fa-arrow-up' },
            { id: 'down', label: 'Sesgo bajista', icon: 'fa-solid fa-arrow-down' },
            { id: 'flat', label: 'Indecisión', icon: 'fa-solid fa-arrows-left-right' },
          ],
          items: [
            { text: 'El precio cotiza por encima de la nube', bin: 'up', why: 'El techo de la nube suele funcionar como soporte en los retrocesos.' },
            { text: 'El precio cotiza por debajo de la nube', bin: 'down', why: 'La nube queda arriba como resistencia.' },
            { text: 'El precio se mueve dentro de la nube', bin: 'flat', why: 'Consolidación: el mercado no ha decidido.' },
            { text: 'Tenkan-sen cruza por arriba de Kijun-sen, con el precio sobre la nube', bin: 'up', why: 'Es como el cruce de una media rápida sobre una lenta.' },
          ],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Hacia dónde se dibuja el Chikou Span?',
              options: ['26 periodos hacia el futuro', '26 periodos hacia atrás', '9 periodos hacia adelante', 'No se desplaza'],
              answer: 1,
              explanation: 'Toma el cierre actual y lo dibuja 26 periodos atrás para comparar el precio de hoy con el de entonces.',
            },
          ],
        },
      ],
    },
  ],
  closing: {
    selfCheck: [
      'Sé calcular una SMA y una EMA, y explicar por qué la EMA reacciona antes.',
      'Ordeno las medias de la más lenta a la más rápida.',
      'Reconozco un Cruce Dorado y un Cruce de la Muerte, y sé que llegan tarde.',
      'Sé leer el sesgo del precio respecto a la Nube Kumo.',
    ],
    practice: [
      { title: 'Calcula a mano', text: 'Toma los últimos 5 cierres de una acción, calcula su SMA 5 y luego la EMA del sexto día con α = 2 ÷ 6.' },
      { title: 'SMA 50 contra DEMA 50', text: 'En una gráfica de 15 minutos pon las dos medias y observa cuál gira primero en un cambio brusco.' },
      { title: 'Diagnóstico con Ichimoku', text: 'En una gráfica diaria, decide si el precio está arriba, abajo o dentro de la nube, y qué tan gruesa es.' },
    ],
    sources: [{ label: 'Análisis del Cruce de la Muerte del 30 de marzo de 2020 en el S&P 500', url: 'https://seekingalpha.com/instablog/150144-erik-conley/5427730-death-cross-corrected' }],
  },
  glossary: {
    media: { term: 'Media móvil', definition: 'Promedio del precio que se actualiza con cada vela nueva y dibuja una línea suave.' },
    lag: { term: 'Retraso (lag)', definition: 'La distancia en tiempo y precio entre el precio actual y la media. Toda media llega tarde.' },
    dinamico: { term: 'Soporte dinámico', definition: 'Una media que funciona como piso móvil porque muchos compran cuando el precio la toca.' },
    golden: { term: 'Cruce Dorado', definition: 'La media de 50 periodos cruza por arriba de la de 200. Confirmación alcista de largo plazo.' },
    death: { term: 'Cruce de la Muerte', definition: 'La media de 50 periodos cruza por debajo de la de 200. Advertencia bajista de largo plazo.' },
    kumo: { term: 'Nube Kumo', definition: 'Zona entre Senkou Span A y B en Ichimoku. Marca soportes y resistencias hacia el futuro.' },
  },
}
