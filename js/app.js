(function () {
  'use strict';

  let images = [];
  let tasks = [];

  function setupTabs() {
    document.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const panel = document.getElementById('tab-' + btn.dataset.tab);
        if (panel) panel.classList.add('active');
      });
    });
  }

  function loadTasks() {
    tasks = getTasks();
    renderTasks();
    renderPlanner();
  }

  function persist() {
    setTasks(tasks);
  }

  function setupUpload() {
    const fileInput = document.getElementById('fileInput');
    const cameraInput = document.getElementById('cameraInput');
    fileInput.addEventListener('change', (e) => handleFiles(e.target.files));
    cameraInput.addEventListener('change', (e) => handleFiles(e.target.files));
  }

  function handleFiles(fileList) {
    if (!fileList || fileList.length === 0) return;
    Array.from(fileList).forEach(f => {
      if (!f.type.startsWith('image/')) return;
      const url = URL.createObjectURL(f);
      images.push({ file: f, url: url });
    });
    renderPreviews();
    updateOcrButton();
  }

  function renderPreviews() {
    const area = document.getElementById('previewArea');
    area.innerHTML = '';
    images.forEach((im, idx) => {
      const img = document.createElement('img');
      img.src = im.url;
      img.alt = 'screenshot ' + (idx + 1);
      area.appendChild(img);
    });
    const clearBtn = document.getElementById('clearImagesBtn');
    clearBtn.disabled = images.length === 0;
  }

  function updateOcrButton() {
    document.getElementById('ocrBtn').disabled = images.length === 0;
  }

  function setupOCR() {
    document.getElementById('ocrBtn').addEventListener('click', runOCROnImages);
    document.getElementById('clearImagesBtn').addEventListener('click', () => {
      images.forEach(im => URL.revokeObjectURL(im.url));
      images = [];
      renderPreviews();
      updateOcrButton();
    });
  }

  async function runOCROnImages() {
    const status = document.getElementById('ocrStatus');
    const btn = document.getElementById('ocrBtn');
    btn.disabled = true;
    status.className = 'status';
    status.textContent = 'Avvio OCR...';

    if (!isTesseractAvailable()) {
      status.className = 'status error';
      status.textContent = 'OCR non disponibile: la libreria Tesseract.js non si è caricata. Controlla la connessione e ricarica la pagina.';
      btn.disabled = images.length === 0;
      return;
    }

    let combined = '';
    let failed = false;
    for (let i = 0; i < images.length; i++) {
      status.textContent = 'Elaborazione immagine ' + (i + 1) + ' di ' + images.length + '...';
      try {
        const text = await runOCR(images[i].file, (st, prog) => {
          const pct = Math.round((prog || 0) * 100);
          status.textContent = 'Immagine ' + (i + 1) + '/' + images.length + ': ' + (st || 'OCR') + ' ' + pct + '%';
        });
        combined += (combined ? '\n' : '') + text;
      } catch (e) {
        failed = true;
        status.className = 'status error';
        status.textContent = (e && e.message) ? e.message : 'OCR fallito.';
        break;
      }
    }

    if (!failed) {
      status.className = 'status ok';
      status.textContent = 'OCR completato.';
      const ta = document.getElementById('textArea');
      ta.value = (ta.value ? ta.value + '\n' : '') + combined.trim();
      document.querySelector('.tab[data-tab="testo"]').click();
    }
    btn.disabled = images.length === 0;
  }

  function setupText() {
    document.getElementById('toTasksBtn').addEventListener('click', () => {
      const ta = document.getElementById('textArea');
      const newTasks = parseTextToTasks(ta.value);
      if (newTasks.length === 0) {
        alert('Nessun testo da trasformare. Scrivi o correggi il testo prima.');
        return;
      }
      tasks = tasks.concat(newTasks);
      persist();
      renderTasks();
      renderPlanner();
      document.querySelector('.tab[data-tab="compiti"]').click();
    });
    document.getElementById('clearTextBtn').addEventListener('click', () => {
      document.getElementById('textArea').value = '';
    });
  }

  function renderTasks() {
    const list = document.getElementById('tasksList');
    list.innerHTML = '';
    if (tasks.length === 0) {
      list.innerHTML = '<p class="muted">Nessun compito. Carica uno screenshot o aggiungine uno manualmente.</p>';
      return;
    }
    tasks.forEach(t => {
      const card = document.createElement('div');
      card.className = 'task-card' + (t.done ? ' done' : '');
      card.innerHTML = `
        <div class="task-row">
          <input type="checkbox" class="checkbox" ${t.done ? 'checked' : ''} data-id="${t.id}" data-field="done">
          <input type="text" value="${escapeHtml(t.text)}" data-id="${t.id}" data-field="text" placeholder="Descrizione">
        </div>
        <div class="task-row">
          <select data-id="${t.id}" data-field="subject">
            ${SUBJECTS.map(s => `<option value="${s}" ${s === t.subject ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <input type="date" value="${t.deadline || ''}" data-id="${t.id}" data-field="deadline">
          <input type="number" min="5" step="5" value="${t.minutes || 30}" data-id="${t.id}" data-field="minutes" placeholder="min">
        </div>
        <div class="task-actions">
          <button class="btn ghost danger" data-action="delete" data-id="${t.id}">Elimina</button>
        </div>
      `;
      list.appendChild(card);
    });

    list.querySelectorAll('[data-field]').forEach(inp => {
      inp.addEventListener('change', (e) => {
        const id = e.target.dataset.id;
        const field = e.target.dataset.field;
        const task = tasks.find(t => t.id === id);
        if (!task) return;
        if (field === 'done') task.done = e.target.checked;
        else if (field === 'minutes') task.minutes = parseInt(e.target.value, 10) || 0;
        else task[field] = e.target.value;
        persist();
        renderTasks();
        renderPlanner();
      });
    });
    list.querySelectorAll('[data-action="delete"]').forEach(b => {
      b.addEventListener('click', (e) => {
        const id = e.target.dataset.id;
        tasks = tasks.filter(t => t.id !== id);
        persist();
        renderTasks();
        renderPlanner();
      });
    });
  }

  function setupTasks() {
    document.getElementById('addTaskBtn').addEventListener('click', () => {
      const t = createTask('Nuovo compito');
      tasks.push(t);
      persist();
      renderTasks();
    });
    document.getElementById('clearTasksBtn').addEventListener('click', () => {
      if (!confirm('Eliminare tutti i compiti?')) return;
      tasks = [];
      persist();
      renderTasks();
      renderPlanner();
    });
  }

  function renderPlanner() {
    const container = document.getElementById('planner');
    container.innerHTML = '';
    const days = getWeekDays(currentWeekOffset);
    const weekLabel = document.getElementById('weekLabel');
    const monday = days[0];
    const sunday = days[6];
    weekLabel.textContent = formatDateHuman(monday) + ' - ' + formatDateHuman(sunday);

    days.forEach((d, idx) => {
      const col = document.createElement('div');
      col.className = 'day-col';
      col.dataset.day = idx;
      col.innerHTML = `
        <div class="day-header">${DAY_NAMES[idx]}<br><small>${d.getDate()}/${d.getMonth()+1}</small></div>
        <div class="day-load">${formatLoad(dayLoad(tasks, idx, currentWeekOffset))}</div>
        <div class="day-tasks" data-day="${idx}"></div>
      `;
      const tasksArea = col.querySelector('.day-tasks');
      const dayTasks = tasks.filter(t => t.day === idx && (t.weekOffset || 0) === currentWeekOffset);
      dayTasks.forEach(t => {
        const chip = document.createElement('div');
        chip.className = 'task-chip' + (t.done ? ' done' : '');
        chip.innerHTML = `<span class="chip-subject">${escapeHtml(t.subject)}</span><span>${escapeHtml(t.text)}</span><span class="chip-meta">${t.minutes || 0} min ${t.deadline ? '· scad. ' + formatDeadlineHuman(t.deadline) : ''}</span>`;
        enableDrag(chip, t.id);
        chip.addEventListener('click', () => {
          t.done = !t.done;
          persist();
          renderTasks();
          renderPlanner();
        });
        chip.addEventListener('dblclick', (e) => {
          e.stopPropagation();
          t.day = null;
          t.weekOffset = 0;
          persist();
          renderPlanner();
        });
        tasksArea.appendChild(chip);
      });

      col.addEventListener('dragover', handleDragOver);
      col.addEventListener('dragleave', handleDragLeave);
      col.addEventListener('drop', handleDrop(idx, currentWeekOffset, (id, day, wo) => {
        const task = tasks.find(t => t.id === id);
        if (!task) return;
        task.day = day;
        task.weekOffset = wo;
        persist();
        renderPlanner();
        renderTasks();
      }));
      container.appendChild(col);
    });

    const inbox = document.getElementById('inbox');
    inbox.innerHTML = '';
    const inboxTasks = tasksForInbox(tasks, currentWeekOffset);
    if (inboxTasks.length === 0) {
      inbox.innerHTML = '<p class="muted small">Nessun compito da assegnare. Trascina qui per rimuovere da un giorno.</p>';
    }
    inboxTasks.forEach(t => {
      const chip = document.createElement('div');
      chip.className = 'task-chip' + (t.done ? ' done' : '');
      chip.innerHTML = `<span class="chip-subject">${escapeHtml(t.subject)}</span><span>${escapeHtml(t.text)}</span><span class="chip-meta">${t.minutes || 0} min</span>`;
      enableDrag(chip, t.id);
      chip.addEventListener('click', () => {
        t.done = !t.done;
        persist();
        renderTasks();
        renderPlanner();
      });
      inbox.appendChild(chip);
    });
    const inboxCard = document.querySelector('.inbox-card');
    if (inboxCard && !inboxCard.dataset.bound) {
      inboxCard.dataset.bound = '1';
      inboxCard.addEventListener('dragover', handleDragOver);
      inboxCard.addEventListener('dragleave', handleDragLeave);
      inboxCard.addEventListener('drop', (e) => {
        e.preventDefault();
        e.currentTarget.classList.remove('drag-over');
        const id = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || draggedTaskId;
        if (!id) return;
        const task = tasks.find(t => t.id === id);
        if (!task) return;
        task.day = null;
        task.weekOffset = 0;
        persist();
        renderPlanner();
        renderTasks();
      });
    }
  }

  function setupPlanner() {
    document.getElementById('prevWeek').addEventListener('click', () => {
      currentWeekOffset--;
      renderPlanner();
    });
    document.getElementById('nextWeek').addEventListener('click', () => {
      currentWeekOffset++;
      renderPlanner();
    });
    document.getElementById('todayWeek').addEventListener('click', () => {
      currentWeekOffset = 0;
      renderPlanner();
    });
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function formatDateHuman(d) {
    return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function init() {
    setupTabs();
    setupUpload();
    setupOCR();
    setupText();
    setupTasks();
    setupPlanner();
    loadTasks();
    renderPlanner();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
