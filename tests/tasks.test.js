import { jest } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";

jest.setTimeout(60000);

let app;
let mongo;

const registrar = async (username, email) => {
  const res = await request(app)
    .post("/api/register")
    .send({ username, email, password: "secreto123" });
  expect(res.status).toBe(200);
  return res.body.token;
};

beforeAll(async () => {
  process.env.TOKEN_SECRET = "secreto_de_pruebas";
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  ({ default: app } = await import("../src/app.js"));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("salud", () => {
  test("GET /api/health responde ok y confirma la base sin autenticación", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", db: "ok" });
  });
});

describe("autenticación", () => {
  test("login con credenciales válidas devuelve token", async () => {
    await registrar("ana", "ana@prueba.com");

    const res = await request(app)
      .post("/api/login")
      .send({ email: "ana@prueba.com", password: "secreto123" });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe("ana@prueba.com");
  });

  test("login con contraseña incorrecta es rechazado", async () => {
    const res = await request(app)
      .post("/api/login")
      .send({ email: "ana@prueba.com", password: "incorrecta" });

    expect(res.status).toBe(400);
    expect(res.body.token).toBeUndefined();
  });
});

describe("tareas", () => {
  let tokenDueno;
  let tokenAjeno;
  let idTarea;

  beforeAll(async () => {
    tokenDueno = await registrar("dueno", "dueno@prueba.com");
    tokenAjeno = await registrar("ajeno", "ajeno@prueba.com");
  });

  test("crea una tarea", async () => {
    const res = await request(app)
      .post("/api/tasks")
      .set("Authorization", `Bearer ${tokenDueno}`)
      .send({ title: "Comprar pan", description: "En la panadería" });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Comprar pan");
    idTarea = res.body._id;
  });

  test("el dueño puede leer su tarea", async () => {
    const res = await request(app)
      .get(`/api/tasks/${idTarea}`)
      .set("Authorization", `Bearer ${tokenDueno}`);

    expect(res.status).toBe(200);
    expect(res.body._id).toBe(idTarea);
  });

  test("otro usuario no puede leer la tarea", async () => {
    const res = await request(app)
      .get(`/api/tasks/${idTarea}`)
      .set("Authorization", `Bearer ${tokenAjeno}`);

    expect(res.status).toBe(404);
  });

  test("otro usuario no puede editar ni eliminar la tarea", async () => {
    const edicion = await request(app)
      .put(`/api/tasks/${idTarea}`)
      .set("Authorization", `Bearer ${tokenAjeno}`)
      .send({ title: "Hackeada" });
    expect(edicion.status).toBe(404);

    const borrado = await request(app)
      .delete(`/api/tasks/${idTarea}`)
      .set("Authorization", `Bearer ${tokenAjeno}`);
    expect(borrado.status).toBe(404);

    const res = await request(app)
      .get(`/api/tasks/${idTarea}`)
      .set("Authorization", `Bearer ${tokenDueno}`);
    expect(res.body.title).toBe("Comprar pan");
  });

  test("PUT rechaza tipos inválidos", async () => {
    const res = await request(app)
      .put(`/api/tasks/${idTarea}`)
      .set("Authorization", `Bearer ${tokenDueno}`)
      .send({ completed: "si" });

    expect(res.status).toBe(400);
  });

  test("PUT no permite cambiar el dueño de la tarea", async () => {
    const perfil = await request(app)
      .get("/api/profile")
      .set("Authorization", `Bearer ${tokenAjeno}`);

    await request(app)
      .put(`/api/tasks/${idTarea}`)
      .set("Authorization", `Bearer ${tokenDueno}`)
      .send({ completed: true, user: perfil.body.id });

    const res = await request(app)
      .get(`/api/tasks/${idTarea}`)
      .set("Authorization", `Bearer ${tokenDueno}`);
    expect(res.status).toBe(200);
    expect(res.body.completed).toBe(true);
  });
});
