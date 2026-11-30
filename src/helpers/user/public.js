// Campos que nunca podem sair da API: hash da senha e token de
// redefinição de senha (JWT enviado por e-mail; quem o tem troca a senha).
const PRIVATE_FIELDS = ["password", "token"];

function publicUser(user) {
  if (!user || typeof user !== "object" || user instanceof Error) return user;
  const clean = { ...user };
  for (const field of PRIVATE_FIELDS) delete clean[field];
  return clean;
}

module.exports = { publicUser, PRIVATE_FIELDS };
