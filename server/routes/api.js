const express = require('express');
const { listNotices, getNotice, recordView } = require('../controllers/noticesController');
const { addBookmark, removeBookmark, listBookmarks } = require('../controllers/bookmarksController');
const { listSources } = require('../controllers/sourcesController');
const { getRecommend } = require('../controllers/recommendController');
const { listReminders, dismissReminder } = require('../controllers/remindersController');
const { health } = require('../controllers/healthController');
const { signup, login, logout, checkUsername } = require('../controllers/authController');
const { getMe, putSubscriptions, putKeywords } = require('../controllers/meController');
const { requireAuth } = require('../middleware/requireAuth');
const { rateLimit } = require('../middleware/rateLimit');

const router = express.Router();
const MIN = 60 * 1000;
const loginLimit = rateLimit({ windowMs: 15 * MIN, max: 20, message: '로그인 시도가 너무 많아요. 잠시 후 다시 시도해 주세요.' });
const checkLimit = rateLimit({ windowMs: 15 * MIN, max: 60, message: '중복 확인 요청이 너무 많아요. 잠시 후 다시 시도해 주세요.' });
const signupLimit = rateLimit({ windowMs: 60 * MIN, max: 10, message: '회원가입 요청이 너무 많아요. 잠시 후 다시 시도해 주세요.' });

router.get('/health', health);
router.get('/notices', listNotices);
router.get('/notices/:id', getNotice);
router.post('/notices/:id/view', requireAuth, recordView);
router.get('/sources', listSources);
router.get('/recommend', getRecommend);
router.get('/reminders', requireAuth, listReminders);
router.post('/reminders/:noticeId/dismiss', requireAuth, dismissReminder);

router.get('/auth/username-check', checkLimit, checkUsername);
router.post('/auth/signup', signupLimit, signup);
router.post('/auth/login', loginLimit, login);
router.post('/auth/logout', requireAuth, logout);
router.get('/me', requireAuth, getMe);
router.put('/me/subscriptions', requireAuth, putSubscriptions);
router.put('/me/keywords', requireAuth, putKeywords);
router.get('/me/bookmarks', requireAuth, listBookmarks);
router.post('/me/bookmarks/:noticeId', requireAuth, addBookmark);
router.delete('/me/bookmarks/:noticeId', requireAuth, removeBookmark);

module.exports = router;
