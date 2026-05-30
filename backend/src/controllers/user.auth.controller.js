// Este archivo recibe la petición HTTP y coordina la lógica.
// No hace la lógica de negocio ni toca la base de datos directamente,
// solo recibe la info y la pasa al service.

const userService = require('../services/user.auth.service');

exports.registerUser = async (req, res) => {
  try {
    const data = req.body; // Aquí llegan los datos del FormData enviado por el cliente
    
    // Validar idUser
    if (!data.idUser || data.idUser === 'undefined') {
      return res.status(400).json({ error: 'idUser es requerido' });
    }
    
    // Convertir idUser a número
    data.idUser = parseInt(data.idUser);
    
    // Si hay archivo subido
    if (req.file) {
      data.profileImage = req.file.filename;
    }
    
    const user = await userService.saveUserData(data); // Llamamos al service
    res.status(201).json({ message: 'Usuario registrado', user }); // Respondemos con éxito
  } catch (error) {
    console.error("ERROR REGISTRAR CLIENTE:", error);
    res.status(500).json({ message: 'Error al registrar usuario', error: error.message });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const { idUser } = req.params;
    const user = await userService.getUserById(parseInt(idUser));
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.status(200).json(user);
  } catch (error) {
    console.error("ERROR OBTENER USUARIO:", error);
    res.status(500).json({ error: error.message });
  }
};
