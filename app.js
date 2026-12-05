// Spiegelt jede Lead-Anfrage zusaetzlich ins ImpressRank CRM (parallel zum bestehenden
// Make.com -> HubSpot-Weg, der davon unberuehrt bleibt). Feuert-und-vergisst bewusst:
// Fehler hier duerfen niemals die eigentliche Formular-UX oder den Make.com-Versand
// beeinflussen, deshalb der eigene try/catch und kein await an den Aufrufstellen.
const CRM_LEAD_INTAKE_URL = 'https://toxzuwassizohrndtbqr.supabase.co/functions/v1/public-lead-intake';
const CRM_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRveHp1d2Fzc2l6b2hybmR0YnFyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc5MDY2ODIsImV4cCI6MjEwMzQ4MjY4Mn0._midQqtA3UYcCF36BiLjSu30mguHOU1oxDPu50x7WjU';

const postToCrm = (payload) => {
  fetch(CRM_LEAD_INTAKE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: CRM_ANON_KEY,
      Authorization: `Bearer ${CRM_ANON_KEY}`,
    },
    body: JSON.stringify(payload),
  }).catch(() => {});
};

// Fristenkalender-Freischaltung laeuft als echtes Double-Opt-In: dieser Webhook (Make.com)
// verschickt nur die Bestaetigungsmail, entsperrt aber noch nichts. Erst ein Klick auf den
// Link darin (siehe initSchaustellerDeadlinePage weiter unten, ?doi=confirmed) schaltet den
// Kalender im Browser frei.
const DOI_CONFIRMATION_MAIL_URL = 'https://hook.eu2.make.com/6mzp0a3cc9lvsvyygq15k9b0zj4fp1r3';

const postDoiConfirmationMail = (payload) => {
  fetch(DOI_CONFIRMATION_MAIL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => {});
};

const getLocale = () => (document.documentElement.lang || '').toLowerCase().startsWith('en') ? 'en' : 'de';

// Seiten mit englischer Fassung (scripts/build_english.py). Für alle anderen führt „EN“
// zur englischen Startseite. Funktioniert mit sauberen Adressen (/webdesign) wie mit .html.
const EN_PAGES = new Set([
  'index', 'webdesign', 'seo', 'ki-seo', 'suchmaschinenoptimierung', 'google-ads', 'anzeigen', 'projekte', 'anfrage', 'naechster-schritt', 'fachartikel',
  '3-tipps', 'newsletter', 'impressum', 'datenschutz',
  'blog/die-mysterie-box/index', 'blog/einfacher-weg-bei-google-hoeher-zu-ranken/index',
  'blog/gewinne-gegen-besseres-marketing/index', 'blog/networking-networking-networking/index',
  'blog/wie-bauen-unternehmer-in-owl-eine-starke-marke-auf/index', 'blog/wozu-eigentlich-bei-google-ganz-oben/index',
]);

const getLanguageTargets = () => {
  let page = (window.location.pathname || '/').replace(/^\/+/, '').replace(/\.html$/, '');
  if (page === '' || page.endsWith('/')) page += 'index';
  const isEnglish = page.endsWith('-en');
  const base = isEnglish ? page.slice(0, -3) : page;
  const nested = base.includes('/');
  const toUrl = (name) => {
    if (name === 'index') return '/';
    if (nested) return name.endsWith('/index') ? `/${name.slice(0, -5)}` : `/${name}.html`;
    return `/${name}`;
  };
  const enUrl = (name) => (nested ? `/${name}-en.html` : `/${name}-en`);
  return {
    current: isEnglish ? 'en' : 'de',
    de: toUrl(base),
    en: EN_PAGES.has(base) ? enUrl(base) : '/index-en',
  };
};

const initLanguageSwitch = () => {
  const footerGrid = document.querySelector('.footer-grid');
  if (!footerGrid || footerGrid.querySelector('.language-switch')) return;

  const locale = getLocale();
  const targets = getLanguageTargets();

  const switcher = document.createElement('nav');
  switcher.className = 'language-switch';
  switcher.setAttribute('aria-label', locale === 'en' ? 'Language' : 'Sprache');
  switcher.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/></svg>';

  const makeLink = (code, href, label) => {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = code;
    link.lang = code.toLowerCase();
    link.setAttribute('aria-label', label);
    if (targets.current === code.toLowerCase()) {
      link.classList.add('is-active');
      link.setAttribute('aria-current', 'true');
    }
    return link;
  };
  const sep = document.createElement('span');
  sep.className = 'language-switch-sep';
  sep.setAttribute('aria-hidden', 'true');
  sep.textContent = '/';
  switcher.append(makeLink('DE', targets.de, 'Deutsch'), sep, makeLink('EN', targets.en, 'English'));

  const social = footerGrid.querySelector('.footer-social');
  if (social) {
    switcher.classList.add('language-switch--social');
    social.appendChild(switcher);
  } else {
    (footerGrid.firstElementChild || footerGrid).appendChild(switcher);
  }
};

const initMenu = () => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav-links');
  if (!toggle || !nav) return;

  const mobileMedia = window.matchMedia('(max-width: 780px)');
  const submenus = Array.from(nav.querySelectorAll('.nav-dropdown'));
  if (!nav.id) nav.id = 'site-navigation';
  toggle.setAttribute('aria-controls', nav.id);

  const syncSubmenuState = (submenu, open) => {
    const submenuToggle = submenu.querySelector('.nav-submenu-toggle');
    if (!submenuToggle) return;
    const name = submenuToggle.textContent.trim();
    submenu.classList.toggle('is-open', open);
    submenuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    const en = getLocale() === 'en';
    submenuToggle.setAttribute('aria-label', en ? (open ? 'Close ' : 'Open ') + name.toLowerCase() : (open ? name + ' schließen' : name + ' öffnen'));

    // Inline values keep the mobile disclosure reliable even if a cached stylesheet wins the cascade.
    // On desktop the dropdown opens via CSS :hover/:focus-within, so leftover inline styles here
    // would permanently override that and block it from ever opening — clear them instead.
    const submenuWrap = submenu.querySelector('.nav-dropdown-wrap');
    const submenuMenu = submenu.querySelector('.nav-dropdown-menu');
    if (!mobileMedia.matches) {
      if (submenuWrap) {
        submenuWrap.style.maxHeight = '';
        submenuWrap.style.pointerEvents = '';
      }
      if (submenuMenu) {
        submenuMenu.style.opacity = '';
        submenuMenu.style.padding = '';
        submenuMenu.style.transform = '';
      }
      return;
    }
    if (submenuWrap) {
      submenuWrap.style.maxHeight = open ? `${(submenuMenu?.scrollHeight || 150) + 10}px` : '0';
      submenuWrap.style.pointerEvents = open ? 'auto' : 'none';
    }
    if (submenuMenu) {
      submenuMenu.style.opacity = open ? '1' : '0';
      submenuMenu.style.padding = open ? '2px 0 8px' : '0';
      submenuMenu.style.transform = open ? 'none' : 'translateY(-6px)';
    }
  };

  const syncMenuState = (open) => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', getLocale() === 'en'
      ? (open ? 'Close navigation' : 'Open navigation')
      : (open ? 'Navigation schließen' : 'Navigation öffnen'));
    nav.hidden = false;
    if (!open) submenus.forEach((submenu) => syncSubmenuState(submenu, false));
  };

  const syncViewportState = () => {
    syncMenuState(mobileMedia.matches ? nav.classList.contains('open') : false);
    if (!mobileMedia.matches) {
      nav.classList.remove('open');
    }
  };

  toggle.addEventListener('click', () => {
    syncMenuState(!nav.classList.contains('open'));
  });

  submenus.forEach((submenu) => {
    submenu.querySelector('.nav-submenu-toggle')?.addEventListener('click', () => {
      if (!mobileMedia.matches) return;
      const willOpen = !submenu.classList.contains('is-open');
      submenus.forEach((other) => {
        if (other !== submenu) syncSubmenuState(other, false);
      });
      syncSubmenuState(submenu, willOpen);
    });
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      syncMenuState(false);
    });
  });

  document.addEventListener('click', (event) => {
    if (!mobileMedia.matches || !nav.classList.contains('open')) return;
    if (nav.contains(event.target) || toggle.contains(event.target)) return;
    syncMenuState(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      syncMenuState(false);
      toggle.focus();
    }
  });

  if (typeof mobileMedia.addEventListener === 'function') {
    mobileMedia.addEventListener('change', syncViewportState);
  } else {
    mobileMedia.addListener(syncViewportState);
  }

  syncViewportState();
};

const getCookieBannerConfig = () => {
  const locale = getLocale();

  if (locale === 'en') {
    return {
      acceptLabel: 'Accept all',
      declineLabel: 'Necessary only',
      manageLabel: 'Learn more and adjust',
      privacyHref: '/datenschutz-en.html',
    reopenLabel: 'Open cookie settings',
    message:
        'We use necessary cookies and optional analytics to improve this website. You can accept all cookies or stay with the necessary ones only.',
    };
  }

  return {
    acceptLabel: 'Zustimmen',
    declineLabel: 'Ablehnen',
    manageLabel: 'Mehr erfahren und anpassen',
    privacyHref: '/datenschutz.html',
    reopenLabel: 'Cookie-Einstellungen öffnen',
    message:
      'Wir nutzen notwendige Cookies sowie optionale Analysen, um diese Website zu verbessern. Sie können alle Cookies akzeptieren oder nur bei den notwendigen bleiben.',
  };
};

const createCookieReopenButton = (label) => {
  const reopenButton = document.createElement('button');
  reopenButton.className = 'cookie-reopen';
  reopenButton.hidden = true;
  reopenButton.type = 'button';
  reopenButton.setAttribute('data-cookie-open', '');
  reopenButton.setAttribute('aria-label', label);
  reopenButton.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="#3db87a"><path d="M12 1C8.69 1 6 3.69 6 7c0 2.05 1.05 3.86 2.66 4.94L7 22h10l-1.66-10.06C16.95 10.86 18 9.05 18 7c0-3.31-2.69-6-6-6z"/></svg>';
  return reopenButton;
};

