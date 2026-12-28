import request from 'supertest';

describe('API regression (e2e)', () => {
  const api = request(process.env.API_BASE_URL ?? 'http://127.0.0.1:3101/api/v1');

  it('authenticates the SQL fixture and serves the authenticated profile', async () => {
    const loginResponse = await api
      .post('/auth/login')
      .send({
        email: 'regression.member@example.test',
        password: 'TestPassword!1234',
      })
      .expect(201);

    expect(loginResponse.body.access_token).toEqual(expect.any(String));
    expect(loginResponse.body.refresh_token).toEqual(expect.any(String));

    const profileResponse = await api
      .get('/auth/profile')
      .set('Authorization', `Bearer ${loginResponse.body.access_token}`)
      .expect(200);

    expect(profileResponse.body).toMatchObject({
      uuid: '00000000-0000-4000-8000-000000000001',
      username: 'regression-member',
      email: 'regression.member@example.test',
      permission: 'MEMBER',
    });
    expect(profileResponse.body).not.toHaveProperty('password');
  });

  it('rejects an invalid password', () => {
    return api
      .post('/auth/login')
      .send({
        email: 'regression.member@example.test',
        password: 'WrongPassword!1234',
      })
      .expect(401);
  });

  it('finds the MongoDB song fixture through the public search endpoint', async () => {
    const response = await api
      .get('/songs/search')
      .query({ search: 'NonRegression - Fixture Song' })
      .expect(200);

    expect(response.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          title: 'NonRegression - Fixture Song',
          artist: 'Regression Test Artist',
        }),
      ]),
    );
  });
});
