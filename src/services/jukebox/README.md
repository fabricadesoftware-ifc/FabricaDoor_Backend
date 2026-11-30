# Jukebox da porta

Músicas tocadas no buzzer do ESP32 pelo easter egg do site
(Konami code `↑↑↓↓←→←→BA`, ou 7 toques no logo do header).

## Adicionar uma música

Crie `songs/<id>.js`. O nome do arquivo vira o id. Não precisa
regravar o ESP: ele recebe só a lista de notas pronta.

```js
module.exports = {
  title: "Nome da música",
  artist: "Artista",   // opcional
  emoji: "🎸",         // opcional
  bpm: 120,
  notes: `
    E5:8 E5:8 R:8 E5:8 R:8 C5:8 E5:4
  `,
};
```

Formato de cada nota: `NOTA:DURAÇÃO`.

- **Nota**: `C4`, `F#5`, `Bb3`… (A4 = 440 Hz). `R` = pausa.
- **Duração**: `1` semibreve, `2` mínima, `4` semínima, `8` colcheia,
  `16` semicolcheia, `32`. Com ponto (`8.` ou `-8`) dura 1,5x.
- Máximo de 600 notas por música (limite do firmware).

Uma música com erro de sintaxe é ignorada e aparece no log da API
(`[jukebox] arquivo.js ignorada: ...`). Teste rápido:

```sh
node -e "console.log(require('./src/services/jukebox').list())"
```
