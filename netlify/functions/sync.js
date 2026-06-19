/* Netlify Function — Sync relay for CHAT_009 */
/* Stores encrypted blobs in Upstash Redis (free tier) */

exports.handler = async (event) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Content-Type': 'application/json'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    const UPSTASH_URL = process.env.UPSTASH_URL;
    const UPSTASH_TOKEN = process.env.UPSTASH_TOKEN;

    if (!UPSTASH_URL || !UPSTASH_TOKEN) {
        return {
            statusCode: 500, headers,
            body: JSON.stringify({ error: 'Redis not configured. Add UPSTASH_URL and UPSTASH_TOKEN in Netlify env vars.' })
        };
    }

    try {
        const { key, value } = JSON.parse(event.body || '{}');
        if (!key) {
            return { statusCode: 400, headers, body: JSON.stringify({ error: 'key required' }) };
        }

        if (value !== undefined) {
            /* SET: store already-encrypted blob */
            const bodyStr = typeof value === 'string' ? value : JSON.stringify(value);
            const res = await fetch(`${UPSTASH_URL}/set/${encodeURIComponent(key)}`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` },
                body: bodyStr
            });
            const result = await res.json();
            return { statusCode: 200, headers, body: JSON.stringify({ ok: result === 'OK' }) };
        } else {
            /* GET: retrieve stored data */
            const res = await fetch(`${UPSTASH_URL}/get/${encodeURIComponent(key)}`, {
                headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` }
            });
            const result = await res.json();
            let data = null;
            if (result.result) {
                try { data = JSON.parse(result.result); } catch { data = result.result; }
            }
            return { statusCode: 200, headers, body: JSON.stringify(data) };
        }
    } catch (e) {
        return { statusCode: 500, headers, body: JSON.stringify({ error: e.message }) };
    }
};
