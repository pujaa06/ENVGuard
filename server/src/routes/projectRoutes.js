const router = require('express').Router();
const auth = require('../middleware/auth');
const projects = require('../controllers/projectController');
const environments = require('../controllers/environmentController');
const analysis = require('../controllers/analysisController');

router.use(auth); // every route below needs a logged-in user

router.get('/', projects.list);
router.post('/', projects.create);
router.get('/:id', projects.get);
router.delete('/:id', projects.remove);
router.post('/:id/rotate-key', projects.rotateKey);

router.put('/:id/environments/:name', environments.save);
router.delete('/:id/environments/:name', environments.remove);

router.get('/:id/matrix', analysis.matrix);
router.get('/:id/compare', analysis.compare);
router.get('/:id/checks', analysis.checks);

module.exports = router;
