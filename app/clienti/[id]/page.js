"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const num = (v) => (v === "" || v === undefined || v === null ? null : Number(v));
const oggi = () => new Date().toISOString().slice(0, 10);

const CAMPI_GRADAZIONE = [
  ["od_sph", "OD sfera"], ["od_cyl", "OD cilindro"], ["od_axis", "OD asse"], ["od_add", "OD add"],
  ["os_sph", "OS sfera"], ["os_cyl", "OS cilindro"], ["os_axis", "OS asse"], ["os_add", "OS add"],
];

const GRADAZIONE_VUOTA = {
  od_sph: "", od_cyl: "", od_axis: "", od_add: "",
  os_sph: "", os_cyl: "", os_axis: "", os_add: "",
  pd: "", next_check_due: "", notes: "",
};

const ACQUISTO_VUOTO = {
  kind: "occhiali_vista", description: "", amount: "", supply_ends_on: "",
};

const TIPI_ACQUISTO = [
  ["occhiali_vista", "Occhiali da vista"],
  ["occhiali_sole", "Occhiali da sole"],
  ["lenti_contatto", "Lenti a contatto"],
  ["liquidi", "Liquidi / accessori"],
  ["altro", "Altro"],
];

function linkWhatsApp(telefono, nome) {
  if (!telefono) return null;
  let cifre = telefono.replace(/\D/g, "");
  if (!cifre) return null;
  if (!(cifre.startsWith("39") && cifre.length > 10)) cifre = "39" + cifre;
  const testo = encodeURIComponent(
    `Ciao ${nome}, è passato un po' dall'ultimo controllo della vista. Vuoi prenotare con noi?`
  );
  return `https://wa.me/${cifre}?text=${testo}`;
}

