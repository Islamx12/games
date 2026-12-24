/* أدوات مشتركة لكل ألعاب لعبنا */
window.Laabna = {
  best: function (key) {
    try { return Number(localStorage.getItem('laabna_best_' + key) || 0); } catch (e) { return 0; }
  },
  saveBest: function (key, value) {
    try {
      if (value > this.best(key)) { localStorage.setItem('laabna_best_' + key, String(value)); return true; }
    } catch (e) {}
    return false;
  },
  shuffle: function (arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  },
  vibrate: function (ms) {
    if (navigator.vibrate) { try { navigator.vibrate(ms || 15); } catch (e) {} }
  }
};
