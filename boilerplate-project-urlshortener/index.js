require('dotenv').config();
const express = require('express');
const cors = require('cors');
const dns = require('dns');
const app = express();

// Basic Configuration
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use('/public', express.static(`${process.cwd()}/public`));

app.get('/', function(req, res) {
  res.sendFile(process.cwd() + '/views/index.html');
});

// Your first API endpoint
app.get('/api/hello', function(req, res) {
  res.json({ greeting: 'hello API' });
});

// In-memory storage for shortened URLs
let urlDatabase = [];

app.post('/api/shorturl', function(req, res) {
  const originalUrl = req.body.url;

  let parsedUrl;
  try {
    parsedUrl = new URL(originalUrl);
  } catch (err) {
    return res.json({ error: 'invalid url' });
  }

  // Must start with http:// or https://
  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return res.json({ error: 'invalid url' });
  }

  // Verify the domain exists via DNS lookup
  dns.lookup(parsedUrl.hostname, function(err) {
    if (err) {
      return res.json({ error: 'invalid url' });
    }

    // Check if URL is already saved, otherwise add a new entry
    let found = urlDatabase.find((item) => item.original_url === originalUrl);
    if (!found) {
      found = {
        original_url: originalUrl,
        short_url: urlDatabase.length + 1
      };
      urlDatabase.push(found);
    }

    res.json({
      original_url: found.original_url,
      short_url: found.short_url
    });
  });
});

app.get('/api/shorturl/:short_url', function(req, res) {
  const shortUrl = Number(req.params.short_url);
  const found = urlDatabase.find((item) => item.short_url === shortUrl);

  if (!found) {
    return res.json({ error: 'No short URL found for the given input' });
  }

  res.redirect(found.original_url);
});

app.listen(port, function() {
  console.log(`Listening on port ${port}`);
});

