import {
  setupTestDatabaseMode,
  teardownTestDatabaseMode,
} from '../config/db.js';

export async function setupTestMongo() {
  await setupTestDatabaseMode('nitheesh_publications_test');
  return {
    async cleanup() {
      await teardownTestDatabaseMode();
    },
  };
}
