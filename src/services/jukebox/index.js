// Jukebox da porta: catálogo de músicas tocadas no buzzer do ESP32.
//
// Para adicionar uma música, crie um arquivo em ./songs (veja o
// README.md desta pasta). Ele é carregado sozinho ao subir a API.
const fs = require("fs");
const path = require("path");

const { compile, noteFrequency } = require("./notation");

function loadSongs() {
  const dir = path.join(__dirname, "songs");
  const songs = new Map();

  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".js")).sort()) {
    const id = path.basename(file, ".js");
    try {
      const song = require(path.join(dir, file));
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
