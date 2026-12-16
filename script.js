// AgilizaRI · interações da página (a cena 3D do topo fica em city.js)

// WhatsApp da empresa: DDI + DDD + número, só dígitos
const WHATSAPP = '5551999999999';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = window.matchMedia('(hover: hover)').matches;

document.getElementById('year').textContent = new Date().getFullYear();

// ---------- nav ----------
const nav = document.getElementById('nav');
const navLinks = document.getElementById('navLinks');
const navToggle = document.getElementById('navToggle');

const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

navToggle.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', open);
});
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    navLinks.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
}));

// ---------- reveal ao rolar ----------
const revealEls = document.querySelectorAll('.reveal');
if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('in'));
} else {
    const io = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (!e.isIntersecting) return;
            e.target.classList.add('in');
            io.unobserve(e.target);
        });
    }, { threshold: .18, rootMargin: '0px 0px -40px 0px' });

    // cards da mesma linha entram em cascata
    document.querySelectorAll('.services-grid .card').forEach((c, i) => {
        c.style.transitionDelay = `${(i % 3) * 90}ms`;
    });
    revealEls.forEach(el => io.observe(el));
}

// ---------- tilt 3D ----------
function tilt(el, target, max) {
    el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        target.style.setProperty('--ry', `${(x - .5) * max * 2}deg`);
        target.style.setProperty('--rx', `${(.5 - y) * max * 2}deg`);
        target.style.setProperty('--mx', `${x * 100}%`);
        target.style.setProperty('--my', `${y * 100}%`);
    });
    el.addEventListener('pointerleave', () => {
        target.style.setProperty('--rx', '0deg');
        target.style.setProperty('--ry', '0deg');
    });
}

if (canHover && !reduceMotion) {
    document.querySelectorAll('.tilt').forEach(card => {
        tilt(card, card, 9);
        // o delay da cascata não pode atrasar o tilt
        card.addEventListener('transitionend', () => { card.style.transitionDelay = ''; }, { once: true });
    });
    const about = document.getElementById('aboutVisual');
    tilt(about, about, 7); // .about-frame herda --rx/--ry
}

// ---------- carrossel 3D de depoimentos ----------
const ring = document.getElementById('ring');
const quotes = [...ring.children];
const dotsBox = document.getElementById('dots');
const step = 360 / quotes.length;
let current = 0;
let timer;

function radius() {
    // distância de cada card ao centro do anel, proporcional à largura do card
    return Math.round(ring.offsetWidth / 2 / Math.tan(Math.PI / quotes.length)) + 40;
}

function layout() {
    const r = radius();
    quotes.forEach((q, i) => { q.style.transform = `rotateY(${i * step}deg) translateZ(${r}px)`; });
    ring.style.transform = `translateZ(${-r}px) rotateY(${-current * step}deg)`;
}

function go(i) {
    current = i;
    const active = ((i % quotes.length) + quotes.length) % quotes.length;
    quotes.forEach((q, n) => q.classList.toggle('active', n === active));
    [...dotsBox.children].forEach((d, n) => d.classList.toggle('active', n === active));
    layout();
}

quotes.forEach((_, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', `Depoimento ${i + 1}`);
    b.addEventListener('click', () => {
        const active = ((current % quotes.length) + quotes.length) % quotes.length;
        go(current + (i - active));
        restart();
    });
    dotsBox.appendChild(b);
});

document.getElementById('prev').addEventListener('click', () => { go(current - 1); restart(); });
document.getElementById('next').addEventListener('click', () => { go(current + 1); restart(); });

function restart() {
    clearInterval(timer);
    if (!reduceMotion) timer = setInterval(() => go(current + 1), 6500);
}

// arrastar no celular
let startX = null;
ring.addEventListener('pointerdown', e => { startX = e.clientX; });
window.addEventListener('pointerup', e => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 40) { go(current + (dx < 0 ? 1 : -1)); restart(); }
    startX = null;
});

window.addEventListener('resize', layout);
go(0);
restart();

// ---------- formulário → WhatsApp ----------
const form = document.getElementById('leadForm');
const msg = document.getElementById('formMsg');

form.addEventListener('submit', e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const nome = form.elements.nome;
    const tel = form.elements.telefone;
    const digits = data.telefone.replace(/\D/g, '');

    nome.classList.toggle('error', !data.nome.trim());
    tel.classList.toggle('error', digits.length < 10);

    if (!data.nome.trim() || digits.length < 10) {
        msg.textContent = 'Preencha nome e um telefone com DDD.';
        return;
    }
    msg.textContent = '';

    const texto = [
        `Olá! Quero agendar um atendimento com a AgilizaRI.`,
        `Nome: ${data.nome.trim()}`,
        `Telefone: ${data.telefone.trim()}`,
        `Serviço: ${data.servico}`,
        data.mensagem.trim() ? `Situação: ${data.mensagem.trim()}` : ''
    ].filter(Boolean).join('\n');

    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
});

// máscara simples de telefone
form.elements.telefone.addEventListener('input', e => {
    const d = e.target.value.replace(/\D/g, '').slice(0, 11);
    let v = d;
    if (d.length > 2) v = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) v = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
    e.target.value = v;
});