const createCookieBannerMarkup = ({
  acceptLabel,
  declineLabel,
  manageLabel,
  message,
  privacyHref,
}) => `
  <div class="cookie-banner__modal">
    <div class="cookie-banner__copy">
      <p>${message}</p>
    </div>
    <div class="cookie-banner__actions">
      <button class="cookie-btn cookie-btn--primary" type="button" data-cookie-decline>${declineLabel}</button>
      <button class="cookie-btn cookie-btn--primary" type="button" data-cookie-accept>${acceptLabel}</button>
    </div>
    <div class="cookie-banner__more">
      <a class="cookie-btn cookie-btn--secondary" href="${privacyHref}">${manageLabel}</a>
    </div>
  </div>
`;

const ensureCookieBanner = () => {
  const config = getCookieBannerConfig();
  let banner = document.querySelector('[data-cookie-banner]');

  if (!banner) {
    banner = document.createElement('div');
    banner.className = 'cookie-banner';
    banner.hidden = true;
    banner.setAttribute('data-cookie-banner', '');
    document.body.appendChild(banner);
  } else {
    banner.className = 'cookie-banner';
    banner.hidden = true;
  }

  banner.innerHTML = createCookieBannerMarkup(config);

  let reopenButton = document.querySelector('[data-cookie-open]');
  if (!reopenButton) {
    reopenButton = createCookieReopenButton(config.reopenLabel);
    document.body.appendChild(reopenButton);
  } else {
    reopenButton.setAttribute('aria-label', config.reopenLabel);
  }

  return { banner, reopenButton };
};

const initCookieBanner = () => {
  const { banner, reopenButton } = ensureCookieBanner();

  const storageKey = 'webservice_cookie_consent';
  const acceptButton = banner.querySelector('[data-cookie-accept]');
  const declineButtons = banner.querySelectorAll('[data-cookie-decline]');
  const manageButtons = document.querySelectorAll('[data-cookie-open]');
  let analyticsTrackingInitialized = false;

  const initAnalyticsTracking = () => {
    if (analyticsTrackingInitialized) return;
    analyticsTrackingInitialized = true;

    // Contact click tracking — nav CTA, hero button, section CTAs
    document.querySelectorAll(
      'a[href="anfrage.html"], a[href$="/anfrage.html"], a[href="#contact"], .nav-cta'
    ).forEach((el) => {
      el.addEventListener('click', () => {
        window.gtag?.('event', 'contact_click', {
          event_category: 'engagement',
          event_label: (el.textContent?.trim() || el.getAttribute('href') || '').slice(0, 100),
          page_path: window.location.pathname,
        });
      });
    });

    // WhatsApp-Button-Klicks — generischer href-Selektor faengt alle wa.me-Links
    // unabhaengig von Klassennamen (kontakt.html/anfrage.html nutzen .kontakt-wa-btn).
    document.querySelectorAll('a[href*="wa.me"]').forEach((el) => {
      el.addEventListener('click', () => {
        const eventData = {
          content_name: (el.textContent?.trim() || 'WhatsApp').slice(0, 100),
          page_path: window.location.pathname,
        };
        window.gtag?.('event', 'whatsapp_click', {
          event_category: 'engagement',
          event_label: window.location.pathname,
        });
        window.fbq?.('trackCustom', 'WhatsAppClick', eventData);
      });
    });

    // Pro Video und Seitenaufruf genau einmal melden, sobald mindestens 25 % angesehen
    // wurden. Damit kann im Ads Manager eine eigene Website-Video-Zielgruppe entstehen.
    const videosTrackedAt25 = new WeakSet();
    document.querySelectorAll('video').forEach((video) => {
      video.addEventListener('timeupdate', () => {
        if (videosTrackedAt25.has(video) || !Number.isFinite(video.duration) || video.duration <= 0) return;
        if (video.currentTime / video.duration < 0.25) return;

        videosTrackedAt25.add(video);
        const source = video.currentSrc || video.getAttribute('src') || '';
        const videoName = video.getAttribute('aria-label')
          || video.getAttribute('title')
          || source.split('/').pop()?.split('?')[0]
          || 'Website-Video';
        const eventData = {
          content_name: videoName.slice(0, 100),
          page_path: window.location.pathname,
          video_percent: 25,
        };

        window.gtag?.('event', 'video_progress', {
          event_category: 'engagement',
          event_label: videoName.slice(0, 100),
          value: 25,
          page_path: window.location.pathname,
        });
        window.fbq?.('trackCustom', 'WebsiteVideo25', eventData);
      });
    });

    // Service-Karten-Klicks (Startseite: Webdesign/SEO/Anzeigen) — zeigt, welche
    // Leistung Besucher am meisten interessiert.
    document.querySelectorAll('a.service-card').forEach((el) => {
      el.addEventListener('click', () => {
        window.gtag?.('event', 'service_card_click', {
          event_category: 'engagement',
          event_label: el.getAttribute('href') || '',
        });
      });
    });

    // Scroll depth milestones — 25 / 50 / 75 / 90 %
    const scrollMilestones = [25, 50, 75, 90];
    const reachedMilestones = new Set();

    const trackScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (!docHeight) return;
      const pct = Math.round((window.scrollY / docHeight) * 100);
      scrollMilestones.forEach((milestone) => {
        if (pct >= milestone && !reachedMilestones.has(milestone)) {
          reachedMilestones.add(milestone);
          window.gtag?.('event', 'scroll_depth', {
            event_category: 'engagement',
            event_label: `${milestone}%`,
            value: milestone,
            page_path: window.location.pathname,
          });
        }
      });
    };

    window.addEventListener('scroll', trackScroll, { passive: true });

    // Time on page — fire at 30s, 60s, 2min, 5min
    [30, 60, 120, 300].forEach((seconds) => {
      setTimeout(() => {
        if (document.visibilityState === 'hidden') return;
        window.gtag?.('event', 'time_on_page', {
          event_category: 'engagement',
          event_label: `${seconds}s`,
          value: seconds,
          page_path: window.location.pathname,
        });
      }, seconds * 1000);
    });
  };

  const loadClarity = () => {
    if (window.clarity) return;
    (function(c,l,a,r,i,t,y){
      c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
      t=l.createElement(r);t.async=1;t.src='https://www.clarity.ms/tag/'+i;
      y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, 'clarity', 'script', 'wu351o84oe');
  };

  // Meta Pixel laeuft sitewide auf der echten ImpressRank-Domain. So koennen neben den
  // Lead-Magneten auch Besucher einzelner Leistungsseiten retargetet werden, ohne lokalen
  // oder Preview-Traffic in die Zielgruppen aufzunehmen.
  const PIXEL_ALLOWED_HOSTS = ['impress-rank.de', 'www.impress-rank.de'];
  const isPixelAllowedHost = PIXEL_ALLOWED_HOSTS.includes(window.location.hostname);

  const loadMetaPixel = () => {
    if (!isPixelAllowedHost || window.fbq) return;
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', '1075333795454491');
    window.fbq('track', 'PageView');
  };

  const loadAnalytics = () => {
    // gtag.js is loaded statically in <head> — just grant consent and init tracking
    window.gtag?.('consent', 'update', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });

    loadClarity();
    loadMetaPixel();
    initAnalyticsTracking();
  };

  const applyConsent = (consent) => {
    if (consent === 'accepted') {
      loadAnalytics();
      banner.hidden = true;
      if (reopenButton) reopenButton.hidden = false;
      return;
    }

    if (consent === 'declined') {
      banner.hidden = true;
      if (reopenButton) reopenButton.hidden = false;
      return;
    }

    banner.hidden = false;
    if (reopenButton) reopenButton.hidden = true;
  };


  const storedConsent = window.localStorage.getItem(storageKey);
  if (storedConsent) {
    applyConsent(storedConsent);
  } else {
    applyConsent(null);
  }

  acceptButton?.addEventListener('click', () => {
    window.localStorage.setItem(storageKey, 'accepted');
    applyConsent('accepted');
  });

  declineButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      window.localStorage.setItem(storageKey, 'declined');
      applyConsent('declined');
    });
  });

  manageButtons.forEach((button) => {
    button.addEventListener('click', () => {
      window.localStorage.removeItem(storageKey);
      applyConsent(null);
    });
  });
};

