// Riff de abertura de "Megalovania" (Undertale), duas voltas.
const riff = (low) =>
  `${low}:16 ${low}:16 D5:8 A4:8. G#4:8 G4:8 F4:8 D4:16 F4:16 G4:16`;

const loop = ["D4", "C4", "B3", "Bb3"].map(riff).join(" ");

module.exports = {
  title: "Megalovania",
  artist: "Toby Fox",
  emoji: "💀",
  bpm: 120,
  notes: `${loop} ${loop}`,
};
