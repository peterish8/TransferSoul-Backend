const request = require('supertest');
const app = require('../src/app');

describe('API Endpoints', () => {
  describe('GET /health', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'healthy');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
    });
  });

  describe('GET /api/status', () => {
    it('should return service status', async () => {
      const response = await request(app)
        .get('/api/status')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'active');
      expect(response.body).toHaveProperty('service', 'songtransfer-backend');
      expect(response.body).toHaveProperty('supportedPlatforms');
      expect(response.body.supportedPlatforms).toContain('spotify');
      expect(response.body.supportedPlatforms).toContain('youtube');
    });
  });

  describe('POST /api/convert', () => {
    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/convert')
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty('status', 'error');
      expect(response.body).toHaveProperty('message', 'Validation failed');
    });

    it('should validate source platform', async () => {
      const response = await request(app)
        .post('/api/convert')
        .send({
          sourcePlatform: 'invalid',
          targetPlatform: 'spotify',
          playlistUrl: 'https://open.spotify.com/playlist/test'
        })
        .expect(400);

      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should validate different source and target platforms', async () => {
      const response = await request(app)
        .post('/api/convert')
        .send({
          sourcePlatform: 'spotify',
          targetPlatform: 'spotify',
          playlistUrl: 'https://open.spotify.com/playlist/test'
        })
        .expect(400);

      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should validate playlist URL format for Spotify', async () => {
      const response = await request(app)
        .post('/api/convert')
        .send({
          sourcePlatform: 'spotify',
          targetPlatform: 'youtube',
          playlistUrl: 'https://invalid-url.com'
        })
        .expect(400);

      expect(response.body).toHaveProperty('status', 'error');
    });
  });

  describe('404 handler', () => {
    it('should return 404 for unknown routes', async () => {
      const response = await request(app)
        .get('/unknown-route')
        .expect(404);

      expect(response.body).toHaveProperty('status', 'error');
      expect(response.body).toHaveProperty('message', 'Route not found');
    });
  });
});
