# 📅 Geekcal

Calendario y agenda personal en HTML, CSS y JavaScript puro. Sin frameworks, sin
dependencias, sin build: se abre haciendo doble click en `index.html`.

## Cómo usarlo

1. Descargá o cloná el repo.
2. Abrí `index.html` en cualquier navegador moderno.

No hace falta servidor ni instalar nada. Si preferís servirlo igual:

```bash
python3 -m http.server 8000   # después: http://localhost:8000
```

## Qué hace

- **Vista mensual** del mes actual, con navegación a mes anterior / siguiente y botón "Hoy".
- **Click en un día** para seleccionarlo y ver sus eventos; doble click abre directo el alta.
- **Agregar eventos** con título, hora opcional y nota opcional.
- **Editar y borrar** eventos desde el panel del día.
- **Guardado automático en `localStorage`**: los eventos siguen ahí al cerrar el navegador.
- **Responsive**: en celular la grilla se compacta y cada día con eventos muestra un punto indicador.
- Modo claro / oscuro automático según la preferencia del sistema.

## Archivos

| Archivo      | Qué hace                                                                       |
|--------------|--------------------------------------------------------------------------------|
| `index.html` | Estructura de la página: barra superior, grilla del mes, panel del día y modal. |
| `styles.css` | Todo el diseño: variables de color, layout responsive, modo oscuro.             |
| `app.js`     | Lógica: render del calendario, ABM de eventos y persistencia en `localStorage`. |

## Dónde se guardan los datos

Todo queda en el `localStorage` del navegador, bajo la clave `geekcal.events.v1`.
No se envía nada a ningún servidor. Los eventos son locales a ese navegador y ese
dispositivo: borrar los datos del sitio los elimina.

Formato de cada evento:

```json
{
  "id": "e_m3k2x9a1b",
  "date": "2026-08-14",
  "time": "09:30",
  "title": "Reunión con el equipo",
  "note": "Sala 2"
}
```

`time` y `note` pueden quedar vacíos.

## Compatibilidad

Cualquier navegador moderno (Chrome, Firefox, Safari, Edge). No usa módulos ni
sintaxis que requiera transpilación.
