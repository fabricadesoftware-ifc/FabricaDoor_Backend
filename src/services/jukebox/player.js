// Estado da jukebox: uma música por vez, com intervalo depois de cada
// uma. Compartilhado entre o painel (rotas /door/songs) e os toques
// automáticos (aniversário).
const espManager = require("../espManager");
const catalog = require(".");

const GAP_MS = 15 * 1000;

let nowPlaying = null; // { id, title, endsAt }
let freeAt = 0;

class JukeboxBusyError extends Error {
  constructor(retryAfter) {
    super("A jukebox está ocupada");
    this.retryAfter = retryAfter;
  }
}

function state() {
  const now = Date.now();
  if (nowPlaying && nowPlaying.endsAt <= now) nowPlaying = null;
  return {
    playing: nowPlaying,
    freeAt: freeAt > now ? freeAt : null,
  };
}

// force: toca mesmo com a jukebox ocupada (interrompe o que estiver
// tocando e ignora o intervalo). title: sobrescreve o nome exibido.
async function play(songId, { force = false, title } = {}) {
  const song = catalog.get(songId);
  if (!song) throw new Error(`Música não encontrada: ${songId}`);

  const current = state();
  if (!force && (current.playing || current.freeAt)) {
    const until = Math.max(current.playing?.endsAt || 0, current.freeAt || 0);
    throw new JukeboxBusyError(Math.ceil((until - Date.now()) / 1000));
  }

  // Reserva antes de esperar o ESP, para dois pedidos não tocarem juntos.
  const previous = { nowPlaying, freeAt };
  freeAt = Date.now() + song.durationMs + GAP_MS;

  let response;
  try {
    // O firmware troca a música atual pela nova, sem precisar de stop.
    response = await espManager.sendCommand("play-melody", { notes: song.notes });
  } catch (error) {
    ({ nowPlaying, freeAt } = previous);
    throw error;
  }

  const durationMs = response?.duration_ms || song.durationMs;
  nowPlaying = {
    id: song.id,
    title: title || song.title,
    endsAt: Date.now() + durationMs,
  };
  freeAt = nowPlaying.endsAt + GAP_MS;
  return state();
}

// O ESP já começou a tocar sozinho (ex.: Parabéns local): só registra o
// estado, para o painel mostrar e a fila da jukebox respeitar.
function markPlaying(songId, { title } = {}) {
  const song = catalog.get(songId);
  if (!song) return state();
  nowPlaying = {
    id: song.id,
    title: title || song.title,
    endsAt: Date.now() + song.durationMs,
  };
  freeAt = nowPlaying.endsAt + GAP_MS;
  return state();
}

async function stop() {
  await espManager.sendCommand("stop-melody");
  const stopped = nowPlaying;
  nowPlaying = null;
  freeAt = Date.now() + GAP_MS;
  return { stopped, ...state() };
}

module.exports = { play, stop, state, markPlaying, JukeboxBusyError };
