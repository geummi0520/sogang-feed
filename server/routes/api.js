const express = require('express');
const { listNotices, getNotice } = require('../controllers/noticesController');
const { listSources } = require('../controllers/sourcesController');
const { health } = require('../controllers/healthController');

const router = express.Router();

router.get('/health', health);
router.get('/notices', listNotices);
router.get('/notices/:id', getNotice);
router.get('/sources', listSources);

module.exports = router;
