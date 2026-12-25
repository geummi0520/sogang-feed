// express-session + connect-mongo(세션 영속화, spec 7.4)
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const mongoose = require('mongoose');
const { SESSION_SECRET } = require('../config/env');

const WEEK_MS = 7 * 24 * 60 * 60 * 1000; // '로그인 상태 유지'를 켰을 때 쿠키 유지 기간

function createSession() {
  if (!SESSION_SECRET) throw new Error('SESSION_SECRET이 비어 있습니다. .env를 확인하세요.');
  return session({
    name: 'sf.sid',
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false, // 로그인 전에는 세션을 만들지 않는다
    store: MongoStore.create({
      client: mongoose.connection.getClient(),
      collectionName: 'sessions',
      ttl: WEEK_MS / 1000,
      touchAfter: 24 * 60 * 60,
    }),
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: 'auto', // HTTPS(Render, trust proxy)에서는 Secure, 로컬 http에서는 끔
      maxAge: WEEK_MS,
    },
  });
}

module.exports = { createSession, WEEK_MS };
