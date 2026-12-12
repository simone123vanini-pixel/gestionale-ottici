"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const FORM_VUOTO = {
  first_name: "",
  last_name: "",
  phone: "",
  email: "",
  consent_privacy: false,
  consent_marketing: false,
};

export default function Clienti() {
  const router = useRouter();
  const [shopId, setShopId] = useState(null);
  const [clienti, setClienti] = useState([]);
  const [cerca, setCerca] = useState("");
  const [soloRichiami, setSoloRichiami] = useState(false);
  const [errore, setErrore] = useState("");
  const [mostraForm, setMostraForm] = useState(false);
  const [form, setForm] = useState(FORM_VUOTO);

  async function carica() {
    const { data: sessione } = await supabase.auth.getSession();
    if (!sessione.session) {
      router.replace("/");
      return;
    }

    const { data: membri, error: e1 } = await supabase
      .from("shop_members")
      .select("shop_id")
      .limit(1);
    if (e1 || !membri || membri.length === 0) {
      setErrore(
        "Nessun negozio collegato al tuo utente. Su Supabase esegui i comandi che creano il negozio e lo collegano alla tua email."
      );
      return;
    }
    setShopId(membri[0].shop_id);

    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .order("last_name");
    if (error) setErrore(error.message);
    else setClienti(data);
  }

  useEffect(() => {
    carica();
    // eslint-disable-next-line
  }, []);

  async function esci() {
    await supabase.auth.signOut();
    router.replace("/");
  }

  async function aggiungi(e) {
    e.preventDefault();
    setErrore("");
    const adesso = new Date().toISOString();
    const { error } = await supabase.from("customers").insert({
      shop_id: shopId,
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
      consent_privacy: form.consent_privacy,
      consent_privacy_at: form.consent_privacy ? adesso : null,
      consent_marketing: form.consent_marketing,
      consent_marketing_at: form.consent_marketing ? adesso : null,
    });
    if (error) {
      setErrore(error.message);
      return;
    }
    setForm(FORM_VUOTO);
    setMostraForm(false);
    carica();
  }

  // Clienti da richiamare: ultima visita oltre 12 mesi fa E consenso al contatto
  const limite = new Date();
  limite.setFullYear(limite.getFullYear() - 1);
  const daRichiamare = (c) =>
    c.consent_marketing && c.last_visit_at && new Date(c.last_visit_at) < limite;

  const filtrati = clienti.filter((c) => {
    const testo = `${c.first_name} ${c.last_name} ${c.phone || ""}`.toLowerCase();
    if (cerca && !testo.includes(cerca.toLowerCase())) return false;
    if (soloRichiami && !daRichiamare(c)) return false;
    return true;
  });

  const nRichiami = clienti.filter(daRichiamare).length;

  return (
    <div className="container">
      <div className="topbar">
        <h1 style={{ margin: 0 }}>Clienti</h1>
        <button className="secondary" onClick={esci}>Esci</button>
      </div>

      {errore && <div className="errore">{errore}</div>}

      <div className="card">
        <div className="row" style={{ marginBottom: 12 }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <input
              placeholder="Cerca per nome o telefono"
              value={cerca}
              onChange={(e) => setCerca(e.target.value)}
            />
          </div>
          <button
            className={soloRichiami ? "green" : "secondary"}
            onClick={() => setSoloRichiami(!soloRichiami)}
          >
            Da richiamare ({nRichiami})
          </button>
          <button onClick={() => setMostraForm(!mostraForm)}>
            {mostraForm ? "Chiudi" : "+ Nuovo cliente"}
          </button>
        </div>

        {mostraForm && (
          <form onSubmit={aggiungi} style={{ borderTop: "1px solid #e8edf1", paddingTop: 12 }}>
            <div className="grid" style={{ marginBottom: 12 }}>
              <div>
                <label>Nome *</label>
                <input required value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
              </div>
              <div>
                <label>Cognome *</label>
                <input required value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
              </div>
              <div>
                <label>Telefono</label>
                <input value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <label>Email</label>
                <input type="email" value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
            <label className="check" style={{ marginBottom: 8 }}>
              <input type="checkbox" required checked={form.consent_privacy}
                onChange={(e) => setForm({ ...form, consent_privacy: e.target.checked })} />
              Il cliente ha letto l&apos;informativa privacy e acconsente al trattamento dei dati (obbligatorio)
            </label>
            <label className="check" style={{ marginBottom: 12 }}>
              <input type="checkbox" checked={form.consent_marketing}
                onChange={(e) => setForm({ ...form, consent_marketing: e.target.checked })} />
              Il cliente acconsente a ricevere promemoria e comunicazioni dal negozio
            </label>
            <button type="submit" className="green">Salva cliente</button>
          </form>
        )}
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Telefono</th>
              <th>Ultima visita</th>
              <th>Contatti</th>
            </tr>
          </thead>
          <tbody>
            {filtrati.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link href={`/clienti/${c.id}`}>
                    {c.last_name} {c.first_name}
                  </Link>
                </td>
                <td>{c.phone || "—"}</td>
                <td>{c.last_visit_at || "—"}</td>
                <td>
                  {c.consent_marketing ? (
                    <span className="badge ok">consenso</span>
                  ) : (
                    <span className="badge no">no consenso</span>
                  )}
                </td>
              </tr>
            ))}
            {filtrati.length === 0 && (
              <tr><td colSpan={4} className="muted">Nessun cliente trovato.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}