# Bingo en la tele

Juego party del GameHub. La tele muestra el bombo en 3D, el tablero de 90 números y un código QR. Un móvil hace de manivela. No hay jugadores: cada uno juega con su cartón.

## Publicación

Vercel (proyecto `bingo-tv`) está conectado a este repo: cada cambio en `main` se compila y se publica solo. En el hub se abre en `gamehub.family/bingo`.

## Jugar

1. Abre el juego en la tele y escanea el QR. Pulsa «Usar como mando» y acepta el permiso de movimiento.
2. Pulsa «Empezar». Da vueltas con el móvil, como a una manivela, o gira la rueda con el dedo.
3. Tras unas dos vueltas y media del bombo se activa «Sacar bola».
4. «Línea» y «Bingo» paran el juego para comprobar el cartón.

Sin móvil, OK en el mando de la tele gira el bombo y saca una bola. La partida se guarda en la tele.

Opciones de la dirección: `?calidad=baja` y `?servidor=host:puerto` (PeerServer propio).

## Código

- `src/salida.js`: volver al GameHub y cambiar de sala, igual en todos los juegos party (norma en `INTEGRACION-JUEGOS.md` del hub)
- `src/tele.js`: partida, tablero y conexión
- `src/bombo.js`: escena 3D y choques de las bolas
- `src/mando.js`: pantalla del móvil
- `src/manivela.js`: del movimiento a la velocidad de giro (aquí se ajusta la sensibilidad)
- `src/sonido.js`: ruido del bombo y voz
- `public/voz`: números grabados con la voz F2 de Supertonic 3
- `npm run build` compila; `npm test` comprueba el giro

El emparejamiento usa el servicio público gratuito de PeerJS.
