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

## Testar antes de subir

Abra `testador.html` no navegador (duplo clique, ou
`start src/services/jukebox/testador.html`). Cole o arquivo da música
ou só as notas, e ouça com o mesmo timbre e tempo do buzzer.

- Mostra erros por nota, duração total e compassos.
- Nota com borda tracejada = atravessa a barra de compasso: síncope
  ou duração errada antes dela. Ajuste "tempos/compasso" (3 para valsa).
- Clique numa nota para tocar dali; espaço = tocar/parar.
- "Copiar arquivo .js" gera o arquivo pronto para `songs/`.

O testador usa o mesmo `notation.js` do backend: o que toca nele é
o que a porta toca.

Uma música com erro é ignorada (a API sobe normalmente) e aparece no
log: `[jukebox] arquivo.js ignorada: ...`. Para conferir tudo:

```sh
node -e "console.log(require('./src/services/jukebox').list())"
```
