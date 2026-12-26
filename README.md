# Picozapato — Tomodachi del Humedal

Un juego web vertical estilo pixel-art (PWA móvil, sin dependencias externas) donde cuidas a tu propio **picozapato** (*Balaeniceps rex*) desde huevo hasta adulto, juegas minijuegos y completas un **Libro de Campo** con biología real de la especie.

## Jugar ahora

- **GitHub Pages:** https://christoferpedrosanchezzuzunaga-eng.github.io/picozapato-tomodachi/

## Características

- **Ciclo completo de crecimiento:** Huevo → Polluelo → Joven → Adulto, con guardado automático en `localStorage`.
- **Cuidados e interacción táctil:** Calienta el huevo, alimenta con peces pulmonados, haz la clásica reverencia real, activa su icónico sonido *clac-clac* de ametralladora (sintetizado en Web Audio 8-bit), limpia el humedal y ponlo a dormir.
- **Libro de Campo (8 páginas):** Desbloquea curiosidades y datos biológicos reales sobre *Balaeniceps rex* a medida que cuidas a tu ave.
- **2 Minijuegos táctiles:**
  - **Cazador Estatua:** Espera inmóvil y atrapa peces pulmonados y dorados en el momento exacto (`Espacio` o toque).
  - **Ritmo Clac-Clac:** Sigue el compás en 3 carriles con el pico (`1/2/3`, `A/S/D`, flechas o toque).
- **Personalización y ambiente:** Sombreros pixel-art (Nenúfar Real, Casco Explorador, Corona del Rey), cambio de nombre, ciclos de luz (Automático, Amanecer, Día, Atardecer, Noche) y **Modo Demo Rápido** (`x2.5` crecimiento).

## Ejecutar localmente

No requiere compilación ni instalación de paquetes. Sirve la carpeta con cualquier servidor HTTP estático:

```bash
python -m http.server 8000
```

Luego abre `http://localhost:8000` en tu navegador o teléfono.
