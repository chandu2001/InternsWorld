(function() {
	// Show loader during initial load
	const loader = document.getElementById('app-loader');
	if (loader) loader.classList.add('active');
	window.addEventListener('load', () => { if (loader) loader.classList.remove('active'); });
	const navToggle = document.querySelector('.nav-toggle');
	const nav = document.querySelector('#primary-nav');
	if (navToggle && nav) {
		navToggle.addEventListener('click', () => {
			const expanded = navToggle.getAttribute('aria-expanded') === 'true';
			navToggle.setAttribute('aria-expanded', String(!expanded));
			nav.classList.toggle('open');
		});
	}

	// Animated counters for metrics
	function animateCounter(el) {
		const target = Number(el.getAttribute('data-target')) || 0;
		const durationMs = 1200;
		if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			el.textContent = target.toLocaleString();
			return;
		}
		const start = performance.now();
		function tick(now) {
			const progress = Math.min((now - start) / durationMs, 1);
			const value = Math.floor(progress * target);
			el.textContent = value.toLocaleString();
			if (progress < 1) requestAnimationFrame(tick);
		}
		requestAnimationFrame(tick);
	}

	const counters = document.querySelectorAll('.stat-number');
	let countersAnimated = false;
	function onIntersect(entries, observer) {
		entries.forEach(entry => {
			if (!countersAnimated && entry.isIntersecting) {
				counters.forEach(animateCounter);
				countersAnimated = true;
				observer.disconnect();
			}
		});
	}
	if (counters.length > 0 && 'IntersectionObserver' in window) {
		const io = new IntersectionObserver(onIntersect, { rootMargin: '0px 0px -20% 0px' });
		io.observe(document.querySelector('#metrics'));
	} else {
		counters.forEach(animateCounter);
	}

	// Footer year
	const yearEl = document.getElementById('year');
	if (yearEl) yearEl.textContent = new Date().getFullYear();

	// Message modal logic with focus trap and Netlify submit fallback
	const fab = document.querySelector('.message-fab');
	const modal = document.getElementById('message-modal');
	if (fab && modal) {
		const closeEls = modal.querySelectorAll('[data-close]');
		const dialog = modal.querySelector('.modal-dialog');
		const form = modal.querySelector('form');
		let lastFocused = null;

		function openModal() {
			lastFocused = document.activeElement;
			modal.setAttribute('aria-hidden', 'false');
			fab.setAttribute('aria-expanded', 'true');
			setTimeout(() => {
				const first = dialog.querySelector('input, textarea, button');
				if (first) first.focus();
			}, 0);
		}
		function closeModal() {
			modal.setAttribute('aria-hidden', 'true');
			fab.setAttribute('aria-expanded', 'false');
			if (lastFocused) lastFocused.focus();
		}

		fab.addEventListener('click', openModal);
		closeEls.forEach(el => el.addEventListener('click', closeModal));
		modal.addEventListener('keydown', (e) => {
			if (e.key === 'Escape') closeModal();
			if (e.key === 'Tab') {
				const focusables = dialog.querySelectorAll('a, button, input, textarea, [tabindex]:not([tabindex="-1"])');
				const list = Array.from(focusables);
				const first = list[0];
				const last = list[list.length - 1];
				if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
				else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
			}
		});
		modal.addEventListener('click', (e) => { if (e.target.classList.contains('modal')) closeModal(); });

		if (form && window.fetch) {
			form.addEventListener('submit', async (e) => {
				e.preventDefault();
				const status = form.querySelector('.form-status');
				const submitBtn = form.querySelector('[data-submit]');
				submitBtn.disabled = true;
				status.textContent = 'Sending…';
				try {
					const data = new FormData(form);
					const resp = await fetch('/', { method: 'POST', body: data });
					if (!resp.ok) throw new Error('Network error');
					status.textContent = 'Thanks! We received your message.';
					form.reset();
					setTimeout(closeModal, 900);
				} catch (err) {
					status.textContent = 'Could not send. Please try again later.';
				} finally {
					submitBtn.disabled = false;
				}
			});
		}
	}

	// Chat widget logic
	(function initChat() {
		const fab = document.querySelector('.chat-fab');
		const panel = document.getElementById('chat-panel');
		const messages = panel ? panel.querySelector('.chat-messages') : null;
		const inputForm = panel ? panel.querySelector('.chat-input') : null;
		const input = inputForm ? inputForm.querySelector('input[name="message"]') : null;
		const closeBtn = panel ? panel.querySelector('.chat-close') : null;
		const transcriptForm = document.querySelector('form[name="chat-transcript"]');
		if (!fab || !panel || !messages || !inputForm || !input || !closeBtn) return;

		function setOpen(open) {
			panel.setAttribute('aria-hidden', open ? 'false' : 'true');
			fab.setAttribute('aria-expanded', String(open));
			if (open) setTimeout(() => input.focus(), 0);
		}
		fab.addEventListener('click', () => setOpen(panel.getAttribute('aria-hidden') !== 'false'));
		closeBtn.addEventListener('click', () => setOpen(false));

		function addMsg(text, who) {
			const div = document.createElement('div');
			div.className = `msg ${who}`;
			div.textContent = text;
			messages.appendChild(div);
			messages.scrollTop = messages.scrollHeight;
		}

		const state = {
			step: 0,
			name: '',
			email: '',
			need: '',
			company: ''
		};

		function botSay(text) { addMsg(text, 'bot'); }
		function userSay(text) { addMsg(text, 'user'); }

		function nextPrompt() {
			switch (state.step) {
				case 0: botSay('Hi! I\'m here to help. What\'s your name?'); break;
				case 1: botSay('Nice to meet you. What\'s your email?'); break;
				case 2: botSay('Great. Briefly, what do you need help with today?'); break;
				case 3: botSay('Optional: your company or school?'); break;
				default:
					botSay('Thanks! I can submit this to our team now. Type "send" to submit, or "restart" to begin again.');
			}
		}

		function handleUser(text) {
			if (!text) return;
			userSay(text);
			if (state.step === 0) { state.name = text; state.step = 1; }
			else if (state.step === 1) { state.email = text; state.step = 2; }
			else if (state.step === 2) { state.need = text; state.step = 3; }
			else if (state.step === 3) { state.company = text; state.step = 4; }
			else {
				const lower = text.toLowerCase();
				if (lower === 'restart') { state.step = 0; state.name = state.email = state.need = state.company = ''; botSay('Restarted.'); }
				else if (lower === 'send') { submitTranscript(); return; }
				else { botSay('Type "send" to submit or "restart" to start over.'); return; }
			}
			nextPrompt();
		}

		function submitTranscript() {
			const transcript = `Name: ${state.name}\nEmail: ${state.email}\nNeed: ${state.need}\nCompany: ${state.company}`;
			if (transcriptForm) {
				const t = transcriptForm.querySelector('textarea[name="transcript"]');
				const e = transcriptForm.querySelector('input[name="email"]');
				if (t) t.value = transcript;
				if (e) e.value = state.email;
				if (window.fetch) {
					const data = new FormData(transcriptForm);
					fetch('/', { method: 'POST', body: data })
						.then(() => botSay('Sent! Our team will email you shortly.'))
						.catch(() => botSay('Could not send right now. Please email us via the Contact page.'));
				}
			}
		}

		inputForm.addEventListener('submit', (e) => {
			e.preventDefault();
			const text = input.value.trim();
			input.value = '';
			handleUser(text);
		});

		nextPrompt();
		setOpen(false);
	})();

	// Basic client-side validation for login/signup
	function attachFormValidation(formId, rules) {
		const form = document.getElementById(formId);
		if (!form) return;
		form.addEventListener('submit', (e) => {
			let valid = true;
			rules.forEach((rule) => {
				const el = form.querySelector(`[name="${rule.name}"]`);
				const errEl = rule.errId ? document.getElementById(rule.errId) : null;
				let msg = '';
				if (!el) return;
				const val = (el.value || '').trim();
				if (rule.required && !val) { msg = `${rule.label} is required.`; }
				else if (rule.type === 'email' && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) { msg = 'Enter a valid email.'; }
				else if (rule.min && val.length < rule.min) { msg = `${rule.label} must be at least ${rule.min} characters.`; }
				if (errEl) errEl.textContent = msg;
				if (msg) valid = false;
			});
			if (!valid) e.preventDefault();
		});
	}

	attachFormValidation('login-form', [
		{ name: 'email', label: 'Email', required: true, type: 'email', errId: 'login-email-err' },
		{ name: 'password', label: 'Password', required: true, min: 6, errId: 'login-pass-err' }
	]);

	attachFormValidation('signup-form', [
		{ name: 'name', label: 'Name', required: true, errId: 'signup-name-err' },
		{ name: 'email', label: 'Email', required: true, type: 'email', errId: 'signup-email-err' },
		{ name: 'password', label: 'Password', required: true, min: 6, errId: 'signup-pass-err' }
	]);

	// Mock search results for students page
	(function initSearch(){
		const form = document.getElementById('search-form');
		const results = document.getElementById('results');
		if (!form || !results) return;
		form.addEventListener('submit', (e) => {
			e.preventDefault();
			const q = (form.q.value||'').trim();
			const loc = (form.loc.value||'').trim();
			results.innerHTML = '';
			const items = [
				{ title: 'Frontend Intern', loc: 'Remote', type: 'Remote', dur: '3-6 months' },
				{ title: 'Data Analyst Intern', loc: 'Bengaluru', type: 'Onsite', dur: '0-3 months' }
			].filter(it => (!q || it.title.toLowerCase().includes(q.toLowerCase())) && (!loc || it.loc.toLowerCase().includes(loc.toLowerCase())));
			if (items.length === 0) { results.innerHTML = '<p>No results yet. Check back soon.</p>'; return; }
			items.forEach(it => {
				const card = document.createElement('div');
				card.className = 'card';
				card.innerHTML = `<h3>${it.title}</h3><p>${it.loc} • ${it.type} • ${it.dur}</p>`;
				results.appendChild(card);
			});
		});
	})();
})();


