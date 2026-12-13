import mongoose from "mongoose";
import { connectDb, disconnectDb } from "../../src/config/db";

export async function setupDb() {
  await connectDb();
  await mongoose.syncIndexes(); // make sure unique indexes exist before tests run
}

export async function clearDb() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

export const teardownDb = disconnectDb;
