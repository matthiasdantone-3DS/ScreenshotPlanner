const DAY_NAMES = ['Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato','Domenica'];

let currentWeekOffset = 0;

function getWeekMonday(offset) {
  const today = new Date();
  const monday = getMonday(today);
  monday.setDate(monday.getDate() + offset * 7);
  return monday;
}

function getWeekDays(offset) {
  const monday = getWeekMonday(offset);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push(d);
  }
  return days;
}

function tasksForDay(tasks, dayIndex, weekOffset) {
  return tasks.filter(t => t.day === dayIndex && (t.weekOffset || 0) === weekOffset && !t.done);
}

function tasksForInbox(tasks, weekOffset) {
  return tasks.filter(t => t.day === null || t.day === undefined);
}

function dayLoad(tasks, dayIndex, weekOffset) {
  return tasks
    .filter(t => t.day === dayIndex && (t.weekOffset || 0) === weekOffset)
    .reduce((sum, t) => sum + (parseInt(t.minutes, 10) || 0), 0);
}

function formatLoad(mins) {
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? h + 'h ' + m + 'm' : h + 'h';
  }
  return mins + ' min';
}

let draggedTaskId = null;

function enableDrag(el, taskId) {
  el.setAttribute('draggable', 'true');
  el.addEventListener('dragstart', (e) => {
    draggedTaskId = taskId;
    el.classList.add('dragging');
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', taskId);
    }
  });
  el.addEventListener('dragend', () => {
    el.classList.remove('dragging');
    draggedTaskId = null;
  });
}

function handleDrop(targetDay, weekOffset, onAssign) {
  return (e) => {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    const id = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || draggedTaskId;
    if (id) onAssign(id, targetDay, weekOffset);
  };
}

function handleDragOver(e) {
  e.preventDefault();
  if (e.currentTarget) e.currentTarget.classList.add('drag-over');
}

function handleDragLeave(e) {
  if (e.currentTarget) e.currentTarget.classList.remove('drag-over');
}
