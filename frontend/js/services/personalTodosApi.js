
import { request } from "./http.js";

export const getPersonalTodos = () =>
  request("/personal-todos");

export const addPersonalTodo = (title) =>
  request("/personal-todos", {
    method: "POST",
    body: { title },
  });

export const updatePersonalTodo = (id, completed) =>
  request(`/personal-todos/${id}`, {
    method: "PATCH",
    body: { completed },
  });

export const deletePersonalTodo = (id) =>
  request(`/personal-todos/${id}`, {
    method: "DELETE",
  });
