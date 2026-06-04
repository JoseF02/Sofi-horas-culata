// ============================================================
//  REGISTRO DE HORAS — App web con Supabase (login + base de datos)
//  Stack: React + Vite + Supabase
//  Este es el archivo principal: src/App.jsx
// ============================================================

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

// --- Conexión a Supabase (las claves vienen del archivo .env) ---
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_KEY
);

const DEFAULT_TARIFA = 15000;
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const FONT = "Arial, Helvetica, sans-serif";

function formatGs(n) {
  return "₲ " + Math.round(n).toLocaleString("es-PY");
}
function calcHoras(inicio, fin) {
  if (!inicio || !fin) return 0;
  const [h1, m1] = inicio.split(":").map(Number);
  const [h2, m2] = fin.split(":").map(Number);
  const mins = (h2 * 60 + m2) - (h1 * 60 + m1);
  return mins > 0 ? +(mins / 60).toFixed(2) : 0;
}
function mesKey(fecha) { return fecha.slice(0, 7); }

const C = { bg: "#ffffff", ink: "#000000", soft: "#666666", faint: "#e6e6e6" };
const inp = { width: "100%", padding: "9px 11px", fontSize: 14, fontFamily: FONT, border: `1px solid ${C.ink}`, borderRadius: 0, background: C.bg, color: C.ink, boxSizing: "border-box", outline: "none" };
const lbl = { fontSize: 11, color: C.soft, display: "block", marginBottom: 5, textTransform: "uppercase", letterSpacing: "0.06em" };
const btnDark = { padding: "10px 22px", fontSize: 13, cursor: "pointer", fontFamily: FONT, border: `1px solid ${C.ink}`, borderRadius: 0, background: C.ink, color: C.bg, letterSpacing: "0.04em", textTransform: "uppercase", fontWeight: "bold" };
const btnGhost = { padding: "10px 18px", fontSize: 13, cursor: "pointer", fontFamily: FONT, border: `1px solid ${C.ink}`, borderRadius: 0, background: C.bg, color: C.ink, letterSpacing: "0.04em", textTransform: "uppercase" };