const initLeadForms = () => {
  const forms = document.querySelectorAll('.offer-form');
  if (!forms.length) return;

  const locale = getLocale();
  const messages = locale === 'en'
    ? {
        sending: 'Sending...',
        success: 'Thank you. Your request was sent successfully.',
        error: 'Sending failed. Please try again or contact us by email.',
      }
    : {
        sending: 'Wird gesendet...',
        success: 'Danke. Die Anfrage wurde erfolgreich gesendet.',
        error: 'Senden fehlgeschlagen. Bitte versuchen Sie es erneut oder schreiben Sie per E-Mail.',
      };

  const webhookUrl = 'https://hook.eu2.make.com/y5jbf5tppgs3e9gfiyuwtol7bx9nxnr6';
  const analysisWebhookUrl = 'https://hook.eu2.make.com/voi2ztpfhfwloym9exphw29rmn2dju3f';
  const normalizeUrl = (value) => {
    const trimmed = value.trim();
    if (!trimmed) return '';
    if (/^[a-z][a-z\d+\-.]*:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  forms.forEach((form) => {
    const submitButton = form.querySelector('button[type="submit"]');
    const submitLabel = submitButton?.textContent;
    const urlInput = form.querySelector('input[name="url"]');
    let status = form.querySelector('[data-form-status]');

    if (!status) {
      status = document.createElement('p');
      status.className = 'form-status';
      status.setAttribute('data-form-status', '');
      status.setAttribute('aria-live', 'polite');
      form.appendChild(status);
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const formData = new FormData(form);
      const payload = Object.fromEntries(formData.entries());
      // Köderfeld (Spam-Schutz): Menschen sehen es nicht und lassen es leer. Ist es gefüllt, war es ein Bot -
      // dann so tun, als wäre alles gut gegangen, aber nichts senden.
      if (typeof payload.website_hp === 'string' && payload.website_hp.trim()) {
        form.reset();
        status.textContent = messages.success;
        status.dataset.state = 'success';
        status.hidden = false;
        return;
      }
      delete payload.website_hp;
      if (typeof payload.url === 'string') {
        payload.url = normalizeUrl(payload.url);
      }
      if (!payload.name && (payload.firstname || payload.lastname)) {
        payload.name = [payload.firstname, payload.lastname].filter(Boolean).join(' ').trim();
      }
      payload.page = window.location.pathname;
      payload.source = form.dataset.formSource || 'website';
      payload.timestamp = new Date().toISOString();
      payload.angemeldet = 'ja';

      const target = (form.dataset.formSource || '').startsWith('3-tipps')
        ? analysisWebhookUrl
        : webhookUrl;

      postToCrm(payload);

      status.textContent = messages.sending;
      status.dataset.state = 'loading';
      status.hidden = false;
      submitButton?.setAttribute('disabled', 'disabled');
      if (submitButton) submitButton.textContent = messages.sending;

      try {
        const response = await fetch(target, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          throw new Error(`Webhook responded with ${response.status}`);
        }

        form.reset();
        status.textContent = messages.success;
        status.dataset.state = 'success';
        status.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } catch (error) {
        status.textContent = messages.error;
        status.dataset.state = 'error';
        status.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } finally {
        submitButton?.removeAttribute('disabled');
        if (submitButton && submitLabel) submitButton.textContent = submitLabel;
      }
    });

    urlInput?.addEventListener('blur', () => {
      urlInput.value = normalizeUrl(urlInput.value);
    });
  });
};

const initSeoSwitcher = () => {
  const switcher = document.querySelector('[data-seo-switcher]');
  if (!switcher) return;

  const tabs = [...switcher.querySelectorAll('[data-seo-tab]')];
  const panels = [...switcher.querySelectorAll('[data-seo-panel]')];

  const setActive = (target) => {
    tabs.forEach((tab) => {
      const active = tab.dataset.seoTab === target;
      tab.classList.toggle('seo-ba-tab--active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    panels.forEach((panel) => {
      const active = panel.dataset.seoPanel === target;
      panel.hidden = !active;
      panel.classList.toggle('seo-panel--active', active);
    });

    switcher.classList.toggle('is-after', target === 'after');
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => setActive(tab.dataset.seoTab));
  });
};

const initCompareBlocks = (root = document) => {
  const compareBlocks = root.querySelectorAll('[data-compare]');
  compareBlocks.forEach((block) => {
    const range = block.querySelector('.compare-range');
    const base = block.querySelector('.compare-base');
    const overlay = block.querySelector('.compare-overlay');
    const baseMedia = base?.querySelector('img, video');
    const overlayMedia = overlay?.querySelector('img, video');
    const handle = block.querySelector('.compare-handle');
    const line = block.querySelector('.compare-line');
    if (!range || block.dataset.compareReady === 'true') return;

    block.dataset.compareReady = 'true';

    const update = () => block.style.setProperty('--pos', `${range.value}%`);
    range.addEventListener('input', update, { passive: true });
    update();

    const updateRatio = () => {
      if (!baseMedia || !overlayMedia) return;
      const baseW = baseMedia.tagName === 'VIDEO' ? baseMedia.videoWidth : baseMedia.naturalWidth;
      const baseH = baseMedia.tagName === 'VIDEO' ? baseMedia.videoHeight : baseMedia.naturalHeight;
      const overW = overlayMedia.tagName === 'VIDEO' ? overlayMedia.videoWidth : overlayMedia.naturalWidth;
      const overH = overlayMedia.tagName === 'VIDEO' ? overlayMedia.videoHeight : overlayMedia.naturalHeight;
      if (!baseW || !baseH || !overW || !overH) return;
      const targetRatio = Math.min(baseW / baseH, overW / overH);
      block.style.setProperty('--compare-ratio', `${targetRatio}`);
    };

    if (baseMedia?.tagName === 'VIDEO') {
      baseMedia.addEventListener('loadedmetadata', updateRatio, { once: true });
    } else {
      baseMedia?.addEventListener('load', updateRatio, { once: true });
    }
    if (overlayMedia?.tagName === 'VIDEO') {
      overlayMedia.addEventListener('loadedmetadata', updateRatio, { once: true });
    } else {
      overlayMedia?.addEventListener('load', updateRatio, { once: true });
    }
    updateRatio();

    const setPosFromClientX = (clientX) => {
      const rect = block.getBoundingClientRect();
      const pct = ((clientX - rect.left) / rect.width) * 100;
      const clamped = Math.max(0, Math.min(100, pct));
      range.value = clamped.toFixed(2);
      update();
    };

    block.addEventListener('click', (event) => {
      if (event.target.closest('.compare-range')) return;
      setPosFromClientX(event.clientX);
    });

    [handle, line].filter(Boolean).forEach((target) => {
      let dragging = false;
      target.addEventListener('pointerdown', (event) => {
        dragging = true;
        target.setPointerCapture(event.pointerId);
        setPosFromClientX(event.clientX);
      });
      target.addEventListener('pointermove', (event) => {
        if (!dragging) return;
        setPosFromClientX(event.clientX);
      });
      const endDrag = () => {
        dragging = false;
      };
      target.addEventListener('pointerup', endDrag);
      target.addEventListener('pointercancel', endDrag);
    });
  });
};

