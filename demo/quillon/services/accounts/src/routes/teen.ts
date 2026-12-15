import type { FastifyPluginAsync } from "fastify";
import { signupTeen } from "../teen/signup";

const teen: FastifyPluginAsync = async (app) => {
  app.post("/v1/teen/signup", async (req, reply) => reply.code(201).send(await signupTeen(req.body)));
};

export default teen;
