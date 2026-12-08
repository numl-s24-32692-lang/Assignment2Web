const express = require('express');
const usersRouter = require('./routes/users');

const app = express();

app.use(express.json());
app.use('/users', usersRouter);

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }

  console.error('Unhandled request error:', error);
  return res.status(500).json({ error: 'Internal server error.' });
});

module.exports = app;
