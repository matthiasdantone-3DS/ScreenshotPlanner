const SUBJECTS = ['Matematica','Italiano','Inglese','Storia','Geografia','Scienze','Fisica','Chimica','Informatica','Educazione fisica','Arte','Musica','Religione','Tecnologia','Altro'];

const WEEKDAYS_IT = {
  'lunedi': 0, 'lunedì': 0, 'monday': 0,
  'martedi': 1, 'martedì': 1, 'tuesday': 1,
  'mercoledi': 2, 'mercoledì': 2, 'wednesday': 2,
  'giovedi': 3, 'giovedì': 3, 'thursday': 3,
  'venerdi': 4, 'venerdì': 4, 'friday': 4,
  'sabato': 5, 'saturday': 5,
  'domenica': 6, 'sunday': 6
};

function newId() {
  return 't_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

function createTask(text) {
  const parsed = parseLine(text);
  return {
    id: newId(),
    text: text,
    subject: parsed.subject,
    deadline: parsed.deadline,
    minutes: parsed.minutes,
    day: null,
    weekOffset: 0,
    done: false,
    createdAt: new Date().toISOString()
  };
}

function parseTextToTasks(text) {
  const lines = String(text || '').split(/\n/).map(l => l.trim()).filter(l => l.length > 0);
  return lines.map(createTask);
}

function parseLine(line) {
  return {
    subject: guessSubject(line),
    deadline: guessDeadline(line),
    minutes: guessMinutes(line)
  };
}

function guessSubject(line) {
  const lower = line.toLowerCase();
  const map = [
    ['matematica', 'Matematica'], ['mate', 'Matematica'],
    ['italiano', 'Italiano'], ['compito di italiano', 'Italiano'],
    ['inglese', 'Inglese'], ['english', 'Inglese'],
    ['storia', 'Storia'],
    ['geografia', 'Geografia'],
    ['scienze', 'Scienze'], ['scienza', 'Scienze'],
    ['fisica', 'Fisica'],
    ['chimica', 'Chimica'],
    ['informatica', 'Informatica'], ['info', 'Informatica'],
    ['educazione fisica', 'Educazione fisica'], ['ed. fisica', 'Educazione fisica'], ['ginnastica', 'Educazione fisica'],
    ['arte', 'Arte'],
    ['musica', 'Musica'],
    ['religione', 'Religione'],
    ['tecnologia', 'Tecnologia'], ['tecno', 'Tecnologia']
  ];
  for (const [kw, subj] of map) {
    if (lower.includes(kw)) return subj;
  }
  return 'Altro';
}

function guessMinutes(line) {
  const lower = line.toLowerCase();
  let m = lower.match(/(\d+)\s*(minuti|min|m|')/);
  if (m) return parseInt(m[1], 10);
  m = lower.match(/(\d+)\s*(h|ora|ore)/);
  if (m) return parseInt(m[1], 10) * 60;
  return 30;
}

function guessDeadline(line) {
  const lower = line.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const today = new Date();
  let m = line.match(/(\d{1,2})[\/\-\.](\d{1,2})(?:[\/\-\.](\d{2,4}))?/);
  if (m) {
    const d = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10) - 1;
    let y = m[3] ? parseInt(m[3], 10) : today.getFullYear();
    if (y < 100) y += 2000;
    const date = new Date(y, mo, d);
    if (!isNaN(date.getTime())) return formatDate(date);
  }
  for (const [wd, idx] of Object.entries(WEEKDAYS_IT)) {
    const norm = wd.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (lower.includes(wd) || lower.includes(norm)) {
      const monday = getMonday(today);
      const date = new Date(monday);
      date.setDate(monday.getDate() + idx);
      if (date < stripTime(today)) {
        date.setDate(date.getDate() + 7);
      }
      return formatDate(date);
    }
  }
  if (lower.includes('domani')) {
    const d = new Date(today); d.setDate(d.getDate() + 1);
    return formatDate(d);
  }
  if (lower.includes('oggi')) return formatDate(today);
  m = lower.match(/entro\s+(\d+)\s+giorni/);
  if (m) {
    const d = new Date(today); d.setDate(d.getDate() + parseInt(m[1], 10));
    return formatDate(d);
  }
  return '';
}

function getMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1 - day);
  d.setDate(d.getDate() + diff);
  d.setHours(0,0,0,0);
  return d;
}

function stripTime(date) {
  const d = new Date(date); d.setHours(0,0,0,0); return d;
}

function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

function formatDeadlineHuman(s) {
  if (!s) return '';
  const parts = s.split('-');
  if (parts.length !== 3) return s;
  return parts[2] + '/' + parts[1] + '/' + parts[0];
}
