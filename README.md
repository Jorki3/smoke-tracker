# Smoke Tracker

Aplicación web personal y minimalista para conocer tus hábitos de consumo de
tabaco y recuperar el control sobre ellos. No es una app para dejar de fumar
de un día para otro: es una herramienta para **entender tus patrones** —
cuándo fumas, por qué y cómo te sientes — y así reducir progresivamente los
cigarros que fumas por hábito o dependencia.

- Interfaz en español, modo oscuro, pensada para el celular.
- Sin cuentas, sin autenticación y sin servicios externos.
- Sin animaciones innecesarias, sin recompensas, sin rachas ni gamificación.
- Los registros se guardan **únicamente en el localStorage de tu
  dispositivo**. Nada se envía a ningún servidor ni se sube al repositorio.
- Funciona como PWA: se puede instalar desde el navegador y usar sin
  conexión.

## Funcionalidad

- **Pantalla principal:** fecha actual, contador grande de cigarros fumados
  hoy, tiempo transcurrido desde el último cigarro y botón
  «+ Registrar cigarro».
- **Registro rápido:** motivo (Placer, Aburrimiento, Estrés, Recompensa por
  terminar una tarea, Ansiedad, Necesidad de nicotina, Costumbre, Estoy en
  el baño, Otro), estado de ánimo (Feliz, Tranquilo, Cansado, Estresado,
  Ansioso, Aburrido, Triste, Motivado) y nota personal opcional. Se puede
  guardar sin completar ningún campo; la fecha y hora se registran
  automáticamente.
- **Estadísticas:** cigarros por día (últimos 7 días), promedio diario
  (7 días) y promedio semanal (últimas 4 semanas), motivos y estados de
  ánimo más frecuentes, y horarios en los que más fumas.
- **Historial:** registros agrupados por día, con opción de editar y
  eliminar cada registro.
- **Exportar CSV:** descarga todos los registros en un archivo CSV con las
  columnas fecha, hora, motivos, estados de ánimo y nota.

## Estructura del proyecto

```text
smoke-tracker/
├── index.html            # Estructura de la app
├── styles.css            # Estilos (modo oscuro, responsive)
├── app.js                # Toda la lógica (localStorage)
├── manifest.webmanifest  # Manifiesto PWA
├── sw.js                 # Service worker (caché para uso offline)
├── icons/
│   ├── icon-192.png
│   └── icon-512.png
└── README.md
```

## Instalación local

No requiere instalación ni dependencias. Solo necesitas servir los archivos
por HTTP (el service worker no funciona con `file://`):

```bash
# Con Python 3
python3 -m http.server 8000

# Con Node.js
npx serve .
```

Después abre <http://localhost:8000> en el navegador.

## Desarrollo

El proyecto es JavaScript vanilla, sin dependencias externas ni CDNs.

- Edita `index.html`, `styles.css` o `app.js` y recarga el navegador.
- Los datos se guardan en localStorage bajo la clave versionada
  `smokeTracker.records.v1` (un arreglo de objetos
  `{ id, timestamp, reasons[], moods[], note }`).
- Para probar cambios en el service worker, recuerda que el navegador lo
  cachea: usa la pestaña de aplicación del inspector (Application →
  Service Workers → Update) o sube la versión en `CACHE_NAME` dentro de
  `sw.js`.

## Despliegue en GitHub Pages

La app es un sitio 100% estático y se despliega automáticamente con GitHub
Actions.

1. En el repositorio, entra a **Settings → Pages**.
2. En **Build and deployment → Source**, elige **GitHub Actions**.
3. Cada `push` a la rama `main` ejecuta el workflow
   `.github/workflows/pages.yml` y publica la app en
   <https://jorki3.github.io/smoke-tracker/>.

> Nota: GitHub Pages en repositorios privados requiere un plan de pago; en
> repositorios públicos funciona con el plan gratuito.

## Despliegue en Netlify

La app es un sitio 100% estático, así que se despliega en Netlify sin
configuración de build.

### Opción A: Netlify Drop (la más rápida)

1. Entra a <https://app.netlify.com/drop>.
2. Arrastra la carpeta `smoke-tracker` completa (o un ZIP con su contenido).
3. Netlify te dará una URL pública al instante.

### Opción B: conectar el repositorio

1. Sube el proyecto a un repositorio en GitHub (puede ser privado).
2. En Netlify: **Add new site → Import an existing project → GitHub** y
   elige el repositorio.
3. Configuración de build:
   - **Build command:** (vacío)
   - **Publish directory:** `.` (la raíz del repositorio)
4. Deploy. Cada `git push` a la rama principal redeploya automáticamente.

> Nota: los registros personales nunca salen de tu dispositivo. Ni GitHub ni
> Netlify reciben tus datos: solo alojan los archivos estáticos de la app.

## Privacidad

- Sin cuentas ni analítica.
- Sin cookies.
- Sin peticiones de red a terceros (no hay CDNs ni fuentes externas).
- Borrar los datos del sitio en el navegador elimina todos los registros.
  Usa la opción «Exportar CSV» si quieres conservar una copia.
