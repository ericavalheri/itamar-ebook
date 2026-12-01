"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AcessarForm() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "codigo">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function handleRequestCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/acesso/codigo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível enviar o código.");
        return;
      }
      setInfo(data.message || "Se esse e-mail tiver uma compra aprovada, enviamos um código.");
      setStep("codigo");
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/acesso/verificar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível verificar o código.");
        return;
      }
      router.push("/ler");
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  if (step === "email") {
    return (
      <form onSubmit={handleRequestCode} className="reader-journey-form">
        <p className="reader-step">Etapa 1 de 2</p>
        <h2>Qual foi o e-mail da compra?</h2>
        <p>Vamos enviar um código para você entrar.</p>
        <div className="field">
          <label htmlFor="email">E-mail usado na compra</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="exemplo@email.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        {error && <p className="reader-journey-notice reader-journey-error" role="alert">{error}</p>}
        <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: "100%" }}>
          {loading ? "Enviando..." : "Enviar código de acesso"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleVerifyCode} className="reader-journey-form">
      <p className="reader-step">Etapa 2 de 2</p>
      <h2>Confira sua caixa de entrada</h2>
      <p role="status">{info}</p>
      <p>O código vale por 10 minutos. Se não encontrar, confira o spam.</p>
      <div className="field">
        <label htmlFor="code">Código de 6 dígitos</label>
        <input
          id="code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          autoComplete="one-time-code"
          placeholder="000000"
          className="reader-journey-pin"
          maxLength={6}
          required
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
        />
      </div>
      {error && <p className="reader-journey-notice reader-journey-error" role="alert">{error}</p>}
      <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: "100%" }}>
        {loading ? "Verificando..." : "Entrar para ler"}
      </button>
      <button
        type="button"
        className="btn btn-secondary"
        style={{ width: "100%", marginTop: 10 }}
        onClick={() => {
          setStep("email");
          setCode("");
          setError("");
        }}
      >
        Usar outro e-mail
      </button>
    </form>
  );
}
