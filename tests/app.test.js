const request = require('supertest');
const app = require('../src/app');

describe('KT3 App routes', () => {
  test('GET / should return "KT3 App"', async () => {
    const response = await request(app).get('/');

    // Intentional error to verify that CI fails and build-and-push is skipped.
    expect(response.status).toBe(500);
    expect(response.text).toBe('KT3 App');
  });

  test('GET /health should return status ok', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
