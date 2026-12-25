'use strict';
/**
 * What the homepage says without JavaScript: the last twelve sessions in the Recent Sessions table (the dashboard script
 * then redraws it with its signals), and a visible block with the latest session in words and the FAQPage questions.
 * Figures come from the views /index.md uses, so the two can never disagree. No data, no block: nothing is guessed.
 */
const MONTHS = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const crore = (v) => `₹${Math.abs(Math.round(v)).toLocaleString('en-IN')} crore`;
const signed = (v) => { const r = Math.round(v) || 0; return `${r > 0 ? '+' : r < 0 ? '-' : ''}${Math.abs(r).toLocaleString('en-IN')}`; };
const side = (v) => (Math.round(v) >= 0 ? 'bought' : 'sold');
const cell = (v) => `<td class="${Math.round(v) >= 0 ? 'pos' : 'neg'}">${signed(v)}</td>`;

/** '24-Dec-2026' → '2026-12-24'; null when the date is not in that form. */
function isoDate(date) {
    const m = /^(\d{2})-([A-Z][a-z]{2})-(\d{4})$/.exec(date || '');
    return m && MONTHS[m[2]] ? `${m[3]}-${MONTHS[m[2]]}-${m[1]}` : null;
}

/** The questions already published in the page's FAQPage JSON-LD, so the visible answers always match it. */
function faqFrom(html) {
    for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
        try { const d = JSON.parse(m[1]); if (d['@type'] === 'FAQPage') return d.mainEntity.map(q => [q.name, q.acceptedAnswer.text]); } catch { /* the SEO audit reports invalid JSON-LD */ }
    }
    return [];
}

function recentRows(sessions) {
    return sessions.map(r => `<tr><td>${esc(r.date)}</td>${cell(r.fii_net_cr)}${cell(r.dii_net_cr)}${cell(r.combined_net_cr)}<td></td></tr>`).join('');
}

function todaySection(latest, faq) {
    const questions = faq.map(([q, a]) => `<h3 class="c-title" style="margin-top:18px">${esc(q)}</h3><p class="c-sub">${esc(a)}</p>`).join('');
    return `<section class="card" id="fii-dii-today" aria-labelledby="fii-dii-today-h" style="margin-top:var(--gap-card);padding:var(--pad-card)">
    <h2 class="c-title" id="fii-dii-today-h">FII DII data today: ${esc(latest.date)}</h2>
    <p class="c-sub">On ${esc(latest.date)}, FIIs ${side(latest.fii_net_cr)} a net ${crore(latest.fii_net_cr)} and DIIs ${side(latest.dii_net_cr)} a net ${crore(latest.dii_net_cr)} of Indian shares in the cash market. Together that is a net ${signed(latest.combined_net_cr)} crore. These are NSE's provisional figures.</p>
    <p class="c-sub" style="margin-top:10px">More: <a href="/monthly.html">FII DII monthly data</a> · <a href="/deals.html">NSE bulk and block deals</a> · <a href="/about.html">Where the data comes from</a></p>
    ${questions}
  </section>`;
}

/** index.html with the block at the end of the first tab, the table filled and the page's date set to the latest session. */
function withToday(html, views) {
    const latest = views.latest(), { sessions } = views.recent(12);
    const iso = isoDate(latest && latest.date);
    if (!latest || !sessions.length) return html.replace('<!-- FII-DII-TODAY -->', '');
    let out = html.replace('<!-- FII-DII-TODAY -->', () => todaySection(latest, faqFrom(html)))
        .replace(/(<tbody id="cmd-recent-body">)[\s\S]*?(<\/tbody>)/, (_, open, close) => open + recentRows(sessions) + close);
    if (iso) out = out.replace(/(<meta name="(?:revised|date)" content=")[^"]*/g, `$1${iso}`);
    return out;
}

/** The sitemap with the pages that change every session dated by the latest session. */
function datedSitemap(xml, views) {
    const latest = views.latest(), iso = isoDate(latest && latest.date);
    return iso ? xml.replace(/<lastmod>[^<]*<\/lastmod>/g, `<lastmod>${iso}</lastmod>`) : xml;
}

module.exports = { withToday, datedSitemap, isoDate, esc, crore, signed, side, cell };
