// js/storage.js

function generateId() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function saveGroup(group) {
  localStorage.setItem('group_' + group.id, JSON.stringify(group));
}

function loadGroup(id) {
  const data = localStorage.getItem('group_' + id);
  if (!data) return null;
  return JSON.parse(data);
}

function getGroupIdFromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id');
}