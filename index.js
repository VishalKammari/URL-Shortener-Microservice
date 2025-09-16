require('dotenv').config();
const express = require('express');
const cors = require('cors');
const dns = require('dns');

const app = express();

// Basic Configuration
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json()); // parse JSON bodies (if needed)
app.use(express.urlencoded({ extended: true })); // parse application/x-www-form-urlencoded

app.use('/public', express.static(`${process.cwd()}/public`));

app.get('/', function(req, res) {
  res.sendFile(process.cwd() + '/views/index.html');
});

// simple test endpoint
app.get('/api/hello', function(req, res) {
  res.json({ greeting: 'hello API' });
});

/* ========== URL Shortener Microservice ========== 
   POST /api/shorturl with form field 'url'
   GET  /api/shorturl/:id to redirect
*/

// In-memory store: id -> original_url
// (Note: In production you'd use a database)
const urlStore = {};
let idCounter = 1;

app.post('/api/shorturl', (req, res) => {
  const originalUrl = req.body.url;

  // Validate URL format using URL constructor
  let parsed;
  try {
    parsed = new URL(originalUrl);
  } catch (err) {
    return res.json({ error: 'invalid url' });
  }

  // Only allow http or https
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return res.json({ error: 'invalid url' });
  }

  // DNS-lookup the hostname to ensure domain exists
  dns.lookup(parsed.hostname, (err) => {
    if (err) {
      return res.json({ error: 'invalid url' });
    }

    // URL is valid — store and return short URL id
    const shortId = idCounter++;
    urlStore[shortId] = originalUrl;

    return res.json({
      original_url: originalUrl,
      short_url: shortId
    });
  });
});

app.get('/api/shorturl/:id', (req, res) => {
  const id = req.params.id;
  const originalUrl = urlStore[id];

  if (originalUrl) {
    return res.redirect(originalUrl);
  } else {
    return res.json({ error: 'No short URL found for given input' });
  }
});

// Start server
app.listen(port, function() {
  console.log(`Listening on port ${port}`);
});
