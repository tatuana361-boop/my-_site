"use client";

import { FormEvent, useState } from "react";
import { brand } from "@/content/shared";

export function AdminLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setError(data.error || "Не удалось войти.");
        setPending(false);
        return;
      }
      window.location.assign("/admin");
    } catch {
      setError("Нет соединения. Попробуйте ещё раз.");
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-navy px-5 text-white">
      <form onSubmit={onSubmit} className="w-full max-w-md bg-white p-8 text-ink shadow-[0_20px_60px_rgba(0,0,0,0.28)]">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-ink">{brand.name}</p>
        <h1 className="mt-3 font-serif text-3xl">Вход в CRM</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">Здесь видны заявки с сайта: кто обратился и о чём.</p>
        <label htmlFor="admin-password" className="mt-6 block text-sm font-bold">
          Пароль
        </label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-2 w-full border border-navy/15 bg-white px-4 py-3 text-ink outline-none focus:border-gold"
        />
        {error ? (
          <p className="mt-3 text-sm text-red-800" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending || !password}
          className="mt-6 w-full bg-navy px-6 py-3.5 text-sm font-bold text-white hover:bg-navy-light disabled:opacity-60"
        >
          {pending ? "Проверяем…" : "Войти"}
        </button>
        <a href="/" className="mt-4 block text-center text-sm font-bold text-gold-ink hover:underline">
          На сайт
        </a>
      </form>
    </div>
  );
}
