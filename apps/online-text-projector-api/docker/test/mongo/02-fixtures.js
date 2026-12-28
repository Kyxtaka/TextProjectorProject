db.songs.insertMany([
  {
    title: 'NonRegression - Fixture Song',
    artist: 'Regression Test Artist',
    album: 'Test Dataset',
    year: 2024,
    content: [
      { type: 'strophe', order: 1, data: 'First fixture line.' },
      { type: 'strophe', order: 2, data: 'Second fixture line.' },
    ],
  },
]);
