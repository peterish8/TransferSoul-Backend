#!/usr/bin/env node

/**
 * Simple script to test the API endpoints manually
 * Usage: node scripts/test-endpoints.js [base-url]
 */

const axios = require('axios');

const BASE_URL = process.argv[2] || 'http://localhost:3000';

async function testEndpoints() {
  console.log(`Testing endpoints at: ${BASE_URL}\n`);

  try {
    // Test health endpoint
    console.log('1. Testing /health endpoint...');
    const healthResponse = await axios.get(`${BASE_URL}/health`);
    console.log('✅ Health check passed:', healthResponse.data);
    console.log();

    // Test status endpoint
    console.log('2. Testing /api/status endpoint...');
    const statusResponse = await axios.get(`${BASE_URL}/api/status`);
    console.log('✅ Status check passed:', statusResponse.data);
    console.log();

    // Test validation
    console.log('3. Testing validation (should fail)...');
    try {
      await axios.post(`${BASE_URL}/api/convert`, {
        sourcePlatform: 'invalid',
        targetPlatform: 'spotify',
        playlistUrl: 'invalid-url'
      });
    } catch (error) {
      if (error.response && error.response.status === 400) {
        console.log('✅ Validation working correctly:', error.response.data);
      } else {
        throw error;
      }
    }
    console.log();

    console.log('🎉 All basic tests passed!');
    console.log('\nTo test playlist conversion, use a tool like Postman or curl with a valid playlist URL:');
    console.log(`
Example request:
curl -X POST ${BASE_URL}/api/convert \\
  -H "Content-Type: application/json" \\
  -d '{
    "sourcePlatform": "spotify",
    "targetPlatform": "youtube",
    "playlistUrl": "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M"
  }'
    `);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response:', error.response.data);
    }
    process.exit(1);
  }
}

testEndpoints();