const initProcessTimeline = () => {
  const processTimeline = document.querySelector('[data-process-timeline]');
  if (!processTimeline || processTimeline.dataset.timelineReady === 'true') return;

  processTimeline.dataset.timelineReady = 'true';
  const steps = Array.from(processTimeline.querySelectorAll('[data-step]'));

  const updateTimeline = () => {
    const rect = processTimeline.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const start = viewportHeight * 0.72;
    const progress = Math.max(0, Math.min(start - rect.top, rect.height));
    const percent = rect.height ? (progress / rect.height) * 100 : 0;
    processTimeline.style.setProperty('--process-progress', `${percent}%`);

    const activateLine = viewportHeight * 0.66;
    steps.forEach((step) => {
      const stepRect = step.getBoundingClientRect();
      step.classList.toggle('is-active', stepRect.top <= activateLine);
    });
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      updateTimeline();
      ticking = false;
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', updateTimeline, { passive: true });
  updateTimeline();
};

const initCaseCarousel = () => {
  const caseCarousel = document.querySelector('[data-case-carousel]');
  if (!caseCarousel || caseCarousel.dataset.carouselReady === 'true') return;

  caseCarousel.dataset.carouselReady = 'true';
  const slides = Array.from(caseCarousel.querySelectorAll('.case-carousel-slide'));
  const prevButton = caseCarousel.querySelector('.case-carousel-prev');
  const nextButton = caseCarousel.querySelector('.case-carousel-next');
  let slots = [slides.length - 1, 0, 1, 2];

  const renderCaseCarousel = () => {
    const [leftIndex, activeIndex, rightIndex, hiddenIndex] = slots;

    slides.forEach((slide, index) => {
      slide.classList.remove('is-prev', 'is-active', 'is-next', 'is-off-center');

      if (index === activeIndex) {
        slide.classList.add('is-active');
        return;
      }
      if (index === leftIndex) {
        slide.classList.add('is-prev');
        return;
      }
      if (index === rightIndex) {
        slide.classList.add('is-next');
        return;
      }
      if (index === hiddenIndex) {
        slide.classList.add('is-off-center');
      }
    });
  };

  const moveCaseCarousel = (nextDirection) => {
    slots = nextDirection > 0
      ? [slots[1], slots[2], slots[3], slots[0]]
      : [slots[3], slots[0], slots[1], slots[2]];
    renderCaseCarousel();
  };

  prevButton?.addEventListener('click', () => {
    moveCaseCarousel(-1);
  });
  nextButton?.addEventListener('click', () => {
    moveCaseCarousel(1);
  });

  renderCaseCarousel();
};

const initFerrisWheel = () => {
  const wrap = document.querySelector('[data-ferris-wheel]');
  if (!wrap || wrap.dataset.fwReady === 'true') return;

  const svg = wrap.querySelector('.fw-svg');
  const listItems = Array.from(wrap.querySelectorAll('.fw-data > li'));
  const popout = wrap.querySelector('.fw-popout');
  const popoutTitle = wrap.querySelector('.fw-popout-title');
  const popoutText = wrap.querySelector('.fw-popout-text');
  if (!svg || !listItems.length || !popout || !popoutTitle || !popoutText) return;

  wrap.dataset.fwReady = 'true';

  const svgNS = 'http://www.w3.org/2000/svg';
  const svgWidth = 470;
  const svgHeight = 430;
  const cx = 235;
  const cy = 196;
  const rOuter = 162;
  const rInner = 64;
  const rGondola = rOuter + 26;
  const rLabel = (rOuter + rInner) / 2 + 4;
  const count = listItems.length;
  const segAngle = 360 / count;
  const startOffset = -90;

  const toXY = (r, angleDeg) => {
    const rad = (angleDeg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  const ringPath = (r1, r2, start, end) => {
    const p1 = toXY(r1, start);
    const p2 = toXY(r2, start);
    const p3 = toXY(r2, end);
    const p4 = toXY(r1, end);
    return `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y} A ${r2} ${r2} 0 0 1 ${p3.x} ${p3.y} L ${p4.x} ${p4.y} A ${r1} ${r1} 0 0 0 ${p1.x} ${p1.y} Z`;
  };
  const wedgePath = (start, end) => ringPath(rInner, rOuter, start, end);

  const stand = document.createElementNS(svgNS, 'g');
  stand.setAttribute('class', 'fw-stand');
  stand.setAttribute('aria-hidden', 'true');
  const standBottom = cy + rOuter + 55;
  [-1, 1].forEach((side) => {
    const leg = document.createElementNS(svgNS, 'line');
    leg.setAttribute('x1', cx + side * 26);
    leg.setAttribute('y1', cy + rInner - 6);
    leg.setAttribute('x2', cx + side * 88);
    leg.setAttribute('y2', standBottom);
    stand.appendChild(leg);
  });
  const ground = document.createElementNS(svgNS, 'line');
  ground.setAttribute('x1', cx - 118);
  ground.setAttribute('y1', standBottom);
  ground.setAttribute('x2', cx + 118);
  ground.setAttribute('y2', standBottom);
  stand.appendChild(ground);
  svg.appendChild(stand);

  const segments = [];
  const midAngles = [];
  const angleRanges = [];

  listItems.forEach((li, i) => {
    const start = startOffset + i * segAngle;
    const end = start + segAngle;
    const mid = start + segAngle / 2;
    midAngles.push(mid);
    angleRanges.push({ start, end });

    const g = document.createElementNS(svgNS, 'g');
    g.setAttribute('class', 'fw-segment');
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', li.dataset.fwTitle || li.dataset.fwLabel || '');

    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', wedgePath(start, end));
    path.setAttribute('class', 'fw-wedge');
    g.appendChild(path);

    const spokeEnd = toXY(rGondola - 14, mid);
    const spoke = document.createElementNS(svgNS, 'line');
    spoke.setAttribute('x1', String(cx));
    spoke.setAttribute('y1', String(cy));
    spoke.setAttribute('x2', String(spokeEnd.x));
    spoke.setAttribute('y2', String(spokeEnd.y));
    spoke.setAttribute('class', 'fw-spoke');
    g.appendChild(spoke);

    const gondolaPos = toXY(rGondola, mid);
    const gondola = document.createElementNS(svgNS, 'circle');
    gondola.setAttribute('cx', String(gondolaPos.x));
    gondola.setAttribute('cy', String(gondolaPos.y));
    gondola.setAttribute('r', '14');
    gondola.setAttribute('class', 'fw-gondola');
    g.appendChild(gondola);

    const gondolaNum = document.createElementNS(svgNS, 'text');
    gondolaNum.setAttribute('x', String(gondolaPos.x));
    gondolaNum.setAttribute('y', String(gondolaPos.y));
    gondolaNum.setAttribute('class', 'fw-gondola-num');
    gondolaNum.setAttribute('text-anchor', 'middle');
    gondolaNum.setAttribute('dominant-baseline', 'central');
    gondolaNum.textContent = String(i + 1);
    g.appendChild(gondolaNum);

    const labelPos = toXY(rLabel, mid);
    const label = document.createElementNS(svgNS, 'text');
    label.setAttribute('x', String(labelPos.x));
    label.setAttribute('y', String(labelPos.y));
    label.setAttribute('class', 'fw-label');
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('dominant-baseline', 'central');
    label.textContent = (li.dataset.fwLabel || '').toUpperCase();
    g.appendChild(label);

    svg.appendChild(g);
    segments.push(g);

    const activate = () => setActive(i);
    g.addEventListener('pointerenter', activate);
    g.addEventListener('focus', activate);
    g.addEventListener('click', activate);
    g.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate();
      }
    });
  });

  const hub = document.createElementNS(svgNS, 'circle');
  hub.setAttribute('cx', String(cx));
  hub.setAttribute('cy', String(cy));
  hub.setAttribute('r', String(rInner));
  hub.setAttribute('class', 'fw-hub');
  svg.appendChild(hub);

  const hubHit = document.createElementNS(svgNS, 'circle');
  hubHit.setAttribute('cx', String(cx));
  hubHit.setAttribute('cy', String(cy));
  hubHit.setAttribute('r', String(rInner + 6));
  hubHit.setAttribute('class', 'fw-hub-hit');
  hubHit.setAttribute('aria-hidden', 'true');
  svg.appendChild(hubHit);

  const hubArc = document.createElementNS(svgNS, 'path');
  hubArc.setAttribute('class', 'fw-hub-arc');
  svg.appendChild(hubArc);

  const hubNum = document.createElementNS(svgNS, 'text');
  hubNum.setAttribute('x', String(cx));
  hubNum.setAttribute('y', String(cy - 10));
  hubNum.setAttribute('class', 'fw-hub-num');
  hubNum.setAttribute('text-anchor', 'middle');
  svg.appendChild(hubNum);

  const hubLabel = document.createElementNS(svgNS, 'text');
  hubLabel.setAttribute('x', String(cx));
  hubLabel.setAttribute('y', String(cy + 16));
  hubLabel.setAttribute('class', 'fw-hub-label');
  hubLabel.setAttribute('text-anchor', 'middle');
  svg.appendChild(hubLabel);

  let activeIndex = -1;
  let autoAdvanceTimer = null;
  let startDelayTimer = null;
  let isInView = false;
  const restartDelay = 1500;

  function clearActive() {
    segments.forEach((seg) => seg.classList.remove('is-active'));
    activeIndex = -1;
    hubNum.textContent = '5';
    hubLabel.textContent = 'DINGE';
    hubArc.setAttribute('d', '');
    popoutTitle.textContent = '';
    popoutText.textContent = '';
    popout.classList.remove('is-visible');
  }

  function setActive(i) {
    activeIndex = i;
    segments.forEach((seg, idx) => seg.classList.toggle('is-active', idx === i));
    const li = listItems[i];
    hubNum.textContent = String(i + 1).padStart(2, '0');
    hubLabel.textContent = (li.dataset.fwLabel || '').toUpperCase();
    const { start, end } = angleRanges[i];
    hubArc.setAttribute('d', ringPath(rInner, rInner + 10, start, end));

    const angle = midAngles[i];
    const rad = (angle * Math.PI) / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);
    const dampX = 0.3;
    const dampY = 0.28;
    const anchor = toXY(rOuter - 12, angle);
    popout.style.left = `${(anchor.x / svgWidth) * 100}%`;
    popout.style.top = `${(anchor.y / svgHeight) * 100}%`;
    popout.style.setProperty('--tx', `${-50 + 50 * dampX * cosA}%`);
    popout.style.setProperty('--ty', `${-50 + 50 * dampY * sinA}%`);
    popoutTitle.textContent = li.dataset.fwTitle || li.dataset.fwLabel || '';
    popoutText.textContent = li.dataset.fwPoints || li.textContent.trim();
    popout.classList.add('is-visible');
  }

  const stopAutoAdvance = () => {
    if (startDelayTimer) {
      window.clearTimeout(startDelayTimer);
      startDelayTimer = null;
    }
    if (autoAdvanceTimer) {
      window.clearInterval(autoAdvanceTimer);
      autoAdvanceTimer = null;
    }
  };

  const scheduleSequenceStep = (index, delay) => {
    autoAdvanceTimer = window.setTimeout(() => {
      if (!isInView) return;

      setActive(index);

      if (index === count - 1) {
        startDelayTimer = window.setTimeout(() => {
          if (!isInView) return;
          clearActive();
          startAutoAdvance(true, restartDelay);
        }, 2500);
        return;
      }

      scheduleSequenceStep(index + 1, 2500);
    }, delay);
  };

  const startAutoAdvance = (reset = false, delay = 0) => {
    stopAutoAdvance();
    if (reset) clearActive();

    startDelayTimer = window.setTimeout(() => {
      if (!isInView) return;
      scheduleSequenceStep(0, 0);
    }, delay);
  };

  clearActive();
  wrap.classList.add('fw--ready');

  hubHit.addEventListener('pointerenter', () => {
    stopAutoAdvance();
    clearActive();
    if (isInView) startAutoAdvance(true, restartDelay);
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target !== wrap) return;

          if (entry.isIntersecting) {
            isInView = true;
            startAutoAdvance(true, 0);
          } else {
            isInView = false;
            stopAutoAdvance();
            clearActive();
          }
        });
      },
      {
        threshold: 0.12,
      }
    );

    observer.observe(wrap);
  } else {
    startAutoAdvance(true);
  }
};

const initDeferredInteractions = () => {
  const boot = () => {
    initCompareBlocks();
    initProcessTimeline();
    initCaseCarousel();
    initFerrisWheel();
  };

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(boot, { timeout: 1200 });
  } else {
    window.setTimeout(boot, 250);
  }
};

const initAboutVideo = () => {
  const card = document.querySelector('[data-about-video]');
  if (!card) return;

  const video = card.querySelector('video');
  const playButton = card.querySelector('[data-about-video-play]');
  if (!video || !playButton) return;

  const updateVideoUi = () => {
    card.dataset.videoState = video.paused ? 'paused' : video.muted ? 'muted' : 'playing';
  };

  const startWithSound = async (restart = false) => {
    if (restart) video.currentTime = 0;
    video.muted = false;
    video.loop = false;
    video.controls = true;
    try {
      await video.play();
    } catch (error) {
      video.muted = true;
    }
    updateVideoUi();
  };

  playButton.addEventListener('click', () => {
    startWithSound(true);
  });

  video.addEventListener('pause', updateVideoUi);
  video.addEventListener('play', updateVideoUi);
  video.addEventListener('ended', () => {
    video.currentTime = 0;
    video.muted = true;
    video.controls = false;
    video.loop = true;
    video.play().catch(() => {});
    updateVideoUi();
  });

  updateVideoUi();
};

initMenu();
initLanguageSwitch();
initCookieBanner();
initLeadForms();
initSeoSwitcher();
initDeferredInteractions();
initAboutVideo();

// Scroll animations
const initScrollAnimations = () => {
  const targets = document.querySelectorAll(
    '.service-card, .diff-card, .option-card, .compare-card, .seo-step, .ads-card, .faq-item, .home-problem-lead, .home-problem-sub, .home-problem-question, .diff-with-image, .section-question, .lc-faq-item, .lc-who-card, .lc-tips-card, .lc-reveal'
  );

  if (!targets.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  targets.forEach((el, i) => {
    // stagger cards in a grid
    const parent = el.parentElement;
    const siblings = [...parent.children].filter(c => c.classList.contains(el.classList[0]));
    const idx = siblings.indexOf(el);
    el.style.transitionDelay = `${idx * 80}ms`;
    observer.observe(el);
  });
};

initScrollAnimations();

// Zaehlt Stat-Zahlen (z.B. "72%") beim Reinscrollen von 0 bis zum Zielwert hoch.
const initStatCounters = () => {
  const counters = document.querySelectorAll('[data-count-to]');
  if (!counters.length) return;

  const animateCount = (el) => {
    const target = parseInt(el.dataset.countTo, 10);
    if (!Number.isFinite(target)) return;
    const duration = 1200;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(eased * target);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = target;
      }
    };
    requestAnimationFrame(step);
  };

  if (!('IntersectionObserver' in window)) {
    counters.forEach((el) => { el.textContent = el.dataset.countTo; });
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.4 }
  );

  counters.forEach((el) => observer.observe(el));
};

