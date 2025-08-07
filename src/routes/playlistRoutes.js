const express = require('express');
const router = express.Router();

const playlistController = require('../controllers/playlistController');
const { validatePlaylistConversion, handleValidationErrors } = require('../utils/validators');

// POST /api/convert - Convert playlist from one platform to another
router.post('/convert', 
  validatePlaylistConversion,
  handleValidationErrors,
  playlistController.convertPlaylist
);

// GET /api/status - Get service status
router.get('/status', (req, res) => {
  res.json({
    status: 'active',
    service: 'songtransfer-backend',
    version: '1.0.0',
    supportedPlatforms: ['spotify', 'youtube'],
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
