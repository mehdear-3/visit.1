
/* VISIT — Backup & Restore V2 */
(() => {
  'use strict';

  const LEGACY_STORES = [
    'products',
    'categories',
    'customers',
    'invoices',
    'kv'
  ];

  let backupRunning = false;
  let restoreRunning = false;

  const getStores = () => {
    if (!V.db || !V.db.d) {
      throw new Error('پایگاه داده آماده نیست');
    }

    return Array.from(V.db.d.objectStoreNames);
  };

  const getPath = (obj, path) => {
    if (typeof path !== 'string') return undefined;
    return path.split('.').reduce(
      (value, key) => value == null ? undefined : value[key],
      obj
    );
  };

  const makeBackup = async () => {
    const stores = getStores();
    const records = {};

    for (const name of stores) {
      records[name] = await V.db.all(name);
    }

    return {
      app: 'visit',
      version: 2,
      createdAt: new Date().toISOString(),
      stores,
      records
    };
  };

  const makeFilename = () => {
    const date = new Date().toISOString().slice(0, 10);
    return `visit-backup-${date}.json`;
  };

  const downloadBlob = async (blob, filename) => {
    if (window.showSaveFilePicker) {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: filename,
          types: [{
            description: 'فایل پشتیبان ویزیت',
            accept: {
              'application/json': ['.json']
            }
          }]
        });

        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') throw error;
        console.warn('Save picker unavailable:', error);
      }
    }

    if (navigator.msSaveOrOpenBlob) {
      navigator.msSaveOrOpenBlob(blob, filename);
      return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 60000);
  };

  V.backup = async () => {
    if (backupRunning) {
      V.toast('در حال آماده‌سازی پشتیبان هستیم');
      return;
    }

    backupRunning = true;

    try {
      const data = await makeBackup();
      const blob = new Blob(
        [JSON.stringify(data, null, 2)],
        { type: 'application/json;charset=utf-8' }
      );

      if (!blob.size) {
        throw new Error('فایل پشتیبان خالی است');
      }

      await downloadBlob(blob, makeFilename());

      try {
        V.S.set.lastBackup = Date.now();
        await V.set();
      } catch (saveError) {
        console.warn('Backup date could not be saved:', saveError);
      }

      V.toast('فایل پشتیبان آماده شد؛ پوشه دانلودها را بررسی کن');

      if (V.view === 'home') V.render();

    } catch (error) {
      if (error && error.name === 'AbortError') return;

      console.error('VISIT BACKUP ERROR:', error);
      V.toast('پشتیبان‌گیری ناموفق بود؛ دوباره تلاش کن');

    } finally {
      backupRunning = false;
    }
  };

  const normalizeBackup = data => {
    if (!data || data.app !== 'visit') {
      throw new Error('این فایل پشتیبان ویزیت نیست');
    }

    // پشتیبانی از فایل‌های قدیمی نسخه ۱
    if (data.v === 1) {
      const records = {};

      for (const name of LEGACY_STORES) {
        if (!Array.isArray(data[name])) {
          throw new Error('ساختار فایل قدیمی معتبر نیست');
        }
        records[name] = data[name];
      }

      return {
        version: 1,
        stores: LEGACY_STORES.slice(),
        records
      };
    }

    if (
      data.version !== 2 ||
      !Array.isArray(data.stores) ||
      !data.records ||
      typeof data.records !== 'object'
    ) {
      throw new Error('نسخه یا ساختار فایل معتبر نیست');
    }

    const names = [...new Set(data.stores)];

    if (
      names.length !== data.stores.length ||
      names.some(name => typeof name !== 'string') ||
      names.some(name => !Array.isArray(data.records[name]))
    ) {
      throw new Error('جدول‌های فایل پشتیبان معتبر نیستند');
    }

    if (Object.keys(data.records).length !== names.length) {
      throw new Error('اطلاعات فایل پشتیبان کامل نیست');
    }

    return {
      version: 2,
      stores: names,
      records: data.records
    };
  };

  const validateRecords = (backup, db) => {
    const actualStores = Array.from(db.objectStoreNames);

    if (backup.version === 2) {
      const a = [...backup.stores].sort();
      const b = [...actualStores].sort();

      if (
        a.length !== b.length ||
        a.some((name, i) => name !== b[i])
      ) {
        throw new Error(
          'این پشتیبان با ساختار فعلی برنامه سازگار نیست'
        );
      }
    } else {
      backup.stores.forEach(name => {
        if (!actualStores.includes(name)) {
          throw new Error('جدول موردنیاز در برنامه وجود ندارد');
        }
      });
    }

    for (const name of backup.stores) {
      const store = db.transaction(name, 'readonly').objectStore(name);
      const keyPath = store.keyPath;
      const rows = backup.records[name];

      if (!Array.isArray(rows)) {
        throw new Error('اطلاعات یکی از جدول‌ها معتبر نیست');
      }

      for (const row of rows) {
        if (
          !row ||
          typeof row !== 'object' ||
          Array.isArray(row)
        ) {
          throw new Error('یکی از رکوردها معتبر نیست');
        }

        if (typeof keyPath === 'string') {
          const key = getPath(row, keyPath);

          if (key === undefined || key === null) {
            throw new Error('کلید یکی از رکوردها ناقص است');
          }
        }
      }
    }
  };

  const restoreData = backup => new Promise((resolve, reject) => {
    let tx;

    try {
      tx = V.db.d.transaction(backup.stores, 'readwrite');

      for (const name of backup.stores) {
        const store = tx.objectStore(name);
        store.clear();

        for (const record of backup.records[name]) {
          store.put(record);
        }
      }
    } catch (error) {
      try {
        if (tx) tx.abort();
      } catch (_) {}

      reject(error);
      return;
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(
      tx.error || new Error('خطا در بازیابی اطلاعات')
    );
    tx.onabort = () => reject(
      tx.error || new Error('بازیابی لغو شد')
    );
  });

  V.restore = () => {
    if (restoreRunning) {
      V.toast('بازیابی دیگری در حال انجام است');
      return;
    }

    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.json,application/json';
    picker.style.display = 'none';

    picker.onchange = async () => {
      const file = picker.files && picker.files[0];
      picker.remove();

      if (!file) return;

      if (file.size > 100 * 1024 * 1024) {
        V.toast('حجم فایل بیشتر از حد مجاز است');
        return;
      }

      restoreRunning = true;

      try {
        const raw = JSON.parse(await file.text());
        const backup = normalizeBackup(raw);

        validateRecords(backup, V.db.d);

        const message =
          'توجه: اطلاعات فعلی جدول‌های برنامه با اطلاعات فایل پشتیبان جایگزین می‌شود.\n\n' +
          'این کار را فقط وقتی انجام بده که مطمئنی فایل پشتیبان درست است.\n\n' +
          'ادامه می‌دهی؟';

        if (!window.confirm(message)) return;

        await restoreData(backup);

        alert('بازیابی با موفقیت انجام شد. برنامه دوباره بارگذاری می‌شود.');
        location.reload();

      } catch (error) {
        console.error('VISIT RESTORE ERROR:', error);
        V.toast(
          'بازیابی انجام نشد؛ فایل نامعتبر است یا با این نسخه سازگار نیست'
        );

      } finally {
        restoreRunning = false;
      }
    };

    document.body.appendChild(picker);
    picker.click();
  };
})();
