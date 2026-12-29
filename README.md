# ¿Cuántas llevo?

App web para el móvil que cuenta lo que bebes en una noche y te enseña cómo vas.

- **Contador** de copas, birras o vinos y chupitos con un toque. Se enciende una bombilla de la guirnalda por cada bebida.
- **Cada copa a tu gusto**: ron cola, whisky cola, vodka limón, gin tonic, 20 cócteles y tus propios extras. Ajustas refresco, hielos, limón y lo cargada que va, y ves calorías, gramos de alcohol y cuánto te sube.
- **Nivel tinkie winkie** del 1 al 10 con cada bebida.
- **Historial y estadísticas**: curva de cada noche, bebidas por semana, a qué ritmo subes, días que sales y cómo te cargas los cubatas.
- **Tu perfil**: 🐣 no bebo nada, 🍺 bebedor ocasional o 🎉 rey de la borrachera. Regula cuánto te sube el porcentaje con cada copa.
- **Ajustes ordenados**: perfil, cómo vas hoy y modo claro u oscuro, cada uno con lo que tienes puesto a la vista. Los enlaces a GitHub y para dar una estrella al repositorio salen aquí y al compartir.
- **¿Cómo llegas hoy?**: comida y sueño de cada noche, y regla si el perfil es «Mujer», que suben o bajan el porcentaje.
- **Agua, tentempiés y pitis**: un toque en la barra de abajo. Picar algo hace que lo siguiente te suba menos y cada piti suma un poco.
- **Tinkie winkie con reloj**: en cada bebida la app te sugiere un nivel según tu porcentaje y tú puedes poner otro. La cara del limón parte de tu última nota y baja según pasan las horas; el registro guarda lo que pusiste.
- **Objetivo de agua**: vasos y litros, con el objetivo de uno por bebida.
- **Resaca**: al día siguiente la app te pregunta cuánta tienes, y las estadísticas la cruzan con lo que bebiste y el agua.
- **Apuntar varias de golpe**: si se te ha olvidado ir apuntando, sumas cuántas de cada y se apuntan a una cada 30 minutos hasta ahora, o repartidas entre las horas que pongas.
- **Si te equivocas**: arriba a la derecha, junto a los ajustes, tienes deshacer, rehacer y empezar de nuevo (pide confirmación). También puedes tocar cualquier bebida para corregirla.
- **Compartir**: una imagen en formato story con cómo vas, desde el menú de compartir del móvil o por WhatsApp, Telegram y X. Eliges qué se ve.
- **Modo claro y oscuro**: cambia solo según la hora (claro de 8:00 a 20:00) o lo fijas en ajustes.

Los datos se guardan solo en el navegador del móvil. No hay servidor, cuentas ni analítica. Desde ajustes puedes guardar y recuperar una copia.

## Publicarla en GitHub Pages

En el repositorio: **Settings → Pages → Build and deployment → Deploy from a branch**, rama `main`, carpeta `/docs`. Ahí está la web estática ya compilada.

Después de cada cambio, ejecuta `npm run build` y sube también `docs/`. La versión de la caché se calcula sola, así que los móviles que ya la tienen instalada reciben la nueva.

## En local

```sh
npm install
npm run dev      # desarrollo
npm test         # cálculos, recetas y guardado
npm run build    # compila en docs/
npm run preview  # sirve lo compilado
```

## Cómo se calcula

- Gramos de alcohol: ml × graduación × 0,789.
- Alcohol en sangre: fórmula de Widmark, gramos ÷ (peso × factor corporal), con factor 0,68 (hombre), 0,55 (mujer) o 0,61 (media).
- Se eliminan 0,12 g/L por hora, algo por debajo de la media habitual de 0,15.
- El medidor va del 0 al 200%. El 100% de borrachera equivale a 1,5 g/L si no bebes nada, 2 g/L si eres ocasional y 2,5 g/L si eres el rey. Los g/L no cambian con el perfil, y los avisos de ir fuerte saltan siempre a partir de 1,5 g/L.
- Ajustes de la noche, aproximados y solo sobre el porcentaje: comer poco ×1,2 o mucho ×0,85; dormir poco ×1,15 o demasiado ×1,05; regla ×1,05 (la evidencia es escasa y varía mucho entre personas). El agua no cambia el porcentaje.
- Tentempié: ×0,87 a lo que se bebe entre 30 minutos antes y 2 horas después. No baja el alcohol que ya está en la sangre ni quita los avisos de ir fuerte.
- Pitis: +2% por cada uno de las últimas 2 horas, con un tope del +10%. Nunca resta.
- Calorías: 7,1 kcal por gramo de alcohol, más refresco y azúcar. Cuanto más hielo, menos refresco cabe.

### De dónde salen el tentempié y los pitis

Tentempié, con evidencia razonable:

- [Fisher y otros, 2020](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7185312/): 21 personas en ayunas. Un picoteo salado de 210 kcal bajó el pico de alcohol alrededor de un 25% frente a no comer. El estudio probaba una barrita comercial.
- [Jones y Jönsson, 1994](https://store.astm.org/jfs13687j.html): 10 hombres. Beber después de desayunar dejó el pico un 36% más bajo que en ayunas.

Aplicamos la mitad del 25% porque el punto de partida de la app ya es haber comido normal, no ayunas. La ventana de tiempo es una aproximación nuestra.

Pitis, con evidencia escasa y contradictoria:

- [Johnson y otros, BMJ 1991](https://agris.fao.org/search/en/records/65dee6330f3e94b9e5d28756): 8 fumadores. Fumando, el estómago se vacía más despacio y el pico de alcohol sale más bajo (11,1 frente a 13,5 mmol/l) porque se absorbe más tarde.
- [Perkins y otros, 1995](https://pubmed.ncbi.nlm.nih.gov/7659768/): la nicotina rebajó la sensación de ir borracho. Kouri y otros, 2004, encontraron lo contrario.
- [Jackson y otros, 2013](https://pubmed.ncbi.nlm.nih.gov/23200149/): con las mismas copas, los días de beber mucho, fumar más se asoció a más resaca.

No hay un multiplicador publicado para esto. El +2% es una decisión prudente nuestra: notar menos el alcohol no es llevar menos, así que fumar nunca baja el porcentaje.

Las cifras salen de resúmenes y fuentes secundarias, no de los artículos completos.

Son estimaciones. No sirven para decidir si puedes conducir ni como dato médico. Si has bebido, no conduzcas. Emergencias: 112.

## Créditos

React, Vite y Tailwind CSS. Componentes de [shadcn/ui](https://ui.shadcn.com) (licencia MIT) adaptados al tema, con sus animaciones: tw-animate-css, Vaul, Sonner y Recharts.

Tipografías [Elsie Swash Caps](https://fonts.google.com/specimen/Elsie+Swash+Caps) y [Montserrat](https://fonts.google.com/specimen/Montserrat), licencia SIL OFL (textos en `public/licenses/`). Diseño revisado con las pautas de [Impeccable](https://github.com/pbakaus/impeccable).
