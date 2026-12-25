const STORAGE_KEY = 'screenshotplanner_v1';

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { tasks: [] };
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.tasks)) return { tasks: [] };
    return parsed;
  } catch (e) {
    console.error('loadData error', e);
    return { tasks: [] };
  }
}

function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('saveData error', e);
  }
}

function getTasks() {
  return loadData().tasks || [];
}

function setTasks(tasks) {
  saveData({ tasks: tasks });
}

function clearTasks() {
  saveData({ tasks: [] });
}
