// CampusOS only. Source content lives in the current session, never in demo storage.
const campusBook = (() => {
  const sections = [
    [
      'Overview',
      'overview',
      'book-open',
      'Selling points and buyer priorities',
    ],
    [
      'Pitchbook',
      'playbook',
      'presentation',
      'Elevator pitch, scripts and comparison',
    ],
    ['Q&A', 'database', 'messages-square', 'Objections and closing responses'],
  ]
  const direct = location.origin === new URL(campusFeed.url).origin
  const endpoint = window.revenuePlaybook
  const live = direct || !!endpoint
  const interval = 5 * 60 * 1000
  let timer
  let data, section, lang, question, category, search, checked, issue, pending
  const host = () => $('campusBook')
  const tr = (item, key) => item[key + '_' + lang] ?? item[key + '_en']
  // Escape first. Only add known formatting, never HTML from a sales page.
  const rich = (value) =>
    esc(value)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(
        /\[((?:ACTING CUE|PAUSE)[^\]]*)\]/g,
        '<span class="bookCue">[$1]</span>',
      )
  const line = (item, key) => rich(tr(item, key))
  const sourceLink = (i, label, cls = 'button') =>
    `<a class="${cls}" href="${campusFeed.url}#${sections[i][1]}" target="_blank" rel="noopener noreferrer">${label}${svg('external-link', 16)}</a>`

  function reset() {
    clearTimeout(timer)
    pending?.abort()
    pending = data = null
    lang = 'en'
    section = question = checked = 0
    category = search = issue = ''
  }
  function open() {
    if (live && !data) {
      host().innerHTML =
        '<section class="box"><p role="status" id="bookStatus">Loading sales guide…</p></section>'
    } else render()
    if (live) refresh()
  }
  async function refresh(file) {
    if (pending || !host() || (!live && !file)) return
    clearTimeout(timer)
    const request = new AbortController()
    pending = request
    issue = ''
    status()
    try {
      let next
      if (file) {
        if (file.size > campusFeed.limit) throw new Error('File too large')
        next = campusFeed.parse(await file.text())
      } else {
        const signal = AbortSignal.any([
          request.signal,
          AbortSignal.timeout(15000),
        ])
        if (direct) next = await campusFeed.load(signal)
        else {
          const url = new URL(endpoint, location.origin)
          if (url.origin !== location.origin)
            throw new Error('Expected local endpoint')
          const res = await fetch(url, {
            cache: 'no-store',
            signal,
            redirect: 'error',
          })
          if (!res.ok) throw new Error('Playbook unavailable')
          next = campusFeed.validate(await res.json())
        }
      }
      if (pending !== request) return
      const changed = !data || JSON.stringify(next) !== JSON.stringify(data)
      checked = Date.now()
      data = next
      if (category && !data.categories.some((c) => String(c.id) === category))
        category = ''
      if (changed) render()
    } catch {
      if (pending !== request) return
      issue = file
        ? 'Select a saved CampusOS sales page with the original data.'
        : 'Could not refresh the sales guide.' +
          (data ? ' Showing the last successful copy.' : '')
    } finally {
      if (pending === request) {
        pending = null
        if (issue && !data) render()
        status()
        if (live && host()) timer = setTimeout(check, interval)
      }
    }
  }
  function status() {
    const el = $('bookStatus')
    if (!el) return
    const stamp =
      checked &&
      new Date(checked).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    el.textContent =
      issue ||
      (pending
        ? 'Loading sales guide…'
        : !live
          ? data
            ? 'Local copy · cleared at sign-out'
            : 'Private reading in this tab'
          : data
            ? 'Checked at ' + stamp
            : 'Connect to the sales guide')
    el.classList.toggle('danger', !!issue)
    if ($('bookRefresh')) $('bookRefresh').disabled = !!pending
  }
  function render() {
    if (!host()) return
    const tools = live
      ? `<button id="bookRefresh" onclick="campusBook.refresh()">${svg('refresh-cw', 15)}Refresh</button>`
      : `<input id="bookFile" type="file" hidden accept=".html,.htm,text/html" onchange="campusBook.refresh(this.files[0]);this.value=''">
       ${action('file-up', data ? 'Replace local copy' : 'Open saved HTML', "$('bookFile').click()")}`
    const language = `<select aria-label="Playbook language" onchange="campusBook.language(this.value)"><option value="en">English</option><option value="hi" ${lang === 'hi' ? 'selected' : ''}>Hinglish</option></select>`
    const navigation = `<div class="bookTabs" role="group" aria-label="Playbook sections">
      ${[...sections, ['Plans & scripts']]
        .map(
          ([name], i) =>
            `<button aria-pressed="${section === i}" onclick="campusBook.tab(${i})">${name}</button>`,
        )
        .join('')}</div>`
    host().innerHTML = `<div class="box bookBar">
      <div class="row">${data ? navigation : '<h2>CampusOS sales guide</h2>'}
      <div class="row push bookTools">${data && section !== 3 ? language : ''}${tools}</div></div>
      <div class="row bookNote"><small role="status" id="bookStatus"></small>
      ${data && section !== 3 ? sourceLink(section, 'View source', 'bookSource push') : ''}</div>
      ${data ? '' : fallback()}</div>
      <div id="bookContent">${!data || section === 3 ? planScripts() : [overview, pitch, questions][section]()}</div>`
    status()
  }
  function fallback() {
    return `${!live ? '<p>Open a section on AIVI, or save the sales page as HTML and open it here to practise. Your file stays in this tab.</p>' : ''}
      <div class="bookLinks">${sections
        .map(([name, , glyph, description], i) =>
          sourceLink(
            i,
            svg(glyph, 20) +
              `<span><strong>${name}</strong><small>${description}</small></span>`,
            'bookLink',
          ),
        )
        .join('')}</div>`
  }
  function answer(q) {
    return `<div class="bookAnswer"><h3>Simple explanation</h3><p>${line(q, 'l')}</p>
      <h3>Closing response</h3><p>${line(q, 'r')}</p>
      ${action('copy', 'Copy response', 'copyText(this.previousElementSibling.innerText)')}</div>`
  }
  function daily() {
    const index =
      (Math.floor(Date.parse(today()) / 86400000) + question) % data.qas.length
    const q = data.qas[index]
    return `<div class="row"><small>${question ? 'Practice question' : 'Question of the day'} · ${esc(q.qnum)} · ${esc(q.lbl)}</small>
      ${action('arrow-right', 'Next question', 'campusBook.next()', 'push')}</div>
      <h2>${line(q, 'q')}</h2><details><summary>Reveal answer</summary>${answer(q)}</details>`
  }
  function overview() {
    const pillars = data.pillars
      .map(
        (p, i) =>
          `<details><summary><span class="bookIndex">${String(i + 1).padStart(2, '0')}</span>${line(p, 'title')}</summary><p>${line(p, 'desc')}</p></details>`,
      )
      .join('')
    const buyers = data.personas
      .map(
        (p) =>
          `<details><summary>${line(p, 'persona')}</summary><p>${line(p, 'fear')}</p><blockquote>${line(p, 'quote')}</blockquote></details>`,
      )
      .join('')
    return `<section class="box bookDaily" id="bookDaily">${daily()}</section>
      <div class="bookGrid">${panel('Selling points', pillars)}${panel('Know your buyer', buyers)}</div>`
  }
  function pitch() {
    const elevator = ['problem', 'solution']
      .map(
        (key, i) =>
          `<div><h3>${i ? 'Solution' : 'Problem'}</h3><p>${line(data.elevator, key)}</p></div>`,
      )
      .join('')
    const scripts = data.scripts
      .map((s, i) => {
        const meta = Object.entries(tr(s, 'meta') || {})
          .map(([key, value]) => `<p><b>${esc(key)}</b> · ${rich(value)}</p>`)
          .join('')
        const acts = s.acts
          .map((a) => {
            const paras = tr(a, 'paras')
            return `<h3>${line(a, 'title')}</h3>${(Array.isArray(paras) ? paras : a.paras_en).map((p) => '<p>' + rich(p) + '</p>').join('')}`
          })
          .join('')
        return `<details><summary><span class="bookIndex">${i + 1}</span>${line(s, 'title')}</summary>${meta}${acts}</details>`
      })
      .join('')
    const card = data.battlecard
    const headers =
      lang === 'hi' && Array.isArray(card.headers_hi)
        ? card.headers_hi
        : card.headers_en
    const rows = card.rows
      .map(
        (row) =>
          '<tr>' +
          row
            .map((cell) => {
              const [en, hi] = cell.split(' | ')
              return '<td>' + rich(lang === 'hi' && hi ? hi : en) + '</td>'
            })
            .join('') +
          '</tr>',
      )
      .join('')
    return (
      panel('30-second pitch', `<div class="bookGrid">${elevator}</div>`) +
      panel('Pitch & acting scripts', scripts) +
      panel(
        'Side-by-side comparison',
        `<div class="bookTable" tabindex="0"><table><thead><tr>${headers.map((h) => '<th>' + esc(h) + '</th>').join('')}</tr></thead><tbody>${rows}</tbody></table></div>`,
      )
    )
  }
  function questions() {
    const options = data.categories
      .map(
        (c) =>
          `<option value="${c.id}" ${String(c.id) === category ? 'selected' : ''}>${esc(tr(c, 'short'))}</option>`,
      )
      .join('')
    return `<section class="box">
      <div class="bookFilters"><input type="search" aria-label="Search Q&A" placeholder="Search questions and answers" value="${esc(search)}" oninput="campusBook.filter()">
      <select aria-label="Question category" onchange="campusBook.filter()"><option value="">All categories</option>${options}</select></div>
      <div id="bookResults">${results()}</div></section>`
  }
  function results() {
    const term = search.trim().toLowerCase()
    const items = data.qas.filter(
      (q) =>
        (!category || String(q.catIndex) === category) &&
        (!term ||
          [q.qnum, q.lbl, q.q_en, q.q_hi, q.l_en, q.l_hi, q.r_en, q.r_hi]
            .join(' ')
            .toLowerCase()
            .includes(term)),
    )
    return (
      `<p role="status">${items.length} of ${data.qas.length} questions</p>` +
      (items
        .map(
          (q) =>
            `<details><summary><span class="bookIndex">${esc(q.qnum)}</span>${line(q, 'q')}</summary>${answer(q)}</details>`,
        )
        .join('') || empty('No matches. Try a different keyword or category.'))
    )
  }
  function filter() {
    search = document.querySelector('.bookFilters input').value
    category = document.querySelector('.bookFilters select').value
    $('bookResults').innerHTML = results()
  }
  function tab(i) {
    section = i
    render()
    rise($('bookContent').firstElementChild)
    host()
      .querySelector('.bookTabs [aria-pressed=true]')
      .focus({ preventScroll: true })
  }
  function language(value) {
    const expanded = [...host().querySelectorAll('details')].map(
      (el) => el.open,
    )
    lang = value
    render()
    host()
      .querySelectorAll('details')
      .forEach((el, i) => {
        el.open = expanded[i]
      })
    host().querySelector('select').focus({ preventScroll: true })
  }
  function next() {
    question++
    $('bookDaily').innerHTML = daily()
    rise($('bookDaily').querySelector('h2'))
    $('bookDaily').querySelector('button').focus({ preventScroll: true })
  }
  function check() {
    if (host() && !document.hidden && Date.now() - checked >= interval)
      refresh()
  }
  if (live) document.addEventListener('visibilitychange', check)
  return { reset, open, refresh, tab, language, next, filter }
})()
