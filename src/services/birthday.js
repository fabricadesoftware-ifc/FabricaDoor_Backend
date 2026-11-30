// Aniversário: toda vez que o aniversariante entra (tag, digital ou
// site), a porta toca "Parabéns pra Você". Tem prioridade sobre a
// jukebox: interrompe o que estiver tocando.
//
// Sem atraso: o ESP recebe ("set-birthdays") as tags e usuários que fazem
// aniversário hoje e toca sozinho, logo após destravar. Ele avisa no log
// (birthday_played) e aí o backend só registra. Se o ESP não tocou (lista
// desatualizada, firmware antigo), o backend toca como fallback.
const { PrismaClient } = require("@prisma/client");
const player = require("./jukebox/player");
const catalog = require("./jukebox");
const espManager = require("./espManager");

const prisma = new PrismaClient();

const SONG_ID = "parabens";
const TIMEZONE = "America/Sao_Paulo";
// Uma entrada pode gerar mais de um log (tag lida duas vezes etc.).
const SAME_ENTRY_MS = 30 * 1000;

const lastCelebration = new Map(); // userId -> timestamp

// "Hoje" no fuso do lab, como { month, day }.
function todayParts(now = new Date()) {
  const [, month, day] = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .format(now)
    .split("-")
    .map(Number);
  return { month, day };
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

// birthday vem do Prisma como Date à meia-noite UTC (coluna DATE).
// Quem nasceu em 29/02 comemora em 28/02 nos anos não bissextos.
function isBirthdayToday(birthday, now = new Date()) {
  if (!birthday) return false;
  const month = birthday.getUTCMonth() + 1;
  const day = birthday.getUTCDate();
  const today = todayParts(now);
  if (month === today.month && day === today.day) return true;

  const year = Number(
    new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE, year: "numeric" }).format(now),
  );
  return (
    month === 2 && day === 29 && !isLeapYear(year) &&
    today.month === 2 && today.day === 28
  );
}

// Milissegundos até a meia-noite de São Paulo (validade da lista no ESP).
function msUntilMidnight(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TIMEZONE,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const elapsed =
    (Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second)) * 1000 +
    now.getMilliseconds();
  return Math.max(1000, 24 * 3600 * 1000 - elapsed);
}

// Lista do dia para o ESP: tags válidas e ids (a digital resolve para user_id).
async function todayPayload(now = new Date()) {
  const users = await prisma.user.findMany({
    where: { birthday: { not: null } },
    select: {
      id: true,
      birthday: true,
      tags_owned: { where: { valid: true }, select: { rfid: true } },
    },
  });
  const today = users.filter((u) => isBirthdayToday(u.birthday, now));
  const song = catalog.get(SONG_ID);
  return {
    tags: today.flatMap((u) => u.tags_owned.map((t) => t.rfid.toUpperCase())),
    user_ids: today.map((u) => u.id),
    notes: today.length && song ? song.notes : [],
    valid_ms: msUntilMidnight(now),
  };
}

let lastSyncDay = null;
let lastSyncAt = 0;

// Fire-and-forget: manda a lista do dia ao ESP (se estiver conectado).
async function syncEsp() {
  try {
    if (!espManager.isConnected()) return;
    const payload = await todayPayload();
    await espManager.sendCommand("set-birthdays", payload);
    lastSyncDay = todayParts().day;
    lastSyncAt = Date.now();
    console.log(
      `[birthday] ESP sincronizado: ${payload.user_ids.length} aniversariante(s), ${payload.tags.length} tag(s)`,
    );
  } catch (error) {
    // Firmware antigo responde "Comando desconhecido": o backend segue tocando.
    console.error("[birthday] sync com o ESP falhou:", error.message);
  }
}

// Reenvia ao conectar, a cada 10 min (tags/digitais novas) e logo após a virada do dia.
espManager.onConnect(() => setTimeout(syncEsp, 3000));
const RESYNC_MS = 10 * 60 * 1000;
setInterval(() => {
  if (todayParts().day !== lastSyncDay || Date.now() - lastSyncAt > RESYNC_MS) {
    syncEsp();
  }
}, 60 * 1000).unref();

// Fire-and-forget: nunca lança, para não atrapalhar quem chamou.
// alreadyPlayed: o ESP já tocou sozinho; aqui só registra.
async function celebrate(userId, { alreadyPlayed = false } = {}) {
  try {
    const id = Number(userId);
    if (!id) return;

    const last = lastCelebration.get(id) || 0;
    if (Date.now() - last < SAME_ENTRY_MS) return;

    const user = await prisma.user.findUnique({
      where: { id },
      select: { name: true, birthday: true },
    });
    if (!user || !isBirthdayToday(user.birthday)) return;

    lastCelebration.set(id, Date.now());

    const firstName = (user.name || "").trim().split(/\s+/)[0] || "aniversariante";
    const title = `Parabéns, ${firstName}! 🎂`;
    if (alreadyPlayed) player.markPlaying(SONG_ID, { title });
    else await player.play(SONG_ID, { force: true, title });

    // Import tardio: logs.js também importa este módulo.
    const { userLog } = require("../routes/logs/logs/logs");
    await userLog(id, `🎂 Parabéns pra você, ${firstName}!`, "INFO");
  } catch (error) {
    console.error("[birthday] não tocou:", error.message);
  }
}

module.exports = { celebrate, isBirthdayToday, syncEsp, todayPayload, msUntilMidnight };
