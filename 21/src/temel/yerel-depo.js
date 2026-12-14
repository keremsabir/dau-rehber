const yerelDepo = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {
      // depo kapalı ya da dolu: kaydedilemez, uygulama yine çalışır
    }
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch {
      // depo kapalı ya da dolu: silinemez, uygulama yine çalışır
    }
  },
};

export { yerelDepo };
