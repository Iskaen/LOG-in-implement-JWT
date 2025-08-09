const bcrypt = require("bcryptjs");
const User = require("../models/auth-model");
const jwt = require('jsonwebtoken');

const register = async (req, res) => {
  const { name, email, password } = req.body;

  let errors = [];

  if (!name) errors.push({ field: name, message: "Name is required." });
  if (!email) errors.push({ field: email, message: "email is required." });
  if (!password)
    errors.push({ field: password, message: "password is required." });
  if (errors.length > 0) return res.status(404).json(errors);

  try {
    const emailExists = await User.emailExists(email);
    if (emailExists)
      return res.status(400).json({ message: "Email already registered" });
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    try {
      await User.createUser(name, email, hashedPassword);
    } catch (error) {
      console.log(error);
    }
    res.status(201).json({
      message: "Account has been created successfully.",
    });
  } catch (error) {
    console.log(error);
  }
};

//jwt token = cookie
const login = async (req, res) => {

  const { email, password } = req.body;

  let errors = [];

  if (!email) errors.push({ field: email, message: "email is required." });
  if (!password)
    errors.push({ field: password, message: "password is required." });
  if (errors.length > 0) return res.status(404).json(errors);

  try {
    const user = await User.getUserByEmail(email);
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword)
      return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET, {
      expiresIn: "1h",
    });

    res.cookie("token", token, { httpOnly: true }).status(200).json({
      message: "Login successful",
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }

};

module.exports = {
  register,
  login,
};