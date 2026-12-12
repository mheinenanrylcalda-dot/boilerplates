const express = require('express');
const app = express();
const cors = require('cors');
const crypto = require('crypto');
require('dotenv').config();

app.use(cors());
app.use(express.static('public'));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html');
});

// In-memory data stores
const users = [];
const exercises = [];

// 1. Create a new user: POST /api/users
app.post('/api/users', (req, res) => {
  const { username } = req.body;
  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  const newUser = {
    username,
    _id: crypto.randomBytes(12).toString('hex')
  };

  users.push(newUser);
  res.json(newUser);
});

// 2. Get all users: GET /api/users
app.get('/api/users', (req, res) => {
  res.json(users);
});

// 3. Add an exercise: POST /api/users/:_id/exercises
app.post('/api/users/:_id/exercises', (req, res) => {
  const { _id } = req.params;
  const { description, duration, date } = req.body;

  const user = users.find((u) => u._id === _id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const parsedDate = date ? new Date(date) : new Date();
  if (isNaN(parsedDate.getTime())) {
    return res.status(400).json({ error: 'Invalid date' });
  }

  const exerciseRecord = {
    userId: user._id,
    description: String(description),
    duration: Number(duration),
    dateObj: parsedDate,
    date: parsedDate.toDateString()
  };

  exercises.push(exerciseRecord);

  res.json({
    username: user.username,
    description: exerciseRecord.description,
    duration: exerciseRecord.duration,
    date: exerciseRecord.date,
    _id: user._id
  });
});

// 4. Get user's exercise log: GET /api/users/:_id/logs?[from][&to][&limit]
app.get('/api/users/:_id/logs', (req, res) => {
  const { _id } = req.params;
  const { from, to, limit } = req.query;

  const user = users.find((u) => u._id === _id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  let userLogs = exercises.filter((ex) => ex.userId === _id);

  if (from) {
    const fromDate = new Date(from);
    if (!isNaN(fromDate.getTime())) {
      userLogs = userLogs.filter((ex) => ex.dateObj >= fromDate);
    }
  }

  if (to) {
    const toDate = new Date(to);
    if (!isNaN(toDate.getTime())) {
      userLogs = userLogs.filter((ex) => ex.dateObj <= toDate);
    }
  }

  if (limit) {
    userLogs = userLogs.slice(0, Number(limit));
  }

  const formattedLog = userLogs.map((ex) => ({
    description: ex.description,
    duration: ex.duration,
    date: ex.date
  }));

  res.json({
    username: user.username,
    count: formattedLog.length,
    _id: user._id,
    log: formattedLog
  });
});

const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port);
});

