import nodemailer from "nodemailer";

// Os dados SMTP ficam nas variáveis de ambiente do Netlify
// (Site configuration > Environment variables), nunca no código.
const {
  SMTP_HOST,
  SMTP_PORT = "587",
  SMTP_USER,
  SMTP_PASS,
  EMAIL_DESTINO,
} = process.env;

// Escapa o conteúdo para não quebrar o HTML (e evitar injeção)
const escapar = (v) =>
  String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/\r?\n/g, "<br>");

const montarEmail = ({ titulo, texto, mensagem, data }) => `
<div style="margin:0;padding:32px 16px;background:#eef3fb;font-family:'Segoe UI',Roboto,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;">
    <tr>
      <td style="background-color:#1565c0;padding:32px 28px;color:#ffffff;">
        <p style="margin:0 0 6px;font-size:13px;letter-spacing:1px;text-transform:uppercase;opacity:.85;">Nova mensagem de Natal</p>
        <h1 style="margin:0;font-size:24px;line-height:1.3;color:#ffffff;">${titulo}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 28px 8px;">
        <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#1565c0;text-transform:uppercase;letter-spacing:.5px;">Texto</p>
        <p style="margin:0;font-size:15px;line-height:1.6;color:#1a2b4a;">${texto}</p>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 28px 28px;">
        <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#1565c0;text-transform:uppercase;letter-spacing:.5px;">Mensagem</p>
        <div style="background:#f3f7fd;border-left:4px solid #1e88e5;border-radius:8px;padding:16px 18px;font-size:15px;line-height:1.6;color:#1a2b4a;">${mensagem}</div>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;background:#f7f9fc;border-top:1px solid #e3eaf5;font-size:12px;color:#7a8aa5;text-align:center;">
        Enviado em ${data}
      </td>
    </tr>
  </table>
</div>`;

export default async (req) => {
  if (req.method !== "POST") {
    return Response.json({ ok: false, erro: "Método não permitido" }, { status: 405 });
  }

  let dados;
  try {
    dados = await req.json();
  } catch {
    return Response.json({ ok: false, erro: "Dados inválidos" }, { status: 400 });
  }

  const titulo = String(dados.titulo ?? "").trim();
  const texto = String(dados.texto ?? "").trim();
  const mensagem = String(dados.mensagem ?? "").trim();

  if (!titulo || !texto || !mensagem) {
    return Response.json({ ok: false, erro: "Preencha todos os campos" }, { status: 400 });
  }

  const data = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const porta = Number(SMTP_PORT);

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: porta,
    secure: porta === 465, // true para 465 (SSL), false para 587 (TLS)
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  try {
    await transporter.sendMail({
      from: `"Mensagem de Natal" <${SMTP_USER}>`,
      to: EMAIL_DESTINO,
      subject: titulo,
      html: montarEmail({
        titulo: escapar(titulo),
        texto: escapar(texto),
        mensagem: escapar(mensagem),
        data,
      }),
      text: `${titulo}\n\nTexto:\n${texto}\n\nMensagem:\n${mensagem}\n\nEnviado em ${data}`,
    });

    return Response.json({ ok: true });
  } catch (err) {
    console.error(err);
    return Response.json({ ok: false, erro: "Erro ao enviar o e-mail" }, { status: 500 });
  }
};
