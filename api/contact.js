import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { name, email, message, _gotcha } = req.body || {};
  if (_gotcha) return res.status(200).json({ ok: true });   // honeypot: silently drop bots
  if (!name || !email || !message) return res.status(400).json({ error: 'Missing fields' });

  const { error } = await supabase
    .from('submissions')
    .insert({ name, email, message });

  if (error) return res.status(500).json({ error: 'Save failed' });
  res.status(200).json({ ok: true });
}
