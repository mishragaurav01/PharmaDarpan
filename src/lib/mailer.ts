import nodemailer from "nodemailer";

export async function sendOtpEmail(toEmail: string, code: string) {
  const subject = `${code} is your PharmaDarpan verification code`;
  const text = `Your PharmaDarpan sign-in code is: ${code}\n\nThis code expires in 10 minutes. If you did not request this, you can safely ignore this email.`;
  const html = `
    <div style="font-family: sans-serif; max-width: 440px; margin: 0 auto; padding: 24px; border: 1px solid #C4C5D5; border-radius: 12px; background: #FFFFFF;">
      <p style="font-size: 12px; font-weight: 600; color: #00288E; margin: 0 0 8px;">PharmaDarpan Owner Portal</p>
      <h2 style="font-size: 20px; color: #191C1E; margin: 0 0 12px;">Your verification code</h2>
      <div style="font-family: monospace; font-size: 32px; font-weight: 700; letter-spacing: 6px; color: #00288E; background: #F2F4F6; padding: 16px; text-align: center; border-radius: 8px; margin: 16px 0;">
        ${code}
      </div>
      <p style="font-size: 14px; color: #444653; margin: 0;">This code expires in 10 minutes. Never share it with anyone.</p>
    </div>
  `;

  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.SMTP_FROM || "PharmaDarpan <onboarding@resend.dev>",
        to: [toEmail],
        subject,
        text,
        html,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Resend error: ${errText}`);
    }
    return;
  }

  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || `PharmaDarpan <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject,
      text,
      html,
    });
    return;
  }

  // Safe local/demo fallback when no email provider is configured yet
  console.log(`[PharmaDarpan OTP] Email: ${toEmail} | Code: ${code}`);
}
