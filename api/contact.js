
const clean = (v, max) => String(v || '').trim().slice(0, max);

const esc = (s) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const b = req.body || {};

  // Honeypot: bots fill this hidden field, people don't
  if (b._gotcha) return res.status(200).json({ ok: true });

  const name = clean(b.name, 120);
  const email = clean(b.email, 200);
  const message = clean(b.message, 5000);

  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid input' });
  }

  if (!process.env.RESEND_API_KEY || !process.env.NOTIFY_EMAIL) {
    return res.status(500).json({ error: 'Server not configured' });
  }

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        // Use the Resend test sender until the domain is verified, then set FROM_EMAIL in Vercel
        // e.g. FROM_EMAIL = Whitewater Website <website@whitewatercp.com>
        from: process.env.FROM_EMAIL || 'Whitewater Website <onboarding@resend.dev>',
        to: process.env.NOTIFY_EMAIL,
        reply_to: email,
        subject: `New enquiry from ${name}`,
        html:
          `<p><strong>${esc(name)}</strong> &lt;${esc(email)}&gt;</p>` +
          `<p>${esc(message).replace(/\n/g, '<br>')}</p>`
      })
    });

    if (!r.ok) return res.status(500).json({ error: 'Send failed' });
    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: 'Send failed' });
  }
}
