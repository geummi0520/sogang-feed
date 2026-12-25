// F-03 회원가입·로그인·로그아웃
const bcrypt = require("bcrypt");
const User = require("../models/User");
const Source = require("../models/Source");
const { HttpError } = require("../utils/httpError");
const { readCredentials, USERNAME_RE } = require("../services/authValidation");
const { WEEK_MS } = require("../middleware/session");

const BCRYPT_ROUNDS = 10;
const LOGIN_FAIL = "아이디 또는 비밀번호가 일치하지 않습니다.";
// 없는 아이디도 같은 시간만큼 비교해서 응답 시간으로 계정 존재 여부를 알 수 없게 한다
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", BCRYPT_ROUNDS);

const promisify = (fn) =>
  new Promise((resolve, reject) =>
    fn((err) => (err ? reject(err) : resolve()))
  );

// 세션 고정 공격 방지: 로그인할 때 세션 ID를 새로 발급
// remember=false면 브라우저를 닫으면 사라지는 세션 쿠키('로그인 상태 유지' 해제), true면 7일 유지
async function startSession(req, user, { remember = true } = {}) {
  await promisify((cb) => req.session.regenerate(cb));
  req.session.cookie.maxAge = remember ? WEEK_MS : null;
  req.session.userId = String(user._id);
  await promisify((cb) => req.session.save(cb));
}

const publicUser = (u) => ({ username: u.username });

async function signup(req, res) {
  const { username, password } = readCredentials(req.body, { strict: true });
  if (await User.exists({ username }))
    throw new HttpError(409, "이미 사용 중인 아이디입니다.");

  // 가입 직후 구독 기본값 = 현재 활성 채널 전체(spec F-03)
  const enabled = await Source.find({ enabled: true }).select("_id").lean();
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  let user;
  try {
    user = await User.create({
      username,
      passwordHash,
      subscriptions: enabled.map((s) => s._id),
      keywords: [],
      bookmarks: [],
    });
  } catch (e) {
    if (e.code === 11000)
      throw new HttpError(409, "이미 사용 중인 아이디입니다."); // 동시 가입 경합
    throw e;
  }
  await startSession(req, user);
  res.status(201).json({ user: publicUser(user) });
}

async function login(req, res) {
  const { username, password } = readCredentials(req.body, { strict: false });
  const user = await User.findOne({ username })
    .select("username passwordHash")
    .lean();
  const ok = await bcrypt.compare(
    password,
    user ? user.passwordHash : DUMMY_HASH
  );
  if (!user || !ok) throw new HttpError(401, LOGIN_FAIL);
  await startSession(req, user, { remember: req.body?.remember === true });
  res.json({ user: publicUser(user) });
}

// GET /api/auth/username-check?username= — 회원가입 '중복 확인'. 형식이 틀리면 400, 아니면 사용 가능 여부.
// (가입 시에도 서버가 다시 확인하므로 이 결과는 안내용)
async function checkUsername(req, res) {
  const raw = req.query.username;
  const name = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (!USERNAME_RE.test(name))
    throw new HttpError(
      400,
      "아이디는 4~20자로 영문 소문자, 숫자만 사용할 수 있습니다."
    );
  res.json({
    username: name,
    available: !(await User.exists({ username: name })),
  });
}

async function logout(req, res) {
  await promisify((cb) => req.session.destroy(cb));
  res.clearCookie("sf.sid", { httpOnly: true, sameSite: "lax" });
  res.status(204).end();
}

module.exports = { signup, login, logout, checkUsername };
