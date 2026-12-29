# ¿Cuántas llevo?

App web para el móvil que cuenta lo que bebes en una noche y te enseña cómo vas.

- **Contador** de copas, birras o vinos y chupitos con un toque. Se enciende una bombilla de la guirnalda por cada bebida.
- **Cada copa a tu gusto**: ron cola, whisky cola, vodka limón, gin tonic, 20 cócteles y tus propios extras. Ajustas refresco, hielos, limón y lo cargada que va, y ves calorías, gramos de alcohol y cuánto te sube.
- **Nivel tinkie winkie** del 1 al 10 con cada bebida.
- **Historial y estadísticas**: curva de cada noche, bebidas por semana, a qué ritmo subes, días que sales y cómo te cargas los cubatas.
- **Tu perfil**: 🐣 no bebo nada, 🍺 bebedor ocasional o 🎉 rey de la borrachera. Regula cuánto te sube el porcentaje con cada copa.
- **¿Cómo llegas hoy?**: comida y sueño de cada noche, y regla si el perfil es «Mujer», que suben o bajan el porcentaje.
- **Agua**: vasos y litros, con el objetivo de uno por bebida.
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
- Calorías: 7,1 kcal por gramo de alcohol, más refresco y azúcar. Cuanto más hielo, menos refresco cabe.

Son estimaciones. No sirven para decidir si puedes conducir ni como dato médico. Si has bebido, no conduzcas. Emergencias: 112.

## Créditos

React, Vite y Tailwind CSS. Componentes de [shadcn/ui](https://ui.shadcn.com) (licencia MIT) adaptados al tema, con sus animaciones: tw-animate-css, Vaul, Sonner y Recharts.

Tipografías [Elsie Swash Caps](https://fonts.google.com/specimen/Elsie+Swash+Caps) y [Montserrat](https://fonts.google.com/specimen/Montserrat), licencia SIL OFL (textos en `public/licenses/`). Diseño revisado con las pautas de [Impeccable](https://github.com/pbakaus/impeccable).
