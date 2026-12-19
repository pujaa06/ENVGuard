const router = require('express').Router();
const { check } = require('../controllers/checkController');

router.post('/', check);

module.exports = router;
