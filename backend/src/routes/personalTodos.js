
import { Router } from "express";
import { HttpError } from "../middleware/errors.js";
import { text, idParam } from "../utils/validate.js";

export default function personalTodoRoutes(db) {
  const r = Router();

  // Get only the logged-in user's personal todos
  r.get("/personal-todos", (req, res) => {
    const rows = db.prepare(
      "SELECT * FROM personal_todos WHERE user_id = ? ORDER BY id DESC"
    ).all(req.userId);

    res.json(rows.map((todo) => ({
      id: todo.id,
      title: todo.title,
      completed: Boolean(todo.completed),
    })));
  });

  // Add a personal todo
  r.post("/personal-todos", (req, res) => {
    const title = text(req.body.title, "Todo title", { max: 120 });

    const result = db.prepare(
      "INSERT INTO personal_todos (user_id, title) VALUES (?, ?)"
    ).run(req.userId, title);

    const todo = db.prepare(
      "SELECT * FROM personal_todos WHERE id = ?"
    ).get(result.lastInsertRowid);

    res.status(201).json({
      id: todo.id,
      title: todo.title,
      completed: Boolean(todo.completed),
    });
  });

  // Mark a todo complete or incomplete
  r.patch("/personal-todos/:id", (req, res) => {
    const id = idParam(req.params.id);

    if (typeof req.body.completed !== "boolean") {
      throw new HttpError(400, "Completed must be true or false.");
    }

    const result = db.prepare(
      "UPDATE personal_todos SET completed = ? WHERE id = ? AND user_id = ?"
    ).run(Number(req.body.completed), id, req.userId);

    if (!result.changes) {
      throw new HttpError(404, "Todo not found.");
    }

    res.json({ id, completed: req.body.completed });
  });

  // Delete a personal todo
  r.delete("/personal-todos/:id", (req, res) => {
    const result = db.prepare(
      "DELETE FROM personal_todos WHERE id = ? AND user_id = ?"
    ).run(idParam(req.params.id), req.userId);

    if (!result.changes) {
      throw new HttpError(404, "Todo not found.");
    }

    res.status(204).end();
  });

  return r;
}
