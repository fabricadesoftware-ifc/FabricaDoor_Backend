// Jukebox da porta: catálogo de músicas tocadas no buzzer do ESP32.
//
// Para adicionar uma música, crie um arquivo em ./songs (veja o
// README.md desta pasta). Ele é carregado sozinho ao subir a API.
const fs = require("fs");
const path = require("path");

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

// "8" = colcheia, "4." ou "-4" = semínima pontuada (1,5x).
function noteDuration(value, bpm) {
  const dotted = value.endsWith(".") || value.startsWith("-");
  const div = Number(value.replace(/[.-]/g, ""));
  if (![1, 2, 4, 8, 16, 32].includes(div)) {
    throw new Error(`duração inválida: ${value}`);
  }
  const whole = (60000 * 4) / bpm;
  return Math.round((whole / div) * (dotted ? 1.5 : 1));
}

// "A4:16 B4:16 R:8 ..." -> [[440, 131], [494, 131], [0, 263], ...]
function compile(song) {
  const tokens = song.notes.trim().split(/\s+/);
  const notes = tokens.map((token) => {
    const [name, dur] = token.split(":");
    if (!dur) throw new Error(`token sem duração: ${token}`);
    return [noteFrequency(name), noteDuration(dur, song.bpm)];
  });
  if (notes.length > MAX_NOTES) {
    throw new Error(`${notes.length} notas (máximo ${MAX_NOTES})`);
  }
  return notes;
}

function loadSongs() {
  const dir = path.join(__dirname, "songs");
  const songs = new Map();

  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".js")).sort()) {
    const song = require(path.join(dir, file));
    const id = path.basename(file, ".js");
    try {
      const notes = compile(song);
      const durationMs = notes.reduce((sum, [, ms]) => sum + ms, 0);
      songs.set(id, {
        id,
        title: song.title,
        artist: song.artist || "",
        emoji: song.emoji || "🎵",
        notes,
        durationMs,
      });
    } catch (error) {
      console.error(`[jukebox] ${file} ignorada: ${error.message}`);
    }
  }
  return songs;
}

const SONGS = loadSongs();

function list() {
  return [...SONGS.values()].map(({ notes, ...meta }) => meta);
}

function get(id) {
  return SONGS.get(id) || null;
}

module.exports = { list, get, compile, noteFrequency };
