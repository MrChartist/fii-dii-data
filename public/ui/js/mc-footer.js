/* mc-footer: the Mr. Chartist ecosystem footer — one component for every product.
   Usage:  MCFooter.html({ product: { name, blurb, tagline, head, links: [[label, href], …] }, brand: '<lockup html>', note: 'extra line' })
   The ecosystem links (Products, Resources, Legal, social icons) and the SEBI strip live here so every project stays identical;
   a product only supplies its own column. Mirrors the structure of mrchartist.com. */
(function (root) {
  'use strict';
  var EXT = '<svg class="os-fext" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  var SITE = 'https://mrchartist.com';

  var ECOSYSTEM = {
    products: [
      ['All products', SITE + '/products'], ['Investology', 'https://investology.mrchartist.com/'], ['Trading Books', SITE + '/books'],
      ['Scanner Pro', 'https://scanner.mrchartist.com'], ['IPO Decode', 'https://ipodecode.mrchartist.com'], ['OptionsDesk', 'https://optionsdesk.mrchartist.com'],
      ['TradeBook', 'https://tradebook.mrchartist.com'], ['NISM Exams', 'https://nismexam.mrchartist.com'], ['FundaDesk', 'https://funda.mrchartist.com']
    ],
    resources: [
      ['Market Academy', SITE + '/learn'], ['Research Hub', SITE + '/research'], ['Market Radar', SITE + '/market-radar'], ['ChartBook Archive', SITE + '/research/archive'],
      ['Free Tools', SITE + '/tools'], ['IPO Tracker', SITE + '/ipo'], ['Open Source Tools', SITE + '/open-source']
    ],
    legal: [
      ['SEBI registration', '/terms.html#regulatory'], ['Investor Charter', 'https://investology.mrchartist.com/compliance/investor-charter'],
      ['Grievance redressal', '/terms.html#grievance'], ['Disclaimer', '/terms.html#disclaimer'], ['Privacy policy', '/privacy.html'],
      ['Terms of service', '/terms.html'], ['About', '/about.html'], ['Contact', '/contact.html']
    ],
    social: [
      ['X', 'https://x.com/Mr_Chartist'], ['YouTube', 'https://www.youtube.com/mr_chartist'], ['Instagram', 'https://instagram.com/mrchartist'],
      ['LinkedIn', 'https://www.linkedin.com/in/rohit-mrchartist/'], ['TradingView', 'https://tradingview.com/u/MrChartist'],
      ['WhatsApp Channel', 'https://whatsapp.com/channel/0029VaDUeH159PwXDwq8yI1I'], ['GitHub', 'https://github.com/MrChartist']
    ]
  };

  var SEBI = {
    trade: 'INVESTOLOGY', name: 'Investology Quant Data Services Private Limited', reg: 'INH000029528', validity: 'Aug 10, 2026 &mdash; Perpetual',
    address: 'A-001, Ground Floor, Satsang-III Poonam Sagar Complex, Mira Road (East), Thane, Maharashtra 401107',
    disclaimer: 'Investment in securities market are subject to market risks. Read all related documents carefully before investing. Registration granted by SEBI and certification from NISM in no way guarantee performance of the intermediary or provide any assurance of returns to investors. Educational material is distinct from regulated research. Read the applicable research disclosures and client terms before using a research service.'
  };

  function ico(path) { return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>'; }
  var SOCIAL_ICON = {
    'X': '<path fill="currentColor" stroke="none" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.008 4.15H5.078z"/>',
    'YouTube': '<path d="M2.5 17a24.1 24.1 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.6 49.6 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.1 24.1 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.5 49.5 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/>',
    'Instagram': '<rect width="20" height="20" x="2" y="2" rx="5"/><path d="M16 11.4A4 4 0 1 1 12.6 8 4 4 0 0 1 16 11.4z"/><path d="M17.5 6.5h.01"/>',
    'LinkedIn': '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/>',
    'TradingView': '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    'WhatsApp Channel': '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/>',
    'GitHub': '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.1-1.25-.3-2.5-1-3.5.3-1.15.3-2.35 0-3.5 0 0-1 0-3 1.5-2.6-.5-5.4-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.4.5-.7 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.5 2-5-2-7-2"/>'
  };
  function isExternal(h) { return /^https?:/.test(h); }
  function link(l, inner, attrs) { return '<a href="' + l[1] + '"' + (isExternal(l[1]) ? ' target="_blank" rel="noopener"' : '') + (attrs || '') + '>' + inner + '</a>'; }
  function col(title, links, open) {
    return '<nav class="os-fcol' + (open ? ' open' : '') + (links.length > 5 ? ' wide' : '') + '" aria-label="' + title + '"><h4 class="os-fhead" role="button" tabindex="0" aria-expanded="' + (open ? 'true' : 'false') + '"><span>' + title + '</span></h4><ul>' +
      links.map(function (l) { return '<li>' + link(l, l[0]) + '</li>'; }).join('') + '</ul></nav>';
  }

  function html(o) {
    o = o || {}; var p = o.product || {};
    return '<footer class="os-footer" aria-label="Site footer"><div class="os-footer-card">' +
      '<div class="os-ftop">' +
        '<div class="os-fbrand"><div class="os-fbrand-name">' + (o.brand || '') + '</div><p>' + (p.blurb || '') + '</p></div>' +
        '<div class="os-freach">' +
          '<div class="os-fsocials">' + ECOSYSTEM.social.map(function (l) { return link(l, ico(SOCIAL_ICON[l[0]]), ' class="os-fsoc" aria-label="' + l[0] + '" title="' + l[0] + '"'); }).join('') + '</div>' +
          '<a class="os-fcta" href="' + SITE + '" target="_blank" rel="noopener">Visit mrchartist.com' + EXT + '</a>' +
        '</div>' +
      '</div>' +
      '<div class="os-footer-grid">' +
        col(p.head || 'Product', p.links || [], true) +
        col('Products', ECOSYSTEM.products) +
        col('Resources', ECOSYSTEM.resources) +
        col('Legal', ECOSYSTEM.legal) +
      '</div>' +
      '<section class="os-sebi" aria-label="SEBI registration">' +
        '<h3>' + SEBI.trade + ' &middot; SEBI Registered Research Analyst</h3>' +
        '<dl><div><dt>Registered name</dt><dd>' + SEBI.name + '</dd></div><div><dt>Registration no.</dt><dd>' + SEBI.reg + '</dd></div><div><dt>Validity</dt><dd>' + SEBI.validity + '</dd></div><div><dt>Office address</dt><dd>' + SEBI.address + '</dd></div></dl>' +
        '<p class="os-fdisc"><b>Disclaimer:</b> ' + SEBI.disclaimer + (o.note ? ' ' + o.note : '') + '</p>' +
      '</section>' +
      '<div class="os-fbottom">' +
        '<p>&copy; 2024&ndash;' + new Date().getFullYear() + ' Mr. Chartist (Investology) &middot; All rights reserved &middot; Personal use only.</p>' +
        '<p class="os-fnote">Built with conviction. For traders, by a trader.</p>' +
      '</div>' +
    '</div></footer>';
  }

  /* Phones: link columns collapse into an accordion (the footer is otherwise ~2,000px tall). Desktop ignores it. */
  function bind(footer) {
    if (!footer) return;
    var mq = root.matchMedia ? root.matchMedia('(max-width: 760px)') : { matches: false };
    function toggle(h) {
      if (!mq.matches) return;
      var c = h.parentNode, on = !c.classList.contains('open');
      c.classList.toggle('open', on); h.setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    footer.addEventListener('click', function (e) { var h = e.target.closest && e.target.closest('.os-fhead'); if (h) toggle(h); });
    footer.addEventListener('keydown', function (e) {
      var h = e.target.closest && e.target.closest('.os-fhead');
      if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(h); }
    });
  }

  root.MCFooter = { html: html, bind: bind, ecosystem: ECOSYSTEM, sebi: SEBI };
})(window);
