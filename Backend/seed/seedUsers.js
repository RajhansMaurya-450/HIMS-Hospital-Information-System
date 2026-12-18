require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const connectDB = require("../config/db");
const User = require("../models/User");

const seedUsers = async () => {
  try {
    await connectDB();

    const users = [
      {
        name: "HIMS Admin",
        email: "admin@hims.com",
        password: process.env.SEED_ADMIN_PASSWORD,
        role: "admin"
      },
      {
        name: "HIMS Reception",
        email: "reception@hims.com",
        password: process.env.SEED_RECEPTION_PASSWORD,
        role: "reception"
      }
    ];

    for (const item of users) {
      if (!item.password) {
        throw new Error("Seed passwords are missing in .env");
      }

      const existingUser = await User.findOne({
        email: item.email
      });

      if (existingUser) {
        console.log(`${item.email} already exists`);
        continue;
      }

      const hashedPassword = await bcrypt.hash(
        item.password,
        10
      );

      await User.create({
        ...item,
        password: hashedPassword
      });

      console.log(`${item.email} created successfully`);
    }

    await mongoose.connection.close();
    process.exit(0);

  } catch (error) {
    console.error("Seeding failed:", error.message);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedUsers();