import mongoose from 'mongoose';
import { createMemoryModel, isMemoryMode } from '../config/memoryStore.js';

/**
 * Creates a Mongoose model backed seamlessly by the in-memory store when
 * running unit tests or local dev without a live MongoDB Atlas connection.
 */
export default function createHybridModel(name, schema, memoryMeta = {}) {
  const MongooseModel = mongoose.models[name] || mongoose.model(name, schema);
  const MemoryModel = createMemoryModel(name, memoryMeta);

  return new Proxy(MongooseModel, {
    get(target, prop) {
      if (prop === '__mongooseModel') return target;
      if (prop === '__memoryModel') return MemoryModel;
      const active = isMemoryMode() ? MemoryModel : target;
      const value = Reflect.get(active, prop);
      return typeof value === 'function' ? value.bind(active) : value;
    },
  });
}
