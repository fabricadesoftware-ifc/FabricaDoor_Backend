const express = require("express");
const bcrypt = require("bcrypt");

const {
  getAllUsers,
  getUserById,
  deleteUser,
  updateUser,
} = require("./utils/user");
const { verifyUser } = require("../../auth/auth/utils/auth");
const { userLog } = require("../../logs/logs/logs");

const router = new express.Router();

router.get("/users", async (req, res) => {
  try {
    const { isVerify } = await verifyUser(req.user);
    if (!isVerify) {
      return res
        .status(403)
        .json({ success: false, error: "User no have permision" });
    }
    const users = await getAllUsers();
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.get("/users/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const { isVerify } = await verifyUser(req.user);
    if (!isVerify) {
      return res
        .status(403)
        .json({ success: false, error: "User no have permision" });
    }
    const user = await getUserById(Number(id));
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.delete("/users/:id", async (req, res) => {
  const { id } = req.params;
  try {
    const { isVerify, isSuper } = await verifyUser(req.user);
    if (!isVerify || !isSuper) {
      return res
        .status(403)
        .json({ success: false, error: "User no have permision" });
    }
    const user = await deleteUser(Number(id));
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.put("/users/:id", async (req, res) => {
  const { isVerify, isSuper } = await verifyUser(req.user);
  if (!isVerify || !isSuper) {
    return res
      .status(403)
      .json({ success: false, error: "User no have permision" });
  }
  try {
    const userId = req.params.id;
    const { id, name, email, isVerified, isSuper, picture } = req.body;
    const user = await updateUser(Number(userId), {
      id,
      name,
      email,
      isVerified,
      isSuper,
      picture,
    });
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// Data de aniversário: o próprio usuário ou um admin.
// Body: { birthday: "AAAA-MM-DD" } ou { birthday: null } para remover.
router.put("/users/:id/birthday", async (req, res) => {
  const targetId = Number(req.params.id);
  const { birthday } = req.body;

  try {
    const { isVerify, isSuper } = await verifyUser(req.user);
    if (!isVerify || (!isSuper && req.user.id !== targetId)) {
      return res
        .status(403)
        .json({ success: false, error: "User no have permision" });
    }

    let value = null;
    if (birthday !== null) {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(birthday || ""));
      const date = match && new Date(`${birthday}T00:00:00Z`);
      const valid =
        date &&
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === birthday &&
        Number(match[1]) >= 1900 &&
        date <= new Date();
      if (!valid) {
        return res
          .status(400)
          .json({ success: false, error: "Data inválida (use AAAA-MM-DD)" });
      }
      value = date;
    }

    const result = await updateUser(targetId, { birthday: value });
    if (result instanceof Error) throw result;
    res.status(200).json({
      success: true,
      data: { birthday: value ? birthday : null },
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

router.patch("/users/:id", async (req, res) => {
  const { id } = req.params;
  const { password } = req.body;

  if (!password) {
    return res
      .status(400)
      .json({ success: false, error: "Password is required" });
  }
  try {
    const data = await verifyUser(req.user);
    if (!data.isVerify) {
      return res
        .status(403)
        .json({ success: false, error: "User no have permision" });
    }
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);
    const user = await updateUser(Number(id), { hashedPassword });
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

module.exports = router;