initStatCounters();

// LC newsletter subscribe form
const postLeadWebhook = async (payload) => {
  const webhookUrl = 'https://hook.eu2.make.com/py853sy75xwacg5chb32gtk0i3cyt48a';

  // Deckt alle drei Aufrufer dieses Helpers ab (Newsletter, Fristenkalender inline + Gate),
  // parallel zum Make.com-Versand darunter, der unveraendert bleibt.
  postToCrm(payload);

  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (_) {}
};

const initSubscribeForm = () => {
  const form = document.querySelector('.lc-subscribe-form');
  if (!form) return;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const originalLabel = btn?.textContent;
    if (btn) btn.disabled = true;

    const payload = {
      email: form.querySelector('input[name="email"]')?.value,
      source: form.dataset.formSource || 'newsletter',
      page: window.location.pathname,
      angemeldet: 'ja',
      timestamp: new Date().toISOString(),
    };

    await postLeadWebhook(payload);
    window.fbq?.('track', 'Lead');

    // Show confirmation regardless of network result
    const thanks = document.getElementById('lc-thanks');
    if (thanks) {
      // Hide all other main sections
      document.querySelectorAll('main > section, main > div').forEach(el => {
        if (el !== thanks) el.hidden = true;
      });
      thanks.hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (btn) { btn.disabled = false; if (originalLabel) btn.textContent = originalLabel; }
  });
};
initSubscribeForm();

// Fristenkalender-Anmeldung, eingebettet auf anderen Seiten (z.B. schausteller-websites.html).
// Wer sich hier eintraegt, soll den Kalender dort sofort offen sehen, statt
// erneut gegen das Overlay zu laufen - deshalb wird der Freischalt-Status
// fuer die Kalenderseite direkt mitgesetzt.
const initInlineFristenkalenderForm = () => {
  const form = document.querySelector('[data-fristen-form]');
  if (!form) return;

  const status = document.querySelector('[data-fristen-status]');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const email = form.querySelector('input[name="email"]')?.value?.trim();
    const label = button?.textContent;
    const source = form.dataset.formSource || 'fristenkalender-inline';
    const page = window.location.pathname;

    if (button) {
      button.disabled = true;
      button.textContent = 'Wird gesendet …';
    }

    await postLeadWebhook({
      email,
      source,
      page,
      leadmagnet: 'bewerbungsfristen-kalender',
      angemeldet: 'ja',
      timestamp: new Date().toISOString(),
    });
    // Double-Opt-In: der Kalender wird NICHT sofort freigeschaltet, sondern erst nach
    // Bestaetigung der E-Mail-Adresse (rechtlich noetig fuer die automatischen
    // Erinnerungsmails, siehe initSchaustellerDeadlinePage / ?doi=confirmed).
    postDoiConfirmationMail({ email, page, source });
    window.fbq?.('track', 'Lead');

    if (status) {
      status.hidden = false;
      status.textContent = 'Fast geschafft - bitte bestätige deine E-Mail-Adresse. Wir haben dir einen Link geschickt.';
    }

    form.reset();

    if (button) {
      button.disabled = false;
      button.textContent = label || 'Abonnieren';
    }
  });
};
initInlineFristenkalenderForm();

