const jsonServer = require('json-server');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const server = jsonServer.create();
const router = jsonServer.router(path.join(__dirname, 'db.json')); // You can still use db.json for user data
const middlewares = jsonServer.defaults();

// Enable CORS
server.use(cors());

// Use default middlewares (like logger, static, etc.)
server.use(middlewares);

// Parse JSON bodies
server.use(jsonServer.bodyParser);

// Multer setup for file uploads (in-memory storage for file metadata)
const upload = multer();

// POST route to handle user signup
server.post('/api/users', (req, res) => {
  console.log('Incoming user data:', req.body); // Log incoming data
  const db = router.db;
  const newUser = req.body;

  const users = db.get('users').value();
  newUser.isSignedUp = true;

  db.get('users').push(newUser).write();
  console.log('New user added:', newUser); // Log new user added

  res.status(201).json({ message: 'User registered successfully' });
});

// GET route to fetch the signup status of the last registered user
server.get('/api/signup-status', (req, res) => {
  const db = router.db;
  const users = db.get('users').value();
  const lastUser = users[users.length - 1];

  if (lastUser) {
    return res.json({ isSignedUp: lastUser.isSignedUp });
  }
  return res.json({ isSignedUp: false });
});

// POST route to handle file uploads and store metadata in uploads.json
server.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    // Log incoming data for debugging
    console.log('Incoming upload data:', req.body);
    console.log('Uploaded file:', req.file);

    const { name, email, fileName, fileDescription, category } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileDetails = {
      id: Date.now().toString(),
      uploaderName: name,
      uploaderEmail: email,
      fileName,
      description: fileDescription,
      category,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      uploadDate: new Date().toISOString(),
      fileData: req.file.buffer.toString('base64') // Store file as base64 (optional)
    };

    // Read the current uploads.json file
    const uploadsFilePath = path.join(__dirname, 'uploads.json');
    let uploadsData = [];

    if (fs.existsSync(uploadsFilePath)) {
      // Read existing data from uploads.json
      uploadsData = JSON.parse(fs.readFileSync(uploadsFilePath, 'utf-8'));
    }

    // Add new file details to the uploads array
    uploadsData.push(fileDetails);

    // Save updated uploads data back to uploads.json
    fs.writeFileSync(uploadsFilePath, JSON.stringify({ uploads: uploadsData }, null, 2));

    res.status(201).json({ message: 'File uploaded successfully', fileDetails });
  } catch (error) {
    console.error('Error during file upload:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

// Serve static files and the API
server.use('/api', router);

// Set the port to 8000
server.listen(8000, () => {
  console.log('JSON Server is running at http://localhost:8000');
});
