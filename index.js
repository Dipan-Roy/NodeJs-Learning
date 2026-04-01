const express = require("express");
const fs = require("fs");
let users = require("./dummy_users_100.json");
const mongoose = require("mongoose");

const app = express();
const PORT = 3000;

// Connect to MongoDB
mongoose
  .connect("mongodb://127.0.0.1:27017/NodeJs-Yt-Piyush")
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log("MongoDB error", err));

// Mongoose Schema
const userSchema = new mongoose.Schema(
  {
    first_name: {
      type: String,
      required: true,
    },
    last_name: {
      type: String,
    },
    email: {
      type: String,
      unique: true,
      required: true,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
      required: true,
    },
    age: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true },
);

// Mongoose Model
const User = mongoose.model("User", userSchema);

// Middleware
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log("Hello from middleware 1");
  next();
});
app.use((req, res, next) => {
  req.myName = "Dipan";
  console.log("Hello from middleware 2");
  next();
});
app.use((req, res, next) => {
  console.log(`Hello ${req.myName}, I'm middleware 3`);
  next();
});
app.use((req, res, next) => {
  fs.appendFile(
    "./log.txt",
    `${new Date().toLocaleString()} ${req.method} ${req.path}\n`,
    (err, result) => {
      if (err) {
        console.log(err);
        return res.send("Error encountered");
      } else {
        next();
      }
    },
  );
});
app.use((req, res, next) => {
  req.startTime = Date.now();

  // event listener on res (on)
  res.on("finish", () => {
    const duration = Date.now() - req.startTime;
    console.log(`[TIMER] - ${req.method} - ${req.url} took ${duration}ms`);
  });
  next();
});

// practice with express
app.get("/", (req, res) => {
  res.send("Hello from home page");
});

app.get("/about", (req, res) => {
  res.send("Hello from about page");
});

app.get("/greet", (req, res) => {
  res.send(`Hello Mr.${req.query.name}`);
});

// Routes
app.get("/users", (req, res) => {
  const html = `
    <ul>
        ${users.map((user) => "<li>" + user.first_name + " " + user.last_name + " " + user.gender + "</li>").join(" ")} 
    </ul>
    `;
  res.send(html);
});

// REST api
app.get("/api/users", (req, res) => {
  res.setHeader("X-user", "Dipan"); // custom header => always add X to custom headers
  console.log(req.headers);
  res.json(users);
});
app.post("/api/users", (req, res) => {
  const newUser = req.body;
  if (
    !newUser ||
    !newUser.first_name ||
    !newUser.last_name ||
    !newUser.email ||
    !newUser.gender ||
    !newUser.job_title
  ) {
    return res.status(400).json({
      status: "All the feilds are required!",
    });
  }
  users.push({ ...newUser, id: users.length + 1 });
  fs.writeFile(
    "./dummy_users_100.json",
    JSON.stringify(users),
    (err, result) => {
      if (err) {
        console.log(err);
        return res.send("Error occured");
      } else {
        return res.status(201).json({
          status: "Added new user",
          id: users.length,
          name: newUser.first_name + newUser.last_name,
        });
      }
    },
  );
});

app
  .route("/api/users/:id")
  .get((req, res) => {
    const id = Number(req.params.id);
    const user = users.find((user) => user.id === id);
    if (!user) {
      return res.status(404).json({
        status: "User not found!",
      });
    }
    return res.json(user);
  })
  .patch((req, res) => {
    const id = Number(req.params.id);
    const fname = req.query.fname;

    const index = users.findIndex((user) => user.id === id);
    users[index].first_name = fname;

    fs.writeFile(
      "./dummy_users_100.json",
      JSON.stringify(users),
      (err, result) => {
        if (err) {
          console.log(err);
          return res.send("Error occured");
        } else {
          return res.json({
            status: "updated",
            updated_value: users[index],
          });
        }
      },
    );
  })
  .delete((req, res) => {
    const id = Number(req.params.id);
    const deletedUser = users.find((user) => user.id === id);
    users = users.filter((user) => user.id !== id);
    fs.writeFile(
      "./dummy_users_100.json",
      JSON.stringify(users),
      (err, result) => {
        if (err) {
          console.log(err);
          return res.send("Error occured");
        } else {
          return res.json({
            status: "Deleted",
            deletedUser,
          });
        }
      },
    );
  });

// MongoDB Database operations

app.post("/mongo/api/users", async (req, res) => {
  const newUser = req.body;
  if (
    !newUser ||
    !newUser.first_name ||
    !newUser.last_name ||
    !newUser.email ||
    !newUser.gender ||
    !newUser.age
  ) {
    return res.status(400).json({
      status: "All the feilds are required!",
    });
  }
  const result = await User.create({
    first_name: newUser.first_name,
    last_name: newUser.last_name,
    email: newUser.email,
    gender: newUser.gender,
    age: newUser.age,
  });

  console.log("result", result);

  return res.status(201).json({
    message: "Successfully created an user",
  });
});

app.get("/mongo/users", async (req, res) => {
  const allUsers = await User.find({});
  const html = `
    <ul>
        ${allUsers.map((user) => "<li>" + user.first_name + " " + user.last_name + " | " + user.gender + "</li>").join(" ")} 
    </ul>
    `;
  res.send(html);
});

app.get("/mongo/api/users", async (req, res) => {
  res.setHeader("X-user", "Dipan"); // custom header => always add X to custom headers
  console.log(req.headers);

  const allUsers = await User.find({});
  res.json(allUsers);
});

app
  .route("/mongo/api/users/:id")
  .get(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        status: "User not found!",
      });
    }
    return res.status(200).json(user);
  })
  .patch(async (req, res) => {
    await User.findByIdAndUpdate(req.params.id, { last_name: "changed" });
    return res.json({
      status: "success",
    });
  })
  .delete(async (req, res) => {
    await User.findByIdAndDelete(req.params.id);
    return res.json({
      status: "Successfully Deleted",
    });
  });

app.listen(PORT, () => {
  console.log(`listening on port ${PORT}`);
});
