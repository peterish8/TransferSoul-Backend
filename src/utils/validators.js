const { body, validationResult } = require('express-validator');

// Validation rules for playlist conversion
const validatePlaylistConversion = [
  body('sourcePlatform')
    .isIn(['spotify', 'youtube'])
    .withMessage('Source platform must be either "spotify" or "youtube"'),
  
  body('targetPlatform')
    .isIn(['spotify', 'youtube'])
    .withMessage('Target platform must be either "spotify" or "youtube"'),
  
  body('playlistUrl')
    .isURL()
    .withMessage('Playlist URL must be a valid URL')
    .custom((value, { req }) => {
      const { sourcePlatform } = req.body;
      
      if (sourcePlatform === 'spotify') {
        if (!value.includes('open.spotify.com/playlist/') && !value.includes('spotify.com/playlist/')) {
          throw new Error('Invalid Spotify playlist URL format');
        }
      } else if (sourcePlatform === 'youtube') {
        if (!value.includes('music.youtube.com/playlist') && !value.includes('youtube.com/playlist')) {
          throw new Error('Invalid YouTube Music playlist URL format');
        }
      }
      
      return true;
    }),
  
  // Ensure source and target platforms are different
  body('targetPlatform').custom((value, { req }) => {
    if (value === req.body.sourcePlatform) {
      throw new Error('Source and target platforms must be different');
    }
    return true;
  })
];

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      status: 'error',
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

module.exports = {
  validatePlaylistConversion,
  handleValidationErrors
};
