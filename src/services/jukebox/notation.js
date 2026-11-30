// Notação das músicas da jukebox: "NOTA:DURAÇÃO NOTA:DURAÇÃO ...".
// Usado pelo backend (require) e pelo testador.html (<script src>),
// para o que se ouve no testador ser exatamente o que a porta toca.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.JukeboxNotation = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const SEMITONES = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  const MAX_NOTES = 600; // mesmo limite do firmware (MELODY_MAX_NOTES)

  // "A4" -> 440, "F#5" -> 740, "Bb3" -> 233. "R" = pausa (0).
  function noteFrequency(name) {
    if (name === "R") return 0;
    const m = /^([A-G])(#|b)?(\d)$/.exec(name);
    if (!m) throw new Error(`nota inválida: ${name}`);
    const accidental = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
    const n = SEMITONES[m[1]] + accidental + (Number(m[3]) - 4) * 12;
    return Math.round(440 * 2 ** (n / 12));
  }

  // Duração em semicolcheias: "8" -> 2, "4." -> 6, "-4" -> 6, "32" -> 0.5.
  function noteSixteenths(value) {
    const dotted = value.endsWith(".") || value.startsWith("-");
    const div = Number(value.replace(/[.-]/g, ""));
    if (![1, 2, 4, 8, 16, 32].includes(div)) {
      throw new Error(`duração inválida: ${value}`);
    }
    return (16 / div) * (dotted ? 1.5 : 1);
  }

  // Lista detalhada, com erro por nota (o testador mostra todos).
  function parse(text, bpm) {
    const sixteenthMs = 60000 / bpm / 4;
    const tokens = String(text || "").trim().split(/\s+/).filter(Boolean);
    return tokens.map((token) => {
      const [name, dur] = token.split(":");
      try {
        if (!dur) throw new Error(`falta a duração em "${token}" (ex.: ${token}:8)`);
        const sixteenths = noteSixteenths(dur);
        return {
          token,
          freq: noteFrequency(name),
          sixteenths,
          ms: Math.round(sixteenths * sixteenthMs),
        };
      } catch (error) {
        return { token, error: error.message };
      }
    });
  }

  // [[freq, ms], ...] pronto para o ESP. Lança no primeiro erro.
  function compile(song) {
    if (!song || typeof song.notes !== "string") throw new Error("falta notes");
    if (!(song.bpm > 0)) throw new Error("bpm inválido");
    const parsed = parse(song.notes, song.bpm);
    const bad = parsed.find((n) => n.error);
    if (bad) throw new Error(bad.error);
    if (!parsed.length) throw new Error("nenhuma nota");
    if (parsed.length > MAX_NOTES) {
      throw new Error(`${parsed.length} notas (máximo ${MAX_NOTES})`);
    }
    return parsed.map((n) => [n.freq, n.ms]);
  }

  return { MAX_NOTES, noteFrequency, noteSixteenths, parse, compile };
});
