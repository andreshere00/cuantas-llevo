# ¿Cuántas llevo?

App web para el móvil que cuenta lo que bebes en una noche y te enseña cómo vas.

- **Contador** de copas, birras o vinos y chupitos con un toque. Se enciende una bombilla de la guirnalda por cada bebida.
- **Cada copa a tu gusto**: ron cola, whisky cola, vodka limón, gin tonic, 20 cócteles y tus propios extras. Ajustas refresco, hielos, limón y lo cargada que va, y ves calorías, gramos de alcohol y cuánto te sube.
- **Nivel tinkie winkie** del 1 al 10 con cada bebida.
- **Historial y estadísticas**: curva de cada noche, bebidas por semana, a qué ritmo subes, días que sales y cómo te cargas los cubatas.
- **Compartir**: una imagen en formato story con cómo vas, desde el menú de compartir del móvil o por WhatsApp, Telegram y X. Eliges qué se ve.
- **Modo claro y oscuro**: cambia solo según la hora (claro de 8:00 a 20:00) o lo fijas en ajustes.

Los datos se guardan solo en el navegador del móvil. No hay servidor, cuentas ni analítica. Desde ajustes puedes guardar y recuperar una copia.

## Publicarla en GitHub Pages

En el repositorio: **Settings → Pages → Build and deployment → Deploy from a branch**, rama `main`, carpeta `/ (root)`. Es una web estática sin compilación.

En cada cambio, sube `VERSION` en `sw.js` para que los móviles que ya la tienen instalada reciban la versión nueva.

## En local

```sh
npm start   # http://localhost:8080
npm test    # cálculos, recetas y guardado
```

## Cómo se calcula

- Gramos de alcohol: ml × graduación × 0,789.
- Alcohol en sangre: fórmula de Widmark, gramos ÷ (peso × factor corporal), con factor 0,68 (hombre), 0,55 (mujer) o 0,61 (media).
- Se eliminan 0,12 g/L por hora, algo por debajo de la media habitual de 0,15.
- El 100% de borrachera equivale a 2 g/L.
- Calorías: 7,1 kcal por gramo de alcohol, más refresco y azúcar. Cuanto más hielo, menos refresco cabe.

Son estimaciones. No sirven para decidir si puedes conducir ni como dato médico. Si has bebido, no conduzcas. Emergencias: 112.

## Créditos

Tipografías [Elsie Swash Caps](https://fonts.google.com/specimen/Elsie+Swash+Caps) y [Montserrat](https://fonts.google.com/specimen/Montserrat), licencia SIL OFL (carpeta `fonts/`). Diseño revisado con las pautas de [Impeccable](https://github.com/pbakaus/impeccable).
