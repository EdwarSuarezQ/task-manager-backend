import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import User from "./models/user.model.js";
import Task from "./models/task.model.js";

dotenv.config();

const DEMO_EMAIL = "demo@tareas.com";
const DEMO_PASSWORD = "demo123";

const enDias = (dias, hora = 12) => {
  const fecha = new Date();
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  fecha.setUTCHours(hora, 0, 0, 0);
  return fecha;
};

const tareasDemo = [
  {
    title: "Entregar informe mensual",
    description: "Enviar el informe de avance al coordinador.",
    date: enDias(-2),
    completed: false,
  },
  {
    title: "Revisar correos pendientes",
    description: "Responder los correos de la semana.",
    date: enDias(0, 23),
    completed: false,
  },
  {
    title: "Preparar presentación",
    description: "Diapositivas para la reunión del equipo.",
    date: enDias(1),
    completed: false,
  },
  {
    title: "Actualizar el portafolio",
    description: "Agregar los proyectos recientes y capturas.",
    date: enDias(7),
    completed: false,
  },
  {
    title: "Pagar el servicio de internet",
    description: "Pago mensual del plan de internet.",
    date: enDias(-5),
    completed: true,
  },
];

export const sembrarDemo = async () => {
  const password = await bcrypt.hash(DEMO_PASSWORD, 10);

  const usuario = await User.findOneAndUpdate(
    { email: DEMO_EMAIL },
    {
      username: "demo",
      email: DEMO_EMAIL,
      password,
      role: "user",
      isActive: true,
      readNotifications: [],
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  await Task.deleteMany({ user: usuario._id });
  await Task.insertMany(tareasDemo.map((t) => ({ ...t, user: usuario._id })));

  return usuario;
};

const esEjecucionDirecta = process.argv[1]?.endsWith("seed.js");

if (esEjecucionDirecta) {
  if (!process.env.MONGO_URI) {
    console.error("Falta MONGO_URI en el entorno.");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    await sembrarDemo();
    console.log(`Usuario demo listo: ${DEMO_EMAIL} con ${tareasDemo.length} tareas.`);
  } catch (error) {
    console.error("Error al sembrar datos:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