export default function SchedaCliente() {
  const { id } = useParams();
  const router = useRouter();
  const [cliente, setCliente] = useState(null);
  const [gradazioni, setGradazioni] = useState([]);
  const [acquisti, setAcquisti] = useState([]);
  const [errore, setErrore] = useState("");
  const [gForm, setGForm] = useState(GRADAZIONE_VUOTA);
  const [aForm, setAForm] = useState(ACQUISTO_VUOTO);

  async function carica() {
    const { data: sessione } = await supabase.auth.getSession();
    if (!sessione.session) {
      router.replace("/");
      return;
    }
    const { data: c, error: e1 } = await supabase
      .from("customers").select("*").eq("id", id).single();
    if (e1) { setErrore(e1.message); return; }
    setCliente(c);

    const { data: g } = await supabase
      .from("prescriptions").select("*").eq("customer_id", id)
      .order("measured_at", { ascending: false });
    setGradazioni(g || []);

    const { data: a } = await supabase
      .from("purchases").select("*").eq("customer_id", id)
      .order("purchased_at", { ascending: false });
    setAcquisti(a || []);
  }

  useEffect(() => {
    carica();
    // eslint-disable-next-line
  }, [id]);

  async function aggiornaUltimaVisita() {
    await supabase.from("customers").update({ last_visit_at: oggi() }).eq("id", id);
  }

  async function salvaGradazione(e) {
    e.preventDefault();
    setErrore("");
    const riga = {
      shop_id: cliente.shop_id,
      customer_id: id,
      od_sph: num(gForm.od_sph), od_cyl: num(gForm.od_cyl),
      od_axis: num(gForm.od_axis), od_add: num(gForm.od_add),
      os_sph: num(gForm.os_sph), os_cyl: num(gForm.os_cyl),
      os_axis: num(gForm.os_axis), os_add: num(gForm.os_add),
      pd: num(gForm.pd),
      next_check_due: gForm.next_check_due || null,
      notes: gForm.notes || null,
    };
    const { error } = await supabase.from("prescriptions").insert(riga);
    if (error) { setErrore(error.message); return; }
    await aggiornaUltimaVisita();
    setGForm(GRADAZIONE_VUOTA);
    carica();
  }

  async function salvaAcquisto(e) {
    e.preventDefault();
    setErrore("");
    const { error } = await supabase.from("purchases").insert({
      shop_id: cliente.shop_id,
      customer_id: id,
      kind: aForm.kind,
      description: aForm.description || null,
      amount: num(aForm.amount),
      supply_ends_on: aForm.supply_ends_on || null,
    });
    if (error) { setErrore(error.message); return; }
    await aggiornaUltimaVisita();
    setAForm(ACQUISTO_VUOTO);
    carica();
  }

  if (!cliente) {
    return (
      <div className="container">
        {errore ? <div className="errore">{errore}</div> : <p className="muted">Caricamento...</p>}
        <Link href="/clienti">← Torna ai clienti</Link>
      </div>
    );
  }

  const wa = cliente.consent_marketing
    ? linkWhatsApp(cliente.phone, cliente.first_name)
    : null;

  return (
    <div className="container">
      <div className="topbar">
        <Link href="/clienti">← Clienti</Link>
      </div>

      {errore && <div className="errore">{errore}</div>}

      <div className="card">
        <h1>{cliente.first_name} {cliente.last_name}</h1>
        <p className="muted" style={{ margin: "0 0 8px" }}>
          Telefono: {cliente.phone || "—"} · Email: {cliente.email || "—"} · Ultima visita: {cliente.last_visit_at || "—"}
        </p>
        <div className="row">
          <span className={cliente.consent_privacy ? "badge ok" : "badge no"}>
            privacy {cliente.consent_privacy ? "ok" : "mancante"}
          </span>
          <span className={cliente.consent_marketing ? "badge ok" : "badge no"}>
            contatti {cliente.consent_marketing ? "consentiti" : "non consentiti"}
          </span>
          {wa && (
            <a className="btn green" href={wa} target="_blank" rel="noreferrer">
              Scrivi su WhatsApp
            </a>
          )}
        </div>
      </div>

      <div className="card">
        <h2>Nuova gradazione</h2>
        <form onSubmit={salvaGradazione}>
          <div className="grid" style={{ marginBottom: 12 }}>
            {CAMPI_GRADAZIONE.map(([chiave, etichetta]) => (
              <div key={chiave}>
                <label>{etichetta}</label>
                <input type="number" step="0.25" value={gForm[chiave]}
                  onChange={(e) => setGForm({ ...gForm, [chiave]: e.target.value })} />
              </div>
            ))}
            <div>
              <label>Distanza pupillare</label>
              <input type="number" step="0.5" value={gForm.pd}
                onChange={(e) => setGForm({ ...gForm, pd: e.target.value })} />
            </div>
            <div>
              <label>Prossimo controllo</label>
              <input type="date" value={gForm.next_check_due}
                onChange={(e) => setGForm({ ...gForm, next_check_due: e.target.value })} />
            </div>
          </div>
          <div style={{ marginBottom: 12 }}>
            <label>Note</label>
            <input value={gForm.notes}
              onChange={(e) => setGForm({ ...gForm, notes: e.target.value })} />
          </div>
          <button type="submit" className="green">Salva gradazione</button>
        </form>

        <div className="table-wrap" style={{ marginTop: 16 }}>
          <table>
            <thead>
              <tr><th>Data</th><th>OD (sf / cil / asse / add)</th><th>OS (sf / cil / asse / add)</th><th>Prossimo controllo</th></tr>
            </thead>
            <tbody>
              {gradazioni.map((g) => (
                <tr key={g.id}>
                  <td>{g.measured_at}</td>
                  <td>{[g.od_sph, g.od_cyl, g.od_axis, g.od_add].map((v) => v ?? "–").join(" / ")}</td>
                  <td>{[g.os_sph, g.os_cyl, g.os_axis, g.os_add].map((v) => v ?? "–").join(" / ")}</td>
                  <td>{g.next_check_due || "—"}</td>
                </tr>
              ))}
              {gradazioni.length === 0 && (
                <tr><td colSpan={4} className="muted">Nessuna gradazione registrata.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Nuovo acquisto</h2>
        <form onSubmit={salvaAcquisto}>
          <div className="grid" style={{ marginBottom: 12 }}>
            <div>
              <label>Tipo</label>
              <select value={aForm.kind} onChange={(e) => setAForm({ ...aForm, kind: e.target.value })}>
                {TIPI_ACQUISTO.map(([valore, nome]) => (
                  <option key={valore} value={valore}>{nome}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Descrizione</label>
              <input value={aForm.description}
                onChange={(e) => setAForm({ ...aForm, description: e.target.value })} />
            </div>
            <div>
              <label>Importo (€)</label>
              <input type="number" step="0.01" value={aForm.amount}
                onChange={(e) => setAForm({ ...aForm, amount: e.target.value })} />
            </div>
            {aForm.kind === "lenti_contatto" && (
              <div>
                <label>Le lenti finiscono il</label>
                <input type="date" value={aForm.supply_ends_on}
                  onChange={(e) => setAForm({ ...aForm, supply_ends_on: e.target.value })} />
              </div>
            )}
          </div>
          <button type="submit" className="green">Salva acquisto</button>
        </form>

        <div className="table-wrap" style={{ marginTop: 16 }}>
          <table>
            <thead>
              <tr><th>Data</th><th>Tipo</th><th>Descrizione</th><th>Importo</th><th>Scorta fino al</th></tr>
            </thead>
            <tbody>
              {acquisti.map((a) => (
                <tr key={a.id}>
                  <td>{a.purchased_at}</td>
                  <td>{(TIPI_ACQUISTO.find(([v]) => v === a.kind) || [a.kind, a.kind])[1]}</td>
                  <td>{a.description || "—"}</td>
                  <td>{a.amount != null ? `${a.amount} €` : "—"}</td>
                  <td>{a.supply_ends_on || "—"}</td>
                </tr>
              ))}
              {acquisti.length === 0 && (
                <tr><td colSpan={5} className="muted">Nessun acquisto registrato.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}