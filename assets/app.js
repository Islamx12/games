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
  /* كيس الخلط: بنخلط كل العناصر مرة واحدة ونمشي عليها بالترتيب،
     ولما الكيس يخلص بنخلط من جديد. الحالة بتتحفظ في المتصفح عشان
     مفيش عنصر يتكرر ورا نفسه ولا بين الزيارات. */
  bag: function (key, size) {
    var store = 'lb_bag_' + key;
    var state = null;
    function fresh(avoid) {
      var order = [], i, j, t;
      for (i = 0; i < size; i++) order.push(i);
      for (i = size - 1; i > 0; i--) {
        j = Math.floor(Math.random() * (i + 1));
        t = order[i]; order[i] = order[j]; order[j] = t;
      }
      if (size > 1 && avoid >= 0 && order[0] === avoid) {
        j = 1 + Math.floor(Math.random() * (size - 1));
        t = order[0]; order[0] = order[j]; order[j] = t;
      }
      return { v: 1, size: size, order: order, pos: 0, last: avoid };
    }
    function read() {
      try {
        var o = JSON.parse(localStorage.getItem(store) || 'null');
        if (o && o.v === 1 && o.size === size && o.order && o.order.length === size &&
            typeof o.pos === 'number' && o.pos >= 0 && o.pos <= size &&
            typeof o.last === 'number') return o;
      } catch (e) {}
      return null;
    }
    function write() {
      try { localStorage.setItem(store, JSON.stringify(state)); } catch (e) {}
    }
    state = read() || fresh(-1);
    return {
      next: function () {
        if (state.pos >= state.order.length) state = fresh(state.last);
        var idx = state.order[state.pos++];
        state.last = idx;
        write();
        return idx;
      },
      left: function () { return state.order.length - state.pos; },
      reset: function () { state = fresh(state.last); write(); }
    };
  },
  vibrate: function (ms) {
    if (navigator.vibrate) { try { navigator.vibrate(ms || 15); } catch (e) {} }
  }
};
