/* ============================================================
   Geekcal — lógica de la app (JavaScript puro, sin dependencias)

   Modelo de datos guardado en localStorage:
   [
     { id: "e_1a2b3c", date: "2026-08-14", time: "09:30", title: "…", note: "…" },
     …
   ]
   `time` y `note` pueden ser cadenas vacías.
   ============================================================ */

(function () {
  'use strict';

  var STORAGE_KEY = 'geekcal.events.v1';

  var MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
                'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  // ---------------------------------------------------------
  // Utilidades de fecha (siempre en hora local, sin UTC)
  // ---------------------------------------------------------

  /** Date -> "YYYY-MM-DD" */
  function toKey(date) {
    var m = String(date.getMonth() + 1).padStart(2, '0');
    var d = String(date.getDate()).padStart(2, '0');
    return date.getFullYear() + '-' + m + '-' + d;
  }

  /** "YYYY-MM-DD" -> Date local (evita el corrimiento de zona horaria de new Date(str)) */
  function fromKey(key) {
    var p = key.split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  /** "2026-08-14" -> "viernes 14 de agosto de 2026" */
  function formatLong(key) {
    var d = fromKey(key);
    return WEEKDAYS[d.getDay()] + ' ' + d.getDate() + ' de ' + MONTHS[d.getMonth()] + ' de ' + d.getFullYear();
  }

  // ---------------------------------------------------------
  // Persistencia
  // ---------------------------------------------------------

  var events = [];

  function loadEvents() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      // Filtramos entradas corruptas para que un dato raro no rompa el render.
      return parsed.filter(function (e) {
        return e && typeof e.id === 'string' && typeof e.date === 'string' && typeof e.title === 'string';
      });
    } catch (err) {
      console.warn('Geekcal: no se pudo leer localStorage.', err);
      return [];
    }
  }

  function saveEvents() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    } catch (err) {
      console.warn('Geekcal: no se pudo guardar en localStorage.', err);
      alert('No se pudieron guardar los cambios. Puede que el almacenamiento del navegador esté lleno o bloqueado.');
    }
  }

  function newId() {
    return 'e_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /** Eventos de un día, ordenados: primero los que no tienen hora, después por hora. */
  function eventsOn(key) {
    return events
      .filter(function (e) { return e.date === key; })
      .sort(function (a, b) {
        var ta = a.time || '';
        var tb = b.time || '';
        if (ta === tb) return a.title.localeCompare(b.title);
        if (!ta) return -1;
        if (!tb) return 1;
        return ta < tb ? -1 : 1;
      });
  }

  // ---------------------------------------------------------
  // Estado de la vista
  // ---------------------------------------------------------

  var today = new Date();
  var state = {
    year: today.getFullYear(),
    month: today.getMonth(),      // 0-11
    selected: toKey(today)        // "YYYY-MM-DD"
  };

  // ---------------------------------------------------------
  // Referencias al DOM
  // ---------------------------------------------------------

  var el = {
    grid: document.getElementById('calendarGrid'),
    monthTitle: document.getElementById('monthTitle'),
    prevMonth: document.getElementById('prevMonth'),
    nextMonth: document.getElementById('nextMonth'),
    todayBtn: document.getElementById('todayBtn'),
    selectedDateTitle: document.getElementById('selectedDateTitle'),
    addEventBtn: document.getElementById('addEventBtn'),
    eventList: document.getElementById('eventList'),
    emptyState: document.getElementById('emptyState'),
    backdrop: document.getElementById('modalBackdrop'),
    modalTitle: document.getElementById('modalTitle'),
    form: document.getElementById('eventForm'),
    fId: document.getElementById('eventId'),
    fDate: document.getElementById('eventDate'),
    fTime: document.getElementById('eventTime'),
    fTitle: document.getElementById('eventTitle'),
    fNote: document.getElementById('eventNote'),
    titleError: document.getElementById('titleError'),
    cancelBtn: document.getElementById('cancelBtn')
  };

  // ---------------------------------------------------------
  // Render del calendario
  // ---------------------------------------------------------

  function renderCalendar() {
    el.monthTitle.textContent = MONTHS[state.month] + ' ' + state.year;
    el.grid.textContent = '';

    var first = new Date(state.year, state.month, 1);
    // La grilla arranca en lunes: domingo (0) pasa a ser la última columna.
    var offset = (first.getDay() + 6) % 7;
    var start = new Date(state.year, state.month, 1 - offset);

    var daysInMonth = new Date(state.year, state.month + 1, 0).getDate();
    var totalCells = Math.ceil((offset + daysInMonth) / 7) * 7;
    var todayKey = toKey(new Date());

    var frag = document.createDocumentFragment();

    for (var i = 0; i < totalCells; i++) {
      var date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      var key = toKey(date);
      var dayEvents = eventsOn(key);

      var cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'day';
      cell.dataset.date = key;
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-label',
        formatLong(key) + (dayEvents.length ? ' — ' + dayEvents.length + ' evento(s)' : ''));

      if (date.getMonth() !== state.month) cell.classList.add('is-outside');
      if (key === todayKey) cell.classList.add('is-today');
      if (key === state.selected) {
        cell.classList.add('is-selected');
        cell.setAttribute('aria-current', 'date');
      }
      if (dayEvents.length) cell.classList.add('has-events');

      var num = document.createElement('span');
      num.className = 'day-number';
      num.textContent = date.getDate();
      cell.appendChild(num);

      var dot = document.createElement('span');
      dot.className = 'day-dot';
      cell.appendChild(dot);

      var list = document.createElement('span');
      list.className = 'day-events';
      dayEvents.slice(0, 2).forEach(function (ev) {
        var chip = document.createElement('span');
        chip.className = 'chip';
        chip.textContent = (ev.time ? ev.time + ' ' : '') + ev.title;
        list.appendChild(chip);
      });
      if (dayEvents.length > 2) {
        var more = document.createElement('span');
        more.className = 'chip-more';
        more.textContent = '+' + (dayEvents.length - 2) + ' más';
        list.appendChild(more);
      }
      cell.appendChild(list);

      frag.appendChild(cell);
    }

    el.grid.appendChild(frag);
  }

  // ---------------------------------------------------------
  // Render del panel del día seleccionado
  // ---------------------------------------------------------

  function renderDayPanel() {
    el.selectedDateTitle.textContent = formatLong(state.selected);
    el.eventList.textContent = '';

    var list = eventsOn(state.selected);
    el.emptyState.hidden = list.length > 0;

    list.forEach(function (ev) {
      var li = document.createElement('li');
      li.className = 'event';

      var body = document.createElement('div');
      body.className = 'event-body';

      if (ev.time) {
        var time = document.createElement('div');
        time.className = 'event-time';
        time.textContent = ev.time;
        body.appendChild(time);
      }

      var title = document.createElement('div');
      title.className = 'event-title';
      title.textContent = ev.title;
      body.appendChild(title);

      if (ev.note) {
        var note = document.createElement('p');
        note.className = 'event-note';
        note.textContent = ev.note;
        body.appendChild(note);
      }

      var actions = document.createElement('div');
      actions.className = 'event-actions';

      var edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'icon-btn';
      edit.title = 'Editar';
      edit.setAttribute('aria-label', 'Editar «' + ev.title + '»');
      edit.textContent = '✏️';
      edit.addEventListener('click', function () { openModal(ev); });

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'icon-btn danger';
      del.title = 'Borrar';
      del.setAttribute('aria-label', 'Borrar «' + ev.title + '»');
      del.textContent = '🗑️';
      del.addEventListener('click', function () { removeEvent(ev); });

      actions.appendChild(edit);
      actions.appendChild(del);

      li.appendChild(body);
      li.appendChild(actions);
      el.eventList.appendChild(li);
    });
  }

  function render() {
    renderCalendar();
    renderDayPanel();
  }

  // ---------------------------------------------------------
  // Alta / edición / borrado
  // ---------------------------------------------------------

  var lastFocused = null;

  /** Sin argumento abre el alta para el día seleccionado; con evento, abre la edición. */
  function openModal(ev) {
    lastFocused = document.activeElement;
    el.titleError.hidden = true;

    if (ev) {
      el.modalTitle.textContent = 'Editar evento';
      el.fId.value = ev.id;
      el.fDate.value = ev.date;
      el.fTime.value = ev.time || '';
      el.fTitle.value = ev.title;
      el.fNote.value = ev.note || '';
    } else {
      el.modalTitle.textContent = 'Nuevo evento';
      el.form.reset();
      el.fId.value = '';
      el.fDate.value = state.selected;
    }

    el.backdrop.hidden = false;
    el.fTitle.focus();
  }

  function closeModal() {
    el.backdrop.hidden = true;
    el.form.reset();
    el.titleError.hidden = true;
    if (lastFocused && document.contains(lastFocused)) lastFocused.focus();
  }

  function submitForm(e) {
    e.preventDefault();

    var title = el.fTitle.value.trim();
    if (!title) {
      el.titleError.hidden = false;
      el.fTitle.focus();
      return;
    }

    var date = el.fDate.value || state.selected;
    var data = {
      date: date,
      time: el.fTime.value || '',
      title: title,
      note: el.fNote.value.trim()
    };

    var id = el.fId.value;
    if (id) {
      var current = events.find(function (x) { return x.id === id; });
      if (current) Object.assign(current, data);
    } else {
      data.id = newId();
      events.push(data);
    }

    saveEvents();

    // Nos movemos al día del evento para que se vea el resultado.
    state.selected = date;
    var d = fromKey(date);
    state.year = d.getFullYear();
    state.month = d.getMonth();

    closeModal();
    render();
  }

  function removeEvent(ev) {
    if (!confirm('¿Borrar «' + ev.title + '»?')) return;
    events = events.filter(function (x) { return x.id !== ev.id; });
    saveEvents();
    render();
  }

  // ---------------------------------------------------------
  // Navegación
  // ---------------------------------------------------------

  function shiftMonth(delta) {
    var d = new Date(state.year, state.month + delta, 1);
    state.year = d.getFullYear();
    state.month = d.getMonth();
    render();
  }

  function goToday() {
    var now = new Date();
    state.year = now.getFullYear();
    state.month = now.getMonth();
    state.selected = toKey(now);
    render();
  }

  // ---------------------------------------------------------
  // Eventos de UI
  // ---------------------------------------------------------

  el.prevMonth.addEventListener('click', function () { shiftMonth(-1); });
  el.nextMonth.addEventListener('click', function () { shiftMonth(1); });
  el.todayBtn.addEventListener('click', goToday);
  el.addEventBtn.addEventListener('click', function () { openModal(); });
  el.cancelBtn.addEventListener('click', closeModal);
  el.form.addEventListener('submit', submitForm);

  // Un solo listener para toda la grilla (delegación).
  el.grid.addEventListener('click', function (e) {
    var cell = e.target.closest('.day');
    if (!cell) return;
    state.selected = cell.dataset.date;
    var d = fromKey(state.selected);
    // Si tocaron un día del mes anterior/siguiente, saltamos a ese mes.
    if (d.getMonth() !== state.month || d.getFullYear() !== state.year) {
      state.year = d.getFullYear();
      state.month = d.getMonth();
    }
    render();
  });

  // Doble click en un día: atajo para crear directamente.
  el.grid.addEventListener('dblclick', function (e) {
    var cell = e.target.closest('.day');
    if (!cell) return;
    state.selected = cell.dataset.date;
    openModal();
  });

  // Cerrar el modal con Escape o clickeando el fondo.
  el.backdrop.addEventListener('click', function (e) {
    if (e.target === el.backdrop) closeModal();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !el.backdrop.hidden) closeModal();
  });

  // Si se edita en otra pestaña, refrescamos para no pisar los datos.
  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY) {
      events = loadEvents();
      render();
    }
  });

  // ---------------------------------------------------------
  // Arranque
  // ---------------------------------------------------------

  events = loadEvents();
  render();
})();
