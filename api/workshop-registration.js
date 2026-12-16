const { put } = require('@vercel/blob');
const { waitUntil } = require('@vercel/functions');
const site = 'https://www.iqcbs.com';
const endpoint = 'https://formsubmit.co/ajax/mediarecyclebin@gmail.com';

module.exports = async function register(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (!req.headers['content-type']?.startsWith('application/json')) {
    return res.status(415).end();
  }
  const fields = {};
  for (const key of ['name', 'phone', 'profession', 'location']) {
    const value = req.body?.[key];
    if (typeof value !== 'string' || !value.trim() || value.length > 150 || /[<>\r\n]/.test(value)) {
      return res.status(400).json({ success: false });
    }
    fields[key] = value.trim();
  }
  if (!/^\+?[0-9 ().-]{7,25}$/.test(fields.phone) || fields.phone.replace(/\D/g, '').length < 7) {
    return res.status(400).json({ success: false });
  }

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      await put('workshop-2026-12-29/' + crypto.randomUUID() + '.json',
        JSON.stringify({ ...fields, submittedAt: new Date().toISOString() }),
        { access: 'private', contentType: 'application/json', abortSignal: AbortSignal.timeout(8000) });
      waitUntil(notify(fields));
      return res.status(201).json({ success: true });
    } catch (error) {
      console.warn('Private registration storage unavailable', error.name);
    }
  }
  const accepted = await notify(fields);
  return res.status(accepted ? 200 : 502).json({ success: accepted });
};

async function notify(fields) {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Origin: site,
        Referer: site + '/pre-associate-practitioner.html'
      },
      body: JSON.stringify({
        ...fields,
        _subject: 'IQCBS | Pre Associate Practitioner registration | 29–30 December 2026',
        _template: 'table'
      }),
      signal: AbortSignal.timeout(90000)
    });
    const result = response.ok && await response.json();
    if (result.success === true || result.success === 'true') {
      return true;
    }
    console.warn('FormSubmit declined registration', response.status);
  } catch (error) {
    console.warn('FormSubmit unavailable', error.name);
  }
  return false;
}
