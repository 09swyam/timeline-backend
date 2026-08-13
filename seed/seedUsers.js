const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("../src/models/user");
require("dotenv").config();

const seedUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("Database Connected");

    const userCount = await User.countDocuments();

    if (userCount > 0) {
      console.log("Users already exist");
      process.exit(0);
    }

    const users = [
      {
        name: "Sakshi",
        userId: "ADMIN001",
        password: await bcrypt.hash("Admin@123", 10),
        role: "Admin",
      },
      {
        name: "Swyam",
        userId: "EMP001",
        password: await bcrypt.hash("Employee@123", 10),
        role: "Employee",
      },
    ];

    await User.insertMany(users);

    console.log("Seed Users Created Successfully");
    process.exit(0);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
};

seedUsers();