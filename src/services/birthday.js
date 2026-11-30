// Aniversário: toda vez que o aniversariante entra (tag, digital ou
// site), a porta toca "Parabéns pra Você". Tem prioridade sobre a
// jukebox: interrompe o que estiver tocando.
const { PrismaClient } = require("@prisma/client");
const player = require("./jukebox/player");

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

// Fire-and-forget: nunca lança, para não atrapalhar quem chamou.
async function celebrate(userId) {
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
    await player.play(SONG_ID, { force: true, title: `Parabéns, ${firstName}! 🎂` });

    // Import tardio: logs.js também importa este módulo.
    const { userLog } = require("../routes/logs/logs/logs");
    await userLog(id, `🎂 Parabéns pra você, ${firstName}!`, "INFO");
  } catch (error) {
    console.error("[birthday] não tocou:", error.message);
  }
}

module.exports = { celebrate, isBirthdayToday };
