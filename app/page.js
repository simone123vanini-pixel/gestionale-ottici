"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errore, setErrore] = useState("");
  const [caricamento, setCaricamento] = useState(false);

  // Se sei già dentro, vai direttamente all'elenco clienti
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace("/clienti");
    });
  }, [router]);

  async function accedi(e) {
    e.preventDefault();
    setErrore("");
    setCaricamento(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setCaricamento(false);
    if (error) {
      setErrore("Accesso non riuscito: " + error.message);
      return;
    }
    router.push("/clienti");
  }

  return (
    <div className="container" style={{ maxWidth: 420 }}>
      <h1>Gestionale Ottici</h1>
      <form className="card" onSubmit={accedi}>
        <h2>Accedi</h2>
        {errore && <div className="errore">{errore}</div>}
        <div style={{ marginBottom: 12 }}>
          <label>Email</label>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div style={{ marginBottom: 16 }}>
          <label>Password</label>
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button type="submit" disabled={caricamento}>
          {caricamento ? "Accesso..." : "Accedi"}
        </button>
      </form>
    </div>
  );
}