const initSchaustellerDeadlinePage = async () => {
  const pageRoot = document.querySelector('[data-deadline-page]');
  if (!pageRoot) return;

  // Frei sichtbar sind die naechsten drei Fristen. Danach folgt die Sperrzone:
  // ein paar weitere Zeilen werden nur noch unscharf als Vorschau gerendert.
  const FREE_ROWS = 2;
  const TEASER_ROWS = 6;
  const storageKey = `deadline-unlocked:${window.location.pathname}`;

  // Freigeschaltet: Kalender rueckt nach oben, Werbung verschwindet. Passiert vor dem
  // Laden der Daten, damit die Werbe-Ueberschrift nicht kurz aufblitzt.
  const applyUnlockedChrome = () => {
    document.querySelector('.fk')?.classList.add('fk--unlocked');
    if (document.querySelector('.fk-unlocked-badge')) return;
    document.querySelector('.lc-header .brand')
      ?.insertAdjacentHTML('afterend', '<span class="fk-unlocked-badge" role="status">Freigeschaltet ✓</span>');
  };
  document.addEventListener('click', (event) => {
    const menu = document.querySelector('.fk-menu');
    if (menu?.open && !menu.contains(event.target)) menu.open = false;
  });
  // Erklaervideo (Loom): Desktop unten rechts, mobil als Karte unten; nur freigeschaltet. Das Video wird erst
  // erst beim Einblenden geladen, nicht schon beim Seitenaufruf.
  const LOOM_ID = '633a67fe44644dc58e3949fb6c26f9e8';
  const VIDEO_DISMISSED_KEY = 'fk-video-dismissed';
  const initExplainerVideo = () => {
    const box = document.getElementById('fk-video');
    const backdrop = document.querySelector('[data-fk-video-backdrop]');
    const helpBtn = document.querySelector('[data-fk-video-help]');
    if (!box) return;

    const stage = box.querySelector('[data-fk-video-stage]');
    const largeBtn = box.querySelector('[data-fk-video-large]');
    const setLarge = (large) => {
      box.classList.toggle('is-large', large);
      if (backdrop) backdrop.hidden = !large;
      if (largeBtn) largeBtn.textContent = large ? 'Verkleinern' : 'Großansicht';
    };
    // Schneller Start: Verbindung zu Loom vorwaermen und den Player schon im Hintergrund laden,
    // waehrend die Karte noch nicht sichtbar ist.
    const loadPlayer = () => {
      if (stage && !stage.firstElementChild) {
        stage.innerHTML = `<iframe src="https://www.loom.com/embed/${LOOM_ID}?hide_owner=true&hide_share=true&hideEmbedTopBar=true" title="Fristenkalender kurz erklärt" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
      }
    };
    const warmUp = () => {
      ['https://www.loom.com', 'https://cdn.loom.com'].forEach((href) => {
        const link = document.createElement('link');
        link.rel = 'preconnect';
        link.href = href;
        link.crossOrigin = '';
        document.head.appendChild(link);
      });
    };
    const open = () => {
      if (helpBtn) helpBtn.hidden = true;
      loadPlayer();
      box.hidden = false;
      window.requestAnimationFrame(() => box.classList.add('is-visible'));
    };
    const close = () => {
      setLarge(false);
      box.classList.remove('is-visible');
      box.hidden = true;
      if (stage) stage.innerHTML = '';
      if (helpBtn) helpBtn.hidden = false;
      try { localStorage.setItem(VIDEO_DISMISSED_KEY, 'true'); } catch (_) {}
    };

    box.querySelector('[data-fk-video-close]')?.addEventListener('click', close);
    helpBtn?.addEventListener('click', open);
    backdrop?.addEventListener('click', () => setLarge(false));
    largeBtn?.addEventListener('click', () => setLarge(!box.classList.contains('is-large')));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && box.classList.contains('is-large')) setLarge(false);
    });

    let dismissed = false;
    try { dismissed = localStorage.getItem(VIDEO_DISMISSED_KEY) === 'true'; } catch (_) {}
    if (dismissed) {
      if (helpBtn) helpBtn.hidden = false;
    } else {
      warmUp();
      window.setTimeout(loadPlayer, 300);
      window.setTimeout(open, 2500);
    }
  };

  try {
    const isConfirmLink = new URLSearchParams(window.location.search).get('doi') === 'confirmed';
    if (isConfirmLink || localStorage.getItem(storageKey) === 'true') {
      applyUnlockedChrome();
      initExplainerVideo();
    }
  } catch (_) {}

  const listEl = document.getElementById('fk-list');
  const scrollEl = document.getElementById('fk-scroll');
  const nextEl = document.getElementById('fk-next');
  const resultCountEl = document.getElementById('fk-result-count');
  const resultHintEl = document.getElementById('fk-result-hint');
  const searchEl = document.getElementById('fk-search');
  const stateEl = document.getElementById('fk-state');
  const periodEl = document.getElementById('fk-period');
  const modeEl = document.getElementById('fk-mode');
  const resetEl = document.querySelector('[data-fk-reset]');
  const lockZoneEl = document.querySelector('[data-fk-lockzone]');
  const lockedListEl = document.getElementById('fk-locked');
  const gateCountEl = document.getElementById('fk-gate-count');
  const forms = [...document.querySelectorAll('[data-fk-form]')];

  const escapeHtml = (value = '') => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  const show = (value) => escapeHtml(value || 'Nicht angegeben');

  const parseIsoDate = (value = '') => {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day, 12, 0, 0, 0);
  };

  const safeUrl = (value) => {
    try {
      const url = new URL(value, window.location.origin);
      return ['http:', 'https:'].includes(url.protocol) ? escapeHtml(url.href) : '#';
    } catch (_) {
      return '#';
    }
  };

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const formatFull = (date) => new Intl.DateTimeFormat('de-DE', {
    day: '2-digit', month: 'long', year: 'numeric',
  }).format(date);

  const today = new Date();
  today.setHours(12, 0, 0, 0);

  let data = { updated_at: '', entries: [] };
  let loadError = false;
  try {
    const response = await fetch(pageRoot.dataset.deadlineDataUrl, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    data = await response.json();
    if (!Array.isArray(data.entries)) throw new Error('entries fehlt');
  } catch (error) {
    loadError = true;
    console.error('Fristenkalender konnte nicht geladen werden.', error);
  }

  const publishable = data.entries
    .filter((entry) => ['verified', 'partial', 'frist_offen'].includes(entry.confidence_status))
    .map((entry) => ({
      ...entry,
      open: entry.confidence_status === 'frist_offen',
      date: entry.confidence_status === 'frist_offen' ? null : parseIsoDate(entry.application_deadline_iso),
    }));
  const datedEntries = publishable
    .filter((entry) => !entry.open && !Number.isNaN(entry.date.getTime()) && entry.date >= today)
    .sort((a, b) => a.date - b.date || a.event_name.localeCompare(b.event_name, 'de'));
  const openEntries = publishable
    .filter((entry) => entry.open)
    .sort((a, b) => a.event_name.localeCompare(b.event_name, 'de'));
  const entries = [...datedEntries, ...openEntries];

  const daysUntil = (entry) => Math.round((entry.date - today) / 86400000);

  const daysLabel = (entry) => {
    const diff = daysUntil(entry);
    if (diff === 0) return 'heute';
    if (diff === 1) return 'morgen';
    return `${diff} Tage`;
  };

  // Double-Opt-In-Bestaetigung: der Klick auf den Link in der Bestaetigungsmail landet hier
  // mit ?doi=confirmed (siehe Make.com-Szenario "Newsletter Schausteller Opt in."). Erst
  // jetzt wird tatsaechlich freigeschaltet - vorher war der Kalender trotz Formular-Absenden
  // noch gesperrt.
  try {
    if (new URLSearchParams(window.location.search).get('doi') === 'confirmed') {
      localStorage.setItem(storageKey, 'true');
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, '', cleanUrl);

      // Von der E-Mail kommend soll sofort klar sein "ich bin nicht wieder auf derselben
      // Werbe-Seite gelandet, sondern es hat geklappt" - gerade auf dem Handy verwechselt
      // man das sonst leicht. Deshalb ersetzt die Ueberschrift kurz die normale Werbezeile.
      applyUnlockedChrome();
    }
  } catch (_) {}

  let unlocked = false;
  try {
    unlocked = localStorage.getItem(storageKey) === 'true';
  } catch (_) {}

  // -- Bundesland-Auswahl -------------------------------------------------
  const allStates = [...new Set(entries.map((entry) => entry.state).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de'));

  if (stateEl) {
    stateEl.insertAdjacentHTML('beforeend', allStates
      .map((state) => `<option value="${escapeHtml(state)}">${escapeHtml(state)}</option>`)
      .join(''));
  }

  // -- Next deadline strip ------------------------------------------------
  const renderNext = () => {
    if (!nextEl) return;
    const entry = datedEntries[0];

    if (!entry) {
      nextEl.innerHTML = `
        <span class="fk-next-label">Nächste Bewerbungsfrist bei</span>
        <span class="fk-next-details">${loadError ? 'Der Kalender konnte nicht geladen werden.' : 'Aktuell ist keine offene Frist hinterlegt.'}</span>
      `;
      return;
    }

    nextEl.innerHTML = `
      <span class="fk-next-label">Nächste Bewerbungsfrist bei</span>
      <span class="fk-next-name">${escapeHtml(entry.event_name)}</span>
      <span class="fk-next-details">${show(entry.city)} · ${formatFull(entry.date)} · <span class="fk-next-days">noch ${daysLabel(entry)}</span></span>
    `;
  };

  // -- Filtering ----------------------------------------------------------
  const inPeriod = (entry, mode) => {
    if (mode === 'all') return true;
    if (entry.open) return false;
    const d = entry.date;

    if (mode === 'today') return daysUntil(entry) === 0;
    if (mode === '3d') return daysUntil(entry) <= 3;
    if (mode === '7d') return daysUntil(entry) <= 7;

    if (mode === 'this-month') {
      return d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth();
    }

    if (mode === 'next-month') {
      const next = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      return d.getFullYear() === next.getFullYear() && d.getMonth() === next.getMonth();
    }

    const months = Number(mode);
    if (!Number.isFinite(months)) return true;
    const limit = new Date(today.getFullYear(), today.getMonth() + months, today.getDate(), 12, 0, 0, 0);
    return d <= limit;
  };

  const applicationModes = (entry) => {
    const text = entry.application_mode || '';
    const found = new Set();
    if (/online|portal|internet|webformular|web-formular|elektronisch|webseite|website/i.test(text)) found.add('online');
    if (/e-?mail|@/i.test(text)) found.add('email');
    if (/\bpost|postalisch|schriftlich|brief|einschreiben|fax|persönlich|persoenlich/i.test(text)) found.add('post');
    if (!found.size) found.add('unknown');
    return found;
  };

  const getFiltered = () => {
    const term = (searchEl?.value || '').trim().toLowerCase();
    const state = stateEl?.value || '';
    const period = periodEl?.value || 'all';
    const mode = modeEl?.value || '';

    return entries.filter((entry) => {
      if (state && entry.state !== state) return false;
      if (mode && !applicationModes(entry).has(mode)) return false;
      if (!inPeriod(entry, period)) return false;
      if (!term) return true;
      return [entry.event_name, entry.city, entry.state, entry.event_type, entry.venue_or_area]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(term));
    });
  };

  // -- Rows ---------------------------------------------------------------
  // Das Praefix trennt die IDs der freien Zeilen von denen der unscharfen
  // Vorschauzeilen - sonst gaebe es jedes fk-detail-N zweimal im Dokument.
  const rowMarkup = (entry, index, prefix = 'f') => {
    const domId = `fk-detail-${prefix}${index}`;
    const diff = entry.open ? Infinity : daysUntil(entry);
    const contact = [entry.contact_name, entry.contact_email, entry.contact_phone]
      .filter(Boolean).map(escapeHtml).join('<br>');
    const quality = entry.confidence_status === 'verified'
      ? '<span class="fk-tag">Offiziell geprüft</span>'
      : '<span class="fk-tag fk-tag--partial">Offizielle Quelle</span>';

    return `
      <button class="fk-row" type="button" aria-expanded="false" aria-controls="${domId}" data-fk-row="${domId}">
        <span class="fk-date${entry.open ? ' fk-date--open' : ''}">${entry.open
    ? '<span class="fk-date-day">?</span><span class="fk-date-month">offen</span>'
    : `<span class="fk-date-day">${String(entry.date.getDate()).padStart(2, '0')}</span>
          <span class="fk-date-month">${MONTHS_SHORT[entry.date.getMonth()]} ${String(entry.date.getFullYear()).slice(2)}</span>`}
        </span>
        <span>
          <span class="fk-row-name">${escapeHtml(entry.event_name)}</span>
          <span class="fk-row-meta">${show(entry.city)}, ${show(entry.state)} · ${show(entry.event_type)}</span>
        </span>
        <span class="fk-row-side">
          ${entry.open
    ? '<span class="fk-days">Frist noch nicht veröffentlicht</span>'
    : `<span class="fk-days${diff <= 21 ? ' fk-days--urgent' : ''}">noch ${daysLabel(entry)}</span>`}
          <span class="fk-chevron" aria-hidden="true"></span>
        </span>
      </button>
      <div class="fk-detail" id="${domId}" hidden>
        <div class="fk-detail-grid">
          <div class="fk-detail-item">
            <span>Frist</span>
            <p>${show(entry.application_deadline_text)}</p>
          </div>
          <div class="fk-detail-item">
            <span>Veranstaltungszeitraum</span>
            <p>${show(entry.event_date_range_text)}</p>
          </div>
          <div class="fk-detail-item">
            <span>Bewerbungsweg</span>
            <p>${show(entry.application_mode)}</p>
          </div>
          <div class="fk-detail-item">
            <span>Ansprechpartner</span>
            <p>${contact || 'Nicht angegeben'}</p>
          </div>
          <div class="fk-detail-item">
            <span>Anschrift</span>
            <p>${show(entry.postal_address)}</p>
          </div>
          <div class="fk-detail-item">
            <span>Quelle</span>
            <p><a href="${safeUrl(entry.source_url)}" target="_blank" rel="noopener noreferrer">${show(entry.source_domain)}</a><br>${quality}</p>
          </div>
        </div>
      </div>
    `;
  };

  let currentRows = [];

  const render = () => {
    if (!listEl) return;

    const filtered = getFiltered();
    const limited = unlocked ? filtered : filtered.slice(0, FREE_ROWS);
    const hidden = filtered.length - limited.length;
    const locked = !unlocked && hidden > 0;
    currentRows = limited;

    if (resultCountEl) resultCountEl.textContent = String(filtered.length);
    if (resultHintEl) {
      resultHintEl.textContent = locked ? `${limited.length} von ${filtered.length} sichtbar` : '';
    }

    if (!filtered.length) {
      listEl.innerHTML = `<p class="fk-empty">${loadError
        ? 'Der Kalender konnte gerade nicht geladen werden. Bitte lade die Seite neu.'
        : 'Keine Frist gefunden. Passe Bundesland oder Zeitraum an.'}</p>`;
    } else {
      listEl.innerHTML = limited.map((entry, index) => rowMarkup(entry, index, 'f')).join('');
    }

    // Hinter der Glasflaeche stehen nur so viele Zeilen, wie man durch den
    // Blur hindurch ahnen kann - der Rest waere unsichtbares DOM-Gewicht.
    if (lockedListEl) {
      lockedListEl.innerHTML = locked
        ? filtered.slice(FREE_ROWS, FREE_ROWS + TEASER_ROWS)
          .map((entry, index) => rowMarkup(entry, index, 'l')).join('')
        : '';
    }

    if (lockZoneEl) lockZoneEl.hidden = !locked;
    if (scrollEl) scrollEl.dataset.locked = locked ? 'true' : 'false';
    if (gateCountEl) gateCountEl.textContent = String(Math.max(hidden, 0));
  };

  listEl?.addEventListener('click', (event) => {
    const row = event.target.closest('[data-fk-row]');
    if (!row) return;
    const detail = document.getElementById(row.dataset.fkRow);
    if (!detail) return;
    const open = row.getAttribute('aria-expanded') === 'true';
    row.setAttribute('aria-expanded', open ? 'false' : 'true');
    detail.hidden = open;
  });

  [searchEl, stateEl, periodEl, modeEl].forEach((control) => {
    control?.addEventListener('input', render);
    control?.addEventListener('change', render);
  });

  resetEl?.addEventListener('click', () => {
    if (searchEl) searchEl.value = '';
    if (stateEl) stateEl.value = '';
    if (periodEl) periodEl.value = 'all';
    if (modeEl) modeEl.value = '';
    render();
    scrollEl?.scrollTo({ top: 0 });
  });

  // Wer bis zur Sperrzone scrollt, hat echtes Interesse gezeigt - das ist ein
  // gutes Meta-Signal, auch wenn die Person (noch) nicht abonniert.
  if (lockZoneEl && 'IntersectionObserver' in window) {
    const lockZoneObserver = new IntersectionObserver((observerEntries) => {
      observerEntries.forEach((observerEntry) => {
        if (!observerEntry.isIntersecting || lockZoneEl.hidden) return;
        window.fbq?.('track', 'ViewContent', { content_name: 'fristenkalender-lockzone' });
        lockZoneObserver.disconnect();
      });
    }, { threshold: 0.3 });
    lockZoneObserver.observe(lockZoneEl);
  }

  // -- Newsletter forms ---------------------------------------------------
  // Double-Opt-In: nach dem Absenden wird noch NICHT freigeschaltet - erst der Klick auf
  // den Bestaetigungslink in der Mail setzt das localStorage-Flag (siehe die
  // ?doi=confirmed-Behandlung weiter oben) und damit den echten Unlock in Gang. Bis dahin
  // bleibt das Gate-Formular sichtbar, die Meldung muss deshalb direkt darin erscheinen.
  const showPendingConfirmation = (form) => {
    const card = form?.parentElement;
    const status = card?.querySelector('[data-fk-status]');
    if (!status) return;

    // Formular verschwindet komplett - keine kleine gruene Box neben dem Eingabefeld,
    // sondern eine grosse, eindeutige Meldung an seiner Stelle auf einer schlicht weissen
    // Karte (statt der durchsichtigen Glasflaeche, die nur fuer den gesperrten Zustand ist).
    card?.classList.add('fk-signup--pending');
    status.hidden = false;
    status.innerHTML = '<strong>Danke</strong>, schaue in deinen <strong>E-Mails</strong> nach und <strong>bestätige</strong> kurz deine Anmeldung.';
  };

  forms.forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      const email = form.querySelector('input[name="email"]')?.value?.trim();
      const phone = form.querySelector('input[name="phone"]')?.value?.trim();
      const tipsOptIn = form.querySelector('input[name="tips_opt_in"]')?.checked;
      const label = button?.textContent;

      if (button) {
        button.disabled = true;
        button.textContent = 'Wird gesendet …';
      }

      const source = form.dataset.formSource || 'schausteller-bewerbungsfristen';
      const page = window.location.pathname;

      await postLeadWebhook({
        email,
        telefon_whatsapp: phone || '',
        whatsapp_opt_in: phone ? 'ja' : 'nein',
        tipps_opt_in: tipsOptIn ? 'ja' : 'nein',
        source,
        page,
        leadmagnet: 'bewerbungsfristen-kalender',
        angemeldet: 'ja',
        timestamp: new Date().toISOString(),
      });
      postDoiConfirmationMail({ email, page, source });
      window.fbq?.('track', 'Lead');

      showPendingConfirmation(form);
      form.reset();

      if (button) {
        button.disabled = false;
        button.textContent = label || 'Erinnerungen erhalten';
      }
    });
  });

  renderNext();
  render();
};
initSchaustellerDeadlinePage();

// -- Eigener Videoplayer (Look wie Wistia: blauer Rahmen, grosse Play-Taste, Steuerleiste) ------
const initVideoPlayers = () => {
  const ICONS = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" fill="currentColor"/></svg>',
    volume: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L12 18.5v-13L7.6 9.5z" fill="currentColor"/><path d="M15.2 9a4.2 4.2 0 0 1 0 6M17.6 6.6a7.6 7.6 0 0 1 0 10.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    muted: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L12 18.5v-13L7.6 9.5z" fill="currentColor"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/></svg>',
  };
  const fmt = (t) => {
    if (!Number.isFinite(t) || t < 0) t = 0;
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  document.querySelectorAll('[data-vp]').forEach((root) => {
    const existing = root.querySelector('video');
    const title = root.dataset.vpTitle || 'Video';
    if (!existing) return;
    existing.classList.add('vp-video');
    existing.setAttribute('aria-label', title);
    existing.removeAttribute('controls');

    root.classList.add('vp');
    root.insertAdjacentHTML('beforeend', `
      <div class="vp-tint" aria-hidden="true"></div>
      <button class="vp-big" type="button" aria-label="Video abspielen">${ICONS.play}</button>
      <div class="vp-buffering" aria-hidden="true"></div>
      <div class="vp-controls">
        <button class="vp-btn vp-toggle" type="button" aria-label="Abspielen">${ICONS.play}</button>
        <span class="vp-time vp-current">0:00</span>
        <div class="vp-progress" role="slider" tabindex="0" aria-label="Position im Video" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <div class="vp-track"><div class="vp-buffered"></div><div class="vp-played"></div><div class="vp-thumb"></div></div>
        </div>
        <span class="vp-time vp-duration">0:00</span>
        <button class="vp-btn vp-mute" type="button" aria-label="Ton aus">${ICONS.volume}</button>
        <div class="vp-more">
          <button class="vp-btn vp-more-btn" type="button" aria-label="Weitere Optionen" aria-expanded="false">${ICONS.more}</button>
          <div class="vp-menu" hidden>
            <p class="vp-menu-title">Geschwindigkeit</p>
            <div class="vp-speeds">
              <button type="button" data-speed="0.75">0,75x</button>
              <button type="button" data-speed="1" class="is-active">1x</button>
              <button type="button" data-speed="1.25">1,25x</button>
              <button type="button" data-speed="1.5">1,5x</button>
              <button type="button" data-speed="2">2x</button>
            </div>
            <button type="button" class="vp-menu-full">${ICONS.full}<span>Vollbild</span></button>
          </div>
        </div>
      </div>`);

    const video = existing;
    const big = root.querySelector('.vp-big');
    const toggle = root.querySelector('.vp-toggle');
    const cur = root.querySelector('.vp-current');
    const dur = root.querySelector('.vp-duration');
    const prog = root.querySelector('.vp-progress');
    const played = root.querySelector('.vp-played');
    const buffered = root.querySelector('.vp-buffered');
    const thumb = root.querySelector('.vp-thumb');
    const mute = root.querySelector('.vp-mute');
    const moreBtn = root.querySelector('.vp-more-btn');
    const menu = root.querySelector('.vp-menu');
    let started = false;
    let hideTimer = 0;
    let dragging = false;

    const setPlayingUi = () => {
      const playing = !video.paused && !video.ended;
      root.classList.toggle('is-playing', playing);
      toggle.innerHTML = playing ? ICONS.pause : ICONS.play;
      toggle.setAttribute('aria-label', playing ? 'Pause' : 'Abspielen');
    };
    const showControls = () => {
      root.classList.add('show-controls');
      window.clearTimeout(hideTimer);
      if (!video.paused && menu.hidden) {
        hideTimer = window.setTimeout(() => root.classList.remove('show-controls'), 2600);
      }
    };
    const play = () => {
      started = true;
      root.classList.add('is-started');
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
    };
    const togglePlay = () => (video.paused ? play() : video.pause());
    const seekTo = (clientX) => {
      const r = prog.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      if (Number.isFinite(video.duration)) video.currentTime = ratio * video.duration;
    };
    const updateProgress = () => {
      const d = video.duration || 0;
      const ratio = d ? video.currentTime / d : 0;
      played.style.width = `${ratio * 100}%`;
      thumb.style.left = `${ratio * 100}%`;
      cur.textContent = fmt(video.currentTime);
      prog.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
      if (d && video.buffered.length) {
        const end = video.buffered.end(video.buffered.length - 1);
        buffered.style.width = `${Math.min(100, (end / d) * 100)}%`;
      }
    };

    video.addEventListener('loadedmetadata', () => { dur.textContent = fmt(video.duration); updateProgress(); });
    video.addEventListener('durationchange', () => { dur.textContent = fmt(video.duration); });
    video.addEventListener('timeupdate', updateProgress);
    video.addEventListener('progress', updateProgress);
    video.addEventListener('play', () => { setPlayingUi(); showControls(); });
    video.addEventListener('pause', () => { setPlayingUi(); root.classList.add('show-controls'); });
    video.addEventListener('ended', () => { setPlayingUi(); root.classList.add('show-controls'); root.classList.add('is-ended'); });
    video.addEventListener('playing', () => root.classList.remove('is-buffering', 'is-ended'));
    video.addEventListener('waiting', () => root.classList.add('is-buffering'));
    video.addEventListener('canplay', () => root.classList.remove('is-buffering'));

    big.addEventListener('click', play);
    toggle.addEventListener('click', togglePlay);
    video.addEventListener('click', () => { if (started) togglePlay(); });

    mute.addEventListener('click', () => {
      video.muted = !video.muted;
      mute.innerHTML = video.muted ? ICONS.muted : ICONS.volume;
      mute.setAttribute('aria-label', video.muted ? 'Ton an' : 'Ton aus');
    });

    prog.addEventListener('pointerdown', (e) => {
      dragging = true;
      prog.setPointerCapture(e.pointerId);
      seekTo(e.clientX);
    });
    prog.addEventListener('pointermove', (e) => { if (dragging) seekTo(e.clientX); });
    const endDrag = () => { dragging = false; };
    prog.addEventListener('pointerup', endDrag);
    prog.addEventListener('pointercancel', endDrag);
    prog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { video.currentTime = Math.min(video.duration || 0, video.currentTime + 5); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { video.currentTime = Math.max(0, video.currentTime - 5); e.preventDefault(); }
    });

    const setMenu = (open) => {
      menu.hidden = !open;
      moreBtn.setAttribute('aria-expanded', String(open));
    };
    moreBtn.addEventListener('click', (e) => { e.stopPropagation(); setMenu(menu.hidden); });
    document.addEventListener('click', (e) => { if (!menu.hidden && !root.querySelector('.vp-more').contains(e.target)) setMenu(false); });
    menu.querySelectorAll('[data-speed]').forEach((b) => b.addEventListener('click', () => {
      video.playbackRate = Number(b.dataset.speed);
      menu.querySelectorAll('[data-speed]').forEach((x) => x.classList.toggle('is-active', x === b));
    }));
    const goFull = () => {
      const el = root;
      if (document.fullscreenElement) { document.exitFullscreen?.(); return; }
      if (el.requestFullscreen) el.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      setMenu(false);
    };
    menu.querySelector('.vp-menu-full').addEventListener('click', goFull);

    root.addEventListener('pointermove', showControls);
    root.addEventListener('pointerleave', () => { if (!video.paused) root.classList.remove('show-controls'); });
    root.addEventListener('keydown', (e) => {
      if (e.target.closest('.vp-progress') && ['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      if (e.key === ' ' || e.key.toLowerCase() === 'k') { e.preventDefault(); togglePlay(); }
      else if (e.key === 'ArrowRight') { video.currentTime = Math.min(video.duration || 0, video.currentTime + 10); }
      else if (e.key === 'ArrowLeft') { video.currentTime = Math.max(0, video.currentTime - 10); }
      else if (e.key.toLowerCase() === 'm') mute.click();
      else if (e.key.toLowerCase() === 'f') goFull();
    });
    root.tabIndex = 0;

    // Schneller Start: Datei erst beim ersten Hover/Touch vollstaendig vorladen.
    const warm = () => { if (video.preload !== 'auto') video.preload = 'auto'; };
    root.addEventListener('pointerenter', warm, { once: true });
    root.addEventListener('touchstart', warm, { once: true, passive: true });
  });
};
initVideoPlayers();


// LC location pill
const initLocationPill = () => {
  const pill = document.getElementById('lc-location');
  if (!pill) return;
  fetch('https://ipapi.co/json/')
    .then(r => r.json())
    .then(data => {
      if (data.city) {
        pill.textContent = `${data.city}, ${data.country_name}`;
      }
    })
    .catch(() => {});
};
initLocationPill();

// LC header shrink on scroll
const lcHeader = document.querySelector('.lc-header');
if (lcHeader) {
  const onLcScroll = () => {
    lcHeader.classList.toggle('lc-header--scrolled', window.scrollY > 60);
  };
  window.addEventListener('scroll', onLcScroll, { passive: true });
  onLcScroll();
}

// Auf Mobil werden die Haupt-Kontakt-CTAs zu direkten WhatsApp-Buttons,
// da mobile Nutzer eher per WhatsApp schreiben als das Formular auszufuellen.
// Auf Desktop bleiben die Buttons unveraendert (Link zur Anfrage-Seite).
const initMobileWhatsappCtas = () => {
  const links = Array.from(document.querySelectorAll('[data-wa-cta]'));
  if (!links.length) return;

  const WHATSAPP_NUMBER = '4915229274863';
  const WHATSAPP_MESSAGE = getLocale() === 'en'
    ? "Hi, I'm interested in online marketing for my business. Please send me more info."
    : 'Hallo, ich interessiere mich für Online-Marketing für mein Unternehmen, schickt mir bitte mehr Infos.';
  const WHATSAPP_HREF = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;
  const WHATSAPP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:18px;height:18px;margin-right:8px;flex:0 0 auto;fill:currentColor;"><path d="M12.04 2c-5.52 0-10 4.48-10 10 0 1.77.46 3.5 1.34 5.02L2 22l5.13-1.34A9.96 9.96 0 0 0 12.04 22c5.52 0 10-4.48 10-10s-4.48-10-10-10Zm0 18.15c-1.6 0-3.16-.43-4.52-1.24l-.32-.19-3.05.8.81-2.97-.21-.31A8.15 8.15 0 0 1 3.85 12c0-4.52 3.67-8.19 8.19-8.19S20.23 7.48 20.23 12s-3.67 8.15-8.19 8.15Zm4.48-6.12c-.25-.12-1.45-.72-1.67-.8-.22-.08-.39-.12-.55.12-.16.25-.63.8-.77.96-.14.16-.28.18-.53.06-.25-.12-1.04-.38-1.99-1.22-.73-.65-1.23-1.46-1.37-1.71-.14-.25-.02-.38.11-.51.11-.11.25-.28.37-.42.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.55-1.32-.75-1.8-.2-.48-.4-.42-.55-.42-.14 0-.31-.02-.47-.02s-.43.06-.66.31c-.22.25-.86.84-.86 2.05s.88 2.38 1 2.54c.12.16 1.73 2.64 4.2 3.7.59.25 1.04.4 1.4.52.59.19 1.12.16 1.54.1.47-.07 1.45-.59 1.65-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.47-.28Z"/></svg>';

  // Auf WhatsApp "bucht" man kein Erstgespräch, daher bekommen die Buttons
  // auf Mobil eine passendere Formulierung statt der Desktop-Texte.
  const MOBILE_TEXT_OVERRIDES = {
    'Kostenloses Erstgespräch buchen': 'Kostenlos in Kontakt treten',
    'Jetzt kostenloses Erstgespräch buchen': 'Jetzt kostenlos in Kontakt treten',
    'Jetzt kostenlosen Call buchen': 'Jetzt kostenlos in Kontakt treten',
    'Book a free intro call': 'Get in touch for free',
    'Book your free intro call now': 'Get in touch for free now',
    'Book your free call now': 'Get in touch for free now',
    'Free intro call': 'Get in touch for free',
  };

  const state = links.map((link) => ({
    link,
    originalHref: link.getAttribute('href'),
    originalHtml: link.innerHTML,
    originalTarget: link.getAttribute('target'),
    originalRel: link.getAttribute('rel'),
    originalText: link.textContent.trim(),
  }));

  const mq = window.matchMedia('(max-width: 780px)');

  const apply = (isMobile) => {
    state.forEach(({ link, originalHref, originalHtml, originalTarget, originalRel, originalText }) => {
      if (isMobile) {
        const mobileText = MOBILE_TEXT_OVERRIDES[originalText] || originalText;
        link.setAttribute('href', WHATSAPP_HREF);
        link.setAttribute('target', '_blank');
        link.setAttribute('rel', 'noopener');
        link.classList.add('btn-whatsapp');
        link.innerHTML = WHATSAPP_ICON + mobileText;
      } else {
        link.setAttribute('href', originalHref);
        if (originalTarget) link.setAttribute('target', originalTarget); else link.removeAttribute('target');
        if (originalRel) link.setAttribute('rel', originalRel); else link.removeAttribute('rel');
        link.classList.remove('btn-whatsapp');
        link.innerHTML = originalHtml;
      }
    });
  };

  apply(mq.matches);
  mq.addEventListener('change', (e) => apply(e.matches));
};
initMobileWhatsappCtas();

// Startseiten-Popup fuer die kostenlose Videoanalyse. Das Bild wird erst kurz
// vor der Einblendung geladen, damit es den initialen Seitenaufbau nicht bremst.
const initMarketingAnalysisPopup = () => {
  const popup = document.querySelector('[data-marketing-popup]');
  if (!popup) return;

  const sessionKey = 'impressrank-marketing-popup-shown';
  try {
    if (window.sessionStorage.getItem(sessionKey) === 'true') return;
  } catch (_) {
    // Das Popup funktioniert auch, wenn der Browser Session Storage blockiert.
  }

  const dialog = popup.querySelector('.marketing-popup__dialog');
  const image = popup.querySelector('[data-marketing-popup-image]');
  const closeButtons = popup.querySelectorAll('[data-marketing-popup-close]');
  const focusable = Array.from(popup.querySelectorAll('button, a[href]'));
  let previouslyFocused = null;
  let hideTimer = null;

  const loadImage = () => {
    if (image?.dataset.src && !image.getAttribute('src')) {
      image.setAttribute('src', image.dataset.src);
    }
  };

  const openPopup = () => {
    try {
      window.sessionStorage.setItem(sessionKey, 'true');
    } catch (_) {}
    loadImage();
    previouslyFocused = document.activeElement;
    popup.hidden = false;
    document.body.classList.add('marketing-popup-open');
    requestAnimationFrame(() => {
      popup.classList.add('is-visible');
      dialog?.focus({ preventScroll: true });
    });
  };

  const closePopup = () => {
    if (popup.hidden) return;
    popup.classList.remove('is-visible');
    document.body.classList.remove('marketing-popup-open');
    window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(() => {
      popup.hidden = true;
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus({ preventScroll: true });
    }, 250);
  };

  closeButtons.forEach((button) => button.addEventListener('click', closePopup));

  // Verhindert, dass ein bereits gezeigtes Popup beim Zurücknavigieren aus
  // dem Browser-Cache erneut offen wiederhergestellt wird.
  window.addEventListener('pagehide', () => {
    popup.classList.remove('is-visible');
    popup.hidden = true;
    document.body.classList.remove('marketing-popup-open');
  });

  popup.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePopup();
      return;
    }

    if (event.key !== 'Tab' || focusable.length < 2) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.setTimeout(loadImage, 3000);
  window.setTimeout(openPopup, 5000);
};
initMarketingAnalysisPopup();

// Bewertungen: Pfeile unter der seitlich scrollbaren Reihe (ab Tablet, siehe styles.css).
// Pfeile erscheinen nur, wenn wirklich mehr Karten da sind, als ins Bild passen.
const initTestimonialRows = () => {
  document.querySelectorAll('[data-testi-row]').forEach((row) => {
    const nav = row.closest('section')?.querySelector('[data-testi-nav]');
    if (!nav) return;
    const prev = nav.querySelector('[data-testi-prev]');
    const next = nav.querySelector('[data-testi-next]');
    const step = () => {
      const item = row.firstElementChild;
      return item ? item.getBoundingClientRect().width + 22 : row.clientWidth * 0.8;
    };
    const update = () => {
      const max = row.scrollWidth - row.clientWidth;
      nav.hidden = max < 4;
      prev.disabled = row.scrollLeft <= 2;
      next.disabled = row.scrollLeft >= max - 2;
    };
    prev.addEventListener('click', () => row.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => row.scrollBy({ left: step(), behavior: 'smooth' }));
    row.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    window.addEventListener('resize', update);
    update();
  });
};
initTestimonialRows();
