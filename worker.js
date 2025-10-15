import { Worker } from "bullmq";
import { UserModel } from "./user.model.js";
import Redis from "ioredis";
import mongoose from "mongoose";
import "dotenv/config";
const connectDb = async () => {
  try {
    await mongoose.connect(process.env.DATABASE_URL);
    console.log("Database connected");
  } catch (error) {
    console.error("Database connection failed", error);
    process.exit(1);
  }
};

await connectDb();

const redisClient = new Redis({
  host: "localhost",
  port: 6379,
  maxRetriesPerRequest: null,
});

const worker = new Worker(
  "my-queue",
  async (job) => {
    try {
      const { name, email } = job.data;
      await UserModel.create({ name, email });
      console.log("User created:", { name, email });
      const users = await UserModel.find();
      await redisClient.set("users", JSON.stringify(users));
    } catch (error) {
      console.error("Error creating user:", error);
    }
  },
  {
    autorun: false,
    connection: redisClient,
  }
);
worker.run();