// ============================================================
//  PANTALLA DE LOGIN / REGISTRO
// ============================================================
function Login() {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [modo, setModo] = useState("login"); // "login" | "registro"
  const [msg, setMsg] = useState("");
  const [cargando, setCargando] = useState(false);

  async function enviar() {
    setMsg(""); setCargando(true);
    try {
      if (modo === "registro") {
        const { error } = await supabase.auth.signUp({ email, password: pass });
        if (error) throw error;
        setMsg("✓ Cuenta creada. Revisá tu email para confirmar (si está activado) y luego iniciá sesión.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: pass });
        if (error) throw error;
      }
    } catch (e) {
      setMsg("✕ " + (e.message || "Error"));
    } finally {
      setCargando(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT, background: C.bg, padding: "1rem" }}>
      <div style={{ width: "100%", maxWidth: 360, border: `1px solid ${C.ink}`, padding: "2rem 1.75rem" }}>
        <div style={{ borderBottom: `2px solid ${C.ink}`, paddingBottom: 12, marginBottom: 24 }}>
          <p style={{ fontSize: 11, color: C.soft, margin: "6px 0 0", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {modo === "login" ? "Iniciar sesión" : "Crear cuenta"}
          </p>
        </div>
        <div style={{ marginBottom: 14 }}>
          <label style={lbl}>Email</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} style={inp} />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={lbl}>Contraseña</label>
          <input type="password" value={pass} onChange={e => setPass(e.target.value)} style={inp}
            onKeyDown={e => e.key === "Enter" && enviar()} />
        </div>
        <button onClick={enviar} disabled={cargando} style={{ ...btnDark, width: "100%", marginBottom: 12, opacity: cargando ? 0.6 : 1 }}>
          {cargando ? "..." : modo === "login" ? "Entrar" : "Registrarme"}
        </button>
        <button onClick={() => { setModo(modo === "login" ? "registro" : "login"); setMsg(""); }}
          style={{ background: "none", border: "none", cursor: "pointer", fontFamily: FONT, fontSize: 12, color: C.soft, textDecoration: "underline", width: "100%" }}>
          {modo === "login" ? "No tengo cuenta — crear una" : "Ya tengo cuenta — iniciar sesión"}
        </button>
        {msg && <p style={{ fontSize: 12, marginTop: 16, color: C.ink, lineHeight: 1.5 }}>{msg}</p>}
      </div>
    </div>
  );
}

// ============================================================
//  APP PRINCIPAL (cuando ya está logueada)
// ============================================================
function Dashboard({ session }) {
  const [rows, setRows] = useState([]);
  const [tarifa, setTarifa] = useState(DEFAULT_TARIFA);
  const hoy = new Date().toISOString().slice(0, 10);
  const [verMes, setVerMes] = useState(hoy.slice(0, 7));
  const [form, setForm] = useState({ fecha: hoy, inicio: "", fin: "" });
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState("");

  // Cargar registros desde Supabase al iniciar
  useEffect(() => { cargar(); }, []);
  async function cargar() {
    const { data, error } = await supabase.from("registros").select("*").order("fecha", { ascending: true });
    if (!error && data) {
      setRows(data);
      if (data.length && data[0].tarifa) setTarifa(data[0].tarifa);
    }
  }

  const horas = calcHoras(form.inicio, form.fin);
  const monto = horas * tarifa;

  async function guardar() {
    if (!form.fecha || !form.inicio || !form.fin) { setMsg("Completá fecha, inicio y fin."); return; }
    if (horas <= 0) { setMsg("La hora de fin debe ser mayor a la de inicio."); return; }
    const payload = { fecha: form.fecha, inicio: form.inicio, fin: form.fin, horas, tarifa, user_id: session.user.id };
    if (editId) {
      const { error } = await supabase.from("registros").update(payload).eq("id", editId);
      if (error) { setMsg("✕ " + error.message); return; }
      setEditId(null);
    } else {
      const { error } = await supabase.from("registros").insert(payload);
      if (error) { setMsg("✕ " + error.message); return; }
    }
    setVerMes(mesKey(form.fecha));
    setForm({ fecha: form.fecha, inicio: "", fin: "" });
    setMsg("✓ Guardado");
    setTimeout(() => setMsg(""), 2000);
    cargar();
  }

  function editar(row) {
    setForm({ fecha: row.fecha, inicio: row.inicio, fin: row.fin });
    setEditId(row.id);
  }
  async function eliminar(id) {
    await supabase.from("registros").delete().eq("id", id);
    if (editId === id) { setEditId(null); setForm({ fecha: hoy, inicio: "", fin: "" }); }
    cargar();
  }
  function cancelar() { setEditId(null); setForm({ fecha: hoy, inicio: "", fin: "" }); }

  const delMes = rows.filter(r => mesKey(r.fecha) === verMes).sort((a, b) => a.fecha.localeCompare(b.fecha) || a.inicio.localeCompare(b.inicio));
  const totalHoras = delMes.reduce((s, r) => s + r.horas, 0);
  const totalMonto = totalHoras * tarifa;

  async function exportar() {
    if (delMes.length === 0) return;
    const XLSX = await import("xlsx");
    const data = delMes.map(r => ({
      "Fecha": r.fecha.split("-").reverse().join("/"),
      "Hora inicio": r.inicio, "Hora fin": r.fin,
      "Total horas": r.horas, "Monto (₲)": Math.round(r.horas * tarifa),
    }));
    data.push({ "Fecha": "TOTAL", "Hora inicio": "", "Hora fin": "", "Total horas": +totalHoras.toFixed(2), "Monto (₲)": Math.round(totalMonto) });
    const ws = XLSX.utils.json_to_sheet(data);
    ws["!cols"] = [{ wch: 12 }, { wch: 11 }, { wch: 11 }, { wch: 12 }, { wch: 14 }];
    const wb = XLSX.utils.book_new();
    const [y, m] = verMes.split("-");
    XLSX.utils.book_append_sheet(wb, ws, `${MESES[+m - 1]} ${y}`);
    XLSX.writeFile(wb, `horas_${verMes}.xlsx`);
  }

  function cambiarMes(dir) {
    const [y, m] = verMes.split("-").map(Number);
    const d = new Date(y, m - 1 + dir, 1);
    setVerMes(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }

  async function actualizarTarifa(v) {
    setTarifa(v);
    // guarda la tarifa en todos los registros para que persista
    await supabase.from("registros").update({ tarifa: v }).eq("user_id", session.user.id);
  }

  const navBtn = { width: 34, height: 34, cursor: "pointer", fontFamily: FONT, fontSize: 16, border: `1px solid ${C.ink}`, borderRadius: 0, background: C.bg, color: C.ink, display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 };
  const [vy, vm] = verMes.split("-");

  return (
    <div style={{ padding: "2rem 1.25rem", maxWidth: 680, margin: "0 auto", fontFamily: FONT, color: C.ink, background: C.bg }}>
      <div style={{ borderBottom: `2px solid ${C.ink}`, paddingBottom: 14, marginBottom: "1.75rem", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: "bold", margin: 0 }}>Registro de horas</h2>
          <p style={{ fontSize: 12, color: C.soft, margin: "6px 0 0", textTransform: "uppercase", letterSpacing: "0.04em" }}>{session.user.email}</p>
        </div>
        <button onClick={() => supabase.auth.signOut()} style={{ ...btnGhost, padding: "6px 12px", fontSize: 11 }}>Salir</button>
      </div>

      <div style={{ border: `1px solid ${C.ink}`, padding: "12px 16px", marginBottom: "1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: "bold" }}>Tarifa por hora</span>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 14 }}>₲</span>
          <input type="number" value={tarifa} onChange={e => actualizarTarifa(Number(e.target.value))} style={{ ...inp, width: 130, textAlign: "right", fontWeight: "bold" }} />
        </div>
      </div>

      <div style={{ border: `1px solid ${C.ink}`, padding: "1.25rem 1.5rem", marginBottom: "1.75rem" }}>
        <p style={{ fontSize: 11, fontWeight: "bold", margin: "0 0 16px", textTransform: "uppercase", letterSpacing: "0.06em" }}>{editId ? "Editando registro" : "Nuevo registro"}</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 14, marginBottom: 14 }}>
          <div><label style={lbl}>Fecha</label><input type="date" value={form.fecha} onChange={e => setForm(f => ({ ...f, fecha: e.target.value }))} style={inp} /></div>
          <div><label style={lbl}>Hora inicio</label><input type="time" value={form.inicio} onChange={e => setForm(f => ({ ...f, inicio: e.target.value }))} style={inp} /></div>
          <div><label style={lbl}>Hora fin</label><input type="time" value={form.fin} onChange={e => setForm(f => ({ ...f, fin: e.target.value }))} style={inp} /></div>
        </div>
        {horas > 0 && (
          <div style={{ display: "flex", marginBottom: 16, border: `1px solid ${C.ink}` }}>
            <div style={{ flex: 1, padding: "12px 16px", borderRight: `1px solid ${C.ink}` }}>
              <span style={{ fontSize: 10, color: C.soft, textTransform: "uppercase", letterSpacing: "0.06em" }}>Total horas</span>
              <p style={{ fontSize: 20, fontWeight: "bold", margin: "2px 0 0" }}>{horas}h</p>
            </div>
            <div style={{ flex: 1, padding: "12px 16px" }}>
              <span style={{ fontSize: 10, color: C.soft, textTransform: "uppercase", letterSpacing: "0.06em" }}>Monto del día</span>
              <p style={{ fontSize: 20, fontWeight: "bold", margin: "2px 0 0" }}>{formatGs(monto)}</p>
            </div>
          </div>
        )}
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button onClick={guardar} style={btnDark}>{editId ? "Actualizar" : "Guardar"}</button>
          {editId && <button onClick={cancelar} style={btnGhost}>Cancelar</button>}
          {msg && <span style={{ fontSize: 12, fontWeight: "bold" }}>{msg}</span>}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <button onClick={() => cambiarMes(-1)} style={navBtn}>‹</button>
        <span style={{ fontSize: 16, fontWeight: "bold", textTransform: "uppercase", letterSpacing: "0.08em" }}>{MESES[+vm - 1]} {vy}</span>
        <button onClick={() => cambiarMes(1)} style={navBtn}>›</button>
      </div>

      {delMes.length > 0 ? (
        <>
          <div style={{ display: "flex", marginBottom: "1.5rem", border: `1px solid ${C.ink}` }}>
            <div style={{ flex: 1, padding: "16px 18px", borderRight: `1px solid ${C.ink}` }}>
              <p style={{ fontSize: 10, color: C.soft, margin: "0 0 6px", textTransform: "uppercase", letterSpacing: "0.06em" }}>Total horas del mes</p>
              <p style={{ fontSize: 26, fontWeight: "bold", margin: 0 }}>{totalHoras.toFixed(2)}h</p>
            </div>
            <div style={{ flex: 1, padding: "16px 18px", background: C.ink, color: C.bg }}>
              <p style={{ fontSize: 10, margin: "0 0 6px", textTransform: "uppercase", letterSpacing: "0.06em", opacity: 0.7 }}>Total a cobrar</p>
              <p style={{ fontSize: 26, fontWeight: "bold", margin: 0 }}>{formatGs(totalMonto)}</p>
            </div>
          </div>
          <div style={{ border: `1px solid ${C.ink}`, marginBottom: "1.25rem", overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, fontFamily: FONT }}>
              <thead>
                <tr style={{ background: C.ink }}>
                  {["Fecha", "Inicio", "Fin", "Horas", "Monto", ""].map(h => (
                    <th key={h} style={{ padding: "10px 11px", textAlign: "left", fontWeight: "bold", color: C.bg, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.05em", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {delMes.map(r => (
                  <tr key={r.id} style={{ borderTop: `1px solid ${C.faint}`, background: editId === r.id ? "#f0f0f0" : C.bg }}>
                    <td style={{ padding: "10px 11px", fontWeight: "bold" }}>{r.fecha.split("-").reverse().slice(0, 2).join("/")}</td>
                    <td style={{ padding: "10px 11px" }}>{r.inicio}</td>
                    <td style={{ padding: "10px 11px" }}>{r.fin}</td>
                    <td style={{ padding: "10px 11px", fontWeight: "bold" }}>{r.horas}h</td>
                    <td style={{ padding: "10px 11px", fontWeight: "bold", whiteSpace: "nowrap" }}>{formatGs(r.horas * tarifa)}</td>
                    <td style={{ padding: "8px 8px", whiteSpace: "nowrap" }}>
                      <button onClick={() => editar(r)} style={{ background: "none", border: "none", cursor: "pointer", padding: "2px 5px", fontSize: 14 }} title="Editar">✎</button>
                      <button onClick={() => eliminar(r.id)} style={{ background: "none", border: "none", cursor: "pointer", padding: "2px 5px", fontSize: 14 }} title="Eliminar">✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button onClick={exportar} style={{ ...btnDark, display: "flex", alignItems: "center", gap: 8 }}>↓ Exportar a Excel</button>
        </>
      ) : (
        <div style={{ border: `1px dashed ${C.ink}`, padding: "2.5rem 1rem", textAlign: "center" }}>
          <p style={{ fontSize: 12, color: C.soft, margin: 0, textTransform: "uppercase", letterSpacing: "0.05em" }}>Sin registros en {MESES[+vm - 1]} {vy}</p>
        </div>
      )}
    </div>
  );
}

// ============================================================
//  RAÍZ: decide si mostrar Login o Dashboard
// ============================================================
export default function App() {
  const [session, setSession] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setCargando(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  if (cargando) return null;
  return session ? <Dashboard session={session} /> : <Login />;
}