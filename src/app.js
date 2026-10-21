const dotenv = require("dotenv");
dotenv.config();

require("./cron/reminderCron");
const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const connectDB = require("./config/connectDB");
const authRouter = require("./routes/auth");
const profileRouter = require("./routes/profile");
const karigarRouter = require("./routes/karigar");
const orderRouter = require("./routes/order");
const dashboardRouter = require("./routes/dashboard");
const inventoryRouter = require("./routes/inventory");
const chitthiRouter = require("./routes/chitthi");
const notificationRouter = require("./routes/notification");
const hsnRouter = require("./routes/hsn");
const adminRouter = require("./routes/admin");

const app = express();

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "https://timeline-frontend-wine.vercel.app",
    ],
    credentials: true,
  }),
);

app.use(express.json());

app.use(cookieParser());

app.use('/', authRouter);

app.use('/', adminRouter);

app.use('/', profileRouter);

app.use('/', karigarRouter);

app.use('/', orderRouter);

app.use('/', dashboardRouter);

app.use('/', inventoryRouter);

app.use('/', chitthiRouter);

app.use('/', notificationRouter);

app.use("/", hsnRouter);

connectDB()
.then(() => {
    console.log("Connected to the database successfully");
    app.listen(process.env.PORT, () => {
        console.log(`Server is running on port ${process.env.PORT}`);
    });
})
.catch((err) => {
    console.log("Error connecting to database", err.message);
})
