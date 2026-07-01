import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "./db.js";
import Groq from "groq-sdk";
import { requireAuth } from "./middleware.js";
import { Resend } from "resend";
import crypto from "crypto";

const resend = new Resend(process.env.RESEND_API_KEY);


const router = express.Router();
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

router.post("/signup", async (req, res) => {
  try {
    const { fullName, phone, email, password, companyName, isAgency } = req.body;
    if (!fullName || !email || !password) {
      return res.status(400).json({ error: "Full name, email, and password are required" });
    }

    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "Email already registered" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString("hex");

    const result = await pool.query(
      `INSERT INTO users (full_name, phone, email, password_hash, company_name, is_agency, verification_token)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, full_name, email`,
      [fullName, phone, email, passwordHash, companyName, isAgency === true || isAgency === "Yes", verificationToken]
    );

    const user = result.rows[0];

    // send verification email
    await resend.emails.send({
      from: "onboarding@resend.dev",
      to: email,
      subject: "Verify your PopX account",
      html: `
        <h2>Welcome to PopX, ${fullName}!</h2>
        <p>Click the button below to verify your email address.</p>
        <a href="http://localhost:5000/api/auth/verify?token=${verificationToken}" 
           style="background:#7c3aed;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;">
          Verify Email
        </a>
        <p>If you didn't create this account, ignore this email.</p>
      `,
    });

    res.status(201).json({
      message: "Account created! Please check your email to verify your account.",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Signup failed" });
  }
});
router.get("/verify", async (req, res) => {
  try {
    const { token } = req.query;
    const result = await pool.query(
      `UPDATE users SET is_verified = true, verification_token = null
       WHERE verification_token = $1
       RETURNING id, full_name, email`,
      [token]
    );

    if (result.rows.length === 0) {
      return res.status(400).send("Invalid or expired verification link.");
    }

    const user = result.rows[0];
    const jwtToken = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });

    // redirect to frontend with token
    res.redirect(`http://localhost:5173/verified?token=${jwtToken}&name=${user.full_name}&email=${user.email}`);
  } catch (err) {
    console.error(err);
    res.status(500).send("Verification failed.");
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
    const user = result.rows[0];
    if (!user) return res.status(401).json({ error: "Invalid email or password" });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: "Invalid email or password" });
    if (!valid) return res.status(401).json({ error: "Invalid email or password" });

// check if verified
if (!user.is_verified) {
  return res.status(403).json({ error: "Please verify your email before logging in." });
}

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.json({
      token,
      user: { id: user.id, full_name: user.full_name, email: user.email, bio: user.bio, avatar_url: user.avatar_url },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed" });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  const result = await pool.query(
    "SELECT id, full_name, email, bio, avatar_url, company_name FROM users WHERE id = $1",
    [req.userId]
  );
  res.json(result.rows[0]);
});

router.put("/me", requireAuth, async (req, res) => {
  const { bio, avatar_url } = req.body;
  const result = await pool.query(
    `UPDATE users SET bio = COALESCE($1, bio), avatar_url = COALESCE($2, avatar_url)
     WHERE id = $3 RETURNING id, full_name, email, bio, avatar_url`,
    [bio, avatar_url, req.userId]
  );

  const updatedUser = result.rows[0];
  const io = req.app.get("io");
  io.to(`user:${req.userId}`).emit("profile_updated", updatedUser);

  res.json(updatedUser);
});
// AI bio generator
router.post("/generate-bio", requireAuth, async (req, res) => {
  try {
    const { fullName, companyName } = req.body;

    const completion = await groq.chat.completions.create({
      model:"llama-3.1-8b-instant",
      messages: [
        {
          role: "user",
          content: `Write a short, professional bio for a person named ${fullName} who works at ${companyName || "a tech company"}. Keep it under 3 sentences. Sound human, not robotic.`,
        },
      ],
    });

    const bio = completion.choices[0].message.content;
    res.json({ bio });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to generate bio" });
  }
});
export default router;