// Definimos el endpoint para clientes.
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const userService = require('../controllers/user.auth.controller');

// Configurar multer para este archivo
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = './uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  }
});

// Cuando se el haga POST a /register/client, se ejecuta el controller con soporte de subida de imagen
router.post('/register/client', upload.single('profileImage'), userService.registerUser);

// Obtener un cliente específico
router.get('/users/:idUser', userService.getUserById);

module.exports = router;
