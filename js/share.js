// js/share.js

function getShareLink(groupId) {
  const base = window.location.origin + window.location.pathname;
  const folder = base.substring(0, base.lastIndexOf('/') + 1);
  return folder + 'summary.html?id=' + groupId;
}

function copyLink(groupId) {
  const link = getShareLink(groupId);
  navigator.clipboard.writeText(link).then(() => {
    showToast('Link copiado! 🎉');
  });
}

function shareWhatsApp(groupId, groupName) {
  const link = getShareLink(groupId);
  const text = 'Confira a divisão do grupo "' + groupName + '": ' + link;
  window.open('https://wa.me/?text=' + encodeURIComponent(text));
}

function showToast(message) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}